<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'

import ReviewerCover from '@/components/common/ReviewerCover.vue'
import PublishedManuscriptModule from '@/components/modules/PublishedManuscriptModule.vue'
import DeclinedManuscriptModule from '@/components/modules/DeclinedManuscriptModule.vue'
import InWorkManuscriptContent from '@/components/modules/reviewer_page/InWorkManuscriptContent.vue'
import InviteDetailsContent from '@/components/modules/reviewer_page/InviteDetailsContent.vue'
import { getManuscripts } from '@/api/gournalApi'
import { authState } from '@/stores/auth'

const route = useRoute()
const router = useRouter()

const manuscript = ref(null)
const isLoading = ref(true)
const loadError = ref('')

const currentUserId = computed(() => String(authState.user?.id || ''))

const manuscriptTitle = computed(() => {
  const title = route.params.manuscriptTitle
  return Array.isArray(title) ? title[0] : String(title || '')
})

const mode = computed(() => String(route.query.mode || ''))

const activeSection = computed(() => {
  if (route.path.startsWith('/reviewer/manuscripts')) return 'manuscripts'
  if (route.path.startsWith('/reviewer/invites')) return 'invites'
  return 'tasks'
})

async function loadManuscript() {
  const requestedTitle = manuscriptTitle.value
  isLoading.value = true
  loadError.value = ''
  manuscript.value = null

  try {
    const { data } = await getManuscripts()
    const found = data.find((item) => item.manusc_title === requestedTitle)

    if (requestedTitle !== manuscriptTitle.value) return
    manuscript.value = found || null

    if (!manuscript.value) {
      loadError.value = `Рукопись «${requestedTitle}» не найдена`
    }
  } catch (loadErrorValue) {
    loadError.value =
      loadErrorValue.response?.data?.message ||
      loadErrorValue.message ||
      'Не удалось загрузить рукопись.'
  } finally {
    isLoading.value = false
  }
}

function goHome() {
  router.push({ name: 'home' })
}

function goToSection(section) {
  const names = {
    tasks: 'reviewer-tasks',
    manuscripts: 'reviewer-manuscripts',
    invites: 'reviewer-invites',
  }

  router.push({ name: names[section] })
}

function updateManuscript(value) {
  manuscript.value = value
}

watch(manuscriptTitle, loadManuscript)
onMounted(loadManuscript)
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

    <div class="content-container reviewer-page-content">
      <p v-if="isLoading" class="basic-text">Загрузка рукописи...</p>
      <p v-else-if="loadError" class="basic-text" role="alert">
        {{ loadError }}
      </p>

      <template v-else-if="manuscript">
        <InviteDetailsContent
          v-if="mode === 'current_invite' || mode === 'declined_invite'"
          :manuscript="manuscript"
          :current-user-id="currentUserId"
          :mode="mode"
          @updated="updateManuscript"
        />

        <PublishedManuscriptModule
          v-else-if="manuscript.manusc_state === 'publish'"
          :key="`published-${manuscript.id}`"
          :manuscript="manuscript"
          :current-user-id="currentUserId"
          mode="reviewer"
        />

        <DeclinedManuscriptModule
          v-else-if="manuscript.manusc_state === 'declined'"
          :key="`declined-${manuscript.id}`"
          :manuscript="manuscript"
          :current-user-id="currentUserId"
          mode="reviewer"
        />

        <InWorkManuscriptContent
          v-else-if="manuscript.manusc_state === 'in_work'"
          :key="`in-work-${manuscript.id}`"
          :manuscript="manuscript"
          :current-user-id="currentUserId"
        />
      </template>
    </div>
  </main>
</template>

<style scoped>
.reviewer-page-content {
  position: relative;
  z-index: 1;
  margin-top: -180px;
}
</style>
