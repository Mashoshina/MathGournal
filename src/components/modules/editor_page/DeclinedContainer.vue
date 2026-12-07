<script setup>
/* Контейнер карточек отклонённых рукописей */
import { computed } from 'vue'
import ManuscriptsContainer from './ManuscriptsContainer.vue'

const props = defineProps({
  manuscripts: {
    type: Array,
    default: () => [],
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
  <ManuscriptsContainer :manuscripts="declinedItems" @open="openManuscript" />
</template>
