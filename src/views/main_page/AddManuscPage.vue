<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import VueFeather from 'vue-feather'

import { createManuscript, getUsers, uploadManuscriptFile } from '@/api/gournalApi'

const router = useRouter()

const sections = [
  { value: 'congrat', label: 'Поздравительный' },
  { value: 'astronomy', label: 'Астрономия' },
  { value: 'dyn_multi_media', label: 'Динамика многофазных сред' },
  { value: 'math', label: 'Математика' },
  { value: 'math_model', label: 'Математическое моделирование' },
  { value: 'mechanic', label: 'Механика' },
  { value: 'it', label: 'Информатика, вычислительная техника и управление' },
  { value: 'physic', label: 'Физика' },
]

const checklistItems = [
  'Статья ранее не публиковалась и не представлена для рассмотрения в другом журнале.',
  'Файл статьи предоставлен в формате LaTeX или, по согласованию с редакцией, Word.',
  'Текст, заголовок, аннотация, ключевые слова, рисунки и литература оформлены по правилам журнала.',
  'Приложен перевод на английский язык заголовка, аннотации и ключевых слов.',
  'Литература на английском языке оформлена по правилам журнала.',
  'Сведения об авторах на русском и английском языках приложены.',
]

const checklist = ref(checklistItems.map(() => false))
const form = reactive({
  title: '',
  annotation: '',
  keywords: '',
  section: '',
  literature: '',
  gratitude: '',
  note: '',
})

const currentUser = ref(null)
const mainEditorId = ref('')
const users = ref([])
const selectedCoauthorIds = ref(new Set())

const manuscriptFiles = ref([])
const coverLetterFiles = ref([])
const coverFile = ref(null)

const isLoading = ref(true)
const isSubmitting = ref(false)
const hasTriedSubmit = ref(false)
const loadError = ref('')
const submitError = ref('')
const errors = reactive({})

const isAuthenticated = computed(() => Boolean(currentUser.value?.id))
const requiredNoteIsInvalid = computed(() => hasTriedSubmit.value && Object.keys(errors).length > 0)

const coauthors = computed(() =>
  users.value.filter((user) => user.id !== currentUser.value?.id && user.id !== mainEditorId.value),
)

function readAuthenticatedUser() {
  try {
    return JSON.parse(localStorage.getItem('authenticatedUser') || 'null')
  } catch {
    return null
  }
}

function fileExtension(file) {
  return file.name.split('.').pop()?.toLowerCase() || ''
}

function addAllowedFiles(event, target, allowedExtensions) {
  const selectedFiles = Array.from(event.target.files || [])
  const validFiles = selectedFiles.filter((file) => allowedExtensions.includes(fileExtension(file)))
  const invalidFiles = selectedFiles.filter(
    (file) => !allowedExtensions.includes(fileExtension(file)),
  )

  if (invalidFiles.length) {
    submitError.value = `Недопустимый формат файла: ${invalidFiles.map((file) => file.name).join(', ')}`
  } else {
    submitError.value = ''
  }

  target.value = [...target.value, ...validFiles]
  event.target.value = ''
}

function removeFile(files, index) {
  files.value.splice(index, 1)
}

function toggleCoauthor(userId) {
  const selected = new Set(selectedCoauthorIds.value)

  if (selected.has(userId)) selected.delete(userId)
  else selected.add(userId)

  selectedCoauthorIds.value = selected
}

function clearError(field) {
  delete errors[field]
}

function validateForm() {
  Object.keys(errors).forEach((key) => delete errors[key])

  if (!checklist.value.every(Boolean)) errors.checklist = true
  if (!form.title.trim()) errors.title = true
  if (!form.annotation.trim()) errors.annotation = true
  if (!form.keywords.trim()) errors.keywords = true
  if (!form.section) errors.section = true
  if (manuscriptFiles.value.length === 0) errors.files = true

  return Object.keys(errors).length === 0
}

function makeManuscriptId(year) {
  const digits = String(Math.floor(Math.random() * 1_000_000)).padStart(6, '0')
  const alphabet = 'abcdefghijklmnopqrstuvwxyz'
  const letters = Array.from(
    { length: 6 },
    () => alphabet[Math.floor(Math.random() * alphabet.length)],
  ).join('')

  return `man-${year}-${digits}-${letters}`
}

