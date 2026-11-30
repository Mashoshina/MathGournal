<script setup>
import { useRouter } from 'vue-router'

const router = useRouter()

const groups = [
  {
    title: 'Политики',
    links: [
      { label: 'Политика разделов журнала', to: '/gournal-politic#section-policy' },
      { label: 'Политика открытого доступа', to: '/gournal-politic#open-access' },
      { label: 'Политика проверки на плагиат', to: '/gournal-politic#plagiarism' },
    ],
  },
  {
    title: 'Отправка статей',
    links: [
      {
        label: 'Отправка статей через интернет',
        to: '/about-manuscript-sending#online-submission',
      },
      { label: 'Руководство для авторов', to: '/about-manuscript-sending#author-guide' },
      { label: 'Правила рецензирования', to: '/about-manuscript-sending#review-policy' },
      { label: 'Заявления о конфиденциальности', to: '/about-manuscript-sending#privacy' },
    ],
  },
  {
    title: 'Люди',
    links: [
      { label: 'Контакты', to: '/gournal-contacts#contacts' },
      { label: 'Редакция', to: '/gournal-contacts#editorial-board' },
    ],
  },
  {
    title: 'Прочее',
    links: [
      { label: 'Карта сайта', to: '/about-other#sitemap' },
      { label: 'Об издательской системе', to: '/about-other#publishing-system' },
      { label: 'Спонсоры и издатель журнала', to: '/about-other#sponsors' },
    ],
  },
]

function goBack() {
  if (router.options.history.state.back) router.back()
  else router.push('/home')
}
</script>

<template>
  <main class="main-page-content-container">
    <button type="button" class="text-button" @click="goBack">
      <span class="basic-text-bold">← Назад</span>
    </button>

    <span class="text-h2">О нас</span>

    <section v-for="group in groups" :key="group.title" class="content-block-vertical about-group">
      <span class="text-h2">{{ group.title }}</span>
      <RouterLink v-for="link in group.links" :key="link.to" :to="link.to" class="hyperlinks">
        {{ link.label }}
      </RouterLink>
    </section>
  </main>
</template>

<style scoped>
.about-group {
  width: 100%;
}
</style>
