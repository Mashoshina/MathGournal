<script setup>
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import VueFeather from 'vue-feather'
import {
  getManuscriptById,
  getManuscripts,
  getRealeses,
  getUsers,
  getVolumes,
  updateUser,
} from '@/api/gournalApi'

// Рядом с остальными состояниями компонента:
const publicationVolume = ref(null)
const publicationRelease = ref(null)

const props = defineProps({
  // Можно передать объект рукописи напрямую, если страница используется как дочерний компонент.
  manuscript: {
    type: Object,
    default: null,
  },
  isAuthenticated: {
    type: Boolean,
    default: false,
  },
  currentUserId: {
    type: String,
    default: '',
  },
})

const route = useRoute()
const router = useRouter()

const manuscript = ref(props.manuscript)
const authors = ref([])
const currentUser = ref(null)
const activeFile = ref('')
const isLoading = ref(false)
const loadError = ref('')
const actionError = ref('')

const sectionNames = {
  congrat: 'Поздравительный',
  astronomy: 'Астрономия',
  dyn_multi_media: 'Динамика многофазных сред',
  math: 'Математика',
  math_model: 'Математическое моделирование',
  mechanic: 'Механика',
  it: 'Информатика, вычислительная техника и управление',
  physic: 'Физика',
}

const manuscriptFiles = computed(() =>
  (manuscript.value?.manusc_files ?? []).map((path) => ({
    path,
    url: toPublicUrl(path),
    name: getFileName(path),
  })),
)

const coverLetterFiles = computed(() =>
  (manuscript.value?.manusc_cover_letters ?? []).map((path) => ({
    path,
    url: toPublicUrl(path),
    name: getFileName(path),
  })),
)

const isSaved = computed(
  () => props.isAuthenticated && currentUser.value?.saved_manuscs?.includes(manuscript.value?.id),
)

const publicationDate = computed(
  () =>
    manuscript.value?.manusc_date_solution ||
    manuscript.value?.manusc_date_solution ||
    'Не указана',
)

