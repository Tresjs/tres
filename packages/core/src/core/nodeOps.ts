import type { TresContext } from '../composables'
import type { DisposeType, LocalState, TresInstance, TresObject, TresObject3D, TresPrimitive, WithMathProps } from '../types'
import { BufferAttribute } from 'three'
import { isRef, toRaw } from 'vue'
import type { ElementNamespace, RendererOptions } from 'vue'
import { attach, doRemoveDeregister, doRemoveDetach, invalidateInstance, prepareTresInstance, resolve, setPrimitiveObject, unboxTresPrimitive } from '../utils'
import { filterInPlace } from '../utils/array'
import { logError } from '../utils/logger'
import { isCamera, isClassInstance, isColor, isColorRepresentation, isCopyable, isEqual, isFunction, isHTMLTag, isLayers, isNode, isNodeMaterial, isObject, isObject3D, isOrthographicCamera, isPerspectiveCamera, isScene, isTresCamera, isTresInstance, isTresPrimitive, isUndefined, isVectorLike } from '../utils/is'
import { camel } from '../utils/string'
import { createRetargetingProxy } from '../utils/primitive/createRetargetingProxy'
import { catalogue } from './catalogue'
import { attachOrDefault } from './catalogueOptions'
import { isCloneable, isNonArrayObject, isReplaceable, isWritableProp, tresOwnedValue } from './replaceableValues'
import { isSupportedPointerEvent, pointerEventsMapVueToThree } from '../utils/pointerEvents'

export interface TresCustomRendererOptions {
  primitivePrefix?: string
}

const textNodeSymbol = Symbol('tresTextNode')
const commentNodeSymbol = Symbol('tresComment')

interface TresNode__tres {
  parent: TresObject | null
}

/**
 * TresTextNode represents a text node used as fragment boundary anchors.
 * These are tracking-only nodes that are never added to the Three.js scene graph.
 */
export interface TextNode {
  [textNodeSymbol]: true
  __tres: TresNode__tres
}

/**
 * TresCommentNode represents a comment node used as a placeholder for v-if'd elements
 * These are tracking-only nodes that are never added to the Three.js scene graph.
 */
interface CommentNode {
  [commentNodeSymbol]: true
  __tres: TresNode__tres
}

type NodeType = TresObject | TextNode | CommentNode | undefined

// What an `on*` prop replaced or registered, kept on the object itself as `__tres` is, so it outlives a rebuilt
// `__tres` and stays with its object when a primitive swaps objects. A field keeps one record per prop.
const ORIGINALS = Symbol('tres originals')
// Marks a field that a registering call added, so putting it back deletes it.
const ABSENT = Symbol('absent')

// `fields` is for a method that registers a callback (e.g. `onUpload`): the own fields its call changed, as they were.
interface Original { prop: string, value: unknown, fields?: Record<string, unknown> }
type Originals = Record<string, Original[] | undefined>
interface WithOriginals { [ORIGINALS]?: Originals }

const ownerOf = (root: Record<string, unknown>) => (isTresPrimitive(root) ? root.object : root) as Record<string | symbol, unknown> & WithOriginals

// A sealed or frozen object can't hold the records, so its props keep their value when removed.
const remember = (root: Record<string, unknown>, key: string, prop: string, value: unknown, fields?: Record<string, unknown>) => {
  const owner = ownerOf(root)
  if (!Object.isExtensible(owner)) { return }

  // Without a prototype, a field named like an `Object.prototype` key (e.g. `toString`) has no record yet.
  const originals = (owner[ORIGINALS] ??= Object.create(null) as Originals)[key] ??= []
  if (!originals.some(original => original.prop === prop)) { originals.push({ prop, value, fields }) }
}

// Puts back what the field held before `prop` first wrote it, and tells whether there was a record.
// A prop bound later still holds the field, so it inherits the record instead.
const restore = (root: Record<string, unknown>, key: string, prop: string) => {
  const owner = ownerOf(root)
  const originals = owner[ORIGINALS]?.[key]
  const index = originals?.findIndex(original => original.prop === prop) ?? -1
  if (index < 0) { return false }

  const [original] = originals!.splice(index, 1)
  const later = originals![index]
  if (later) {
    later.value = original.value
    if (original.fields) { later.fields = { ...later.fields, ...original.fields } }
    return true
  }

  if (original.fields) {
    for (const [field, value] of Object.entries(original.fields)) {
      if (value === ABSENT) { delete owner[field] }
      else { owner[field] = value }
    }

    return true
  }

  if (root[key] !== original.value) { root[key] = original.value }

  return true
}

