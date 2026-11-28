<script setup>
import { computed } from 'vue'
import { useRouter } from 'vue-router'

const props = defineProps({
  isAuthenticated: {
    type: Boolean,
    default: false,
  },
  roles: {
    type: Array,
    default: () => [],
  },
})

const router = useRouter()

const canOpenRolePages = computed(
  () => props.isAuthenticated && !props.roles.includes('admin') && !props.roles.includes('author'),
)

const canOpenEditorPage = computed(
  () =>
    canOpenRolePages.value && props.roles.some((role) => ['editor', 'main_editor'].includes(role)),
)

const canOpenReviewerPage = computed(
  () => canOpenRolePages.value && props.roles.includes('reviewer'),
)

function openHomePage() {
  router.push('/home')
}

function showPlaceholder(sectionName) {
  console.info(`Раздел «${sectionName}» пока не подключён`)
}
</script>

<template>
  <nav class="main_header_bar" aria-label="Главная навигация">
    <button type="button" class="text-button" @click="showPlaceholder('Поиск')">
      <span class="basic-text-bold">Поиск</span>
    </button>

    <button type="button" class="text-button" @click="openHomePage">
      <span class="basic-text-bold">Главная страница</span>
    </button>

    <button
      v-if="canOpenEditorPage"
      type="button"
      class="text-button main-navigation-role-item"
      @click="showPlaceholder('Страница редактора')"
    >
      <span class="basic-text-bold">Страница редактора</span>
    </button>

    <button
      v-if="canOpenReviewerPage"
      type="button"
      class="text-button main-navigation-role-item"
      @click="showPlaceholder('Страница рецензента')"
    >
      <span class="basic-text-bold">Страница рецензента</span>
    </button>
  </nav>
</template>

<style scoped>
.main_header_bar {
  display: flex;
  flex-flow: row wrap;
  align-items: center;
  justify-content: flex-start;
  gap: 16px;
  box-sizing: border-box;
  width: 100%;
  height: fit-content;
  padding: 16px 50px;
  background: #ffffff;
  border-bottom: 2px solid var(--soft-purple);
}

@media (max-width: 1100px) {
  .main_header_bar {
    gap: 8px;
    padding: 8px 24px;
  }

  .main-navigation-role-item {
    display: none;
  }
}
</style>
