<script lang="ts" setup>
import type { Position } from './ExperiencePosition.vue';

const props = defineProps<{
  position: Position;
  defaultOpen?: boolean;
}>();

const { t, locale } = useI18n();

// Sem timeZone: createDateFromString cria a data no fuso local, e outro fuso aqui a jogaria para o mês anterior.
const formatMonth = (date: string) => capitalizeFirstLetter(
  createDateFromString(date).toLocaleDateString(locale.value, { month: 'long', year: 'numeric' }),
);

const startDate = computed(() => formatMonth(props.position.startDate));
const endDate = computed(() => (props.position.endDate ? formatMonth(props.position.endDate) : t('experience.current')));
</script>

<template>
  <UiCollapsibleCard :default-open="defaultOpen" class="flex flex-col pb-5 group-last-of-type:pb-0">
    <template #trigger>
      <div class="group/trigger w-full flex flex-col gap-1">
        <p class="text-lg font-medium group-hover/trigger:text-primary group-hover/trigger:underline">
          <span class="relative">
            {{ position.title }}
            <UiUvMark v-if="position.jinx" class="top-1/2 left-full ms-3 -translate-y-1/2 -rotate-3 font-marker text-base whitespace-nowrap text-uv-lime">{{ position.jinx }}</UiUvMark>
          </span>
        </p>
        <p class="text-foreground-accent text-sm">{{ startDate }} — {{ endDate }}</p>
      </div>
    </template>

    <div class="flex flex-col gap-2">
      <p v-if="position.description">{{ position.description }}</p>
      <ul class="ps-4 list-outside list-disc">
        <li v-for="(responsibility, index) in position.responsibilities" :key="index">
          {{ responsibility }}
        </li>
      </ul>

      <UiTagList v-if="position.tags" :tags="position.tags" class="mt-2" />
    </div>
  </UiCollapsibleCard>
</template>