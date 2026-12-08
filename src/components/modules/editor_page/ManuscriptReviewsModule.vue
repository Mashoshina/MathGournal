<script setup>
import { computed, onMounted, ref, watch } from 'vue'

import { getReviews, getUsers, updateManuscript, updateReview, updateUser } from '@/api/gournalApi'
import { fileName, formatUserName, toPublicFileUrl } from '@/utils/manuscriptPresentation'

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

const emit = defineEmits(['updated'])

const manuscriptData = ref({ ...props.manuscript })
const users = ref([])
const reviews = ref([])
const selectedReviewerIds = ref([])
const searchQuery = ref('')
const isLoading = ref(true)
const isSaving = ref(false)
const loadError = ref('')
const actionError = ref('')

watch(
  () => props.manuscript,
  (value) => {
    manuscriptData.value = { ...value }
    selectedReviewerIds.value = []
    searchQuery.value = ''
    actionError.value = ''
  },
  { deep: true },
)

const currentUser = computed(() =>
  users.value.find((user) => String(user.id) === String(props.currentUserId)),
)

const isMainEditor = computed(() => currentUser.value?.roles?.includes('main_editor'))

const usersById = computed(() => new Map(users.value.map((user) => [String(user.id), user])))

function idsFrom(value) {
  if (!Array.isArray(value)) return []

  return value
    .map((item) => (item && typeof item === 'object' ? item.id : item))
    .filter((id) => id !== undefined && id !== null && id !== '')
    .map(String)
}

const invitedIds = computed(() => idsFrom(manuscriptData.value.reviewers_invited))
const acceptedReviewerIds = computed(() => idsFrom(manuscriptData.value.reviewers_accept))
const declinedReviewerIds = computed(() => idsFrom(manuscriptData.value.reviewers_declined))
const authorIds = computed(() => idsFrom(manuscriptData.value.manusc_authors_id))
const editorIds = computed(() => idsFrom(manuscriptData.value.editors))

const invitedReviewers = computed(() => {
  const accepted = new Set(acceptedReviewerIds.value)
  const declined = new Set(declinedReviewerIds.value)

  return invitedIds.value
    .filter((id) => !accepted.has(id) && !declined.has(id))
    .map((id) => usersById.value.get(id))
    .filter(Boolean)
})

const acceptedReviewers = computed(() =>
  acceptedReviewerIds.value.map((id) => usersById.value.get(id)).filter(Boolean),
)

const declinedReviewers = computed(() =>
  declinedReviewerIds.value.map((id) => usersById.value.get(id)).filter(Boolean),
)

const availableReviewers = computed(() => {
  const unavailableIds = new Set([
    ...invitedIds.value,
    ...acceptedReviewerIds.value,
    ...declinedReviewerIds.value,
    ...authorIds.value,
    ...editorIds.value,
  ])

  const query = searchQuery.value.trim().toLocaleLowerCase()

  return users.value.filter((user) => {
    if (!user.roles?.includes('reviewer')) return false
    if (unavailableIds.has(String(user.id))) return false

    if (!query) return true

    const searchableText = [user.last_name, user.first_name, user.patronymic, user.user_mail]
      .filter(Boolean)
      .join(' ')
      .toLocaleLowerCase()

    return searchableText.includes(query)
  })
})

const manuscriptReviews = computed(() => {
  const references = new Set(idsFrom(manuscriptData.value.reviews))
  const manuscriptId = String(manuscriptData.value.id)

  return reviews.value.filter((review) => {
    const matchesReference = references.has(String(review.id))
    const matchesManuscript = String(review.manusc_id) === manuscriptId

    return matchesReference || matchesManuscript
  })
})

function isEditorReview(review) {
  return ['for_editor', 'for_editors'].includes(review.rev_purpose)
}

function isAuthorReview(review) {
  return ['for_author', 'for_authors'].includes(review.rev_purpose)
}

const pendingEditorReviews = computed(() =>
  manuscriptReviews.value.filter(
    (review) => isEditorReview(review) && review.rev_state === 'in_work',
  ),
)

const acceptedEditorReviews = computed(() =>
  manuscriptReviews.value.filter(
    (review) => isEditorReview(review) && review.rev_state === 'accepted',
  ),
)

