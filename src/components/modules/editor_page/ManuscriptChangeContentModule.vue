<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import VueFeather from 'vue-feather'

import { getUsers, updateManuscript, uploadManuscriptFile } from '@/api/gournalApi'
import { fileName, formatUserName, toPublicFileUrl } from '@/utils/manuscriptPresentation'

const props = defineProps({
  manuscript: { type: Object, required: true },
  currentUserId: { type: String, required: true },
})

const emit = defineEmits(['saved', 'cancel'])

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

const manuscriptDirectory = '../public/manuscripts/'
const coverDirectory = '../public/manuscripts/media/'
const defaultCover = `${coverDirectory}default_cover.png`

const users = ref([])
const authorSearch = ref('')
const editorSearch = ref('')
const authors = ref([...(props.manuscript.manusc_authors_id || [])])
const editors = ref([...(props.manuscript.editors || [])])
const manuscriptFiles = ref([...(props.manuscript.manusc_files || [])])
const coverLetters = ref([...(props.manuscript.manusc_cover_letters || [])])
const cover = ref(props.manuscript.manusc_cover || defaultCover)
const newManuscriptFiles = ref([])
const newCoverLetters = ref([])
const newCover = ref(null)
const triedSubmit = ref(false)
const isSaving = ref(false)
const error = ref('')
const fileError = ref('')

const currentUser = computed(() =>
  users.value.find((user) => String(user.id) === String(props.currentUserId)),
)
const isMainEditor = computed(() => currentUser.value?.roles?.includes('main_editor'))

const form = reactive({
  title: props.manuscript.manusc_title || '',
  section: props.manuscript.manusc_section || '',
  annotation: props.manuscript.manusc_annotation || '',
  keywords: (props.manuscript.manusc_key_words || []).join('; '),
  literature: (props.manuscript.manusc_literature || []).join('\n\n'),
  gratitude: (props.manuscript.manusc_gratitude || []).join('; '),
  note: props.manuscript.manusc_note || '',
})

const selectedAuthorUsers = computed(() =>
  users.value.filter((user) => authors.value.some((id) => String(id) === String(user.id))),
)
const selectedEditorUsers = computed(() =>
  users.value.filter((user) => editors.value.some((id) => String(id) === String(user.id))),
)

const reviewerIds = computed(
  () =>
    new Set(
      [
        ...(props.manuscript.reviewers_invited || []),
        ...(props.manuscript.reviewers_accept || []),
        ...(props.manuscript.reviewers_declined || []),
      ].map(String),
    ),
)

const authorCandidates = computed(() => {
  const query = authorSearch.value.trim().toLocaleLowerCase()
  const excluded = new Set([...editors.value.map(String), ...reviewerIds.value, 'admin'])

  return users.value.filter((user) => {
    if (excluded.has(String(user.id))) return false
    if (!query) return true
    return `${user.first_name || ''} ${user.last_name || ''} ${user.patronymic || ''} ${user.user_mail || ''}`
      .toLocaleLowerCase()
      .includes(query)
  })
})

const editorCandidates = computed(() => {
  const query = editorSearch.value.trim().toLocaleLowerCase()
  const excluded = new Set([...authors.value.map(String), ...reviewerIds.value, 'admin'])

  return users.value.filter((user) => {
    if (!user.roles?.includes('editor') || excluded.has(String(user.id))) return false
    if (!query) return true
    return `${user.first_name || ''} ${user.last_name || ''} ${user.patronymic || ''} ${user.user_mail || ''}`
      .toLocaleLowerCase()
      .includes(query)
  })
})

const validationErrors = computed(() => ({
  title: !form.title.trim(),
  annotation: !form.annotation.trim(),
  keywords: !form.keywords.trim(),
  section: !form.section,
  files: manuscriptFiles.value.length + newManuscriptFiles.value.length === 0,
  authors: authors.value.length === 0,
}))

const hasValidationErrors = computed(() => Object.values(validationErrors.value).some(Boolean))

