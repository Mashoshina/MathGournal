<script setup>
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'

import ReviewerCover from '@/components/common/ReviewerCover.vue'
import TasksContent from '@/components/modules/reviewer_page/TasksContent.vue'
import ManuscriptsContent from '@/components/modules/reviewer_page/ManuscriptsContent.vue'
import InvitesContent from '@/components/modules/reviewer_page/InvitesContent.vue'
import { getManuscripts } from '@/api/gournalApi'
import { authState } from '@/stores/auth'

const route = useRoute()
const router = useRouter()

const manuscripts = ref([])
const isLoading = ref(true)
const loadError = ref('')

const currentUserId = computed(() => (authState.user?.id == null ? '' : String(authState.user.id)))

const activeSection = computed(() => {
  const sectionByRoute = {
    'reviewer-tasks': 'tasks',
    'reviewer-manuscripts': 'manuscripts',
    'reviewer-invites': 'invites',
  }

  return sectionByRoute[route.name] || 'tasks'
})

function idsFrom(value) {
  if (!Array.isArray(value)) return []

  return value
    .map((item) => (item && typeof item === 'object' ? item.id : item))
    .filter((id) => id !== undefined && id !== null && id !== '')
    .map(String)
}

const reviewerManuscripts = computed(() => {
  if (!currentUserId.value) return []

  return manuscripts.value.filter((manuscript) =>
    ['reviewers_invited', 'reviewers_accept', 'reviewers_declined'].some((field) =>
      idsFrom(manuscript[field]).includes(currentUserId.value),
    ),
  )
})

async function loadManuscripts() {
  isLoading.value = true
  loadError.value = ''

  if (!currentUserId.value) {
    manuscripts.value = []
    loadError.value = 'Не удалось определить текущего пользователя.'
    isLoading.value = false
    return
  }

  try {
    const { data } = await getManuscripts()

    if (!Array.isArray(data)) {
      throw new Error('Сервер вернул некорректный список рукописей.')
    }

    manuscripts.value = data
  } catch (error) {
    loadError.value =
      error.response?.data?.message || error.message || 'Не удалось загрузить рукописи рецензента.'
  } finally {
    isLoading.value = false
  }
}

function goHome() {
  router.push({ name: 'home' })
}

function goToSection(section) {
  const routeBySection = {
    tasks: 'reviewer-tasks',
    manuscripts: 'reviewer-manuscripts',
    invites: 'reviewer-invites',
  }

  const routeName = routeBySection[section]
  if (routeName) router.push({ name: routeName })
}

function openManuscript({ manuscript, mode }) {
  const routeNames = {
    tasks: 'reviewer-task',
    manuscripts: 'reviewer-manuscript',
    invites: 'reviewer-invite',
  }

  router.push({
    name: routeNames[activeSection.value],
    params: { manuscriptTitle: manuscript.manusc_title },
    query: { mode },
  })
}

watch(currentUserId, loadManuscripts, { immediate: true })
</script>

<template>
  <main class="reviewer-editor-page-body">
    <ReviewerCover
      :active-section="activeSection"
      @home="goHome"
      @tasks="goToSection('tasks')"
      @manuscripts="goToSection('manuscripts')"
      @invites="goToSection('invites')"
    />

    <section class="content-container reviewer-page-content">
      <p v-if="isLoading" class="basic-text" role="status">Загрузка рукописей...</p>

      <p v-else-if="loadError" class="basic-text" role="alert">
        {{ loadError }}
      </p>

      <template v-else>
        <TasksContent
          v-if="activeSection === 'tasks'"
          :manuscripts="reviewerManuscripts"
          :current-user-id="currentUserId"
          @open="openManuscript"
        />

        <ManuscriptsContent
          v-else-if="activeSection === 'manuscripts'"
          :manuscripts="reviewerManuscripts"
          :current-user-id="currentUserId"
          @open="openManuscript"
        />

        <InvitesContent
          v-else
          :manuscripts="reviewerManuscripts"
          :current-user-id="currentUserId"
          @open="openManuscript"
        />
      </template>
    </section>
  </main>
</template>

<style scoped>
.reviewer-page-content {
  position: relative;
  z-index: 1;
  margin-top: -180px;
}
</style>