const declinedEditorReviews = computed(() =>
  manuscriptReviews.value.filter(
    (review) => isEditorReview(review) && review.rev_state === 'declined',
  ),
)

const authorReviews = computed(() =>
  manuscriptReviews.value.filter((review) => isAuthorReview(review)),
)

function reviewerForReview(review) {
  return usersById.value.get(String(review.reviewer_id))
}

function reviewerNameForReview(review) {
  return formatUserName(reviewerForReview(review)) || 'Рецензент не найден'
}

function reviewFiles(review) {
  if (Array.isArray(review.rev_files)) return review.rev_files.filter(Boolean)
  return review.rev_files ? [review.rev_files] : []
}

function reviewStateLabel(state) {
  if (state === 'accepted') return 'Принята'
  if (state === 'declined') return 'Отклонена'
  if (state === 'in_work') return 'На проверке'
  return state || 'Не указано'
}

function toggleReviewer(id) {
  const normalizedId = String(id)
  const index = selectedReviewerIds.value.indexOf(normalizedId)

  if (index === -1) {
    selectedReviewerIds.value.push(normalizedId)
  } else {
    selectedReviewerIds.value.splice(index, 1)
  }
}

function today() {
  return new Date().toISOString().slice(0, 10)
}

function addNotification(user, header, content, date = today()) {
  return updateUser(user.id, {
    notifs: [
      ...(Array.isArray(user.notifs) ? user.notifs : []),
      {
        notific_header: header,
        notific_mean: content,
        date,
      },
    ],
  })
}

async function saveManuscript(changes) {
  const updatedManuscript = {
    ...manuscriptData.value,
    ...changes,
  }

  const { data } = await updateManuscript(manuscriptData.value.id, changes)
  manuscriptData.value = data || updatedManuscript
  emit('updated', manuscriptData.value)

  return manuscriptData.value
}

async function inviteReviewer(reviewerId) {
  const id = String(reviewerId)
  const reviewer = usersById.value.get(id)

  if (!reviewer) {
    throw new Error('Не удалось найти выбранного рецензента.')
  }

  const invited = new Set(invitedIds.value)
  invited.add(id)

  const declined = declinedReviewerIds.value.filter((item) => item !== id)
  const accepted = acceptedReviewerIds.value.filter((item) => item !== id)
  const date = today()
  const editorName = formatUserName(currentUser.value) || 'Главный редактор'

  await saveManuscript({
    reviewers_invited: [...invited],
    reviewers_accept: accepted,
    reviewers_declined: declined,
    events: [
      ...(manuscriptData.value.events || []),
      {
        version: manuscriptData.value.manusc_version || 1,
        event: `Рецензент ${formatUserName(reviewer) || reviewer.user_mail} приглашён`,
        user: editorName,
        date,
      },
    ],
  })

  await addNotification(
    reviewer,
    'Вас пригласили к рецензии',
    `Главный редактор пригласил Вас для рецензирования рукописи «${manuscriptData.value.manusc_title}». Пожалуйста, посмотрите раздел «Приглашения» на странице редактора и примите решение.`,
    date,
  )
}

async function inviteSelectedReviewers() {
  if (!isMainEditor.value || selectedReviewerIds.value.length === 0 || isSaving.value) return

  isSaving.value = true
  actionError.value = ''

  try {
    for (const id of [...selectedReviewerIds.value]) {
      await inviteReviewer(id)
    }

    selectedReviewerIds.value = []
    searchQuery.value = ''
  } catch (error) {
    actionError.value =
      error.response?.data?.message || error.message || 'Не удалось пригласить рецензентов.'
  } finally {
    isSaving.value = false
  }
}

async function repeatInvitation(reviewer) {
  if (!isMainEditor.value || isSaving.value) return

  isSaving.value = true
  actionError.value = ''

  try {
    await inviteReviewer(reviewer.id)
  } catch (error) {
    actionError.value =
      error.response?.data?.message || error.message || 'Не удалось повторить приглашение.'
  } finally {
    isSaving.value = false
  }
}

