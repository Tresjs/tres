<script setup lang="ts">
definePageMeta({
  layout: 'docs',
})

const route = useRoute()
const { toc, ecosystem } = useAppConfig()

// Strip trailing slashes so `/foo/` (as indexed by search engines) resolves to the `/foo` content page
const path = route.path.replace(/\/+$/, '') || '/'

const { data: page } = await useAsyncData(path, () => queryCollection('docs').path(path).first())

if (!page.value) {
  throw createError({ statusCode: 404, statusMessage: 'Page not found' })
}

const { data: surround } = await useAsyncData(`${path}-surround`, () => {
  return queryCollectionItemSurroundings('docs', path, {
    fields: ['description'],
  })
})

const title = page.value.seo?.title || page.value.title
const description = page.value.seo?.description || page.value.description

const { public: { siteUrl } } = useRuntimeConfig()

useHead({
  link: [{ rel: 'canonical', href: `${siteUrl}${path}` }],
})

useSeoMeta({
  title,
  ogTitle: title,
  description,
  ogDescription: description,
  twitterTitle: title,
  twitterDescription: description,
})

const links = computed(() => {
  const links = []
  if (toc?.bottom?.edit) {
    links.push({
      icon: 'i-lucide-external-link',
      label: 'Edit this page',
      to: `${toc.bottom.edit}/${page?.value?.stem}.${page?.value?.extension}`,
      target: '_blank',
    })
  }

  return [...links, ...(toc?.bottom?.links || [])].filter(Boolean)
})
</script>

<template>
  <UPage v-if="page">
    <UPageHeader
      :title="page.title"
      :description="page.description"
      :links="page.links"
      :ui="{
        headline: 'uppercase font-mono font-light text-default-500 text-dim',
      }"
    />

    <UPageBody>
      <ContentRenderer
        v-if="page"
        :value="page"
      />

      <USeparator v-if="surround?.length" />

      <UContentSurround :surround="surround" />
    </UPageBody>

    <template
      v-if="page?.body?.toc?.links?.length"
      #right
    >
      <UContentToc
        :title="toc?.title"
        :links="page.body?.toc?.links"
      >
        <template
          v-if="toc?.bottom"
          #bottom
        >
          <div
            class="hidden lg:block space-y-6"
            :class="{ '!mt-6': page.body?.toc?.links?.length }"
          >
            <USeparator
              v-if="page.body?.toc?.links?.length"
              type="dashed"
            />

            <UPageLinks
              :title="toc.bottom.title"
              :links="links"
            />

            <USeparator
              v-if="ecosystem?.links?.length"
              type="dashed"
            />

            <UPageLinks
              :title="ecosystem.title"
              :links="ecosystem.links"
            />
          </div>
        </template>
      </UContentToc>
    </template>
  </UPage>
</template>
