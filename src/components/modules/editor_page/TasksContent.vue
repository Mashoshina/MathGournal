<script setup>
import { computed, onMounted, ref, watch } from 'vue'

import { getManuscripts, getUsers } from '@/api/gournalApi'
import CheckReviewsContainer from './CheckReviewsContainer.vue'
import GiveSolutionContainer from './GiveSolutionContainer.vue'
import InviteReviewersContainer from './InviteReviewersContainer.vue'

const props = defineProps({
  currentUserId: {
    type: String,
    required: true,
  },
  theme: {
    type: String,
    default: 'editor',
    validator: (value) => ['editor', 'reviewer'].includes(value),
  },
})

const emit = defineEmits(['open'])

const mode = ref('invite')
const searchQuery = ref('')
const dateOrder = ref('newest')
const manuscripts = ref([])
const users = ref([])
const isLoading = ref(true)
const loadError = ref('')

const currentUser = computed(() =>
  users.value.find((user) => String(user.id) === String(props.currentUserId)),
)

const canMakeDecision = computed(() => currentUser.value?.roles?.includes('main_editor'))

const editorManuscripts = computed(() =>
  manuscripts.value.filter((manuscript) =>
    manuscript.editors?.some((editorId) => String(editorId) === String(props.currentUserId)),
  ),
)

const authorsByManuscriptId = computed(() => {
  const usersById = new Map(users.value.map((user) => [String(user.id), user]))

  return new Map(
    editorManuscripts.value.map((manuscript) => [
      String(manuscript.id),
      (manuscript.manusc_authors_id || [])
        .map((authorId) => usersById.get(String(authorId)))
        .filter(Boolean),
    ]),
  )
})

const visibleManuscripts = computed(() => {
  const query = searchQuery.value.trim().toLocaleLowerCase()

  return [...editorManuscripts.value]
    .filter((manuscript) => {
      if (!query) return true

      const titleMatches = String(manuscript.manusc_title || '')
        .toLocaleLowerCase()
        .includes(query)

      const authorMatches = (authorsByManuscriptId.value.get(String(manuscript.id)) || []).some(
        (author) =>
          [author.first_name, author.last_name, author.patronymic]
            .filter(Boolean)
            .some((name) => String(name).toLocaleLowerCase().includes(query)),
      )

      return titleMatches || authorMatches
    })
    .sort((first, second) => {
      const firstDate = String(first.manusc_date_sent || '')
      const secondDate = String(second.manusc_date_sent || '')
      const comparison = firstDate.localeCompare(secondDate)

      return dateOrder.value === 'newest' ? -comparison : comparison
    })
})

async function loadData() {
  if (!props.currentUserId) {
    manuscripts.value = []
    users.value = []
    loadError.value = 'Не удалось определить текущего пользователя.'
    isLoading.value = false
    return
  }

  isLoading.value = true
  loadError.value = ''

  try {
    const [{ data: allManuscripts }, { data: allUsers }] = await Promise.all([
      getManuscripts(),
      getUsers(),
    ])

    manuscripts.value = allManuscripts
    users.value = allUsers
  } catch (error) {
    loadError.value =
      error.response?.data?.message || error.message || 'Не удалось загрузить задачи редактора.'
  } finally {
    isLoading.value = false
  }
}

function selectMode(nextMode) {
  if (nextMode === 'solution' && !canMakeDecision.value) return
  mode.value = nextMode
}

function openManuscript(manuscript) {
  emit('open', manuscript)
}

watch(canMakeDecision, (allowed) => {
  if (!allowed && mode.value === 'solution') {
    mode.value = 'invite'
  }
})

watch(() => props.currentUserId, loadData)
onMounted(loadData)
</script>

<template>
  <section class="content-container">
    <nav class="content-block-horizontal" aria-label="Типы задач редактора">
      <button
        type="button"
        class="navigation-small"
        :aria-pressed="mode === 'invite'"
        @click="selectMode('invite')"
      >
        <span class="basic-text-bold">Пригласить рецензентов</span>
      </button>

      <button
        type="button"
        class="navigation-small"
        :aria-pressed="mode === 'check'"
        @click="selectMode('check')"
      >
        <span class="basic-text-bold">Оценить рецензии</span>
      </button>

      <button
        v-if="canMakeDecision"
        type="button"
        class="navigation-small"
        :aria-pressed="mode === 'solution'"
        @click="selectMode('solution')"
      >
        <span class="basic-text-bold">Принять решение</span>
      </button>
    </nav>

    <div class="content-block-vertical">
      <label for="editor-task-search" class="text-h2">Поиск задач</label>
      <input
        id="editor-task-search"
        v-model="searchQuery"
        class="enter-box"
        type="search"
        placeholder="По названию рукописи или ФИО автора"
      />

      <label for="editor-task-date-order" class="basic-text-bold">Сортировка по дате</label>
      <select id="editor-task-date-order" v-model="dateOrder" class="enter-box">
        <option value="newest">Сначала новые</option>
        <option value="oldest">Сначала старые</option>
      </select>
    </div>

    <p v-if="isLoading" class="basic-text">Загрузка задач...</p>

    <p v-else-if="loadError" class="basic-text" role="alert">
      {{ loadError }}
    </p>

    <template v-else>
      <InviteReviewersContainer
        v-if="mode === 'invite'"
        :manuscripts="visibleManuscripts"
        :theme="theme"
        @open="openManuscript"
      />

      <CheckReviewsContainer
        v-else-if="mode === 'check'"
        :manuscripts="visibleManuscripts"
        :theme="theme"
        @open="openManuscript"
      />

      <GiveSolutionContainer
        v-else-if="mode === 'solution' && canMakeDecision"
        :manuscripts="visibleManuscripts"
        :theme="theme"
        @open="openManuscript"
      />
    </template>
  </section>
</template>
