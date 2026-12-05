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
    validator: (value) => ['editor', 'reviewer'].includes(value),
  },
})

const emit = defineEmits(['open'])

const inWorkItems = computed(() =>
  props.manuscripts
    .filter((manuscript) => manuscript.manusc_state === 'in_work')
    .map((manuscript) => ({
      manuscript,
      taskLabel: 'in_work',
    })),
)

function openManuscript(manuscript) {
  emit('open', manuscript)
}
</script>

<template>
  <ManuscriptsContainer :manuscripts="inWorkItems" :theme="theme" @open="openManuscript" />
</template>
