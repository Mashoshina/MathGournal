<script setup>
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'

import { getRealeses, getUsers, getVolumes, updateManuscript } from '@/api/gournalApi'
import {
  fileName,
  formatUserName,
  sectionNames,
  toPublicFileUrl,
} from '@/utils/manuscriptPresentation'
import { authState } from '@/stores/auth'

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
const router = useRouter()

const users = ref([])
const volumes = ref([])
const releases = ref([])
const error = ref('')
const isSaving = ref(false)

const idsFrom = (value) =>
  Array.isArray(value)
    ? value
        .map((item) => (item && typeof item === 'object' ? item.id : item))
        .filter(Boolean)
        .map(String)
    : []

const authors = computed(() =>
  users.value.filter((user) =>
    idsFrom(props.manuscript.manusc_authors_id).includes(String(user.id)),
  ),
)

const editors = computed(() =>
  users.value.filter((user) => idsFrom(props.manuscript.editors).includes(String(user.id))),
)

const publicationVolume = computed(() =>
  volumes.value.find((volume) => idsFrom(volume.manuscs_id).includes(String(props.manuscript.id))),
)

const publicationRelease = computed(() =>
  releases.value.find((release) => String(release.id) === String(publicationVolume.value?.rel_id)),
)

const sectionName = computed(
  () =>
    sectionNames[props.manuscript.manusc_section] || props.manuscript.manusc_section || 'Не указан',
)

function normalizeFiles(value) {
  if (!Array.isArray(value)) return value ? [value] : []
  return value.filter(Boolean)
}

async function loadData() {
  try {
    const [{ data: allUsers }, { data: allVolumes }, { data: allReleases }] = await Promise.all([
      getUsers(),
      getVolumes(),
      getRealeses(),
    ])

    users.value = allUsers
    volumes.value = allVolumes
    releases.value = allReleases
  } catch (loadError) {
    error.value =
      loadError.response?.data?.message ||
      loadError.message ||
      'Не удалось загрузить сведения о рукописи.'
  }
}

function today() {
  return new Date().toISOString().slice(0, 10)
}

async function declineReview() {
  if (!window.confirm('Отказаться от рецензирования этой рукописи?')) return
  if (isSaving.value) return

  isSaving.value = true
  error.value = ''

  try {
    const reviewerId = String(props.currentUserId)
    const invited = idsFrom(props.manuscript.reviewers_invited).filter((id) => id !== reviewerId)
    const accepted = idsFrom(props.manuscript.reviewers_accept).filter((id) => id !== reviewerId)
    const declined = [...new Set([...idsFrom(props.manuscript.reviewers_declined), reviewerId])]

    const currentUser = users.value.find((user) => String(user.id) === reviewerId)

    const changes = {
      reviewers_invited: invited,
      reviewers_accept: accepted,
      reviewers_declined: declined,
      events: [
        ...(props.manuscript.events || []),
        {
          version: props.manuscript.manusc_version || 1,
          event: 'Рецензент отказался от дальнейшего рецензирования',
          user: formatUserName(currentUser) || authState.user?.username || reviewerId,
          date: today(),
        },
      ],
    }

    await updateManuscript(props.manuscript.id, changes)
    emit('updated', { ...props.manuscript, ...changes })

    if (window.history.length > 1) {
      router.back()
    } else {
      router.push({ name: 'reviewer-tasks' })
    }
  } catch (saveError) {
    error.value =
      saveError.response?.data?.message ||
      saveError.message ||
      'Не удалось отказаться от рецензирования.'
  } finally {
    isSaving.value = false
  }
}

onMounted(loadData)
</script>