function getUploadedFilename(result) {
  const filename = result?.filename

  if (!filename || filename.includes('/') || filename.includes('\\')) {
    throw new Error('Сервер загрузки вернул некорректное имя файла.')
  }

  return filename
}

async function uploadFiles(files, directory) {
  const uploadedPaths = []

  for (const file of files) {
    const result = await uploadManuscriptFile(file, directory)
    uploadedPaths.push(`${directory}${getUploadedFilename(result)}`)
  }

  return uploadedPaths
}

async function submitManuscript() {
  hasTriedSubmit.value = true
  submitError.value = ''

  if (!isAuthenticated.value) {
    await router.push({ name: 'auth-enter' })
    return
  }

  if (!validateForm()) {
    await router.push({ hash: '#first-invalid-field' })
    return
  }

  if (!mainEditorId.value) {
    submitError.value = 'Не найден пользователь с ролью главного редактора.'
    return
  }

  isSubmitting.value = true

  try {
    const manuscriptDirectory = '../public/manuscripts/'
    const coverDirectory = '../public/manuscripts/media/'
    const today = new Date().toISOString().slice(0, 10)
    const year = today.slice(0, 4)

    const uploadedManuscriptFiles = await uploadFiles(manuscriptFiles.value, manuscriptDirectory)
    const uploadedCoverLetters = await uploadFiles(coverLetterFiles.value, manuscriptDirectory)

    let uploadedCover = '../public/manuscripts/media/default_cover.png'

    if (coverFile.value) {
      const [coverPath] = await uploadFiles([coverFile.value], coverDirectory)
      uploadedCover = coverPath
    }

    const authorIds = [currentUser.value.id, ...selectedCoauthorIds.value]

    const manuscript = {
      id: makeManuscriptId(year),
      manusc_state: 'in_work',
      manusc_date_sent: today,
      manusc_date_solution: '',
      manusc_authors_id: authorIds,
      manusc_version: 1,
      manusc_title: form.title.trim(),
      manusc_section: form.section,
      manusc_annotation: form.annotation.trim(),
      manusc_key_words: form.keywords
        .split(';')
        .map((keyword) => keyword.trim())
        .filter(Boolean),
      manusc_files: uploadedManuscriptFiles,
      manusc_cover_letters: uploadedCoverLetters,
      manusc_cover: uploadedCover,
      manusc_literature: form.literature
        .split(/\n\s*\n/)
        .map((reference) => reference.trim())
        .filter(Boolean),
      manusc_gratitude: form.gratitude
        .split(';')
        .map((item) => item.trim())
        .filter(Boolean),
      manusc_note: form.note.trim(),
      reviewers_invited: [],
      reviewers_accept: [],
      reviewers_declined: [],
      editors: [mainEditorId.value],
      events: [
        {
          version: 1,
          event: 'Рукопись подана',
          user: 'admin',
          date: today,
        },
        {
          version: 1,
          event: 'Главный редактор назначен',
          user: 'admin',
          date: today,
        },
      ],
    }

    await createManuscript(manuscript)
    await router.push({ name: 'home', query: { manuscriptSubmitted: 'true' } })
  } catch (error) {
    submitError.value =
      error.response?.data?.message ||
      error.message ||
      'Не удалось отправить рукопись. Проверьте соединение и попробуйте ещё раз.'
  } finally {
    isSubmitting.value = false
  }
}

onMounted(async () => {
  currentUser.value = readAuthenticatedUser()

  if (!currentUser.value?.id) {
    await router.replace({ name: 'auth-enter' })
    return
  }

  try {
    const { data: allUsers } = await getUsers()
    users.value = allUsers

    mainEditorId.value = allUsers.find((user) => user.roles?.includes('main_editor'))?.id || ''
  } catch (error) {
    loadError.value = error.message || 'Не удалось загрузить список пользователей.'
  } finally {
    isLoading.value = false
  }
})
</script>

