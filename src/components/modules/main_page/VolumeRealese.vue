<script setup>
import { computed } from 'vue'

import VolumesThemes from './VolumesThemes.vue'

const props = defineProps({
  release: {
    type: Object,
    required: true,
  },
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

const readableSections = computed(() =>
  (props.volume?.vol_sections ?? []).map((section) => sectionNames[section] || section).join(', '),
)

const coverUrl = computed(() => {
  if (!props.volume?.vol_cover) return ''
  return `/${props.volume.vol_cover.replace(/^\/+/, '')}`
})
</script>

<template>
  <section class="content-block-vertical">
    <div class="content-block-horizontal">
      <img
        v-if="coverUrl"
        :src="coverUrl"
        :alt="`Обложка тома ${volume.vol_num}`"
        class="volume-cover"
      />

      <div class="content-block-vertical volume-info">
        <span class="text-h2">
          Том {{ release.rel_num }} ({{ release.rel_year }}) | Выпуск {{ volume.vol_num }}
        </span>

        <div>
          <span class="basic-text-bold">Дата публикации тома: </span>
          <span class="basic-text">{{ release.rel_date }}</span>
        </div>

        <div>
          <span class="basic-text-bold">Дата публикации выпуска: </span>
          <span class="basic-text">{{ volume.vol_date }}</span>
        </div>

        <div v-if="volume.vol_sections?.length">
          <span class="basic-text-bold">Разделы: </span>
          <span class="basic-text">{{ readableSections }}</span>
        </div>
      </div>
    </div>

    <VolumesThemes
      :volume="volume"
      :is-authenticated="isAuthenticated"
      :current-user-id="currentUserId"
    />
  </section>
</template>

<style scoped>
.volume-cover {
  width: auto;
  max-width: 255px;
  height: 140px;
  object-fit: cover;
  object-position: center;
  border: 2px solid var(--purple-main);
  border-radius: 8px;
  background: var(--primary-gray);
  flex-shrink: 0;
}

.volume-info {
  flex: 1;
  min-width: 0;
}

@media (max-width: 768px) {
  .volume-cover {
    max-width: 125px;
    height: 70px;
  }
}
</style>
