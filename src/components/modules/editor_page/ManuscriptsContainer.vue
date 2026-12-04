<script setup>
import ManuscriptPreview from '@/components/editor/ManuscriptPreview.vue'

defineProps({
  /**
   * Элементы вида:
   * {
   *   manuscript: { id, manusc_title, ... },
   *   taskLabel: 'Пригласить рецензентов' | 'Опубликовано' | ...
   * }
   */
  manuscripts: {
    type: Array,
    default: () => [],
    validator: (items) =>
      items.every(
        (item) =>
          item && typeof item === 'object' && item.manuscript && typeof item.taskLabel === 'string',
      ),
  },
  // Тема передаётся сверху от layout-а.
  theme: {
    type: String,
    default: 'editor',
    validator: (value) => ['editor', 'reviewer'].includes(value),
  },
})

const emit = defineEmits(['open'])

function openManuscript(manuscript) {
  emit('open', manuscript)
}
</script>

<template>
  <div class="scroll-container">
    <ManuscriptPreview
      v-for="item in manuscripts"
      :key="item.manuscript.id"
      :manuscript="item.manuscript"
      :task-label="item.taskLabel"
      :theme="theme"
      @open="openManuscript"
    />

    <p v-if="manuscripts.length === 0" class="basic-text">Рукописей для отображения нет.</p>
  </div>
</template>