function toPublicUrl(path) {
  if (!path) return ''

  // Пути в JSON могут иметь префикс ../public/ или files/.
  const publicPath = path
    .replace(/^(\.\.\/)*public\//, '')
    .replace(/^\.\/+/, '')
    .replace(/^\/+/, '')

  return `/${encodeURI(publicPath)}`
}

function getFileName(path) {
  return path?.split('/').pop() || path
}

function decodeTitle(value) {
  if (!value) return ''

  try {
    return decodeURIComponent(value)
  } catch {
    return value
  }
}

async function loadPageData() {
  isLoading.value = true
  loadError.value = ''
  actionError.value = ''
  publicationVolume.value = null
  publicationRelease.value = null

  try {
    if (props.manuscript) {
      manuscript.value = props.manuscript
    } else if (route.query.id) {
      const { data } = await getManuscriptById(String(route.query.id))
      manuscript.value = data
    } else {
      // Fallback для открытия URL с названием статьи без ?id=...
      const { data: manuscripts } = await getManuscripts()
      const title = decodeTitle(String(route.params.manuscriptTitle || ''))

      manuscript.value = manuscripts.find((item) => item.manusc_title === title) || null
    }

    if (!manuscript.value) {
      throw new Error('Рукопись не найдена')
    }

    const { data: users } = await getUsers()
    const authorIds = manuscript.value.manusc_authors_id ?? []

    authors.value = users.filter((user) => authorIds.includes(user.id))
    currentUser.value = props.currentUserId
      ? users.find((user) => user.id === props.currentUserId) || null
      : null

    const availableFiles = [
      ...(manuscript.value.manusc_files ?? []),
      ...(manuscript.value.manusc_cover_letters ?? []),
    ]

    // Сначала выбираем PDF, если он есть; иначе — первый доступный файл.
    const firstPdf = availableFiles.find((file) => file.toLowerCase().endsWith('.pdf'))
    activeFile.value = toPublicUrl(firstPdf || availableFiles[0] || '')
  } catch (error) {
    manuscript.value = null
    authors.value = []
    currentUser.value = null
    activeFile.value = ''
    loadError.value = error.message || 'Не удалось загрузить информацию о рукописи.'
  } finally {
    isLoading.value = false
  }

  const [{ data: users }, { data: volumes }, { data: releases }] = await Promise.all([
    getUsers(),
    getVolumes(),
    getRealeses(),
  ])

  const manuscriptId = String(manuscript.value.id)

  publicationVolume.value =
    volumes.find((volume) => volume.manuscs_id?.some((id) => String(id) === manuscriptId)) || null

  publicationRelease.value = publicationVolume.value
    ? releases.find((release) => String(release.id) === String(publicationVolume.value.rel_id)) ||
      null
    : null

  const authorIds = manuscript.value.manusc_authors_id ?? []
  authors.value = users.filter((user) => authorIds.some((id) => String(id) === String(user.id)))
  currentUser.value = props.currentUserId
    ? users.find((user) => String(user.id) === String(props.currentUserId)) || null
    : null
}

function selectFile(path) {
  // Меняем только активный документ в iframe, не добавляя запись в историю router.
  activeFile.value = toPublicUrl(path)
}

async function toggleSaved() {
  if (!props.isAuthenticated || !currentUser.value || !manuscript.value) return

  actionError.value = ''

  const savedManuscripts = currentUser.value.saved_manuscs ?? []
  const isCurrentlySaved = savedManuscripts.includes(manuscript.value.id)

  const updatedUser = {
    ...currentUser.value,
    saved_manuscs: isCurrentlySaved
      ? savedManuscripts.filter((id) => id !== manuscript.value.id)
      : [...savedManuscripts, manuscript.value.id],
  }

  try {
    const { data } = await updateUser(currentUser.value.id, {
      saved_manuscs: updatedUser.saved_manuscs,
    })
    currentUser.value = data
  } catch {
    actionError.value = 'Не удалось изменить список сохранённых рукописей.'
  }
}

function goBack() {
  if (window.history.length > 1) {
    router.back()
  } else {
    router.push({ name: 'home' })
  }
}

watch(
  () => [route.params.manuscriptTitle, route.query.id, props.manuscript, props.currentUserId],
  loadPageData,
  { immediate: true },
)
</script>

<template>
  <main class="main-page-content-container">
    <button type="button" class="text-button back-button" @click="goBack">
      <VueFeather type="arrow-left" size="18" aria-hidden="true" />
      <span class="basic-text-bold">Назад</span>
    </button>

    <span v-if="isLoading" class="basic-text">Загрузка рукописи...</span>

    <span v-else-if="loadError" class="basic-text" role="alert">
      {{ loadError }}
    </span>

    <template v-else-if="manuscript">
      <section class="content-block-vertical">
        <span class="text-h2">{{ manuscript.manusc_title }}</span>
        <div v-if="publicationVolume && publicationRelease">
          <span class="basic-text">
            <strong>Том</strong> {{ publicationRelease.rel_num }} | <strong>Выпуск</strong>
            {{ publicationVolume.vol_num }}
          </span>
        </div>
        <div>
          <span class="basic-text-bold">Раздел: </span>
          <span class="basic-text">
            {{
              sectionNames[manuscript.manusc_section] || manuscript.manusc_section || 'Не указан'
            }}
          </span>
        </div>

        <div>
          <span class="basic-text-bold">Дата публикации: </span>
          <span class="basic-text">{{ publicationDate }}</span>
        </div>
      </section>

      <section class="content-block-vertical">
        <span class="text-h2">Аннотация</span>
        <span class="basic-text">
          {{ manuscript.manusc_annotation || 'Нет аннотации' }}
        </span>

        <span class="basic-text-bold">Ключевые слова</span>
        <ul v-if="manuscript.manusc_key_words?.length" class="basic-text" style="margin: 0px">
          <li v-for="keyword in manuscript.manusc_key_words" :key="keyword">
            {{ keyword }}
          </li>
        </ul>
        <span v-else class="basic-text">Нет ключевых слов</span>
      </section>

      <section class="content-block-vertical">
        <span class="text-h2">Авторы</span>
        <ul v-if="authors.length" class="basic-text" style="margin: 0px">
          <li v-for="author in authors" :key="author.id">
            {{ [author.last_name, author.first_name, author.patronymic].filter(Boolean).join(' ') }}
          </li>
        </ul>
        <span v-else class="basic-text">Авторы не указаны</span>
      </section>

      <section class="content-block-vertical">
        <span class="text-h2">Файлы рукописи</span>
        <ul v-if="manuscriptFiles.length" class="basic-text" style="margin: 0px">
          <li v-for="file in manuscriptFiles" :key="file.path">
            <button type="button" class="hyperlinks file-link" @click="selectFile(file.path)">
              {{ file.name }}
            </button>
          </li>
        </ul>
        <span v-else class="basic-text">Файлы рукописи не указаны</span>
      </section>

      <section class="content-block-vertical">
        <span class="text-h2">Файлы сопроводительного письма</span>
        <ul v-if="coverLetterFiles.length" class="basic-text" style="margin: 0px">
          <li v-for="file in coverLetterFiles" :key="file.path">
            <button type="button" class="hyperlinks file-link" @click="selectFile(file.path)">
              {{ file.name }}
            </button>
          </li>
        </ul>
        <span v-else class="basic-text">Нет сопроводительного письма</span>
      </section>

      <section class="content-block-vertical">
        <span class="text-h2">Литературные ссылки</span>
        <ul v-if="manuscript.manusc_literature?.length" class="basic-text" style="margin: 0px">
          <li v-for="(reference, index) in manuscript.manusc_literature" :key="index">
            <a
              v-if="/^https?:\/\//i.test(reference)"
              :href="reference"
              target="_blank"
              rel="noopener noreferrer"
              class="hyperlinks"
            >
              {{ reference }}
            </a>
            <span v-else>{{ reference }}</span>
          </li>
        </ul>
        <span v-else class="basic-text">Нет литературных ссылок</span>
      </section>

      <section class="content-block-vertical">
        <span class="text-h2">Благодарности</span>
        <ul v-if="manuscript.manusc_gratitude?.length" class="basic-text" style="margin: 0px">
          <li v-for="(gratitude, index) in manuscript.manusc_gratitude" :key="index">
            {{ gratitude }}
          </li>
        </ul>
        <span v-else class="basic-text">Нет благодарностей</span>
      </section>

      <div v-if="isAuthenticated" class="content-block-horizontal">
        <button
          v-if="currentUser"
          type="button"
          class="text-button"
          :aria-label="isSaved ? 'Убрать из сохранений' : 'Сохранить рукопись'"
          @click="toggleSaved"
        >
          <span class="basic-text-bold">
            {{ isSaved ? 'Убрать из сохранений' : 'Сохранить рукопись' }}
          </span>
          <VueFeather :type="isSaved ? 'trash-2' : 'bookmark'" size="18" aria-hidden="true" />
        </button>

        <p v-else class="basic-text" role="alert">
          Не удалось определить пользователя для сохранения рукописи.
        </p>
      </div>

      <p v-if="actionError" class="basic-text" role="alert">{{ actionError }}</p>

      <section class="pdf-viewer content-block-vertical" aria-label="Просмотр файла">
        <span class="text-h2">Просмотр документа</span>

        <iframe
          v-if="activeFile"
          :key="activeFile"
          :src="activeFile"
          title="Просмотр файла рукописи"
          class="pdf-frame"
        />
        <span v-else class="basic-text">Выберите файл для просмотра.</span>
      </section>
    </template>
  </main>
</template>

<style scoped>
.breadcrumbs {
  align-items: center;
}

.back-button {
  align-self: flex-start;
}

.file-link {
  padding: 0;
  border: 0;
  background: transparent;
}

.pdf-frame {
  display: block;
  width: 100%;
  height: min(80vh, 900px);
  border: 0;
}
</style>
