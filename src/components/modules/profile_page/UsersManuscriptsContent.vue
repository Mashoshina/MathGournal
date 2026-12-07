<script setup>
/* Модуль представления информации о рукописи */
import PublishedManuscriptModule from '@/components/modules/PublishedManuscriptModule.vue'
import DeclinedManuscriptModule from '@/components/modules/DeclinedManuscriptModule.vue'
import InWorkUserManuscriptModule from './InWorkUserManuscriptModule.vue'

defineProps({
  manuscript: {
    type: Object,
    required: true,
  },
  currentUserId: {
    type: String,
    required: true,
  },
})

const emit = defineEmits(['updated'])
</script>

<template>
  <PublishedManuscriptModule
    v-if="manuscript.manusc_state === 'publish'"
    :manuscript="manuscript"
    :current-user-id="currentUserId"
  />
  <DeclinedManuscriptModule
    v-else-if="manuscript.manusc_state === 'declined'"
    :manuscript="manuscript"
    :current-user-id="currentUserId"
  />
  <InWorkUserManuscriptModule
    v-else-if="manuscript.manusc_state === 'in_work'"
    :manuscript="manuscript"
    :current-user-id="currentUserId"
    @updated="emit('updated', $event)"
  />
  <p v-else class="basic-text">Неизвестный статус рукописи.</p>
</template>
