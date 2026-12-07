<script setup>
/* Модуль изменения сведений о рукописи на странице профиля пользователя*/
import { computed, reactive, ref } from 'vue'
import VueFeather from 'vue-feather'

import { updateManuscript, uploadManuscriptFile } from '@/api/gournalApi'
import { fileName } from '@/utils/manuscriptPresentation'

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

const emit = defineEmits(['saved', 'cancel'])

const sectionOptions = [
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

const form = reactive({
  manusc_title: props.manuscript.manusc_title || '',
  manusc_section: props.manuscript.manusc_section || '',
  manusc_annotation: props.manuscript.manusc_annotation || '',
  manusc_key_words: (props.manuscript.manusc_key_words || []).join('; '),
  manusc_literature: (props.manuscript.manusc_literature || []).join('\n\n'),
  manusc_gratitude: (props.manuscript.manusc_gratitude || []).join('; '),
  manusc_note: props.manuscript.manusc_note || '',
})

// Эти списки содержат уже загруженные пути. Удаление элемента убирает
// ссылку на файл из JSON при сохранении; сам файл с диска автоматически не удаляется.
const existingManuscriptFiles = ref([...(props.manuscript.manusc_files || [])])
const existingCoverLetterFiles = ref([...(props.manuscript.manusc_cover_letters || [])])
const existingCover = ref(props.manuscript.manusc_cover || defaultCover)

// Новые файлы загружаются на сервер только при сохранении.
const newManuscriptFiles = ref([])
const newCoverLetterFiles = ref([])
const newCoverFile = ref(null)

const isSaving = ref(false)
const error = ref('')
const fileError = ref('')

const isDirty = computed(() => {
  const original = props.manuscript

  return (
    form.manusc_title !== (original.manusc_title || '') ||
    form.manusc_section !== (original.manusc_section || '') ||
    form.manusc_annotation !== (original.manusc_annotation || '') ||
    form.manusc_key_words !== (original.manusc_key_words || []).join('; ') ||
    form.manusc_literature !== (original.manusc_literature || []).join('\n\n') ||
    form.manusc_gratitude !== (original.manusc_gratitude || []).join('; ') ||
    form.manusc_note !== (original.manusc_note || '') ||
    JSON.stringify(existingManuscriptFiles.value) !== JSON.stringify(original.manusc_files || []) ||
    JSON.stringify(existingCoverLetterFiles.value) !==
      JSON.stringify(original.manusc_cover_letters || []) ||
    existingCover.value !== (original.manusc_cover || defaultCover) ||
    newManuscriptFiles.value.length > 0 ||
    newCoverLetterFiles.value.length > 0 ||
    Boolean(newCoverFile.value)
  )
})

function extension(file) {
  return file.name.split('.').pop()?.toLowerCase() || ''
}

function addFiles(event, target, allowedExtensions) {
  fileError.value = ''

  const selected = Array.from(event.target.files || [])
  const accepted = selected.filter((file) => allowedExtensions.includes(extension(file)))
  const rejected = selected.filter((file) => !allowedExtensions.includes(extension(file)))

  if (rejected.length) {
    fileError.value = `Недопустимый формат: ${rejected.map((file) => file.name).join(', ')}`
  }

  target.push(...accepted)
  event.target.value = ''
}

function removeExistingFile(files, index) {
  files.splice(index, 1)
}

function removeNewFile(files, index) {
  files.splice(index, 1)
}

function selectCover(event) {
  fileError.value = ''
  const selectedFile = event.target.files?.[0]

  if (!selectedFile) return

  if (!['png', 'jpg'].includes(extension(selectedFile))) {
    fileError.value = 'Для обложки разрешены только файлы .png и .jpg'
  } else {
    newCoverFile.value = selectedFile
  }

  event.target.value = ''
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
    const response = await uploadManuscriptFile(file, directory)
    uploadedPaths.push(`${directory}${getUploadedFilename(response)}`)
  }

  return uploadedPaths
}

