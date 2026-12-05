<script setup>
import { computed, onMounted, ref, watch } from 'vue'

import { getUsers } from '@/api/gournalApi'
import { formatUserName, sectionNames } from '@/utils/manuscriptPresentation'

const allowedTaskLabels = {
  invite_reviewers: 'Пригласить рецензентов',
  check_reviews: 'Оценить рецензии',
  give_solution: 'Принять решение',
  published: 'Опубликовано',
  declined: 'Отклонено',
  in_work: 'Текущие',
}

const props = defineProps({
  manuscript: {
    type: Object,
    required: true,
  },
  taskLabel: {
    type: String,
    required: true,
    validator: (value) =>
      [
        'invite_reviewers',
        'check_reviews',
        'give_solution',
        'published',
        'declined',
        'in_work',
      ].includes(value),
  },
  theme: {
    type: String,
    default: 'editor',
    validator: (value) => ['editor', 'reviewer'].includes(value),
  },
})

const displayedTaskLabel = computed(() => allowedTaskLabels[props.taskLabel] ?? props.taskLabel)

const emit = defineEmits(['open'])

const users = ref([])
const loadError = ref('')

const resolvedTheme = computed(() => (props.theme === 'reviewer' ? 'reviewer' : 'editor'))

const themeClass = computed(() => `theme-${resolvedTheme.value}`)
const headerThemeClass = computed(() => resolvedTheme.value)

const authors = computed(() => {
  const authorIds = new Set((props.manuscript.manusc_authors_id || []).map(String))
  return users.value.filter((user) => authorIds.has(String(user.id)))
})

const editors = computed(() => {
  const editorIds = new Set((props.manuscript.editors || []).map(String))
  return users.value.filter((user) => editorIds.has(String(user.id)))
})

const sectionName = computed(
  () =>
    sectionNames[props.manuscript.manusc_section] || props.manuscript.manusc_section || 'Не указан',
)

const solutionLabel = computed(() => {
  if (props.manuscript.manusc_state === 'publish') return 'Рукопись опубликована'
  if (props.manuscript.manusc_state === 'declined') return 'Рукопись отклонена'
  return 'Рукопись отправлена'
})

const solutionDate = computed(() => {
  if (props.manuscript.manusc_state === 'in_work') {
    return props.manuscript.manusc_date_sent || 'Не указана'
  }

  return props.manuscript.manusc_date_solution || 'Не указана'
})

async function loadUsers() {
  loadError.value = ''

  try {
    const { data } = await getUsers()
    users.value = data
  } catch (error) {
    loadError.value =
      error.response?.data?.message || error.message || 'Не удалось загрузить авторов и редакторов.'
  }
}

function openManuscript() {
  emit('open', props.manuscript)
}

function handleKeydown(event) {
  if (event.key === 'Enter' || event.key === ' ') {
    event.preventDefault()
    openManuscript()
  }
}

onMounted(loadUsers)
watch(() => props.manuscript.id, loadUsers)
</script>

<template>
  <article
    class="manuscripts-card"
    :class="themeClass"
    role="button"
    tabindex="0"
    :aria-label="`${displayedTaskLabel}: ${manuscript.manusc_title}`"
    @click="openManuscript"
    @keydown="handleKeydown"
  >
    <header class="manuscripts-cards-header" :class="headerThemeClass">
      <span class="basic-text-bold" style="color: var(--red-editor)">{{ displayedTaskLabel }}</span>
    </header>

    <div class="content-block-vertical">
      <span class="basic-text-bold" style="color: var(--red-editor)">
        {{ manuscript.manusc_title }}
      </span>

      <span class="basic-text-bold">
        {{ sectionName }}
      </span>

      <div class="content-block-horizontal">
        <span>
          <strong class="basic-text-bold">Версия: </strong>
          <span class="basic-text">{{ manuscript.manusc_version ?? 'Не указана' }}</span>
        </span>

        <span>
          <strong class="basic-text-bold">{{ solutionLabel }}: </strong>
          <span class="basic-text">{{ solutionDate }}</span>
        </span>
      </div>

      <section class="content-block-vertical">
        <span class="basic-text-bold">Автор(ы):</span>
        <ul v-if="authors.length" class="basic-text" style="margin: 0px">
          <li v-for="author in authors" :key="author.id">
            {{ formatUserName(author) || 'Имя не указано' }}
            <span v-if="author.user_mail">({{ author.user_mail }})</span>
          </li>
        </ul>
        <span v-else class="basic-text">Авторы не найдены.</span>
      </section>

      <section class="content-block-vertical">
        <span class="basic-text-bold">Редактор(ы):</span>
        <ul v-if="editors.length" class="basic-text" style="margin: 0px">
          <li v-for="editor in editors" :key="editor.id">
            {{ formatUserName(editor) || 'Имя не указано' }}
            <span v-if="editor.user_mail">({{ editor.user_mail }})</span>
          </li>
        </ul>
        <span v-else class="basic-text">Редакторы не назначены.</span>
      </section>

      <span v-if="loadError" class="basic-text" role="status">
        {{ loadError }}
      </span>
    </div>
  </article>
</template>