async function cancelInvitation(reviewer) {
  if (!isMainEditor.value || isSaving.value) return

  const reviewerId = String(reviewer.id)
  const date = today()
  const editorName = formatUserName(currentUser.value) || 'Главный редактор'

  isSaving.value = true
  actionError.value = ''

  try {
    await saveManuscript({
      reviewers_invited: invitedIds.value.filter((id) => id !== reviewerId),
      reviewers_accept: acceptedReviewerIds.value.filter((id) => id !== reviewerId),
      events: [
        ...(manuscriptData.value.events || []),
        {
          version: manuscriptData.value.manusc_version || 1,
          event: `Приглашение рецензента ${formatUserName(reviewer) || reviewer.user_mail} отменено`,
          user: editorName,
          date,
        },
      ],
    })

    await addNotification(
      reviewer,
      'Ваше приглашение отменили',
      `Главный редактор отменил Ваше приглашение для рецензирования рукописи «${manuscriptData.value.manusc_title}». Для более точной информации свяжитесь с главным редактором.`,
      date,
    )
  } catch (error) {
    actionError.value =
      error.response?.data?.message || error.message || 'Не удалось отменить приглашение.'
  } finally {
    isSaving.value = false
  }
}

async function setReviewState(review, state) {
  if (!isMainEditor.value || isSaving.value) return

  const reviewer = reviewerForReview(review)
  const date = today()
  const editorName = formatUserName(currentUser.value) || 'Главный редактор'
  const reviewerName = formatUserName(reviewer) || 'Рецензент'

  isSaving.value = true
  actionError.value = ''

  try {
    await updateReview(review.id, { rev_state: state })

    await saveManuscript({
      events: [
        ...(manuscriptData.value.events || []),
        {
          version: manuscriptData.value.manusc_version || 1,
          event: `Рецензия ${reviewerName} ${state === 'accepted' ? 'принята' : 'отклонена'} главным редактором`,
          user: editorName,
          date,
        },
      ],
    })

    if (reviewer) {
      const accepted = state === 'accepted'
      await addNotification(
        reviewer,
        accepted ? 'Ваша рецензия принята' : 'Ваша рецензия отклонена',
        accepted
          ? `Ваша рецензия к рукописи «${manuscriptData.value.manusc_title}» была принята.`
          : `Ваша рецензия к рукописи «${manuscriptData.value.manusc_title}» была отклонена. Для более точной информации свяжитесь с главным редактором или прочитайте поле «Заметка / комментарий».`,
        date,
      )
    }

    reviews.value = reviews.value.map((item) =>
      String(item.id) === String(review.id) ? { ...item, rev_state: state } : item,
    )
  } catch (error) {
    actionError.value =
      error.response?.data?.message || error.message || 'Не удалось изменить состояние рецензии.'
  } finally {
    isSaving.value = false
  }
}

async function loadData() {
  isLoading.value = true
  loadError.value = ''

  try {
    const [{ data: allUsers }, { data: allReviews }] = await Promise.all([getUsers(), getReviews()])

    users.value = allUsers
    reviews.value = allReviews
  } catch (error) {
    loadError.value =
      error.response?.data?.message ||
      error.message ||
      'Не удалось загрузить информацию о рецензентах и рецензиях.'
  } finally {
    isLoading.value = false
  }
}

onMounted(loadData)
</script>

