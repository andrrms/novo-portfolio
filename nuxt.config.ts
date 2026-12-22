import { readdirSync } from 'node:fs';
import tailwindcss from '@tailwindcss/vite';

const siteUrl = 'https://asilveira.com.br';

// Uma página por arquivo de content/projetos e content/en/projects (content.config.ts).
const projectRoutes = ['projetos', 'en/projects'].flatMap(folder =>
  readdirSync(new URL(`./content/${folder}`, import.meta.url))
    .filter(file => file.endsWith('.md'))
    .map(file => `/${folder}/${file.slice(0, -3)}`));

// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  compatibilityDate: '2025-07-15',
  devtools: { enabled: true },

  modules: [
    '@nuxt/eslint',
    '@nuxt/fonts',
    '@nuxt/icon',
    '@nuxt/image',
    '@vueuse/nuxt',
    '@nuxt/content',
    '@nuxtjs/i18n',
  ],

  // Português na raiz e inglês em /en. Os textos ficam em i18n/locales.
  i18n: {
    baseUrl: siteUrl,
    defaultLocale: 'pt-BR',
    strategy: 'prefix_except_default',
    locales: [
      { code: 'pt-BR', language: 'pt-BR', file: 'pt-BR.json' },
      { code: 'en', language: 'en-US', file: 'en.json' },
    ],
    customRoutes: 'config',
    pages: {
      'projetos-slug': { en: '/projects/[slug]' },
    },
    // O idioma vem só da URL: quem abre um link vê o idioma do link.
    detectBrowserLanguage: false,
  },

  vite: {
    plugins: [
      tailwindcss(),
    ],
  },

  css: ['~/assets/css/tailwind.css'],

  experimental: {
    viewTransition: true,
  },

  app: {
    head: {
      meta: [
        { name: 'theme-color', content: '#2438C6' },
        { property: 'og:site_name', content: 'André Silveira' },
        { name: 'twitter:card', content: 'summary_large_image' },
      ],
      link: [
        { rel: 'icon', href: '/favicon.ico', sizes: '48x48' },
        { rel: 'icon', href: '/favicon.svg', type: 'image/svg+xml' },
        { rel: 'apple-touch-icon', href: '/apple-touch-icon.png' },
      ],
    },
  },

  runtimeConfig: {
    lastfmApiKey: '',
    lastfmUser: '',
    // Depoimentos (server/api/depoimentos.*). Sem a chave pública do Turnstile, o formulário some.
    githubToken: '',
    testimonialsRepo: 'andrrms/depoimentos',
    turnstileSecretKey: '',
    public: {
      turnstileSiteKey: '',
      // Base das URLs absolutas (canonical, og:image, sitemap). O app também responde no squareweb.app.
      siteUrl,
    },
  },

  nitro: {
    prerender: {
      // Pré-renderizadas, as páginas dos projetos chegam pela navegação com os dados prontos (_payload.json).
      // Sem isso, o Nuxt Content baixaria um SQLite em WASM (~1 MB) no navegador para consultar o conteúdo.
      // A lista da home vem de server/api/projetos.get.ts pelo mesmo motivo.
      routes: projectRoutes,
    },
  },

  content: {
    experimental: {
      // node:sqlite em vez do better-sqlite3: a SquareCloud bloqueia scripts de instalação e o módulo nativo não compila.
      sqliteConnector: 'native',
    },
  },

  fonts: {
    defaults: {
      weights: ['100 900'],
    },
    // Letra de mão da etiqueta da fita; aparece só dentro de um SVG e não é detectada sozinha.
    // As outras duas são das pichações do easter egg da luminária (UiUvMark).
    families: [
      { name: 'Caveat', provider: 'google', weights: [500, 700] },
      { name: 'Permanent Marker', provider: 'google', weights: [400] },
      { name: 'Rubik Spray Paint', provider: 'google', weights: [400] },
    ],
  },
});