// A blank instance per class, to read the default of a removed prop from. Only catalogue classes are built, and one
// whose constructor throws (it needs `args`) passes to the catalogue class it extends.
const defaultInstances = new WeakMap<object, Record<string, unknown> | undefined>()

const getDefaultInstance = (object: object) => {
  const first = object.constructor
  if (!first) { return undefined }
  if (defaultInstances.has(first)) { return defaultInstances.get(first) }

  const classes = new Set<unknown>(Object.values(toRaw(catalogue.value)))
  let instance: Record<string, unknown> | undefined
  for (let Ctor = first; Ctor && Ctor !== Function.prototype && !instance; Ctor = Object.getPrototypeOf(Ctor)) {
    if (!classes.has(Ctor)) { continue }

    try { instance = new (Ctor as new () => Record<string, unknown>)() }
    catch { /* needs `args`: the class it extends is tried next */ }
  }

  defaultInstances.set(first, instance)
  return instance
}

// The callback slots three's renderers call. A class may implement one (e.g. `BatchedMesh.onBeforeRender`).
const THREE_CALLBACKS = new Set(['onBeforeRender', 'onAfterRender', 'onBeforeShadow', 'onAfterShadow', 'onBeforeCompile', 'onUploadCallback'])

// Any other `on*` method of a class registers a callback instead (e.g. `BufferAttribute.onUpload(callback)`), so it is called.
// A function set on the instance itself (e.g. `Reflector`'s `onBeforeRender`) or an empty field is a slot.
const isCallbackSlot = (root: Record<string, unknown>, key: string, current: unknown, value: unknown) => {
  if (!isFunction(current)) { return isFunction(value) }

  return THREE_CALLBACKS.has(key) || Object.hasOwn(ownerOf(root), key)
}

// Recomputes the projection of a camera a prop changed: the node itself, or a nested camera the pierced path landed on,
// e.g. a light's `shadow-camera-*` or an `ArrayCamera`'s `cameras-0-*`. Three only recomputes a shadow camera's
// projection when the shadow map is first allocated, so later changes are lost without this.
const updateProjections = (node: TresObject, root: Record<string, unknown>) => {
  if (isTresCamera(node)) { node.updateProjectionMatrix() }
  if (root !== node && isCamera(root) && (isPerspectiveCamera(root) || isOrthographicCamera(root))) { root.updateProjectionMatrix() }
}

// Writes into `target` where it implements a math interface (it can be read-only), else assigns to `root[key]`.
const writeValue = (root: Record<string, unknown>, key: string, target: unknown, value: any) => {
  // Layers must be written to the mask property
  if (isLayers(target) && isLayers(value)) {
    target.mask = value.mask
  }
  else if (isColor(target) && isColorRepresentation(value)) {
    target.set(value)
  }
  else if (isCopyable(target) && isClassInstance(value) && target.constructor === value.constructor) {
    target.copy(value)
  }
  else if (isVectorLike(target) && Array.isArray(value)) {
    if ('fromArray' in target && typeof target.fromArray === 'function') {
      target.fromArray(value)
    }
    else {
      target.set(...value)
    }
  }
  else if (isVectorLike(target) && typeof value === 'number') {
    if ('setScalar' in target && typeof target.setScalar === 'function') {
      target.setScalar(value)
    }
    else {
      target.set(value)
    }
  }
  else {
    root[key] = value
  }
}

