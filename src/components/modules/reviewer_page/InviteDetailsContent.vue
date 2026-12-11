<script setup>
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'

import { getUsers, updateManuscript } from '@/api/gournalApi'
import {
  fileName,
  formatUserName,
  sectionNames,
  toPublicFileUrl,
} from '@/utils/manuscriptPresentation'

const props = defineProps({
  manuscript: {
    type: Object,
    required: true,
  },
  currentUserId: {
    type: String,
    required: true,
  },
  mode: {
    type: String,
    required: true,
  },
})

const emit = defineEmits(['updated'])
const router = useRouter()

const users = ref([])
const error = ref('')
const isSaving = ref(false)

const idsFrom = (value) =>
  Array.isArray(value)
    ? value
        .map((item) => (item && typeof item === 'object' ? item.id : item))
        .filter(Boolean)
        .map(String)
    : []

const isDeclined = computed(() =>
  idsFrom(props.manuscript.reviewers_declined).includes(String(props.currentUserId)),
)

const authors = computed(() =>
  users.value.filter((user) =>
    idsFrom(props.manuscript.manusc_authors_id).includes(String(user.id)),
  ),
)

const editors = computed(() =>
  users.value.filter((user) => idsFrom(props.manuscript.editors).includes(String(user.id))),
)

const sectionName = computed(
  () =>
    sectionNames[props.manuscript.manusc_section] || props.manuscript.manusc_section || 'Не указан',
)

function normalizeFiles(value) {
  if (!Array.isArray(value)) return value ? [value] : []
  return value.filter(Boolean)
}

function today() {
  return new Date().toISOString().slice(0, 10)
}

async function loadUsers() {
  try {
    const { data } = await getUsers()
    users.value = data
  } catch (loadError) {
    error.value = loadError.message || 'Не удалось загрузить пользователей.'
  }
}

async function acceptInvitation() {
  if (isSaving.value) return
  isSaving.value = true
  error.value = ''

  try {
    const reviewerId = String(props.currentUserId)
    const reviewer = users.value.find((user) => String(user.id) === reviewerId)

    const invited = idsFrom(props.manuscript.reviewers_invited).filter((id) => id !== reviewerId)
    const accepted = [...new Set([...idsFrom(props.manuscript.reviewers_accept), reviewerId])]
    const declined = idsFrom(props.manuscript.reviewers_declined).filter((id) => id !== reviewerId)

    const date = today()
    const changes = {
      reviewers_invited: invited,
      reviewers_accept: accepted,
      reviewers_declined: declined,
      events: [
        ...(props.manuscript.events || []),
        {
          version: props.manuscript.manusc_version || 1,
          event: 'Рецензент принял приглашение',
          user: formatUserName(reviewer) || reviewerId,
          date,
        },
      ],
    }

    await updateManuscript(props.manuscript.id, changes)
    emit('updated', { ...props.manuscript, ...changes })

    router.push({
      name: 'reviewer-task',
      params: { manuscriptTitle: props.manuscript.manusc_title },
    })
  } catch (saveError) {
    error.value =
      saveError.response?.data?.message || saveError.message || 'Не удалось принять приглашение.'
  } finally {
    isSaving.value = false
  }
}

async function declineInvitation() {
  if (!window.confirm('Отклонить приглашение к рецензированию?')) return
  if (isSaving.value) return

  isSaving.value = true
  error.value = ''

  try {
    const reviewerId = String(props.currentUserId)
    const reviewer = users.value.find((user) => String(user.id) === reviewerId)

    const invited = idsFrom(props.manuscript.reviewers_invited).filter((id) => id !== reviewerId)
    const declined = [...new Set([...idsFrom(props.manuscript.reviewers_declined), reviewerId])]

    const date = today()
    const changes = {
      reviewers_invited: invited,
      reviewers_declined: declined,
      events: [
        ...(props.manuscript.events || []),
        {
          version: props.manuscript.manusc_version || 1,
          event: 'Рецензент отклонил приглашение',
          user: formatUserName(reviewer) || reviewerId,
          date,
        },
      ],
    }

    await updateManuscript(props.manuscript.id, changes)
    emit('updated', { ...props.manuscript, ...changes })
    router.push({ name: 'reviewer-invites' })
  } catch (saveError) {
    error.value =
      saveError.response?.data?.message || saveError.message || 'Не удалось отклонить приглашение.'
  } finally {
    isSaving.value = false
  }
}

