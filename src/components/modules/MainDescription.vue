<script setup>
// Модуль содержит только статичный текст и PDF-ссылку,
// поэтому дополнительная логика и реактивные данные не нужны.
</script>

<template>
  <section class="main-description theme-main content-block-vertical">
    <span class="text-h2" style="color: black">О журнале</span>

    <div class="basic-text" style="color: black">
      <span>
        «Челябинский физико-математический журнал» является продолжением выпускавшихся с 1991 по
        2015 год серий «Математика. Механика. Информатика» и «Физика» журнала «Вестник Челябинского
        государственного университета».
      </span>

      <span>
        Журнал публикует научные статьи на русском и английском языках по всем основным разделам
        математики, механики, астрономии, физики, информатики, вычислительной техники и управления.
      </span>

      <span>
        Предназначен для научных работников, преподавателей, аспирантов и студентов старших курсов.
      </span>

      <span>
        Журнал издается с 2016 года, периодичность — 4 раза в год, в печатном и электронном виде.
      </span>
    </div>

    <a href="/documents/VAK2.pdf" target="_blank" rel="noopener noreferrer" class="hyperlinks main">
      «Челябинский физико-математический журнал» входит в Перечень рецензируемых научных изданий, в
      которых должны быть опубликованы основные научные результаты диссертаций на соискание ученых
      степеней кандидата и доктора наук
    </a>
  </section>
</template>

<style scoped>
.main-description {
  width: 100%;
  box-sizing: border-box;
  padding-bottom: 16px;
  border-bottom: 2px solid var(--soft-purple);
}

.main-description-text p + p {
  margin-top: 16px;
}

@media (max-width: 768px) {
  .main-description {
    padding-bottom: 8px;
  }
}
</style>