async function save() {
  error.value = ''
  fileError.value = ''

  if (!form.manusc_title.trim() || !form.manusc_annotation.trim() || !form.manusc_section) {
    error.value = 'Заполните название, аннотацию и направление рукописи.'
    return
  }

  if (!window.confirm('Сохранить изменения рукописи?')) return

  isSaving.value = true

  try {
    const version = Number(props.manuscript.manusc_version || 1) + 1
    const date = new Date().toISOString().slice(0, 10)

    const uploadedManuscriptFiles = await uploadFiles(newManuscriptFiles.value, manuscriptDirectory)
    const uploadedCoverLetters = await uploadFiles(newCoverLetterFiles.value, manuscriptDirectory)

    let coverPath = existingCover.value || defaultCover

    if (newCoverFile.value) {
      const [uploadedCoverPath] = await uploadFiles([newCoverFile.value], coverDirectory)
      coverPath = uploadedCoverPath
    }

    const event = {
      version,
      event: 'Были внесены изменения в сведения рукописи',
      user: props.currentUserId,
      date,
    }

    const changes = {
      manusc_title: form.manusc_title.trim(),
      manusc_section: form.manusc_section,
      manusc_annotation: form.manusc_annotation.trim(),
      manusc_key_words: form.manusc_key_words
        .split(';')
        .map((item) => item.trim())
        .filter(Boolean),
      manusc_literature: form.manusc_literature
        .split(/\n\s*\n/)
        .map((item) => item.trim())
        .filter(Boolean),
      manusc_gratitude: form.manusc_gratitude
        .split(';')
        .map((item) => item.trim())
        .filter(Boolean),
      manusc_note: form.manusc_note.trim(),
      manusc_files: [...existingManuscriptFiles.value, ...uploadedManuscriptFiles],
      manusc_cover_letters: [...existingCoverLetterFiles.value, ...uploadedCoverLetters],
      manusc_cover: coverPath,
      manusc_version: version,
      events: [...(props.manuscript.events || []), event],
    }

    const { data: updatedManuscript } = await updateManuscript(props.manuscript.id, changes)
    emit('saved', updatedManuscript)
  } catch (saveError) {
    error.value =
      saveError.response?.data?.message ||
      saveError.message ||
      'Не удалось сохранить изменения рукописи.'
  } finally {
    isSaving.value = false
  }
}
</script>

