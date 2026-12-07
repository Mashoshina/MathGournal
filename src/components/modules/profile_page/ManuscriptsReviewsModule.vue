<script setup>
/* Модуль (раздел) истории рецензий рукописи на странице профиля */
import { computed, onMounted, ref } from 'vue'
import { getReviews, getUsers, updateManuscript, updateReview, updateUser } from '@/api/gournalApi'
import { formatUserName, toPublicFileUrl, fileName } from '@/utils/manuscriptPresentation'

const props = defineProps({
  manuscript: { type: Object, required: true },
  currentUserId: { type: String, required: true },
})

const reviews = ref([])
const users = ref([])
const error = ref('')

const reviewsWithReviewer = computed(() =>
  reviews.value.map((review) => ({
    ...review,
    reviewer: users.value.find((user) => user.id === review.reviewer_id),
  })),
)

const pendingReviews = computed(() =>
  reviewsWithReviewer.value.filter((review) => review.rev_state === 'in_work'),
)
const acceptedReviews = computed(() =>
  reviewsWithReviewer.value.filter((review) => review.rev_state === 'accepted'),
)
const declinedReviews = computed(() =>
  reviewsWithReviewer.value.filter((review) => review.rev_state === 'declined'),
)

async function load() {
  try {
    const [{ data: allReviews }, { data: allUsers }] = await Promise.all([getReviews(), getUsers()])
    reviews.value = allReviews.filter(
      (review) => review.manusc_id === props.manuscript.id && review.rev_purpose === 'for_authors',
    )
    users.value = allUsers
  } catch (loadError) {
    error.value = loadError.message || 'Не удалось загрузить рецензии.'
  }
}

async function setReviewState(review, state) {
  error.value = ''

  try {
    const reviewer = users.value.find((user) => user.id === review.reviewer_id)
    const author = users.value.find((user) => user.id === props.currentUserId)
    const accepted = state === 'accepted'
    const date = new Date().toISOString()
    const action = accepted ? 'принял' : 'отклонил'
    const stateLabel = accepted ? 'принята' : 'отклонена'
    const authorName = formatUserName(author) || 'Автор'
    const reviewerName = formatUserName(reviewer) || 'Рецензент'

    await updateReview(review.id, { rev_state: state })

    if (reviewer) {
      const notification = {
        id: `notif-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        date,
        notific_header: `Ваша рецензия ${stateLabel}`,
        notific_mean: `${authorName} ${action} Ваш комментарий для автора к статье ${props.manuscript.manusc_title}`,
      }

      await updateUser(reviewer.id, {
        notifs: [...(reviewer.notifs || []), notification],
      })
    }

    const event = {
      version: props.manuscript.manusc_version || 1,
      event: `Комментарий для редактора от рецензента ${reviewerName} был ${stateLabel}`,
      user: authorName,
      date,
    }

    await updateManuscript(props.manuscript.id, {
      events: [...(props.manuscript.events || []), event],
    })

    await load()
  } catch (updateError) {
    error.value = updateError.message || 'Не удалось обновить состояние рецензии.'
  }
}

onMounted(load)
</script>

<template>
  <div class="content-block-vertical">
    <span v-if="error" class="basic-text" role="alert">{{ error }}</span>

    <section class="content-block-vertical">
      <span class="text-h2">Рецензии на рассмотрении</span>
      <table>
        <tbody>
          <tr v-for="review in pendingReviews" :key="review.id">
            <td class="basic-text">{{ review.rev_date }}</td>
            <td class="basic-text">
              {{ formatUserName(review.reviewer) }}
              <span v-if="review.reviewer?.user_mail">({{ review.reviewer.user_mail }})</span>
            </td>
            <td>
              <ul style="margin: 0px">
                <li v-for="file in review.rev_files || []" :key="file">
                  <a
                    :href="toPublicFileUrl(file)"
                    class="hyperlinks"
                    target="_blank"
                    rel="noopener"
                  >
                    {{ fileName(file) }}
                  </a>
                </li>
              </ul>
            </td>
            <td>
              <button
                class="general-button"
                type="button"
                @click="setReviewState(review, 'declined')"
              >
                <span class="basic-text-bold">Отклонить</span>
              </button>
            </td>
            <td>
              <button
                class="general-button"
                type="button"
                @click="setReviewState(review, 'accepted')"
              >
                <span class="basic-text-bold">Принять</span>
              </button>
            </td>
          </tr>
        </tbody>
      </table>
      <span v-if="pendingReviews.length === 0" class="basic-text"
        >Рецензий на рассмотрении нет.</span
      >
    </section>

    <section class="content-block-vertical">
      <span class="text-h2">Принятые рецензии</span>
      <ul class="basic-text" style="margin: 0px">
        <li v-for="review in acceptedReviews" :key="review.id">
          {{ review.rev_date }} — {{ formatUserName(review.reviewer) }}
          <span v-if="review.reviewer?.user_mail">({{ review.reviewer.user_mail }})</span>
          <ul style="margin: 0px">
            <li v-for="file in review.rev_files || []" :key="file">
              <a :href="toPublicFileUrl(file)" class="hyperlinks">{{ fileName(file) }}</a>
            </li>
          </ul>
        </li>
      </ul>
      <span v-if="acceptedReviews.length === 0" class="basic-text">Принятых рецензий нет.</span>
    </section>

    <section class="content-block-vertical">
      <span class="text-h2">Отклонённые рецензии</span>
      <ul class="basic-text" style="margin: 0px">
        <li v-for="review in declinedReviews" :key="review.id">
          {{ review.rev_date }} — {{ formatUserName(review.reviewer) }}
          <span v-if="review.reviewer?.user_mail">({{ review.reviewer.user_mail }})</span>
          <ul style="margin: 0px">
            <li v-for="file in review.rev_files || []" :key="file">
              <a :href="toPublicFileUrl(file)" class="hyperlinks">{{ fileName(file) }}</a>
            </li>
          </ul>
        </li>
      </ul>
      <span v-if="declinedReviews.length === 0" class="basic-text">Отклонённых рецензий нет.</span>
    </section>
  </div>
</template>
