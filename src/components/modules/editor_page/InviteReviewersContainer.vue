<script setup>
/* Контейнер карточек задач "Пригласить рецензентов" */
import { computed } from 'vue'
import ManuscriptsContainer from './ManuscriptsContainer.vue'

const props = defineProps({
  manuscripts: {
    type: Array,
    default: () => [],
  },
})

const emit = defineEmits(['open'])

const inviteReviewerItems = computed(() =>
  props.manuscripts
    .filter((manuscript) => {
      if (manuscript.manusc_state !== 'in_work') return false

      const reviews = manuscript.reviews || []
      return reviews.length === 0
    })
    .map((manuscript) => ({
      manuscript,
      taskLabel: 'invite_reviewers',
    })),
)

function openManuscript(manuscript) {
  emit('open', manuscript)
}
</script>

<template>
  <ManuscriptsContainer :manuscripts="inviteReviewerItems" @open="openManuscript" />
</template>