export const nodeOps = ({
  context,
  options = { primitivePrefix: '' },
}: {
  context: TresContext
  options?: TresCustomRendererOptions
}): RendererOptions<NodeType, TresObject | null> => {
  const scene = context.scene.value

  const createTextNode = (): TextNode | undefined => {
    // Don't create additional text nodes when the scene is already unmounting
    // Doing so can cause endless loops in Vue's fragment removal function
    if (scene?.__tres?.isUnmounting) { return }

    return {

      [textNodeSymbol]: true,
      __tres: { parent: null },
    }
  }

  const createCommentNode = (): CommentNode => ({ [commentNodeSymbol]: true, __tres: { parent: null } })

  const isTextNode = (node: unknown): node is TextNode => !!node && typeof node === 'object' && textNodeSymbol in node
  const isCommentNode = (node: unknown): node is CommentNode => !!node && typeof node === 'object' && commentNodeSymbol in node

  function createElement(
    tag: string,
    _namespace: ElementNamespace,
    _isCustomizedBuiltIn: string,
    props: Partial<WithMathProps<TresObject>> | null,
  ): TresObject | null {
    if (!props) { props = {} }

    if (!props.args) {
      props.args = []
    }
    if (isHTMLTag(tag)) { return null }
    // support kebab-case tags
    if (tag.includes('-')) {
      tag = tag.replace(/-([a-z])/g, (_, c) => c.toUpperCase())
        .replace(/^[a-z]/, c => c.toUpperCase())
    }
    let name = tag.replace('Tres', '')
    let obj: TresObject | null
    const isPrimitiveTag = tag === `${options?.primitivePrefix ?? ''}primitive`

    if (isPrimitiveTag) {
      if (!isObject(props.object) || isRef(props.object)) {
        logError(
          'Tres primitives need an \'object\' prop, whose value is an object or shallowRef<object>',
        )
      }
      name = props.object.type
      const __tres = {}
      const primitive = createRetargetingProxy(
        props.object,
        {
          object: t => t,
          isPrimitive: () => true,
          __tres: () => __tres,
        },
        {
          object: (object: TresObject, _: unknown, primitive: TresPrimitive, setTarget: (nextObject: TresObject) => void) => {
            setPrimitiveObject(object, primitive, setTarget, { patchProp, remove, insert }, context)
          },
          __tres: (t: LocalState) => { Object.assign(__tres, t) },
        },
      )
      obj = primitive
    }
    else {
      const target = catalogue.value[name]
      if (!target) {
        logError(
          `${name} is not defined on the THREE namespace. Use extend to add it to the catalog.`,
        )
      }
      // eslint-disable-next-line new-cap
      obj = new target(...props.args)
    }

    if (!obj) { return null }

    // Opinionated default to avoid user issue not seeing anything if camera is on origin
    if (isTresCamera(obj)) {
      if (!props?.position) {
        obj.position.set(3, 3, 3)
      }
      if (!props?.lookAt) {
        obj.lookAt(0, 0, 0)
      }
    }

    obj = prepareTresInstance(obj, {
      ...(isTresInstance(obj) ? obj.__tres : {}),
      type: name,
      memoizedProps: props,
      primitive: isPrimitiveTag,
      attach: attachOrDefault(props.attach, { type: name, primitive: isPrimitiveTag }),
    }, context)

    return obj
  }

  function insert(child: NodeType, parent: TresObject, anchor?: NodeType | null) {
    if (!child) { return }

    // TODO: Investigate and eventually remove `scene` fallback.
    // According to the signature, `parent` should always be
    // truthy. If it is not truthy, it may be due to a bug
    // elsewhere in Tres.
    parent = parent || scene

    // Handle TresTextNode/TresCommentNode (fragment anchor) insertion
    // These nodes are tracking-only - they go in __tres.objects but not the Three.js scene
    if (isTextNode(child) || isCommentNode(child)) {
      const parentInstance: TresInstance = (parent.__tres ? parent as TresInstance : prepareTresInstance(parent, {}, context))
      child.__tres.parent = parentInstance

      if (parentInstance.__tres.objects) {
        // Use findIndex with identity check to handle mixed TresTextNode/TresInstance arrays
        const insertIndex = anchor ? parentInstance.__tres.objects.findIndex(obj => obj === anchor) : -1
        if (insertIndex >= 0) {
          parentInstance.__tres.objects.splice(insertIndex, 0, child as unknown as TresInstance)
        }
        else {
          parentInstance.__tres.objects.push(child as unknown as TresInstance)
        }
      }
      return
    }

    const childInstance: TresInstance = (child.__tres ? child as TresInstance : prepareTresInstance(child as TresObject, {}, context))
    const parentInstance: TresInstance = (parent.__tres ? parent as TresInstance : prepareTresInstance(parent, {}, context))
    child = unboxTresPrimitive(childInstance)
    parent = unboxTresPrimitive(parentInstance)

    if (isTresCamera(child)) {
      // Register camera as active so it becomes the primary camera immediately
      // This ensures user cameras take precedence over the default camera
      context.camera?.registerCamera(child)
    }

    if (childInstance.__tres.attach) {
      attach(parentInstance, childInstance, childInstance.__tres.attach)
    }
    else if (isObject3D(child) && isObject3D(parentInstance)) {
      parentInstance.add(child)
      child.dispatchEvent({ type: 'added' })
    }

    // NOTE: Update __tres parent/objects graph
    childInstance.__tres.parent = parentInstance
    if (parentInstance.__tres.objects && !parentInstance.__tres.objects.includes(childInstance)) {
      // If anchor is provided, insert before it; otherwise append
      // Use findIndex with identity check to handle mixed TresTextNode/TresInstance arrays
      const insertIndex = anchor ? parentInstance.__tres.objects.findIndex(obj => obj === anchor) : -1
      if (~insertIndex) {
        parentInstance.__tres.objects.splice(insertIndex, 0, childInstance)
      }
      else {
        parentInstance.__tres.objects.push(childInstance)
      }
    }
  }

  /**
   * @param node – the node root to remove
   * @param dispose – the disposal type
   */
  function remove(node: NodeType | null, dispose?: DisposeType) {
    // NOTE: `remove` is initially called by Vue only on
    // the root `node` of the tree to be removed. We will
    // recursively call the function on children, if necessary.
    // NOTE: Vue does not pass a `dispose` argument; it is
    // used by the recursive calls.

    if (!node) { return }

    // Text nodes only exist in __tres.objects, not the Three.js scene
    if (isTextNode(node) || isCommentNode(node)) {
      const parent = node.__tres.parent

      if (parent?.__tres?.objects) {
        filterInPlace(parent.__tres.objects, obj => obj !== (node as unknown))
      }
      node.__tres.parent = null
      return
    }

    // NOTE: Derive `dispose` value for this `remove` call and
    // recursive remove calls.
    dispose = isUndefined(dispose) ? 'default' : dispose
    const userDispose = node.__tres?.dispose
    if (!isUndefined(userDispose)) {
      if (userDispose === null) {
        // NOTE: Treat as `false` to act like R3F
        dispose = false
      }
      else {
        // NOTE: Otherwise, if the user has defined a `dispose`, use it
        dispose = userDispose
      }
    }

    // NOTE: Create a `shouldDispose` boolean for readable predicates below.
    // 1) If `dispose` is "default", then:
    //   - dispose declarative components, e.g., <TresMeshNormalMaterial />
    //   - do *not* dispose primitives or their non-declarative children
    // 2) Otherwise, follow `dispose`
    const isPrimitive = node.__tres?.primitive
    const shouldDispose = dispose === 'default' ? !isPrimitive : !!(dispose)

    // NOTE: This function has 5 stages:
    // 1) Recursively remove `node`'s children
    // 2) Detach `node` from its parent
    // 3) Deregister `node` with `context` and invalidate
    // 4) Dispose `node`
    // 5) Remove `node`'s `LocalState`

    // NOTE: 1) Recursively remove `node`'s children
    // NOTE: Remove declarative children.
    if (node.__tres && 'objects' in node.__tres) {
      // NOTE: In the recursive `remove` calls, the array elements
      // will remove themselves from the array, resulting in skipped
      // elements. Make a shallow copy of the array.
      [...node.__tres.objects].forEach(obj => remove(obj, dispose))
    }

    // NOTE: Remove remaining THREE children.
    // On primitives, we do not remove THREE children unless disposing.
    // Otherwise we would alter the user's `:object`.
    if (shouldDispose) {
      // NOTE: In the recursive `remove` calls, the array elements
      // will remove themselves from the array, resulting in skipped
      // elements. Make a shallow copy of the array.
      if (node.children) {
        [...node.children].forEach(child => remove(child, dispose))
      }
    }

    // NOTE: 2) Detach `node` from its parent
    doRemoveDetach(node, context)

    // NOTE: 3) Deregister `node` THREE.Object3D children and invalidate `node`
    doRemoveDeregister(node, context)

    // NOTE: 4) Dispose `node`
    if (shouldDispose && !isScene(node)) {
      if (isFunction(dispose)) {
        dispose(node as TresInstance)
      }
      else if (isFunction(node.dispose)) {
        try {
          node.dispose()
        }

        // eslint-disable-next-line unused-imports/no-unused-vars
        catch (e) {
          // NOTE: We must try/catch here. We want to remove/dispose
          // Vue/THREE children in bottom-up order. But THREE objects
          // will e.g., call `this.material.dispose` without checking
          // if the material exists, leading to an error.
          // See issue #721:
          // https://github.com/Tresjs/tres/issues/721
          // Cannot read properties of undefined (reading 'dispose') - GridHelper
        }
      }
    }

    // NOTE: 5) Remove `LocalState`
    if ('__tres' in node) {
      delete node.__tres
    }
  }

  // Node props have no setter, so three keeps the old pipeline unless we bump the version.
  function markNodeMaterialForRecompile(target: unknown, prevValue: unknown, nextValue: unknown) {
    if (isNodeMaterial(target) && (isNode(prevValue) || isNode(nextValue))) {
      target.needsUpdate = true
    }
  }

  function patchProp(node: TresObject, prop: string, prevValue: any, nextValue: any) {
    if (!node) { return }

    let root: Record<string, unknown> = node
    const key = prop

    // NOTE: Update memoizedProps with the new value
    if (node.__tres) { node.__tres.memoizedProps[prop] = nextValue }

    if (prop === 'attach') {
      // NOTE: `attach` is not a field on a TresObject.
      // `nextValue` is a string representing how Tres
      // should attach `node` to its parent – if the
      // parent exists.
      const maybeParent = node.__tres?.parent || node.parent
      const type = node.__tres?.type
      const primitive = node.__tres?.primitive
      remove(node)
      prepareTresInstance(node, { type, primitive, attach: attachOrDefault(nextValue, { type, primitive }) }, context)
      if (maybeParent) { insert(node, maybeParent) }
      return
    }

    if (prop === 'dispose') {
      // NOTE: Add node.__tres, if necessary.
      if (!node.__tres) { node = prepareTresInstance(node, {}, context) }
      node.__tres!.dispose = nextValue
      return
    }

    // Has events
    if (isSupportedPointerEvent(prop) && isFunction(nextValue)) {
      node.addEventListener(pointerEventsMapVueToThree[prop], nextValue)
    }
    let finalKey = camel(key)
    let target = root?.[finalKey] as Record<string, unknown>

    if (key === 'args') {
      const prevNode = node as TresObject3D
      const prevArgs = prevValue ?? []
      const args = nextValue ?? []
      const instanceName = node.__tres?.type || node.type

      if (
        instanceName
        && prevArgs.length
        && !isEqual(prevArgs, args)
      ) {
        // Create a new instance
        const newInstance = new catalogue.value[instanceName](...nextValue)

        // Get all property descriptors of the new instance
        const descriptors = Object.getOwnPropertyDescriptors(newInstance)

        // Only copy properties that are not readonly
        Object.entries(descriptors).forEach(([key, descriptor]) => {
          if (!descriptor.writable && !descriptor.set) {
            return // Skip readonly properties
          }

          // Copy the value from new instance to previous node
          if (key in prevNode) {
            try {
              (prevNode as unknown as Record<string, unknown>)[key] = newInstance[key]
            }
            catch (e) {
              // Skip if property can't be set
              console.warn(`Could not set property ${key} on ${instanceName}:`, e)
            }
          }
        })

        root = prevNode as TresObject
      }
      return
    }

    if (root.type === 'BufferGeometry') {
      if (key === 'args') { return }
      (root as TresObject).setAttribute(
        camel(key),
        new BufferAttribute(...(nextValue as ConstructorParameters<typeof BufferAttribute>)),
      )
      return
    }

    // Traverse pierced props (e.g. foo-bar=value => foo.bar = value)
    // NOTE: Only the owner and key change, the value is then set like any other prop.
    const pierced = key.includes('-') && target === undefined
    if (pierced) {
      const resolved = resolve(root, key)
      root = resolved.target
      finalKey = resolved.key
      target = root?.[finalKey] as Record<string, unknown>
    }
    let value = nextValue

    // NOTE: A number or a boolean replacing a plain value (e.g. `:rotation-y` every frame) is assigned as is, without
    // the checks below for removed props, callbacks, methods and objects.
    const plain = typeof value === 'number' || typeof value === 'boolean'
    if (plain && (typeof prevValue !== 'object' || prevValue === null) && typeof target !== 'object' && typeof target !== 'function') {
      root[finalKey] = value
      updateProjections(node, root)
      invalidateInstance(node as TresObject)
      return
    }

    // NOTE: Vue passes `''` for a bare attribute (`<TresMesh cast-shadow />`) and for `name=""` alike.
    if (value === '' && typeof target !== 'string') { value = true }

    // NOTE: Vue passes a nullish value when a bound prop is removed, and when it is bound nullish at mount.
    // A removed prop gets the default of its class. A prop that never held a value leaves the object as is, and
    // a `<primitive>` keeps its last value, as its object outlives the component (e.g. a cached model).
    if (value == null) {
      if (restore(root, finalKey, key)) {
        invalidateInstance(node as TresObject)
        return
      }
      if (prevValue == null || node.__tres?.primitive) { return }

      const defaults = isFunction(target) ? undefined : getDefaultInstance(root)
      if (defaults && finalKey in defaults) {
        const fallback = defaults[finalKey]
        const ownsTarget = !isReplaceable(root, finalKey, target, prevValue, node.__tres)
        // A default that is another kind of object (e.g. `userData`) belongs to the blank instance, so it isn't shared.
        if (!isCopyable(fallback)) {
          if (typeof fallback !== 'object' || fallback === null) { root[finalKey] = fallback }
        }
        else if (ownsTarget && isCopyable(target) && target.constructor === fallback.constructor) {
          target.copy(fallback)
        }
        // NOTE: Never write into the user's object: the field gets a clone of the default instead.
        else if (isWritableProp(root, finalKey) && isCloneable(fallback)) {
          root[finalKey] = fallback.clone()
        }

        markNodeMaterialForRecompile(root, prevValue, value)
        updateProjections(node, root)
        invalidateInstance(node as TresObject)
        return
      }
      if (isCopyable(target) && !isReplaceable(root, finalKey, target, prevValue, node.__tres)) { return }
    }

    // NOTE: A callback slot three calls itself (e.g. `onBeforeCompile`) gets the function, and is never called.
    // Issue: https://github.com/Tresjs/tres/issues/360
    if (/^on[A-Z]/.test(finalKey) && !isSupportedPointerEvent(prop) && isCallbackSlot(root, finalKey, target, value)) {
      if (isFunction(value)) {
        remember(root, finalKey, key, target)
        root[finalKey] = value
      }
      else {
        restore(root, finalKey, key)
      }

      invalidateInstance(node as TresObject)
      return
    }
    // Set prop, prefer atomic methods if applicable
    if (isFunction(target)) {
      // don't call pointer event callback functions, nor a method with nothing to pass (a removed or nullish prop)
      if (!isSupportedPointerEvent(prop) && value != null) {
        // NOTE: A first bind of an `on*` method registers a callback, so it records the own fields the call changes.
        const before = prevValue == null && /^on[A-Z]/.test(finalKey) ? { ...ownerOf(root) } : undefined

        if (Array.isArray(value)) { target.call(root, ...value) }
        else { target.call(root, value) }

        if (before) {
          const owner = ownerOf(root)
          const fields: Record<string, unknown> = {}
          for (const field of Object.keys(owner)) {
            if (owner[field] !== before[field]) { fields[field] = Object.hasOwn(before, field) ? before[field] : ABSENT }
          }

          remember(root, finalKey, key, undefined, fields)
        }
      }
      invalidateInstance(node as TresObject)
      return
    }

    // NOTE: A pierced prop shares an object it gets, as `:uniforms-uTime-value="vec"` must follow later changes to `vec`.
    const shared = pierced && isNonArrayObject(value) && isWritableProp(root, finalKey)
    const replaceable = !shared && isReplaceable(root, finalKey, target, prevValue, node.__tres)
    // NOTE: A plain value (a number, a boolean, a string) replaces another as is, without the math checks of `writeValue`.
    if (shared || (replaceable && (value == null || isNonArrayObject(value))) || typeof target !== 'object') {
      root[finalKey] = value
    }
    else {
      writeValue(root, finalKey, replaceable ? tresOwnedValue(root, finalKey, target) : target, value)
    }

    markNodeMaterialForRecompile(root, prevValue, value)
    updateProjections(node, root)
    invalidateInstance(node as TresObject)
  }

  function parentNode(node: NodeType): TresObject | null {
    return node?.__tres?.parent || null
  }

  // nextSibling - Returns the next sibling of a TresObject or TresTextNode
  function nextSibling(node: NodeType) {
    if (!node || !('__tres' in node)) {
      return null
    }

    const parent = parentNode(node)
    const siblings = parent?.__tres?.objects || []
    // Use findIndex with identity check to handle mixed TresTextNode/TresInstance arrays
    const index = siblings.findIndex(sibling => sibling === node)

    // NOTE: If not found OR this is the last of the siblings ...
    if (index < 0 || index >= siblings.length - 1) {
      return null
    }

    return siblings[index + 1]
  }

  const noop = (): any => { }

  return {
    insert,
    remove,
    createElement,
    patchProp,
    parentNode,
    createText: createTextNode,
    createComment: createCommentNode,
    setText: noop,
    setElementText: noop,
    nextSibling,
    querySelector: noop,
    setScopeId: noop,
    cloneNode: noop,
    insertStaticContent: noop,
  }
}