const isDirty = computed(() => {
  return (
    form.title !== (props.manuscript.manusc_title || '') ||
    form.section !== (props.manuscript.manusc_section || '') ||
    form.annotation !== (props.manuscript.manusc_annotation || '') ||
    form.keywords !== (props.manuscript.manusc_key_words || []).join('; ') ||
    form.literature !== (props.manuscript.manusc_literature || []).join('\n\n') ||
    form.gratitude !== (props.manuscript.manusc_gratitude || []).join('; ') ||
    form.note !== (props.manuscript.manusc_note || '') ||
    JSON.stringify(authors.value) !== JSON.stringify(props.manuscript.manusc_authors_id || []) ||
    JSON.stringify(editors.value) !== JSON.stringify(props.manuscript.editors || []) ||
    JSON.stringify(manuscriptFiles.value) !== JSON.stringify(props.manuscript.manusc_files || []) ||
    JSON.stringify(coverLetters.value) !==
      JSON.stringify(props.manuscript.manusc_cover_letters || []) ||
    cover.value !== (props.manuscript.manusc_cover || defaultCover) ||
    newManuscriptFiles.value.length > 0 ||
    newCoverLetters.value.length > 0 ||
    Boolean(newCover.value)
  )
})

function toggleId(list, id) {
  const index = list.indexOf(id)
  if (index === -1) list.push(id)
  else list.splice(index, 1)
}

function addFiles(event, target, allowed) {
  fileError.value = ''
  const selected = Array.from(event.target.files || [])
  const valid = selected.filter((file) =>
    allowed.includes(file.name.split('.').pop()?.toLowerCase()),
  )
  const rejected = selected.filter((file) => !valid.includes(file))

  if (rejected.length) {
    fileError.value = `Недопустимый формат: ${rejected.map((file) => file.name).join(', ')}`
  }

  target.push(...valid)
  event.target.value = ''
}

function addCover(event) {
  fileError.value = ''
  const file = event.target.files?.[0]
  if (!file) return

  if (!['png', 'jpg'].includes(file.name.split('.').pop()?.toLowerCase())) {
    fileError.value = 'Для обложки разрешены только .png и .jpg'
  } else {
    newCover.value = file
  }

  event.target.value = ''
}

function resetCover() {
  cover.value = defaultCover
  newCover.value = null
}

async function uploadFiles(files, directory) {
  const result = []
  for (const file of files) {
    const response = await uploadManuscriptFile(file, directory)
    if (
      !response?.filename ||
      response.filename.includes('/') ||
      response.filename.includes('\\')
    ) {
      throw new Error('Сервер загрузки вернул некорректное имя файла.')
    }
    result.push(`${directory}${response.filename}`)
  }
  return result
}

async function save() {
  triedSubmit.value = true
  error.value = ''
  fileError.value = ''

  if (hasValidationErrors.value) return
  if (!window.confirm('Сохранить изменения рукописи?')) return

  isSaving.value = true

  try {
    const uploadedFiles = await uploadFiles(newManuscriptFiles.value, manuscriptDirectory)
    const uploadedLetters = await uploadFiles(newCoverLetters.value, manuscriptDirectory)
    const [uploadedCoverPath] = newCover.value
      ? await uploadFiles([newCover.value], coverDirectory)
      : []

    const version = Number(props.manuscript.manusc_version || 1) + 1
    const date = new Date().toISOString().slice(0, 10)
    const editorName = formatUserName(currentUser.value) || props.currentUserId

    const changes = {
      manusc_title: isMainEditor.value ? form.title.trim() : props.manuscript.manusc_title,
      manusc_section: form.section,
      manusc_annotation: form.annotation.trim(),
      manusc_key_words: form.keywords
        .split(';')
        .map((item) => item.trim())
        .filter(Boolean),
      manusc_literature: form.literature
        .split(/\n\s*\n/)
        .map((item) => item.trim())
        .filter(Boolean),
      manusc_gratitude: form.gratitude
        .split(';')
        .map((item) => item.trim())
        .filter(Boolean),
      manusc_note: form.note.trim(),
      manusc_files: [...manuscriptFiles.value, ...uploadedFiles],
      manusc_cover_letters: [...coverLetters.value, ...uploadedLetters],
      manusc_cover: uploadedCoverPath || cover || defaultCover,
      manusc_version: version,
      events: [
        ...(props.manuscript.events || []),
        {
          version,
          event: 'Внесены изменения в рукопись',
          user: `Редактор ${editorName} внёс изменения в рукопись`,
          date,
        },
      ],
    }

    if (isMainEditor.value) {
      changes.manusc_authors_id = authors.value
      changes.editors = editors.value
    }

    const { data } = await updateManuscript(props.manuscript.id, changes)
    emit('saved', data)
  } catch (saveError) {
    error.value =
      saveError.response?.data?.message || saveError.message || 'Не удалось сохранить рукопись.'
  } finally {
    isSaving.value = false
  }
}

