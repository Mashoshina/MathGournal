<script setup>
import ReviewerManuscriptPreview from '@/components/reviewer_page/ReviewerManuscriptPreview.vue'

defineProps({
  manuscripts: {
    type: Array,
    default: () => [],
  },
  mode: {
    type: String,
    required: true,
  },
})

const emit = defineEmits(['open'])

function openManuscript(payload) {
  emit('open', payload)
}
</script>

<template>
  <div class="scroll-container">
    <ul v-if="manuscripts.length" class="reviewer-previews-list">
      <li
        v-for="manuscript in manuscripts"
        :key="String(manuscript.id)"
        class="reviewer-preview-item"
      >
        <ReviewerManuscriptPreview :manuscript="manuscript" :mode="mode" @open="openManuscript" />
      </li>
    </ul>

    <p v-else class="basic-text">Рукописей для отображения нет.</p>
  </div>
</template>

<style scoped>
.reviewer-previews-list {
  display: flex;
  flex-direction: column;
  gap: 16px;
  width: 100%;
  margin: 0;
  padding: 0;
  list-style: none;
}

.reviewer-preview-item {
  width: 100%;
}
</style>
