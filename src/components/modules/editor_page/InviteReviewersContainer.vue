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
  <ManuscriptsContainer :manuscripts="inviteReviewerItems" :theme="theme" @open="openManuscript" />
</template>
