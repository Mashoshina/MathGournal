<script setup>
import { computed } from 'vue'
import ManuscriptsContainer from './ManuscriptsContainer.vue'

const props = defineProps({
  manuscripts: {
    type: Array,
    default: () => [],
  },
  theme: {
    type: String,
    default: 'editor',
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
  <ManuscriptsContainer :manuscripts="publishedItems" :theme="theme" @open="openManuscript" />
</template>
