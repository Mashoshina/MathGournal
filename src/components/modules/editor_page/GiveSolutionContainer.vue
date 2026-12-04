<script setup>
import { computed, onMounted, ref } from 'vue'
import { getReviews } from '@/api/gournalApi'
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

const reviews = ref([])
const loadError = ref('')

function getReviewId(review) {
  return typeof review === 'object' ? review.id : review
}

async function loadReviews() {
  loadError.value = ''

  try {
    const { data } = await getReviews()
    reviews.value = data
  } catch (error) {
    loadError.value =
      error.response?.data?.message || error.message || 'Не удалось загрузить рецензии.'
  }
}

const giveSolutionItems = computed(() => {
  const reviewsById = new Map(reviews.value.map((review) => [String(review.id), review]))

  return props.manuscripts
    .filter((manuscript) => {
      if (manuscript.manusc_state !== 'in_work') return false
      if (!Array.isArray(manuscript.reviews) || manuscript.reviews.length === 0) {
        return false
      }

      const hasActiveEditorReview = manuscript.reviews.some((reviewReference) => {
        const reviewId = getReviewId(reviewReference)
        const review = reviewsById.get(String(reviewId))

        return review && review.rev_purpose === 'for_editors' && review.rev_state === 'in_work'
      })

      if (hasActiveEditorReview) return false

      return manuscript.reviews.some((reviewReference) => {
        const reviewId = getReviewId(reviewReference)
        const review = reviewsById.get(String(reviewId))

        return review && review.rev_purpose === 'for_editors' && review.rev_state !== 'in_work'
      })
    })
    .map((manuscript) => ({
      manuscript,
      taskLabel: 'give_solution',
    }))
})

function openManuscript(manuscript) {
  emit('open', manuscript)
}

onMounted(loadReviews)
</script>

<template>
  <ManuscriptsContainer :manuscripts="giveSolutionItems" :theme="theme" @open="openManuscript" />
  <p v-if="loadError" class="basic-text" role="alert">{{ loadError }}</p>
</template>
