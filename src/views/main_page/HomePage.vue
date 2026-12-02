<script setup>
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { authState } from '@/stores/auth'

import MainCover from '@/components/common/MainCover.vue'
import MainDescription from '@/components/modules/main_page/MainDescription.vue'
import VolumeRealese from '@/components/modules/main_page/VolumeRealese.vue'
import { getLastRealese, getLastVolumes } from '@/api/gournalApi'

const release = ref(null)
const volume = ref(null)
const isLoading = ref(true)
const loadError = ref('')
const router = useRouter()

// Пока авторизация ещё не подключена к странице.
const isAuthenticated = computed(() => authState.isAuthenticated)
const currentUserId = computed(() => authState.user?.id || '')

onMounted(async () => {
  try {
    const [latestRelease, latestVolume] = await Promise.all([getLastRealese(), getLastVolumes()])

    release.value = latestRelease
    volume.value = latestVolume
  } catch (error) {
    loadError.value = error.message || 'Не удалось загрузить данные выпуска и тома.'
  } finally {
    isLoading.value = false
  }
})

function goToCurrentVolume() {
  router.push({ name: 'current-volume' })
}

function openArchive() {
  router.push({ name: 'archive' })
}

function openAbout() {
  router.push({ name: 'about-us' })
}

function openManuscriptSubmission() {
  router.push({
    name: authState.isAuthenticated ? 'add-manuscript' : 'auth-enter',
  })
}
</script>

<template>
  <main class="main-page-central-body">
    <MainCover
      @current-volume="goToCurrentVolume"
      @archive="openArchive"
      @about="openAbout"
      @submit-manuscript="openManuscriptSubmission"
    />
    <div class="main-page-content-container">
      <MainDescription />
      <span class="text-h2"> Текущий выпуск и том </span>
      <p v-if="isLoading" class="basic-text">Загрузка последнего выпуска...</p>

      <p v-else-if="loadError" class="basic-text" role="alert">
        {{ loadError }}
      </p>

      <VolumeRealese
        v-else-if="release && volume"
        :release="release"
        :volume="volume"
        :is-authenticated="isAuthenticated"
        :current-user-id="currentUserId"
      />
    </div>
  </main>
</template>
