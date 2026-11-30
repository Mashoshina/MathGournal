<script setup>
import { useRouter } from 'vue-router'

const router = useRouter()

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

    <span class="text-h2">Прочее</span>

    <section id="sitemap" class="content-block-vertical">
      <span class="text-h2">Карта сайта</span>
      <pre class="basic-text">
            Главная
            &nbsp;&nbsp;&nbsp;&nbsp;Текущий выпуск
            &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;Просмотр рукописей
            &nbsp;&nbsp;&nbsp;&nbsp;Архив
            &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;Просмотр всех томов и выпусков
            &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;Просмотр рукописей
            Поиск
            О нас
            &nbsp;&nbsp;&nbsp;&nbsp;Политики
            &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;Политика разделов журнала
            &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;Политика открытого доступа
            &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;Политика проверки на плагиат
            &nbsp;&nbsp;&nbsp;&nbsp;Отправка статей
            &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;Отправка статей через интернет
            &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;Руководство для авторов
            &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;Правила рецензирования
            &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;Заявление о конфиденциальности
            &nbsp;&nbsp;&nbsp;&nbsp;Люди
            &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;Контакты
            &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;Редакция
            &nbsp;&nbsp;&nbsp;&nbsp;Прочее
            &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;Карта сайта
            &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;Об издательской системе
            &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;Спонсоры и издатель
            Профиль
            &nbsp;&nbsp;&nbsp;&nbsp;Уведомления и настройки уведомлений
            &nbsp;&nbsp;&nbsp;&nbsp;Сведения
            &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;изменить сведения
            Страница редактора
            Страница рецензента
      </pre>
    </section>

    <section id="publishing-system" class="content-block-vertical">
      <span class="text-h2">Об издательской системе</span>
      <span class="basic-text">
        Этот журнал использует Open Journal Systems 2.4.8.0 — программное обеспечение с открытым
        исходным кодом для управления журналами и их публикации. Оно разработано и распространяется
        Public Knowledge Project по лицензии GNU General Public License.
      </span>
      <img
        src="/edprocesslarge.png"
        alt="Процесс редакционной обработки статьи"
        class="publishing-process-image"
      />
    </section>

    <section id="sponsors" class="content-block-vertical">
      <span class="text-h2">Спонсоры и издатель журнала</span>
      <span class="basic-text">Челябинск, ул. Братьев Кашириных, 129.</span>
      <a href="https://www.csu.ru/en/" target="_blank" rel="noopener noreferrer" class="hyperlinks">
        Chelyabinsk State University
      </a>
    </section>
  </main>
</template>

<style scoped>
.sitemap-list {
  padding-left: 24px;
}

.publishing-process-image {
  display: block;
  width: auto;
  max-width: 100%;
  height: auto;
  object-fit: contain;
  align-self: flex-start;
}
</style>
