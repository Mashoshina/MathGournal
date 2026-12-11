<script setup>
import ProfileManuscriptContent from '@/components/modules/profile_page/ManuscriptContentModule.vue'
import EditorManuscriptContent from '@/components/modules/editor_page/ManuscriptContentModule.vue'
import ReviewerManuscriptContent from '@/components/modules/reviewer_page/ManuscriptContentModule.vue'

defineProps({
  manuscript: { type: Object, required: true },
  currentUserId: { type: String, required: true },
  mode: {
    type: String,
    default: 'profile',
    validator: (value) => ['profile', 'editor', 'reviewer'].includes(value),
  },
})
</script>

<template>
  <ReviewerManuscriptContent
    v-if="mode === 'reviewer'"
    :manuscript="manuscript"
    :current-user-id="currentUserId"
  />

  <EditorManuscriptContent
    v-else-if="mode === 'editor'"
    :manuscript="manuscript"
    :current-user-id="currentUserId"
  />

  <ProfileManuscriptContent
    v-else
    :manuscript="manuscript"
    :current-user-id="currentUserId"
    read-only
  />
</template>
