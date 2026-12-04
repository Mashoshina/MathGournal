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

const declinedItems = computed(() =>
  props.manuscripts
    .filter((manuscript) => manuscript.manusc_state === 'declined')
    .map((manuscript) => ({
      manuscript,
      taskLabel: 'declined',
    })),
)

function openManuscript(manuscript) {
  emit('open', manuscript)
}
</script>

<template>
  <ManuscriptsContainer :manuscripts="declinedItems" :theme="theme" @open="openManuscript" />
</template>
