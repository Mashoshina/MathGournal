<script setup>
import { computed, onMounted, ref } from 'vue'

import { deleteReview, getReviews, updateManuscript } from '@/api/gournalApi'
import { fileName, toPublicFileUrl } from '@/utils/manuscriptPresentation'

const props = defineProps({
  manuscript: {
    type: Object,
    required: true,
  },
  currentUserId: {
    type: String,
    required: true,
  },
})

const reviews = ref([])
const error = ref('')

const ownReviews = computed(() =>
  reviews.value.filter(
    (review) =>
      String(review.manusc_id) === String(props.manuscript.id) &&
      String(review.reviewer_id) === String(props.currentUserId),
  ),
)

const authorReviews = computed(() =>
  ownReviews.value.filter((review) => review.rev_purpose === 'for_authors'),
)

const editorReviews = computed(() =>
  ownReviews.value.filter((review) => review.rev_purpose === 'for_editors'),
)

function normalizeFiles(review) {
  if (Array.isArray(review.rev_files)) return review.rev_files.filter(Boolean)
  return review.rev_files ? [review.rev_files] : []
}

async function loadReviews() {
  error.value = ''

  try {
    const { data } = await getReviews()
    reviews.value = Array.isArray(data) ? data : []
  } catch (loadError) {
    error.value =
      loadError.response?.data?.message || loadError.message || 'Не удалось загрузить рецензии.'
  }
}

async function removeReview(review) {
  if (!window.confirm('Удалить рецензию?')) return

  try {
    await deleteReview(review.id)

    await updateManuscript(props.manuscript.id, {
      reviews: (props.manuscript.reviews || []).filter((id) => String(id) !== String(review.id)),
    })

    await loadReviews()
  } catch (deleteError) {
    error.value =
      deleteError.response?.data?.message || deleteError.message || 'Не удалось удалить рецензию.'
  }
}

onMounted(loadReviews)
</script>

<template>
  <section class="content-block-vertical">
    <p v-if="error" class="basic-text" role="alert">{{ error }}</p>

    <section class="content-block-vertical">
      <h2 class="text-h2">Комментарии для авторов</h2>

      <table v-if="authorReviews.length">
        <tbody>
          <tr v-for="review in authorReviews" :key="review.id">
            <td>
              <ul>
                <li v-for="file in normalizeFiles(review)" :key="file">
                  <a :href="toPublicFileUrl(file)" :download="fileName(file)" class="hyperlinks">
                    {{ fileName(file) }}
                  </a>
                </li>
              </ul>
            </td>
            <td class="basic-text">{{ review.rev_date }}</td>
            <td>
              <button
                v-if="review.rev_state === 'in_work'"
                type="button"
                class="general-button"
                @click="removeReview(review)"
              >
                <span class="basic-text-bold">Удалить рецензию</span>
              </button>
              <span v-else-if="review.rev_state === 'accepted'" class="basic-text">
                Рецензия принята
              </span>
              <span v-else-if="review.rev_state === 'declined'" class="basic-text">
                Рецензия отклонена
              </span>
            </td>
          </tr>
        </tbody>
      </table>

      <p v-else class="basic-text">Комментариев для авторов нет.</p>
    </section>

    <section class="content-block-vertical">
      <h2 class="text-h2">Комментарии для редакторов</h2>

      <table v-if="editorReviews.length">
        <tbody>
          <tr v-for="review in editorReviews" :key="review.id">
            <td>
              <ul>
                <li v-for="file in normalizeFiles(review)" :key="file">
                  <a :href="toPublicFileUrl(file)" :download="fileName(file)" class="hyperlinks">
                    {{ fileName(file) }}
                  </a>
                </li>
              </ul>
            </td>
            <td class="basic-text">{{ review.rev_date }}</td>
            <td>
              <button
                v-if="review.rev_state === 'in_work'"
                type="button"
                class="general-button"
                @click="removeReview(review)"
              >
                <span class="basic-text-bold">Удалить рецензию</span>
              </button>
              <span v-else-if="review.rev_state === 'accepted'" class="basic-text">
                Рецензия принята
              </span>
              <span v-else-if="review.rev_state === 'declined'" class="basic-text">
                Рецензия отклонена
              </span>
            </td>
          </tr>
        </tbody>
      </table>

      <p v-else class="basic-text">Комментариев для редакторов нет.</p>
    </section>
  </section>
</template>
