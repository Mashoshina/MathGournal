<script setup>
import { computed, onMounted, ref, watch } from 'vue'

import PreviewsContainer from './PreviewsContainer.vue'
import { getUsers } from '@/api/gournalApi'
import { formatUserName } from '@/utils/manuscriptPresentation'

const props = defineProps({
  manuscripts: {
    type: Array,
    default: () => [],
  },
  currentUserId: {
    type: String,
    required: true,
  },
})

const emit = defineEmits(['open'])

const searchQuery = ref('')
const dateOrder = ref('newest')
const users = ref([])
const loadError = ref('')

function idsFrom(value) {
  if (!Array.isArray(value)) return []

  return value
    .map((item) => (item && typeof item === 'object' ? item.id : item))
    .filter((id) => id !== undefined && id !== null && id !== '')
    .map(String)
}

const usersById = computed(() => new Map(users.value.map((user) => [String(user.id), user])))

const selectedManuscripts = computed(() => {
  const reviewerId = String(props.currentUserId)
  const query = searchQuery.value.trim().toLocaleLowerCase()

  return [...props.manuscripts]
    .filter((manuscript) => idsFrom(manuscript.reviewers_declined).includes(reviewerId))
    .filter((manuscript) => {
      if (!query) return true

      if (
        String(manuscript.manusc_title || '')
          .toLocaleLowerCase()
          .includes(query)
      ) {
        return true
      }

      return (manuscript.manusc_authors_id || []).some((authorId) => {
        const author = usersById.value.get(String(authorId))
        if (!author) return false

        return [
          author.last_name,
          author.first_name,
          author.patronymic,
          formatUserName(author),
        ].some((value) =>
          String(value || '')
            .toLocaleLowerCase()
            .includes(query),
        )
      })
    })
    .sort((first, second) => {
      const comparison = String(first.manusc_date_sent || '').localeCompare(
        String(second.manusc_date_sent || ''),
      )

      return dateOrder.value === 'newest' ? -comparison : comparison
    })
})

async function loadUsers() {
  loadError.value = ''

  try {
    const { data } = await getUsers()
    users.value = Array.isArray(data) ? data : []
  } catch (error) {
    loadError.value =
      error.response?.data?.message || error.message || 'Не удалось загрузить данные авторов.'
  }
}

function openManuscript(payload) {
  emit('open', payload)
}

onMounted(loadUsers)
watch(() => props.manuscripts, loadUsers)
</script>

<template>
  <section class="content-block-vertical">
    <h2 class="text-h2">Поиск приглашений</h2>

    <input
      v-model="searchQuery"
      class="enter-box"
      type="search"
      placeholder="По названию рукописи или ФИО автора"
      aria-label="Поиск приглашений"
    />

    <label class="content-block-vertical">
      <span class="basic-text-bold">Сортировка по дате отправки</span>
      <select v-model="dateOrder" class="enter-box">
        <option value="newest">Сначала новые</option>
        <option value="oldest">Сначала старые</option>
      </select>
    </label>

    <p v-if="loadError" class="basic-text" role="alert">
      {{ loadError }}
    </p>

    <PreviewsContainer
      :manuscripts="selectedManuscripts"
      mode="declined_invite"
      @open="openManuscript"
    />
  </section>
</template>
