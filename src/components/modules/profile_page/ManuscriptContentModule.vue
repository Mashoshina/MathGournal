<script setup>
/* Модуль (раздел) обзора на рукопись */
import { computed, onMounted, ref } from 'vue'
import { getUsers, updateManuscript } from '@/api/gournalApi'
import {
  fileName,
  formatUserName,
  sectionNames,
  toPublicFileUrl,
} from '@/utils/manuscriptPresentation'

const props = defineProps({
  manuscript: { type: Object, required: true },
  currentUserId: { type: String, required: true },
  readOnly: { type: Boolean, default: false },
})

const emit = defineEmits(['edit', 'updated'])
const users = ref([])
const activeFile = ref('')
const error = ref('')

const authors = computed(() =>
  users.value.filter((user) => props.manuscript.manusc_authors_id?.includes(user.id)),
)
const editors = computed(() =>
  users.value.filter((user) => props.manuscript.editors?.includes(user.id)),
)
const files = computed(() => [
  ...(props.manuscript.manusc_files || []),
  ...(props.manuscript.manusc_cover_letters || []),
])

function selectFile(file) {
  activeFile.value = toPublicFileUrl(file)
}

async function leaveCoauthorship() {
  if (!window.confirm('Выйти из соавторства?')) return

  try {
    const authorsIds = (props.manuscript.manusc_authors_id || []).filter(
      (id) => id !== props.currentUserId,
    )
    const { data } = await updateManuscript(props.manuscript.id, {
      manusc_authors_id: authorsIds,
    })
    emit('updated', data)
  } catch (updateError) {
    error.value = updateError.message || 'Не удалось выйти из соавторства.'
  }
}

onMounted(async () => {
  try {
    const { data } = await getUsers()
    users.value = data

    const firstPdf = files.value.find((file) => file.toLowerCase().endsWith('.pdf'))
    if (firstPdf) selectFile(firstPdf)
  } catch (loadError) {
    error.value = loadError.message || 'Не удалось загрузить пользователей.'
  }
})
</script>

<template>
  <div class="content-block-vertical">
    <span class="text-h2">{{ manuscript.manusc_title }}</span>
    <span class="basic-text">
      <strong>Раздел: </strong
      >{{ sectionNames[manuscript.manusc_section] || manuscript.manusc_section }}
    </span>
    <span class="basic-text"><strong>Версия: </strong>{{ manuscript.manusc_version }}</span>
    <span class="basic-text"
      ><strong>Дата отправки: </strong>{{ manuscript.manusc_date_sent }}</span
    >
    <span class="basic-text"
      ><strong>Дата отклонения / публикации: </strong
      >{{ manuscript.manusc_date_solution || 'Не указана' }}</span
    >

    <section class="content-block-vertical">
      <span class="text-h2">Аннотация</span>
      <span class="basic-text">{{ manuscript.manusc_annotation || 'Нет аннотации' }}</span>
      <strong class="basic-text-bold">Ключевые слова:</strong>
      <ul v-if="manuscript.manusc_key_words?.length" class="basic-text" style="margin: 0px">
        <li v-for="keyword in manuscript.manusc_key_words" :key="keyword">{{ keyword }}</li>
      </ul>
      <span v-else class="basic-text">Нет ключевых слов</span>
    </section>

    <section class="content-block-vertical">
      <span class="text-h2">Авторы рукописи</span>
      <ul class="basic-text" style="margin: 0px">
        <li v-for="author in authors" :key="author.id">
          {{ formatUserName(author) }} ({{ author.user_mail }})
        </li>
      </ul>
    </section>

    <section class="content-block-vertical">
      <span class="text-h2">Файлы рукописи</span>
      <ul class="basic-text" style="margin: 0px">
        <li v-for="file in manuscript.manusc_files || []" :key="file">
          <button type="button" class="text-button hyperlinks" @click="selectFile(file)">
            {{ fileName(file) }}
          </button>
        </li>
      </ul>
    </section>

    <section class="content-block-vertical">
      <span class="text-h2">Файлы сопроводительного письма</span>
      <ul class="hyperlinks" style="margin: 0px">
        <li v-for="file in manuscript.manusc_cover_letters || []" :key="file">
          <button type="text-button" class="hyperlinks" @click="selectFile(file)">
            {{ fileName(file) }}
          </button>
        </li>
      </ul>
      <span v-if="!manuscript.manusc_cover_letters?.length" class="basic-text">
        Нет файлов сопроводительного письма
      </span>
    </section>

    <section class="content-block-vertical">
      <span class="text-h2">Литературные ссылки</span>
      <ul class="basic-text" style="margin: 0px">
        <li v-for="(item, index) in manuscript.manusc_literature || []" :key="index">{{ item }}</li>
      </ul>
      <span v-if="!manuscript.manusc_literature?.length" class="basic-text">Нет ссылок</span>
    </section>

    <section class="content-block-vertical">
      <span class="text-h2">Благодарности и поддержка</span>
      <ul class="basic-text" style="margin: 0px">
        <li v-for="(item, index) in manuscript.manusc_gratitude || []" :key="index">{{ item }}</li>
      </ul>
      <span v-if="!manuscript.manusc_gratitude?.length" class="basic-text">Нет благодарностей</span>
    </section>

    <section class="content-block-vertical">
      <span class="text-h2">Список редакторов</span>
      <ul class="basic-text" style="margin: 0px">
        <li v-for="editor in editors" :key="editor.id">
          {{ formatUserName(editor) }} ({{ editor.user_mail }})
        </li>
      </ul>
      <span v-if="editors.length === 0" class="basic-text">Редакторы не назначены</span>
    </section>

    <span class="basic-text">
      <strong>Заметка: </strong>{{ manuscript.manusc_note || 'Нет заметки' }}
    </span>

    <iframe
      v-if="activeFile"
      :src="activeFile"
      title="Просмотр файла рукописи"
      class="manuscript-pdf-frame"
    />

    <span v-if="error" class="basic-text" role="alert">{{ error }}</span>

    <div v-if="!readOnly" class="content-block-horizontal">
      <button type="button" class="bright-button" @click="emit('edit')">
        <span class="basic-text-bold">Изменить рукопись</span>
      </button>
      <button
        v-if="manuscript.manusc_authors_id?.includes(currentUserId)"
        type="button"
        class="general-button"
        @click="leaveCoauthorship"
      >
        <span class="basic-text-bold">Выйти из соавторства</span>
      </button>
    </div>
  </div>
</template>

<style scoped>
.manuscript-pdf-frame {
  width: 100%;
  height: min(80vh, 900px);
  border: 0;
}
</style>