<template>
  <section class="content-block-vertical">
    <span v-if="isLoading" class="basic-text">Загрузка рецензий...</span>

    <span v-else-if="loadError" class="basic-text" role="alert">
      {{ loadError }}
    </span>

    <template v-else>
      <section class="content-block-vertical">
        <span class="text-h2">Приглашённые рецензенты</span>

        <div v-if="invitedReviewers.length" class="content-block-vertical">
          <div
            v-for="reviewer in invitedReviewers"
            :key="reviewer.id"
            class="space-between-form reviewer-row"
          >
            <span class="basic-text">{{ formatUserName(reviewer) || 'Имя не указано' }}</span>
            <a class="basic-text" :href="`mailto:${reviewer.user_mail}`">
              {{ reviewer.user_mail || 'Почта не указана' }}
            </a>
            <button
              v-if="isMainEditor"
              type="button"
              class="general-button"
              :disabled="isSaving"
              @click="cancelInvitation(reviewer)"
            >
              <span class="basic-text-bold">Отменить приглашение</span>
            </button>
          </div>
        </div>

        <span v-else class="basic-text">Новых приглашённых рецензентов нет.</span>
      </section>

      <section class="content-block-vertical">
        <span class="text-h2">Рецензенты, принявшие приглашение</span>

        <div v-if="acceptedReviewers.length" class="content-block-vertical">
          <div
            v-for="reviewer in acceptedReviewers"
            :key="reviewer.id"
            class="space-between-form reviewer-row"
          >
            <span class="basic-text">{{ formatUserName(reviewer) || 'Имя не указано' }}</span>
            <a class="basic-text" :href="`mailto:${reviewer.user_mail}`">
              {{ reviewer.user_mail || 'Почта не указана' }}
            </a>
            <button
              v-if="isMainEditor"
              type="button"
              class="general-button"
              :disabled="isSaving"
              @click="cancelInvitation(reviewer)"
            >
              <span class="basic-text-bold">Отменить приглашение</span>
            </button>
          </div>
        </div>

        <span v-else class="basic-text">Нет рецензентов, принявших приглашение.</span>
      </section>

      <section class="content-block-vertical">
        <span class="text-h2">Рецензенты, отклонившие приглашение</span>

        <div v-if="declinedReviewers.length" class="content-block-vertical">
          <div
            v-for="reviewer in declinedReviewers"
            :key="reviewer.id"
            class="space-between-form reviewer-row"
          >
            <span class="basic-text">{{ formatUserName(reviewer) || 'Имя не указано' }}</span>
            <a class="basic-text" :href="`mailto:${reviewer.user_mail}`">
              {{ reviewer.user_mail || 'Почта не указана' }}
            </a>
            <button
              v-if="isMainEditor"
              type="button"
              class="general-button"
              :disabled="isSaving"
              @click="repeatInvitation(reviewer)"
            >
              <span class="basic-text-bold">Повторить приглашение</span>
            </button>
          </div>
        </div>

        <span v-else class="basic-text">Нет рецензентов, отклонивших приглашение.</span>
      </section>

      <section v-if="isMainEditor" class="content-block-vertical">
        <span class="text-h2">Поиск и приглашение рецензентов</span>

        <input
          v-model="searchQuery"
          class="enter-box"
          type="search"
          placeholder="Поиск рецензентов по ФИО или почте"
          aria-label="Поиск рецензентов по ФИО или почте"
        />

        <div v-if="availableReviewers.length" class="scroll-container">
          <button
            v-for="reviewer in availableReviewers"
            :key="reviewer.id"
            type="button"
            class="interactive-card"
            :aria-pressed="selectedReviewerIds.includes(String(reviewer.id))"
            @click="toggleReviewer(reviewer.id)"
          >
            <span class="basic-text-bold">
              {{ formatUserName(reviewer) || 'Имя не указано' }}
            </span>
            <span class="basic-text">{{ reviewer.user_mail || 'Почта не указана' }}</span>
          </button>
        </div>

        <span v-else class="basic-text">Подходящие рецензенты не найдены.</span>

        <button
          type="button"
          class="general-button"
          :disabled="isSaving || selectedReviewerIds.length === 0"
          @click="inviteSelectedReviewers"
        >
          <span class="basic-text-bold">
            {{ isSaving ? 'Сохранение...' : 'Пригласить выбранных рецензентов' }}
          </span>
        </button>
      </section>

      <section v-if="isMainEditor" class="content-block-vertical">
        <span class="text-h2">Отправленные рецензии</span>

        <div v-if="pendingEditorReviews.length" class="review-list">
          <article
            v-for="review in pendingEditorReviews"
            :key="review.id"
            class="space-between-form reviewer-row"
          >
            <span class="basic-text">{{ reviewerNameForReview(review) }}</span>
            <span class="basic-text">{{
              reviewerForReview(review)?.user_mail || 'Почта не указана'
            }}</span>
            <span class="review-files">
              <a
                v-for="file in reviewFiles(review)"
                :key="file"
                class="hyperlinks"
                :href="toPublicFileUrl(file)"
                :download="fileName(file)"
              >
                {{ fileName(file) }}
              </a>
              <span v-if="!reviewFiles(review).length" class="basic-text">Файлов нет</span>
            </span>
            <span class="basic-text">{{ review.rev_date || 'Дата не указана' }}</span>
            <button
              type="button"
              class="general-button"
              :disabled="isSaving"
              @click="setReviewState(review, 'declined')"
            >
              <span class="basic-text-bold">Отклонить</span>
            </button>
            <button
              type="button"
              class="general-button"
              :disabled="isSaving"
              @click="setReviewState(review, 'accepted')"
            >
              <span class="basic-text-bold">Принять</span>
            </button>
          </article>
        </div>

        <span v-else class="basic-text">Новых рецензий не отправлено.</span>
      </section>

      <section class="content-block-vertical">
        <span class="text-h2">Принятые рецензии</span>

        <div v-if="acceptedEditorReviews.length" class="review-list">
          <article
            v-for="review in acceptedEditorReviews"
            :key="review.id"
            class="space-between-form reviewer-row"
          >
            <span class="basic-text">{{ reviewerNameForReview(review) }}</span>
            <span class="basic-text">{{
              reviewerForReview(review)?.user_mail || 'Почта не указана'
            }}</span>
            <span class="review-files">
              <a
                v-for="file in reviewFiles(review)"
                :key="file"
                class="hyperlinks"
                :href="toPublicFileUrl(file)"
                :download="fileName(file)"
              >
                {{ fileName(file) }}
              </a>
              <span v-if="!reviewFiles(review).length" class="basic-text">Файлов нет</span>
            </span>
            <span class="basic-text">{{ review.rev_date || 'Дата не указана' }}</span>
          </article>
        </div>

        <span v-else class="basic-text">Нет принятых рецензий.</span>
      </section>

      <section v-if="isMainEditor" class="content-block-vertical">
        <span class="text-h2">Отклонённые рецензии</span>

        <div v-if="declinedEditorReviews.length" class="review-list">
          <article
            v-for="review in declinedEditorReviews"
            :key="review.id"
            class="space-between-form reviewer-row"
          >
            <span class="basic-text">{{ reviewerNameForReview(review) }}</span>
            <span class="basic-text">{{
              reviewerForReview(review)?.user_mail || 'Почта не указана'
            }}</span>
            <span class="review-files">
              <a
                v-for="file in reviewFiles(review)"
                :key="file"
                class="hyperlinks"
                :href="toPublicFileUrl(file)"
                :download="fileName(file)"
              >
                {{ fileName(file) }}
              </a>
              <span v-if="!reviewFiles(review).length" class="basic-text">Файлов нет</span>
            </span>
            <span class="basic-text">{{ review.rev_date || 'Дата не указана' }}</span>
          </article>
        </div>

        <span v-else class="basic-text">Нет отклонённых рецензий.</span>
      </section>

      <section v-if="isMainEditor" class="content-block-vertical">
        <span class="text-h2">Рецензии для авторов</span>

        <div v-if="authorReviews.length" class="review-list">
          <article
            v-for="review in authorReviews"
            :key="review.id"
            class="space-between-form reviewer-row"
          >
            <span class="basic-text">{{ reviewerNameForReview(review) }}</span>
            <span class="basic-text">{{
              reviewerForReview(review)?.user_mail || 'Почта не указана'
            }}</span>
            <span class="review-files">
              <a
                v-for="file in reviewFiles(review)"
                :key="file"
                class="hyperlinks"
                :href="toPublicFileUrl(file)"
                :download="fileName(file)"
              >
                {{ fileName(file) }}
              </a>
              <span v-if="!reviewFiles(review).length" class="basic-text">Файлов нет</span>
            </span>
            <span class="basic-text">{{ review.rev_date || 'Дата не указана' }}</span>
            <span class="basic-text">{{ reviewStateLabel(review.rev_state) }}</span>
          </article>
        </div>

        <span v-else class="basic-text">Рецензий для авторов пока нет.</span>
      </section>

      <section v-if="isMainEditor && declinedEditorReviews.length" class="content-block-vertical">
        <span class="text-h2">Отклонённые рецензии</span>
      </section>

      <span v-if="actionError" class="basic-text review-error" role="alert">
        {{ actionError }}
      </span>
    </template>
  </section>
</template>

<style scoped>
.reviewer-row {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
  align-items: center;
  gap: 12px;
}

.review-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.review-files {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.review-error {
  color: var(--red-error);
}
</style>