<template>
  <main class="main-page-content-container">
    <h1 class="text-h2">Отправить рукопись</h1>

    <p class="basic-text" :class="{ 'required-note-invalid': requiredNoteIsInvalid }">
      *—обязательные поля
    </p>

    <p v-if="isLoading" class="basic-text">Загрузка формы...</p>

    <p v-else-if="loadError" class="basic-text" role="alert">
      {{ loadError }}
    </p>

    <form v-else class="content-block-vertical" @submit.prevent="submitManuscript">
      <section id="first-invalid-field" class="content-block-vertical">
        <h2 class="text-h2">Контрольный список подготовки статьи к отправке *</h2>

        <ul class="basic-text checklist-list">
          <li v-for="(item, index) in checklistItems" :key="item">
            <label class="content-block-horizontal checklist-item">
              <input v-model="checklist[index]" type="checkbox" />
              <span>{{ item }}</span>
            </label>
          </li>
        </ul>

        <span v-if="errors.checklist" class="field-error" role="alert">
          Заполните это поле: отметьте все пункты контрольного списка.
        </span>
      </section>

      <section class="content-block-vertical">
        <label for="manuscript-title" class="text-h2">Название рукописи *</label>
        <input
          id="manuscript-title"
          v-model="form.title"
          class="enter-box"
          type="text"
          required
          @input="clearError('title')"
        />
        <span v-if="errors.title" class="field-error" role="alert">Заполните это поле</span>
      </section>

      <section class="content-block-vertical">
        <label for="manuscript-annotation" class="text-h2">Аннотация *</label>
        <textarea
          id="manuscript-annotation"
          v-model="form.annotation"
          class="enter-box wide-input"
          rows="6"
          required
          @input="clearError('annotation')"
        />
        <span v-if="errors.annotation" class="field-error" role="alert">Заполните это поле</span>
      </section>

      <section class="content-block-vertical">
        <label for="manuscript-keywords" class="text-h2">
          Ключевые слова (через точку с запятой) *
        </label>
        <input
          id="manuscript-keywords"
          v-model="form.keywords"
          class="enter-box"
          type="text"
          required
          @input="clearError('keywords')"
        />
        <span v-if="errors.keywords" class="field-error" role="alert">Заполните это поле</span>
      </section>

      <section class="content-block-vertical">
        <label for="manuscript-section" class="text-h2">Направление *</label>
        <select
          id="manuscript-section"
          v-model="form.section"
          class="enter-box"
          required
          @change="clearError('section')"
        >
          <option value="" disabled>Выберите направление</option>
          <option v-for="section in sections" :key="section.value" :value="section.value">
            {{ section.label }}
          </option>
        </select>
        <span v-if="errors.section" class="field-error" role="alert">Заполните это поле</span>
      </section>

      <section class="content-block-vertical">
        <h2 class="text-h2">Добавить соавтора(ов)</h2>

        <div class="scroll-container coauthors-container">
          <button
            v-for="user in coauthors"
            :key="user.id"
            type="button"
            class="interactive-card coauthor-card"
            :class="{ 'coauthor-selected': selectedCoauthorIds.has(user.id) }"
            :aria-pressed="selectedCoauthorIds.has(user.id)"
            @click="toggleCoauthor(user.id)"
          >
            <span class="basic-text-bold">
              {{ [user.first_name, user.last_name, user.patronymic].filter(Boolean).join(' ') }}
            </span>
            <span class="basic-text">{{ user.user_mail }}</span>
          </button>
        </div>
      </section>

      <section class="content-block-vertical">
        <h2 class="text-h2">Файл(ы) рукописи *</h2>

        <div
          v-for="(file, index) in manuscriptFiles"
          :key="`${file.name}-${index}`"
          class="content-block-horizontal file-row"
        >
          <span class="basic-text">{{ file.name }}</span>
          <button
            type="button"
            class="text-button"
            :aria-label="`Удалить ${file.name}`"
            @click="removeFile(manuscriptFiles, index)"
          >
            <VueFeather type="trash-2" />
          </button>
        </div>

        <label class="general-button file-picker">
          <span class="basic-text-bold">Выбрать файлы</span>
          <input
            type="file"
            accept=".dox,.docx,.tex"
            multiple
            @change="addAllowedFiles($event, manuscriptFiles, ['dox', 'docx', 'tex'])"
          />
        </label>

        <span v-if="errors.files" class="field-error" role="alert">Заполните это поле</span>
      </section>

      <section class="content-block-vertical">
        <h2 class="text-h2">Файл(ы) сопроводительного письма</h2>

        <div
          v-for="(file, index) in coverLetterFiles"
          :key="`${file.name}-${index}`"
          class="content-block-horizontal file-row"
        >
          <span class="basic-text">{{ file.name }}</span>
          <button
            type="button"
            class="text-button"
            :aria-label="`Удалить ${file.name}`"
            @click="removeFile(coverLetterFiles, index)"
          >
            <VueFeather type="trash-2" />
          </button>
        </div>

        <label class="general-button file-picker">
          <span class="basic-text-bold">Выбрать файл(ы)</span>
          <input
            type="file"
            accept=".dox,.docx,.tex"
            multiple
            @change="addAllowedFiles($event, coverLetterFiles, ['dox', 'docx', 'tex'])"
          />
        </label>
      </section>

      <section class="content-block-vertical">
        <h2 class="text-h2">Обложка рукописи</h2>

        <div v-if="coverFile" class="content-block-horizontal file-row">
          <span class="basic-text">{{ coverFile.name }}</span>
          <button
            type="button"
            class="text-button"
            :aria-label="`Удалить ${coverFile.name}`"
            @click="coverFile = null"
          >
            <VueFeather type="trash-2" />
          </button>
        </div>

        <label class="general-button file-picker">
          <span class="basic-text-bold">Выбрать файл</span>
          <input
            type="file"
            accept=".png,.jpg"
            @change="
              (event) => {
                const file = event.target.files?.[0]
                if (!file) return
                if (!['png', 'jpg'].includes(fileExtension(file))) {
                  submitError = 'Для обложки разрешены только файлы .png и .jpg'
                } else {
                  coverFile = file
                  submitError = ''
                }
                event.target.value = ''
              }
            "
          />
        </label>
      </section>

      <section class="content-block-vertical">
        <label for="manuscript-literature" class="text-h2">Литература</label>
        <p class="basic-text">
          Введите отформатированный список ссылок на работы, использованные при подготовке данного
          материала. Пожалуйста, отделяйте ссылки одну от другой с помощью пустой строки (кнопка
          Enter).
        </p>
        <textarea
          id="manuscript-literature"
          v-model="form.literature"
          class="enter-box wide-input"
          rows="6"
        />
      </section>

      <section class="content-block-vertical">
        <label for="manuscript-gratitude" class="text-h2">Благодарности и поддержка</label>
        <p class="basic-text">
          Укажите агентства (лицо, организацию или службу), которые внесли свой вклад в содержание,
          обеспечили финансирование или поддержку работы. Разделяйте их точками с запятой.
        </p>
        <input id="manuscript-gratitude" v-model="form.gratitude" class="enter-box" type="text" />
      </section>

      <section class="content-block-vertical">
        <label for="manuscript-note" class="text-h2">Заметка / комментарий для редактора</label>
        <input id="manuscript-note" v-model="form.note" class="enter-box" type="text" />
      </section>

      <p v-if="submitError" class="field-error" role="alert">{{ submitError }}</p>

      <button type="submit" class="bright-button" :disabled="isSubmitting">
        <span class="basic-text-bold">
          {{ isSubmitting ? 'Отправка...' : 'Отправить рукопись' }}
        </span>
      </button>
    </form>
  </main>
</template>

<style scoped>
.checklist-list {
  padding-left: 24px;
}

.checklist-item {
  align-items: flex-start;
}

.wide-input {
  width: 100%;
  min-height: 140px;
  box-sizing: border-box;
  resize: vertical;
}

.coauthors-container {
  display: flex;
  gap: 12px;
  overflow-x: auto;
  max-width: 100%;
}

.coauthor-card {
  display: flex;
  flex: 0 0 240px;
  flex-direction: column;
  align-items: flex-start;
  gap: 8px;
  cursor: pointer;
}

.coauthor-selected {
  outline: 2px solid var(--purple-main);
}

.file-row {
  align-items: center;
  justify-content: space-between;
}

.file-picker {
  position: relative;
  width: fit-content;
  overflow: hidden;
  cursor: pointer;
}

.file-picker input {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  opacity: 0;
  cursor: pointer;
}

.field-error {
  color: var(--red-editor);
}

.required-note-invalid {
  color: var(--red-editor);
}
</style>
