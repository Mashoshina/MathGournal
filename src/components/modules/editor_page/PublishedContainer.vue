<script setup>
/* Контейнер карточек опубликованных рукописей */
import { computed } from 'vue'
import ManuscriptsContainer from './ManuscriptsContainer.vue'

const props = defineProps({
  manuscripts: {
    type: Array,
    default: () => [],
  },
})

const emit = defineEmits(['open'])

const publishedItems = computed(() =>
  props.manuscripts
    .filter((manuscript) => manuscript.manusc_state === 'publish')
    .map((manuscript) => ({
      manuscript,
      taskLabel: 'published',
    })),
)

function openManuscript(manuscript) {
  emit('open', manuscript)
}
</script>

<template>
  <ManuscriptsContainer :manuscripts="publishedItems" @open="openManuscript" />
</template>
