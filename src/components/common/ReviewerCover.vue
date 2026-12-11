<!-------------------------------------------
              REVIEWER COVER
  Адаптивный переиспользуемый компонент обложки рецензента (desktop).
--------------------------------------------->

<script setup>
import { ref, watch } from 'vue'

const props = defineProps({
  activeSection: {
    type: String,
    default: 'tasks',
  },
})

const emit = defineEmits(['home', 'tasks', 'manuscripts', 'invites'])
const activeSection = ref(props.activeSection)

watch(
  () => props.activeSection,
  (section) => {
    activeSection.value = section
  },
)

function selectSection(section) {
  activeSection.value = section
  emit(section)
}

function goHome() {
  emit('home')
}
</script>

<template>
  <section class="reviewer-cover">
    <!-- Хлебные крошки -->
    <div class="reviewer-cover-breadcrumbs">
      <a href="/" class="hyperlinks" @click.prevent="goHome"> Главная > </a>
    </div>

    <!-- Заголовок страницы -->
    <h1 class="text-h1 reviewer-cover-title">Страница рецензента</h1>

    <!-- Навигация по разделам рецензента -->
    <div class="content-block-horizontal">
      <button
        type="button"
        class="navigation-big"
        :class="{ 'is-pressed': activeSection === 'tasks' }"
        :aria-pressed="activeSection === 'tasks'"
        @click="selectSection('tasks')"
      >
        <span class="text-h2">Текущие задачи</span>
      </button>

      <button
        type="button"
        class="navigation-big"
        :class="{ 'is-pressed': activeSection === 'manuscripts' }"
        :aria-pressed="activeSection === 'manuscripts'"
        @click="selectSection('manuscripts')"
      >
        <span class="text-h2">Рукописи</span>
      </button>

      <button
        type="button"
        class="navigation-big"
        :class="{ 'is-pressed': activeSection === 'invites' }"
        :aria-pressed="activeSection === 'invites'"
        @click="selectSection('invites')"
      >
        <span class="text-h2">Приглашения</span>
      </button>
    </div>
  </section>
</template>

<style scoped>
/* Основная обложка рецензента */
.reviewer-cover {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  justify-content: flex-start;
  width: 100%;
  height: fit-content;
  box-sizing: border-box;
  padding: 24px 50px 240px;
  gap: 16px;
  background: var(--green-gradient);
}

/* Хлебные крошки */
.reviewer-cover-breadcrumbs {
  display: flex;
  align-items: center;
  width: 100%;
}

.reviewer-cover-breadcrumbs .hyperlinks {
  color: white;
}

/* Заголовок страницы */
.reviewer-cover-title {
  color: white;
}

/* Навигация */
.reviewer-cover-navigation {
  width: 100%;
  align-items: center;
  gap: 16px;
}

/* Кнопки навигации */
.reviewer-cover-navigation .navigation-big {
  width: auto;
  flex: auto;
  background: transparent;
  color: white;
}
</style>
