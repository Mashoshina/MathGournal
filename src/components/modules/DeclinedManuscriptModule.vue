<script setup>
import ManuscriptContentModule from '@/components/modules/profile_page/ManuscriptContentModule.vue'

defineProps({
  manuscript: { type: Object, required: true },
  currentUserId: { type: String, required: true },
})
</script>

<template>
  <ManuscriptContentModule :manuscript="manuscript" :current-user-id="currentUserId" read-only />
</template>
