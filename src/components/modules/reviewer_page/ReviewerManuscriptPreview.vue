<script setup>
import { computed, onMounted, ref, watch } from 'vue'

import { getUsers } from '@/api/gournalApi'
import { formatUserName, sectionNames } from '@/utils/manuscriptPresentation'

const props = defineProps({
  manuscript: {
    type: Object,
    required: true,
  },
  mode: {
    type: String,
    required: true,
  },
})

const emit = defineEmits(['open'])
const users = ref([])
const loadError = ref('')

const modeLabels = {
  published_manusc: 'Опубликовано',
  declined_manusc: 'Отклонено',
  sent_review: 'Рецензия отправлена',
  accepted_review: 'Рецензия принята',
  write_review: 'Отправить рецензию',
  manusc_in_work: 'Текущая задача',
  current_invite: 'Текущее приглашение',
  declined_invite: 'Приглашение отклонено',
}

const modeLabel = computed(() => modeLabels[props.mode] || 'Рукопись')

const isInvitationMode = computed(() => ['current_invite', 'declined_invite'].includes(props.mode))

const usesSolutionDate = computed(() =>
  ['published_manusc', 'declined_manusc'].includes(props.mode),
)

const usersById = computed(() => new Map(users.value.map((user) => [String(user.id), user])))

const authors = computed(() =>
  (props.manuscript.manusc_authors_id || [])
    .map((id) => usersById.value.get(String(id)))
    .filter(Boolean),
)

const editors = computed(() =>
  (props.manuscript.editors || []).map((id) => usersById.value.get(String(id))).filter(Boolean),
)

const sectionName = computed(
  () =>
    sectionNames[props.manuscript.manusc_section] || props.manuscript.manusc_section || 'Не указан',
)

async function loadUsers() {
  loadError.value = ''

  try {
    const { data } = await getUsers()
    users.value = Array.isArray(data) ? data : []
  } catch (error) {
    loadError.value =
      error.response?.data?.message || error.message || 'Не удалось загрузить данные пользователей.'
  }
}

function openManuscript() {
  emit('open', {
    manuscript: props.manuscript,
    mode: props.mode,
  })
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
    class="manuscripts-card theme-reviewer"
    role="button"
    tabindex="0"
    :aria-label="`${modeLabel}: ${manuscript.manusc_title}`"
    @click="openManuscript"
    @keydown="handleKeydown"
  >
    <header class="manuscripts-cards-header reviewer">
      <span class="basic-text-bold">{{ modeLabel }}</span>
    </header>

    <div class="content-block-vertical">
      <span class="basic-text-bold" style="color: var(--green-review)">
        {{ manuscript.manusc_title }}
      </span>

      <span class="basic-text-bold">{{ sectionName }}</span>

      <div class="content-block-horizontal">
        <template v-if="usesSolutionDate">
          <strong class="basic-text-bold">Дата решения:</strong>
          <span class="basic-text">
            {{ manuscript.manusc_date_solution || 'Не указана' }}
          </span>
        </template>

        <template v-else>
          <span>
            <strong class="basic-text-bold">Версия:</strong>
            <span class="basic-text">
              {{ manuscript.manusc_version || 'Не указана' }}
            </span>
          </span>

          <span>
            <strong class="basic-text-bold">Дата отправки:</strong>
            <span class="basic-text">
              {{ manuscript.manusc_date_sent || 'Не указана' }}
            </span>
          </span>
        </template>
      </div>

      <section class="content-block-vertical">
        <span class="basic-text-bold">Автор(ы):</span>

        <ul v-if="authors.length" class="basic-text" style="margin: 0">
          <li v-for="author in authors" :key="author.id">
            {{ formatUserName(author) || 'Имя не указано' }}
            <span v-if="author.user_mail">({{ author.user_mail }})</span>
          </li>
        </ul>

        <span v-else class="basic-text">Авторы не найдены.</span>
      </section>

      <section v-if="!isInvitationMode" class="content-block-vertical">
        <span class="basic-text-bold">Редактор(ы):</span>

        <ul v-if="editors.length" class="basic-text" style="margin: 0">
          <li v-for="editor in editors" :key="editor.id">
            {{ formatUserName(editor) || 'Имя не указано' }}
            <span v-if="editor.user_mail">({{ editor.user_mail }})</span>
          </li>
        </ul>

        <span v-else class="basic-text">Редакторы не назначены.</span>
      </section>

      <p v-if="loadError" class="basic-text" role="alert">
        {{ loadError }}
      </p>
    </div>
  </article>
</template>
