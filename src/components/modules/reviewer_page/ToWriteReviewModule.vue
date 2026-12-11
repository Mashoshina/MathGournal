<script setup>
import { computed, onMounted, ref, watch } from 'vue'

import PreviewsContainer from './PreviewsContainer.vue'
import { getReviews, getUsers } from '@/api/gournalApi'
import { formatUserName } from '@/utils/manuscriptPresentation'

const props = defineProps({
  manuscripts: {
    type: Array,
    default: () => [],
  },
  currentUserId: {
    type: String,
    required: true,
  },
})

const emit = defineEmits(['open'])
const searchQuery = ref('')
const dateOrder = ref('newest')
const users = ref([])
const reviews = ref([])
const loadError = ref('')
const isLoading = ref(true)

function idsFrom(value) {
  if (!Array.isArray(value)) return []

  return value
    .map((item) => (item && typeof item === 'object' ? item.id : item))
    .filter((id) => id !== undefined && id !== null && id !== '')
    .map(String)
}

function ownReviews(manuscript) {
  const reviewIds = new Set(idsFrom(manuscript.reviews))
  const manuscriptId = String(manuscript.id)
  const reviewerId = String(props.currentUserId)

  return reviews.value.filter((review) => {
    if (String(review.reviewer_id) !== reviewerId) return false

    return reviewIds.has(String(review.id)) || String(review.manusc_id) === manuscriptId
  })
}

const usersById = computed(() => new Map(users.value.map((user) => [String(user.id), user])))

const selectedManuscripts = computed(() => {
  const reviewerId = String(props.currentUserId)
  const query = searchQuery.value.trim().toLocaleLowerCase()

  return [...props.manuscripts]
    .filter((manuscript) => {
      const own = ownReviews(manuscript)

      if (own.some((review) => review.rev_state === 'declined')) {
        return true
      }

      return own.length === 0 && idsFrom(manuscript.reviewers_accept).includes(reviewerId)
    })
    .filter((manuscript) => {
      if (!query) return true

      if (
        String(manuscript.manusc_title || '')
          .toLocaleLowerCase()
          .includes(query)
      ) {
        return true
      }

      return (manuscript.manusc_authors_id || []).some((authorId) => {
        const author = usersById.value.get(String(authorId))

        return [
          author?.last_name,
          author?.first_name,
          author?.patronymic,
          formatUserName(author),
        ].some((value) =>
          String(value || '')
            .toLocaleLowerCase()
            .includes(query),
        )
      })
    })
    .sort((first, second) => {
      const comparison = String(first.manusc_date_sent || '').localeCompare(
        String(second.manusc_date_sent || ''),
      )

      return dateOrder.value === 'newest' ? -comparison : comparison
    })
})

async function loadData() {
  isLoading.value = true
  loadError.value = ''

  try {
    const [{ data: allReviews }, { data: allUsers }] = await Promise.all([getReviews(), getUsers()])

    reviews.value = Array.isArray(allReviews) ? allReviews : []
    users.value = Array.isArray(allUsers) ? allUsers : []
  } catch (error) {
    loadError.value =
      error.response?.data?.message || error.message || 'Не удалось загрузить рецензии.'
  } finally {
    isLoading.value = false
  }
}

function openManuscript(payload) {
  emit('open', payload)
}

onMounted(loadData)
watch(() => props.manuscripts, loadData)
</script>

<template>
  <section class="content-block-vertical">
    <h2 class="text-h2">Поиск задач</h2>

    <input
      v-model="searchQuery"
      class="enter-box"
      type="search"
      placeholder="По названию рукописи или ФИО автора"
    />

    <label class="content-block-vertical">
      <span class="basic-text-bold">Сортировка по дате отправки</span>
      <select v-model="dateOrder" class="enter-box">
        <option value="newest">Сначала новые</option>
        <option value="oldest">Сначала старые</option>
      </select>
    </label>

    <p v-if="isLoading" class="basic-text">Загрузка рецензий...</p>
    <p v-else-if="loadError" class="basic-text" role="alert">
      {{ loadError }}
    </p>

    <PreviewsContainer
      v-else
      :manuscripts="selectedManuscripts"
      mode="write_review"
      @open="openManuscript"
    />
  </section>
</template>
