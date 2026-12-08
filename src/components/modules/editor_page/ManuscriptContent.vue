<script setup>
/* Раздел рукописей на странице редактора */
import { computed, onMounted, ref, watch } from 'vue'

import { getManuscripts, getUsers } from '@/api/gournalApi'
import DeclinedContainer from './DeclinedContainer.vue'
import InWorkContainer from './InWorkContainer.vue'
import PublishedContainer from './PublishedContainer.vue'

const props = defineProps({
  currentUserId: {
    type: String,
    required: true,
  },
})

const emit = defineEmits(['open'])

const mode = ref('in_work')
const searchQuery = ref('')
const dateOrder = ref('newest')
const manuscripts = ref([])
const users = ref([])
const isLoading = ref(true)
const loadError = ref('')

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
      const dateField = mode.value === 'in_work' ? 'manusc_date_sent' : 'manusc_date_solution'
      const firstDate = String(first[dateField] || '')
      const secondDate = String(second[dateField] || '')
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
      error.response?.data?.message || error.message || 'Не удалось загрузить рукописи редактора.'
  } finally {
    isLoading.value = false
  }
}

function openManuscript(manuscript) {
  emit('open', manuscript)
}

watch(() => props.currentUserId, loadData)
onMounted(loadData)
</script>

<template>
  <section class="content-block-vertical">
    <nav class="content-block-horizontal" aria-label="Состояния рукописей">
      <button
        type="button"
        class="navigation-small"
        :aria-pressed="mode === 'in_work'"
        @click="mode = 'in_work'"
      >
        <span class="basic-text-bold">Текущие рукописи</span>
      </button>

      <button
        type="button"
        class="navigation-small"
        :aria-pressed="mode === 'published'"
        @click="mode = 'published'"
      >
        <span class="basic-text-bold">Опубликовано</span>
      </button>

      <button
        type="button"
        class="navigation-small"
        :aria-pressed="mode === 'declined'"
        @click="mode = 'declined'"
      >
        <span class="basic-text-bold">Отклонено</span>
      </button>
    </nav>

    <div class="content-block-vertical">
      <label for="editor-manuscript-search" class="text-h2">Поиск рукописей</label>
      <input
        id="editor-manuscript-search"
        v-model="searchQuery"
        class="enter-box"
        type="search"
        placeholder="По названию рукописи или ФИО автора"
      />

      <label for="editor-manuscript-date-order" class="basic-text-bold"> Сортировка по дате </label>
      <select id="editor-manuscript-date-order" v-model="dateOrder" class="enter-box">
        <option value="newest">Сначала новые</option>
        <option value="oldest">Сначала старые</option>
      </select>
    </div>

    <p v-if="isLoading" class="basic-text">Загрузка рукописей...</p>

    <p v-else-if="loadError" class="basic-text" role="alert">
      {{ loadError }}
    </p>

    <template v-else>
      <InWorkContainer
        v-if="mode === 'in_work'"
        :manuscripts="visibleManuscripts"
        @open="openManuscript"
      />

      <PublishedContainer
        v-else-if="mode === 'published'"
        :manuscripts="visibleManuscripts"
        @open="openManuscript"
      />

      <DeclinedContainer v-else :manuscripts="visibleManuscripts" @open="openManuscript" />
    </template>
  </section>
</template>
