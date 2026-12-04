import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { templateCompilerOptions } from '@tresjs/core'

// Try to read from node_modules first (works in production), fallback to monorepo path
let cientosPackageJsonPath = resolve(__dirname, 'node_modules/@tresjs/cientos/package.json')
try {
  readFileSync(cientosPackageJsonPath, 'utf-8')
}
catch {
  // In development, use the monorepo path
  cientosPackageJsonPath = resolve(__dirname, '../../packages/cientos/package.json')
}

const pkg = JSON.parse(readFileSync(cientosPackageJsonPath, 'utf-8'))

// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  modules: ['@nuxt/image', '@nuxt/ui', '@nuxt/content', 'nuxt-llms'],

  image: {
    quality: 80,
    format: ['webp', 'png', 'jpg'],
  },

  router: {
    options: {
      strict: true,
    },
  },

  devtools: {
    enabled: true,
  },

  css: ['~/assets/css/main.css', '@tresjs/cientos/styles.css'],

  vue: {
    compilerOptions: templateCompilerOptions.template.compilerOptions,
  },

  content: {
    build: {
      markdown: {
        toc: {
          searchDepth: 1,
        },
      },
    },
  },

  runtimeConfig: {
    public: {
      pkgVersion: pkg.version,
      siteUrl: 'https://cientos.tresjs.org',
    },
  },

  future: {
    compatibilityVersion: 4,
  },

  compatibilityDate: '2024-07-11',

  nitro: {
    prerender: {
      routes: [
        '/',
      ],
      crawlLinks: true,
    },
  },

  icon: {
    provider: 'iconify',
  },

  llms: {
    domain: 'https://cientos.tresjs.org/',
    title: 'TresJS Cientos',
    description: 'Collection of useful helpers and fully functional, ready-made abstractions for TresJS.',
    full: {
      title: 'Full Documentation',
      description: 'Complete Cientos documentation including getting started guides and API reference for all components.',
    },
    sections: [
      {
        title: 'Getting Started',
        contentCollection: 'docs',
        contentFilters: [
          { field: 'path', operator: 'LIKE', value: '/getting-started%' },
        ],
      },
      {
        title: 'API Reference',
        contentCollection: 'docs',
        contentFilters: [
          { field: 'path', operator: 'LIKE', value: '/api%' },
        ],
      },
    ],
  },
})
