<script setup>
import { useRouter } from 'vue-router'

const router = useRouter()

const sections = [
  'Поздравительный',
  'Астрономия',
  'Динамика многофазных сред',
  'Математика',
  'Математическое моделирование',
  'Механика',
  'Информатика, вычислительная техника и управление',
  'Физика',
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

    <span class="text-h2">Политики</span>

    <section id="section-policy" class="content-block-vertical">
      <span class="text-h2">Политики разделов журнала</span>

      <div class="content-block-horizontal policy-grid">
        <section
          v-for="section in sections"
          :key="section"
          class="content-block-vertical policy-card"
        >
          <span class="basic-text-bold">{{ section }}</span>
          <ul class="basic-text" style="margin: 0px">
            <li>Свободная отправка статей</li>
            <li>Индексируемый</li>
            <li>Рецензируемый</li>
          </ul>
        </section>
      </div>
    </section>

    <section id="open-access" class="content-block-vertical">
      <span class="text-h2">Политика открытого доступа</span>
      <span class="basic-text">
        Этот журнал предоставляет непосредственный открытый доступ к своему контенту, исходя из
        следующего принципа: свободный открытый доступ к результатам исследований способствует
        увеличению глобального обмена знаниями. Все авторы равны в своих правах и обязанностях.
        Редколлегия не имеет политики отказа для каких-либо групп авторов.
      </span>
    </section>

    <section id="plagiarism" class="content-block-vertical">
      <span class="text-h2">Политика проверки на плагиат</span>
      <span class="basic-text">
        Документы, представленные в Челябинский физико-математический журнал, проверяются
        специальными инструментами обнаружения плагиата. Документы с плагиатом или самоплагиатом
        отклоняются.
      </span>
    </section>
  </main>
</template>

<style scoped>
.policy-grid {
  align-items: flex-start;
  flex-wrap: wrap;
  gap: 24px;
}

.policy-card {
  flex: 1 1 220px;
  min-width: 220px;
}
</style>
