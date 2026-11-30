<script setup>
import { useRouter } from 'vue-router'

const router = useRouter()

const documents = [
  { label: 'Правила оформления статей в ЧФМЖ', path: '/documents/rules_ru.pdf' },
  { label: 'Образец оформления в LaTeX', path: '/documents/CPHMJ2022.zip' },
  { label: 'Стилевой файл cpmj.sty', path: '/documents/CPMJ.STY' },
  {
    label: 'Свидетельство о регистрации СМИ в Роскомнадзоре',
    path: '/documents/roskom_cpmj.pdf',
  },
  {
    label: 'Свидетельство о регистрации в Национальном агентстве ISSN',
    path: '/documents/svidet_cpmj.pdf',
  },
]

function goBack() {
  if (router.options.history.state.back) router.back()
  else router.push('/about-us')
}
</script>

<template>
  <main class="main-page-content-container">
    <button type="button" class="text-button" @click="goBack">
      <span class="basic-text-bold">← Назад</span>
    </button>

    <span class="text-h2">Отправка статей</span>

    <section id="online-submission" class="content-block-vertical">
      <span class="text-h2">Отправка статей через интернет</span>
      <span class="basic-text">
        Чтобы отправлять статьи, необходимо авторизоваться на сайте под своей учётной записью. Если
        у вас нет учётной записи, зарегистрируйтесь в разделе «Войти».
      </span>
    </section>

    <section id="author-guide" class="content-block-vertical">
      <span class="text-h2">Руководства для авторов</span>
      <div class="content-block-vertical">
        <a
          v-for="document in documents"
          :key="document.path"
          :href="document.path"
          :download="document.path.split('/').pop()"
          class="hyperlinks"
        >
          {{ document.label }}
        </a>
      </div>
    </section>

    <section class="content-block-vertical">
      <span class="text-h2">Контрольный список подготовки статьи к отправке</span>
      <span class="basic-text">
        Перед отправкой авторы должны проверить соответствие статьи требованиям. Статьи, не
        соответствующие им, могут быть возвращены авторам.
      </span>
      <ol class="basic-text" style="margin: 0px">
        <li>Статья ранее не публиковалась и не отправлена на рассмотрение в другой журнал.</li>
        <li>Файл представлен в формате LaTeX или, по согласованию с редакцией, Word.</li>
        <li>
          Текст, заголовок, аннотация, ключевые слова, рисунки и литература оформлены по правилам
          ЧФМЖ.
        </li>
        <li>Приложен перевод на английский язык заголовка, аннотации и ключевых слов.</li>
        <li>Литература на английском языке оформлена по правилам ЧФМЖ.</li>
        <li>Приложены сведения об авторах на русском и английском языках.</li>
      </ol>
    </section>

    <section id="review-policy" class="content-block-vertical">
      <span class="text-h2">Правила рецензирования</span>
      <span class="basic-text">
        Принятая к рассмотрению статья направляется на анонимное рецензирование. По его результатам
        редколлегия принимает решение о возможности публикации и сообщает его автору.
      </span>
    </section>

    <section id="privacy" class="content-block-vertical">
      <span class="text-h2">Заявление о конфиденциальности</span>
      <span class="basic-text">
        Имена и адреса электронной почты, введённые на сайте журнала, используются исключительно для
        обозначенных журналом целей и не передаются другим лицам или организациям.
      </span>
    </section>
  </main>
</template>

<style scoped>
.checklist {
  padding-left: 24px;
}
</style>
