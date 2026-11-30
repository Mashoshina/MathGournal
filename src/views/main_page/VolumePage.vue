<script setup>
import { onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import VueFeather from 'vue-feather'

import { getRealeses, getVolumes } from '@/api/gournalApi'
import VolumeRealese from '@/components/modules/main_page/VolumeRealese.vue'

const route = useRoute()
const router = useRouter()

const release = ref(null)
const volume = ref(null)
const isLoading = ref(true)
const loadError = ref('')

const isAuthenticated = ref(false)
const currentUserId = ref('')

function goBack() {
  router.push('/archive')
}

onMounted(async () => {
  isLoading.value = true
  loadError.value = ''

  try {
    const [{ data: releases }, { data: volumes }] = await Promise.all([getRealeses(), getVolumes()])

    release.value = releases.find((item) => item.id === route.params.releaseId) || null
    volume.value = volumes.find((item) => item.id === route.params.volumeId) || null

    if (!release.value || !volume.value) {
      throw new Error('Выпуск или том не найден.')
    }

    if (
      volume.value.rel_id !== release.value.id &&
      !release.value.vols_id?.includes(volume.value.id)
    ) {
      throw new Error('Указанный том не относится к выбранному выпуску.')
    }
  } catch (error) {
    loadError.value = error.message || 'Не удалось загрузить выпуск и том.'
  } finally {
    isLoading.value = false
  }
})
</script>

<template>
  <main class="main-page-content-container">
    <button type="button" class="text-button back-button" @click="goBack">
      <VueFeather type="arrow-left" size="18" aria-hidden="true" />
      <span class="basic-text-bold">Назад</span>
    </button>

    <p v-if="isLoading" class="basic-text">Загрузка выпуска...</p>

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
  </main>
</template>

<style scoped>
.breadcrumbs {
  align-items: center;
  flex-wrap: wrap;
}

.back-button {
  align-self: flex-start;
}
</style>