<template>
  <form class="content-block-vertical" @submit.prevent="save">
    <h2 class="text-h2">Изменить рукопись</h2>

    <section class="content-block-vertical">
      <label for="change-manusc-title" class="basic-text-bold">Название рукописи *</label>
      <input id="change-manusc-title" v-model="form.manusc_title" class="enter-box" required />
    </section>

    <section class="content-block-vertical">
      <label for="change-manusc-section" class="basic-text-bold">Направление *</label>
      <select id="change-manusc-section" v-model="form.manusc_section" class="enter-box" required>
        <option value="" disabled>Выберите направление</option>
        <option v-for="section in sectionOptions" :key="section.value" :value="section.value">
          {{ section.label }}
        </option>
      </select>
    </section>

    <section class="content-block-vertical">
      <label for="change-manusc-annotation" class="basic-text-bold">Аннотация *</label>
      <textarea
        id="change-manusc-annotation"
        v-model="form.manusc_annotation"
        class="enter-box wide-input"
        required
      />
    </section>

    <section class="content-block-vertical">
      <label for="change-manusc-keywords" class="basic-text-bold">
        Ключевые слова (через точку с запятой)
      </label>
      <input id="change-manusc-keywords" v-model="form.manusc_key_words" class="enter-box" />
    </section>

    <section class="content-block-vertical">
      <label for="change-manusc-literature" class="basic-text-bold">Литература</label>
      <textarea
        id="change-manusc-literature"
        v-model="form.manusc_literature"
        class="enter-box wide-input"
        rows="6"
      />
    </section>

    <section class="content-block-vertical">
      <label for="change-manusc-gratitude" class="basic-text-bold">Благодарности и поддержка</label>
      <input id="change-manusc-gratitude" v-model="form.manusc_gratitude" class="enter-box" />
    </section>

    <section class="content-block-vertical">
      <label for="change-manusc-note" class="basic-text-bold">
        Заметка / комментарий для редактора
      </label>
      <input id="change-manusc-note" v-model="form.manusc_note" class="enter-box" />
    </section>

    <section class="content-block-vertical">
      <h3 class="text-h2">Файлы рукописи</h3>

      <div
        v-for="(file, index) in existingManuscriptFiles"
        :key="`existing-manuscript-${file}-${index}`"
        class="content-block-horizontal"
      >
        <span class="basic-text">{{ fileName(file) }}</span>
        <button
          type="button"
          class="text-button"
          :aria-label="`Удалить ${fileName(file)}`"
          @click="removeExistingFile(existingManuscriptFiles, index)"
        >
          <VueFeather type="trash-2" />
        </button>
      </div>

      <div
        v-for="(file, index) in newManuscriptFiles"
        :key="`new-manuscript-${file.name}-${index}`"
        class="content-block-horizontal"
      >
        <span class="basic-text">{{ file.name }} (новый файл)</span>
        <button
          type="button"
          class="text-button"
          :aria-label="`Убрать ${file.name}`"
          @click="removeNewFile(newManuscriptFiles, index)"
        >
          <VueFeather type="trash-2" />
        </button>
      </div>

      <label class="general-button file-picker">
        <span class="basic-text-bold">Добавить файлы рукописи</span>
        <input
          type="file"
          accept=".dox,.docx,.tex"
          multiple
          @change="addFiles($event, newManuscriptFiles, ['dox', 'docx', 'tex'])"
        />
      </label>
    </section>

    <section class="content-block-vertical">
      <h3 class="text-h2">Сопроводительные письма</h3>

      <div
        v-for="(file, index) in existingCoverLetterFiles"
        :key="`existing-letter-${file}-${index}`"
        class="content-block-horizontal"
      >
        <span class="basic-text">{{ fileName(file) }}</span>
        <button
          type="button"
          class="text-button"
          :aria-label="`Удалить ${fileName(file)}`"
          @click="removeExistingFile(existingCoverLetterFiles, index)"
        >
          <VueFeather type="trash-2" />
        </button>
      </div>

      <div
        v-for="(file, index) in newCoverLetterFiles"
        :key="`new-letter-${file.name}-${index}`"
        class="content-block-horizontal"
      >
        <span class="basic-text">{{ file.name }} (новый файл)</span>
        <button
          type="button"
          class="text-button"
          :aria-label="`Убрать ${file.name}`"
          @click="removeNewFile(newCoverLetterFiles, index)"
        >
          <VueFeather type="trash-2" />
        </button>
      </div>

      <label class="general-button file-picker">
        <span class="basic-text-bold">Добавить сопроводительные файлы</span>
        <input
          type="file"
          accept=".dox,.docx,.tex"
          multiple
          @change="addFiles($event, newCoverLetterFiles, ['dox', 'docx', 'tex'])"
        />
      </label>
    </section>

    <section class="content-block-vertical">
      <h3 class="text-h2">Обложка рукописи</h3>

      <div v-if="newCoverFile" class="content-block-horizontal">
        <span class="basic-text">{{ newCoverFile.name }} (новая обложка)</span>
        <button
          type="button"
          class="text-button"
          aria-label="Отменить замену обложки"
          @click="newCoverFile = null"
        >
          <VueFeather type="trash-2" />
        </button>
      </div>

      <div v-else-if="existingCover" class="content-block-horizontal">
        <span class="basic-text">{{ fileName(existingCover) }}</span>
        <button
          type="button"
          class="text-button"
          aria-label="Удалить обложку"
          @click="existingCover = defaultCover"
        >
          <VueFeather type="trash-2" />
        </button>
      </div>

      <label class="general-button file-picker">
        <span class="basic-text-bold">
          {{
            existingCover && existingCover !== defaultCover ? 'Заменить обложку' : 'Выбрать обложку'
          }}
        </span>
        <input type="file" accept=".png,.jpg" @change="selectCover" />
      </label>
    </section>

    <p v-if="fileError" class="basic-text field-error" role="alert">{{ fileError }}</p>
    <p v-if="error" class="basic-text field-error" role="alert">{{ error }}</p>

    <div class="content-block-horizontal">
      <button class="bright-button" type="submit" :disabled="isSaving || !isDirty">
        <span class="basic-text-bold">
          {{ isSaving ? 'Сохранение...' : 'Сохранить изменения' }}
        </span>
      </button>
      <button class="general-button" type="button" :disabled="isSaving" @click="emit('cancel')">
        <span class="basic-text-bold">Отменить</span>
      </button>
    </div>
  </form>
</template>

<style scoped>
.wide-input {
  width: 100%;
  min-height: 120px;
  resize: vertical;
  box-sizing: border-box;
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
  color: var(--red-error);
}
</style>
