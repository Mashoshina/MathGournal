<script setup>
import { computed, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import VueFeather from 'vue-feather'
import { authState } from '@/stores/auth'

import { getRealeses, getVolumes } from '@/api/gournalApi'
import VolumeRealese from '@/components/modules/main_page/VolumeRealese.vue'

const route = useRoute()
const router = useRouter()

const release = ref(null)
const volume = ref(null)
const isLoading = ref(true)
const loadError = ref('')

const isAuthenticated = computed(() => authState.isAuthenticated)
const currentUserId = computed(() => authState.user?.id || '')

function goBack() {
  router.push('/archive')
}

onMounted(async () => {
  isLoading.value = true
  loadError.value = ''

  try {
    const match = route.params.archiveKey.match(/^realese(\d+)_volume(\d+)$/i)

    if (!match) {
      throw new Error('Некорректный адрес тома и выпуска.')
    }

    const [, releaseNumber, volumeNumber] = match
    const [{ data: releases }, { data: volumes }] = await Promise.all([getRealeses(), getVolumes()])

    const matchingReleases = releases.filter(
      (item) => item.rel_state === 'publish' && Number(item.rel_num) === Number(releaseNumber),
    )

    const matchingPairs = matchingReleases.flatMap((item) => {
      const matchingVolumes = volumes.filter(
        (volumeItem) =>
          volumeItem.vol_state === 'publish' &&
          Number(volumeItem.vol_num) === Number(volumeNumber) &&
          (volumeItem.rel_id === item.id || item.vols_id?.includes(volumeItem.id)),
      )

      return matchingVolumes.map((volumeItem) => ({
        release: item,
        volume: volumeItem,
      }))
    })

    if (matchingPairs.length === 0) {
      throw new Error('Том или выпуск не найден.')
    }

    if (matchingPairs.length > 1) {
      throw new Error(
        'Найдено несколько выпусков с такими номерами. Для однозначного адреса добавьте год выпуска.',
      )
    }

    release.value = matchingPairs[0].release
    volume.value = matchingPairs[0].volume
  } catch (error) {
    loadError.value = error.message || 'Не удалось загрузить том и выпуск.'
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
