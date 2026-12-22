<script lang="ts" setup>
// Aqui e não no nuxt.config: lá o template precisa ser serializável, e a home não tem título próprio.
useHead({ titleTemplate: title => (title ? `${title} · André Silveira` : 'André Silveira') });

// lang, canonical, hreflang e og:locale de cada página.
const i18nHead = useLocaleHead({ dir: false });
useHead(() => ({
  htmlAttrs: i18nHead.value.htmlAttrs,
  link: i18nHead.value.link,
  meta: i18nHead.value.meta,
}));
</script>

<template>
  <div>
    <NuxtRouteAnnouncer />
    <NuxtLayout>
      <NuxtPage />
      <UiScrollTopButton />
    </NuxtLayout>
  </div>
</template>
