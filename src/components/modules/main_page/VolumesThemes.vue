<script setup>
import { computed, ref, watch } from 'vue'

import { getManuscriptsInVolume } from '@/api/gournalApi'
import MainManuscriptPreview from './MainManuscriptPreview.vue'

const props = defineProps({
  volume: {
    type: Object,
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

const sectionNames = {
  congrat: 'Поздравительный',
  astronomy: 'Астрономия',
  dyn_multi_media: 'Динамика многофазных сред',
  math: 'Математика',
  math_model: 'Математическое моделирование',
  mechanic: 'Механика',
  it: 'Информатика, вычислительная техника и управление',
  physic: 'Физика',
}

const manuscripts = ref([])
const isLoading = ref(false)
const loadError = ref('')

const sectionCodes = computed(() => {
  const sections = Array.isArray(props.volume?.vol_sections) ? [...props.volume.vol_sections] : []

  for (const manuscript of manuscripts.value) {
    const section = manuscript.manusc_section

    if (section && !sections.includes(section)) {
      sections.push(section)
    }
  }

  return sections
})

const sectionsWithManuscripts = computed(() =>
  sectionCodes.value
    .filter((code) => sectionNames[code])
    .map((code) => ({
      code,
      title: sectionNames[code],
      manuscripts: manuscripts.value.filter((manuscript) => manuscript.manusc_section === code),
    })),
)

async function loadManuscripts() {
  manuscripts.value = []
  loadError.value = ''

  if (!props.volume?.id) {
    loadError.value = 'Не удалось определить том.'
    return
  }

  isLoading.value = true

  try {
    manuscripts.value = await getManuscriptsInVolume(props.volume)
  } catch (error) {
    loadError.value = error.message || 'Не удалось загрузить рукописи тома.'
  } finally {
    isLoading.value = false
  }
}

watch(() => props.volume, loadManuscripts, { immediate: true })
</script>

<template>
  <div class="content-block-vertical">
    <span v-if="isLoading" class="basic-text">Загрузка рукописей тома...</span>

    <span v-else-if="loadError" class="basic-text" role="alert">
      {{ loadError }}
    </span>

    <div
      v-else
      v-for="section in sectionsWithManuscripts"
      :key="section.code"
      class="content-block-vertical"
    >
      <span class="text-h2">{{ section.title }}</span>

      <div class="content-block-vertical">
        <MainManuscriptPreview
          v-for="manuscript in section.manuscripts"
          :key="manuscript.id"
          :manuscript-id="manuscript.id"
          :is-authenticated="isAuthenticated"
          :current-user-id="currentUserId"
        />

        <p v-if="section.manuscripts.length === 0" class="basic-text">
          В этом разделе пока нет рукописей.
        </p>
      </div>
    </div>
  </div>
</template>
