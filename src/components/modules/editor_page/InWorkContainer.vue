<script setup>
/* Контейнер карточек рукописей, находящихся в работе */
import { computed } from 'vue'

import ManuscriptsContainer from './ManuscriptsContainer.vue'

const props = defineProps({
  manuscripts: {
    type: Array,
    default: () => [],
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
  <ManuscriptsContainer :manuscripts="inWorkItems" @open="openManuscript" />
</template>