onMounted(async () => {
  try {
    const { data } = await getUsers()
    users.value = data
  } catch (loadError) {
    error.value = loadError.message || 'Не удалось загрузить список пользователей.'
  }
})
</script>

<template>
  <form class="content-block-vertical" @submit.prevent="save">
    <span class="basic-text" :class="{ 'required-error': triedSubmit && hasValidationErrors }">
      *—обязательные поля
    </span>

    <label v-if="isMainEditor" class="content-block-vertical">
      <span class="basic-text-bold">Название рукописи *</span>
      <input v-model="form.title" class="enter-box" />
      <span v-if="triedSubmit && validationErrors.title" class="basic-text required-error">
        Заполните название.
      </span>
    </label>
    <span v-else class="text-h2">{{ manuscript.manusc_title }}</span>

    <label class="content-block-vertical">
      <span class="basic-text-bold">Раздел *</span>
      <select v-model="form.section" class="enter-box">
        <option value="" disabled>Выберите раздел</option>
        <option v-for="section in sections" :key="section.value" :value="section.value">
          {{ section.label }}
        </option>
      </select>
      <span v-if="triedSubmit && validationErrors.section" class="basic-text required-error">
        Выберите раздел.
      </span>
    </label>

    <label class="content-block-vertical">
      <span class="basic-text-bold">Аннотация *</span>
      <textarea v-model="form.annotation" class="enter-box multiline-input" />
      <span v-if="triedSubmit && validationErrors.annotation" class="basic-text required-error">
        Заполните аннотацию.
      </span>
    </label>

    <label class="content-block-vertical">
      <span class="basic-text-bold">Ключевые слова (через точку с запятой) *</span>
      <input v-model="form.keywords" class="enter-box" />
      <span v-if="triedSubmit && validationErrors.keywords" class="basic-text required-error">
        Заполните ключевые слова.
      </span>
    </label>

    <template v-if="isMainEditor">
      <section class="content-block-vertical">
        <span class="text-h2">Автор(ы) *</span>
        <input v-model="authorSearch" class="enter-box" placeholder="Поиск по имени или почте" />
        <div class="scroll-container">
          <button
            v-for="user in authorCandidates"
            :key="user.id"
            type="button"
            class="interactive-card"
            :aria-pressed="authors.includes(user.id)"
            @click="toggleId(authors, user.id)"
          >
            <span class="basic-text-bold">{{ formatUserName(user) }}</span>
            <span class="basic-text">{{ user.user_mail }}</span>
          </button>
        </div>
        <ul class="basic-text">
          <li v-for="user in selectedAuthorUsers" :key="user.id">
            {{ formatUserName(user) }} ({{ user.user_mail }})
          </li>
        </ul>
        <span v-if="triedSubmit && validationErrors.authors" class="basic-text required-error">
          Укажите хотя бы одного автора.
        </span>
      </section>
    </template>
    <span v-else class="basic-text">
      <strong>Автор(ы): </strong>
      {{ selectedAuthorUsers.map(formatUserName).join(', ') || 'Не указаны' }}
    </span>

    <section class="content-block-vertical">
      <span class="text-h2">Файлы рукописи *</span>
      <ul class="basic-text" style="margin: 0px">
        <li v-for="(file, index) in manuscriptFiles" :key="file" class="content-block-horizontal">
          <a :href="toPublicFileUrl(file)" :download="fileName(file)" class="hyperlinks">
            {{ fileName(file) }}
          </a>
          <button type="button" class="text-button" @click="manuscriptFiles.splice(index, 1)">
            <VueFeather type="trash-2" />
          </button>
        </li>
        <li v-for="file in newManuscriptFiles" :key="file.name">{{ file.name }} (новый файл)</li>
      </ul>
      <label class="general-button file-picker">
        <span class="basic-text-bold">Добавить файл(ы)</span>
        <input
          type="file"
          accept=".doc,.docx,.tex"
          multiple
          @change="addFiles($event, newManuscriptFiles, ['doc', 'docx', 'tex'])"
        />
      </label>
      <span v-if="triedSubmit && validationErrors.files" class="basic-text required-error">
        Добавьте хотя бы один файл рукописи.
      </span>
    </section>

    <section class="content-block-vertical">
      <span class="text-h2">Сопроводительные письма</span>
      <ul class="basic-text" style="margin: 0px">
        <li v-for="(file, index) in coverLetters" :key="file" class="content-block-horizontal">
          <a :href="toPublicFileUrl(file)" :download="fileName(file)" class="hyperlinks">
            {{ fileName(file) }}
          </a>
          <button type="button" class="text-button" @click="coverLetters.splice(index, 1)">
            <VueFeather type="trash-2" />
          </button>
        </li>
        <li v-for="file in newCoverLetters" :key="file.name">{{ file.name }} (новый файл)</li>
      </ul>
      <label class="general-button file-picker">
        <span class="basic-text-bold">Добавить файл(ы)</span>
        <input
          type="file"
          accept=".doc,.docx,.tex"
          multiple
          @change="addFiles($event, newCoverLetters, ['doc', 'docx', 'tex'])"
        />
      </label>
    </section>

    <section class="content-block-vertical">
      <span class="text-h2">Обложка рукописи</span>
      <span class="basic-text">{{ newCover?.name || fileName(cover) }}</span>
      <button type="button" class="text-button" @click="resetCover">
        <span class="basic-text-bold">Удалить / сбросить обложку</span>
      </button>
      <label class="general-button file-picker">
        <span class="basic-text-bold">Изменить обложку</span>
        <input type="file" accept=".png,.jpg" @change="addCover" />
      </label>
    </section>

    <template v-if="isMainEditor">
      <section class="content-block-vertical">
        <span class="text-h2">Редактор(ы)</span>
        <input v-model="editorSearch" class="enter-box" placeholder="Поиск по ФИО или почте" />
        <div class="scroll-container">
          <button
            v-for="user in editorCandidates"
            :key="user.id"
            type="button"
            class="interactive-card"
            :aria-pressed="editors.includes(user.id)"
            @click="toggleId(editors, user.id)"
          >
            <span class="basic-text-bold">{{ formatUserName(user) }}</span>
            <span class="basic-text">{{ user.user_mail }}</span>
          </button>
        </div>
        <ul class="basic-text" style="margin: 0px">
          <li v-for="user in selectedEditorUsers" :key="user.id">
            {{ formatUserName(user) }} ({{ user.user_mail }})
          </li>
        </ul>
      </section>
    </template>
    <span v-else class="basic-text">
      <strong>Редактор(ы): </strong>
      {{ selectedEditorUsers.map(formatUserName).join(', ') || 'Не назначены' }}
    </span>

    <label class="content-block-vertical">
      <span class="basic-text-bold">Литература и ссылки</span>
      <textarea v-model="form.literature" class="enter-box multiline-input" />
    </label>

    <label class="content-block-vertical">
      <span class="basic-text-bold">Благодарности и поддержка</span>
      <input v-model="form.gratitude" class="enter-box" />
    </label>

    <label class="content-block-vertical">
      <span class="basic-text-bold">Заметка / комментарий</span>
      <input v-model="form.note" class="enter-box" />
    </label>

    <span v-if="fileError || error" class="basic-text required-error" role="alert">
      {{ fileError || error }}
    </span>

    <div class="content-block-horizontal">
      <button v-if="isDirty" type="submit" class="bright-button" :disabled="isSaving">
        <span class="basic-text-bold">{{
          isSaving ? 'Сохранение...' : 'Сохранить изменения'
        }}</span>
      </button>
      <button type="button" class="general-button" :disabled="isSaving" @click="emit('cancel')">
        <span class="basic-text-bold">Отменить изменения</span>
      </button>
    </div>
  </form>
</template>

<style scoped>
.multiline-input {
  min-height: 120px;
  resize: vertical;
}

.required-error {
  color: var(--red-error);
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
</style>