<template>
  <section class="content-block-vertical">
    <span class="text-h2">{{ manuscript.manusc_title }}</span>
    <span class="text-h2">{{ sectionName }}</span>

    <div v-if="manuscript.manusc_state === 'in_work'" class="content-block-horizontal">
      <span>
        <strong class="basic-text-bold">Версия:</strong>
        <span class="basic-text">{{ manuscript.manusc_version }}</span>
      </span>
      <span>
        <strong class="basic-text-bold">Рукопись отправлена:</strong>
        <span class="basic-text">{{ manuscript.manusc_date_sent }}</span>
      </span>
    </div>

    <template v-else-if="manuscript.manusc_state === 'publish'">
      <span>
        <strong class="basic-text-bold">Дата публикации:</strong>
        <span class="basic-text">{{ manuscript.manusc_date_solution }}</span>
      </span>
      <span>
        <strong class="basic-text-bold">Том №</strong>
        <span class="basic-text">{{ publicationRelease?.rel_num || 'Не указан' }}</span>
        |
        <strong class="basic-text-bold">Выпуск №</strong>
        <span class="basic-text">{{ publicationVolume?.vol_num || 'Не указан' }}</span>
      </span>
    </template>

    <span v-else-if="manuscript.manusc_state === 'declined'">
      <strong class="basic-text-bold">Дата отклонения:</strong>
      <span class="basic-text">{{ manuscript.manusc_date_solution }}</span>
    </span>

    <section class="content-block-vertical">
      <span class="text-h2">Аннотация</span>
      <span class="basic-text">{{ manuscript.manusc_annotation || 'Нет аннотации' }}</span>
    </section>

    <section class="content-block-vertical">
      <span class="text-h2">Ключевые слова</span>
      <ul v-if="manuscript.manusc_key_words?.length" class="basic-text" style="margin: 0px">
        <li v-for="keyword in manuscript.manusc_key_words" :key="keyword">
          {{ keyword }}
        </li>
      </ul>
      <p v-else class="basic-text">Нет ключевых слов</p>
    </section>

    <section class="content-block-vertical">
      <span class="text-h2">Автор(ы)</span>
      <ul v-if="authors.length" class="basic-text" style="margin: 0px">
        <li v-for="author in authors" :key="author.id">
          {{ formatUserName(author) }}
          <span v-if="author.user_mail">({{ author.user_mail }})</span>
        </li>
      </ul>
      <p v-else class="basic-text">Авторы не найдены</p>
    </section>

    <section class="content-block-vertical">
      <span class="text-h2">Файл(ы) рукописи</span>
      <ul
        v-if="normalizeFiles(manuscript.manusc_files).length"
        class="hyperlinks"
        style="margin: 0px"
      >
        <li v-for="file in normalizeFiles(manuscript.manusc_files)" :key="file">
          <a :href="toPublicFileUrl(file)" :download="fileName(file)" class="hyperlinks">
            {{ fileName(file) }}
          </a>
        </li>
      </ul>
      <span v-else class="basic-text">Нет файлов рукописи</span>
    </section>

    <section class="content-block-vertical">
      <span class="text-h2">Файл(ы) сопроводительного письма</span>
      <ul
        v-if="normalizeFiles(manuscript.manusc_cover_letters).length"
        class="hyperlinks"
        style="margin: 0px"
      >
        <li v-for="file in normalizeFiles(manuscript.manusc_cover_letters)" :key="file">
          <a :href="toPublicFileUrl(file)" :download="fileName(file)" class="hyperlinks">
            {{ fileName(file) }}
          </a>
        </li>
      </ul>
      <span v-else class="basic-text">Нет сопроводительного письма</span>
    </section>

    <section class="content-block-vertical">
      <span class="text-h2">Обложка</span>
      <a
        v-if="manuscript.manusc_cover"
        :href="toPublicFileUrl(manuscript.manusc_cover)"
        :download="fileName(manuscript.manusc_cover)"
        class="hyperlinks"
      >
        {{ fileName(manuscript.manusc_cover) }}
      </a>
      <span v-else class="basic-text">Обложка не загружена</span>
    </section>

    <section class="content-block-vertical">
      <span class="text-h2">Редактор(ы)</span>
      <ul v-if="editors.length" class="basic-text" style="margin: 0px">
        <li v-for="editor in editors" :key="editor.id">
          {{ formatUserName(editor) }}
          <span v-if="editor.user_mail">({{ editor.user_mail }})</span>
        </li>
      </ul>
      <span v-else class="basic-text">Редакторы не назначены</span>
    </section>

    <section class="content-block-vertical">
      <span class="text-h2">Литературные ссылки</span>
      <ul v-if="manuscript.manusc_literature?.length" class="basic-text" style="margin: 0px">
        <li v-for="(item, index) in manuscript.manusc_literature" :key="index">
          {{ item }}
        </li>
      </ul>
      <span v-else class="basic-text">Нет литературных ссылок</span>
    </section>

    <section class="content-block-vertical">
      <span class="text-h2">Благодарности и поддержка</span>
      <ul v-if="manuscript.manusc_gratitude?.length" class="basic-text" style="margin: 0px">
        <li v-for="(item, index) in manuscript.manusc_gratitude" :key="index">
          {{ item }}
        </li>
      </ul>
      <span v-else class="basic-text">Благодарности не указаны</span>
    </section>

    <section class="content-block-vertical">
      <h2 class="text-h2">Заметка / комментарии</h2>
      <p class="basic-text">{{ manuscript.manusc_note || 'Нет заметок' }}</p>
    </section>

    <button
      v-if="manuscript.manusc_state === 'in_work'"
      type="button"
      class="general-button"
      :disabled="isSaving"
      @click="declineReview"
    >
      <span class="basic-text-bold">
        {{ isSaving ? 'Сохранение...' : 'Отказаться от рецензирования' }}
      </span>
    </button>

    <span v-if="error" class="basic-text" role="alert">{{ error }}</span>
  </section>
</template>