onMounted(loadUsers)
</script>

<template>
  <section class="content-block-vertical">
    <h2 class="text-h2">{{ manuscript.manusc_title }}</h2>
    <h2 class="text-h2">{{ sectionName }}</h2>

    <span>
      <strong class="basic-text-bold">Рукопись отправлена:</strong>
      <span class="basic-text">{{ manuscript.manusc_date_sent }}</span>
    </span>

    <section class="content-block-vertical">
      <h2 class="text-h2">Аннотация</h2>
      <p class="basic-text">{{ manuscript.manusc_annotation }}</p>
    </section>

    <section class="content-block-vertical">
      <h2 class="text-h2">Автор(ы)</h2>
      <ul v-if="authors.length" class="basic-text">
        <li v-for="author in authors" :key="author.id">
          {{ formatUserName(author) }}
          <span v-if="author.user_mail">({{ author.user_mail }})</span>
        </li>
      </ul>
    </section>

    <section class="content-block-vertical">
      <h2 class="text-h2">Файл(ы) рукописи</h2>
      <ul v-if="normalizeFiles(manuscript.manusc_files).length" class="hyperlinks">
        <li v-for="file in normalizeFiles(manuscript.manusc_files)" :key="file">
          <a :href="toPublicFileUrl(file)" :download="fileName(file)" class="hyperlinks">
            {{ fileName(file) }}
          </a>
        </li>
      </ul>
    </section>

    <section class="content-block-vertical">
      <h2 class="text-h2">Файл(ы) сопроводительного письма</h2>
      <ul v-if="normalizeFiles(manuscript.manusc_cover_letters).length" class="hyperlinks">
        <li v-for="file in normalizeFiles(manuscript.manusc_cover_letters)" :key="file">
          <a :href="toPublicFileUrl(file)" :download="fileName(file)" class="hyperlinks">
            {{ fileName(file) }}
          </a>
        </li>
      </ul>
      <p v-else class="basic-text">Нет сопроводительного письма</p>
    </section>

    <section class="content-block-vertical">
      <h2 class="text-h2">Обложка</h2>
      <a
        v-if="manuscript.manusc_cover"
        :href="toPublicFileUrl(manuscript.manusc_cover)"
        :download="fileName(manuscript.manusc_cover)"
        class="hyperlinks"
      >
        {{ fileName(manuscript.manusc_cover) }}
      </a>
    </section>

    <section class="content-block-vertical">
      <h2 class="text-h2">Редактор(ы)</h2>
      <ul v-if="editors.length" class="basic-text">
        <li v-for="editor in editors" :key="editor.id">
          {{ formatUserName(editor) }}
          <span v-if="editor.user_mail">({{ editor.user_mail }})</span>
        </li>
      </ul>
    </section>

    <p v-if="isDeclined" class="basic-text-bold">Приглашение отклонено</p>

    <div v-else class="content-block-horizontal">
      <button type="button" class="general-button" :disabled="isSaving" @click="acceptInvitation">
        <span class="basic-text-bold">Принять приглашение</span>
      </button>

      <button type="button" class="general-button" :disabled="isSaving" @click="declineInvitation">
        <span class="basic-text-bold">Отклонить приглашение</span>
      </button>
    </div>

    <p v-if="error" class="basic-text" role="alert">{{ error }}</p>
  </section>
</template>
