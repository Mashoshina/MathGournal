<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { getManuscriptById, getUsers, getUserById, updateUser } from '@/api/gournalApi'
import { useRoute } from 'vue-router'

const props = defineProps({
  manuscriptId: {
    type: String,
    required: true,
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

const manuscript = ref(null)
const authors = ref([])
const currentUser = ref(null)
const loadError = ref(false)
const actionError = ref('')
const isUpdatingSaved = ref(false)
const route = useRoute()

async function loadManuscript() {
  loadError.value = false
  actionError.value = ''

  try {
    const [{ data: manuscriptData }, { data: users }] = await Promise.all([
      getManuscriptById(props.manuscriptId),
      getUsers(),
    ])

    manuscript.value = manuscriptData
    authors.value = users.filter((user) => manuscriptData.manusc_authors_id?.includes(user.id))

    if (props.isAuthenticated && props.currentUserId) {
      const { data: user } = await getUserById(props.currentUserId)
      currentUser.value = user
    } else {
      currentUser.value = null
    }
  } catch {
    manuscript.value = null
    currentUser.value = null
    loadError.value = true
  }
}

const coverUrl = computed(() =>
  manuscript.value?.manusc_cover ? `/${manuscript.value.manusc_cover}` : '',
)

const downloadUrl = computed(() =>
  manuscript.value?.manusc_files?.[0] ? `/${manuscript.value.manusc_files[0]}` : '',
)

const isSaved = computed(() =>
  Boolean(currentUser.value?.saved_manuscs?.includes(props.manuscriptId)),
)

const showSaveButton = computed(
  () => props.isAuthenticated && Boolean(props.currentUserId) && !isSaved.value,
)

const showRemoveButton = computed(
  () => props.isAuthenticated && Boolean(props.currentUserId) && isSaved.value,
)

onMounted(loadManuscript)

watch(() => props.manuscriptId, loadManuscript)

const parentBreadcrumbs = computed(() =>
  route.matched.flatMap((record) => {
    const breadcrumb = record.meta.breadcrumb
    if (!breadcrumb) return []

    const items = typeof breadcrumb === 'function' ? breadcrumb(route) : [breadcrumb]
    return Array.isArray(items) ? items : [items]
  }),
)

async function toggleSaved() {
  if (!currentUser.value || isUpdatingSaved.value) return

  isUpdatingSaved.value = true
  actionError.value = ''

  try {
    const savedIds = new Set(currentUser.value.saved_manuscs || [])

    if (savedIds.has(props.manuscriptId)) {
      savedIds.delete(props.manuscriptId)
    } else {
      savedIds.add(props.manuscriptId)
    }

    const { data } = await updateUser(props.currentUserId, {
      saved_manuscs: [...savedIds],
    })

    currentUser.value = data
  } catch (error) {
    actionError.value =
      error.response?.data?.message || error.message || 'Не удалось обновить сохранённые рукописи.'
  } finally {
    isUpdatingSaved.value = false
  }
}
</script>

<template>
  <article v-if="manuscript" class="manuscript-preview">
    <div class="manuscript-preview-info">
      <div class="content-block-vertical">
        <router-link
          :to="{
            path: `/${encodeURIComponent(manuscript.manusc_title)}`,
            query: {
              id: manuscript.id,
              crumbs: JSON.stringify(parentBreadcrumbs),
            },
          }"
          class="hyperlinks main"
        >
          {{ manuscript.manusc_title }}
        </router-link>

        <span class="basic-text-bold">Авторы:</span>
        <ul class="basic-text" style="color: black; margin: 0px">
          <li v-for="author in authors" :key="author.id">
            {{ author.last_name }} {{ author.first_name }} {{ author.patronymic }}
          </li>
        </ul>
      </div>

      <div class="content-block-horizontal" style="margin-top: auto; margin-left: auto">
        <button
          v-if="showSaveButton"
          type="button"
          class="text-button"
          :disabled="isUpdatingSaved"
          @click="toggleSaved"
        >
          <span class="basic-text-bold">
            {{ isUpdatingSaved ? 'Сохранение...' : 'Сохранить рукопись' }}
          </span>
        </button>

        <button
          v-if="showRemoveButton"
          type="button"
          class="text-button"
          :disabled="isUpdatingSaved"
          @click="toggleSaved"
        >
          <span class="basic-text-bold">
            {{ isUpdatingSaved ? 'Обновление...' : 'Убрать из сохранённых' }}
          </span>
        </button>

        <p v-if="actionError" class="basic-text" role="alert">{{ actionError }}</p>

        <a
          v-if="downloadUrl"
          :href="downloadUrl"
          download
          class="text-button"
          style="text-decoration: none; margin-top: auto; margin-left: auto"
        >
          <span class="basic-text-bold">Скачать рукопись</span>
        </a>
      </div>
    </div>

    <img v-if="coverUrl" :src="coverUrl" :alt="manuscript.manusc_title" class="manusc-cover" />
  </article>

  <span v-else-if="loadError" class="basic-text">Не удалось загрузить рукопись</span>
  <span v-else class="basic-text">Загрузка рукописи...</span>
</template>

<style scoped>
.manuscript-preview {
  display: flex;
  flex-direction: row;
  align-items: center;
  justify-content: flex-start;
  gap: 48px;
  box-sizing: border-box;
  width: 100%;
  height: fit-content;
  padding: 16px 32px;
  background: transparent;
  border-bottom: 2px solid var(--soft-purple);
}

.manuscript-preview-info {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  justify-content: flex-end;
  gap: 16px;
  width: 100%;
  height: fit-content;
  background: transparent;
}

.manusc-cover {
  width: 255px;
  height: 140px;
  flex: 0 0 255px;
  object-fit: cover;
  border: 2px solid var(--purple-main);
  border-radius: 8px;
  background: var(--primary-gray);
}

.manuscript-authors {
  margin: 0;
  padding-left: 20px;
}

.manuscript-actions {
  gap: 16px;
}

.manuscript-download {
  text-decoration: none;
}

@media (max-width: 1000px) {
  .manuscript-preview {
    gap: 16px;
    padding: 8px 16px;
  }

  .manuscript-preview-info {
    gap: 8px;
  }

  .manusc-cover {
    width: 125px;
    height: 70px;
    flex-basis: 125px;
  }

  .manuscript-actions {
    gap: 8px;
  }
}

@media (max-width: 800px) {
  .manusc-cover {
    display: none;
  }
}
</style>
