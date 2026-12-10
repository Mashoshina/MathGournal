<script setup>
import { computed, onMounted, ref } from 'vue'

import { getManuscripts, getUsers } from '@/api/gournalApi'
import { formatUserName } from '@/utils/manuscriptPresentation'

const props = defineProps({
  currentUserId: {
    type: String,
    required: true,
  },
})

const manuscripts = ref([])
const users = ref([])
const period = ref('all')
const customStart = ref('')
const customEnd = ref('')
const showCustomPeriod = ref(false)
const isLoading = ref(true)
const error = ref('')

const periodOptions = [
  { value: 'all', label: 'За всё время' },
  { value: 'today', label: 'За сегодня' },
  { value: 'week', label: 'За последнюю неделю' },
  { value: 'month', label: 'За последний месяц' },
  { value: 'year', label: 'За последний год' },
  { value: 'custom', label: 'Свой период' },
]

const today = new Date()
today.setHours(0, 0, 0, 0)

function toDateString(date) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function parseDate(value) {
  if (!value) return null
  const date = new Date(`${value}T00:00:00`)
  return Number.isNaN(date.getTime()) ? null : date
}

function shiftDays(date, days) {
  const result = new Date(date)
  result.setDate(result.getDate() + days)
  return result
}

const dateRange = computed(() => {
  if (period.value === 'all') return null

  if (period.value === 'today') {
    const date = toDateString(today)
    return { start: date, end: date }
  }

  if (period.value === 'week') {
    return {
      start: toDateString(shiftDays(today, -7)),
      end: toDateString(today),
    }
  }

  if (period.value === 'month') {
    return {
      start: toDateString(shiftDays(today, -30)),
      end: toDateString(today),
    }
  }

  if (period.value === 'year') {
    return {
      start: toDateString(shiftDays(today, -365)),
      end: toDateString(today),
    }
  }

  if (period.value === 'custom' && customStart.value && customEnd.value) {
    return {
      start: customStart.value <= customEnd.value ? customStart.value : customEnd.value,
      end: customStart.value <= customEnd.value ? customEnd.value : customStart.value,
    }
  }

  return null
})

const editorManuscripts = computed(() =>
  manuscripts.value.filter((manuscript) =>
    (manuscript.editors || []).some((editorId) => String(editorId) === String(props.currentUserId)),
  ),
)

function dateInRange(dateValue, range = dateRange.value) {
  if (!dateValue) return false
  if (!range) return true

  return dateValue >= range.start && dateValue <= range.end
}

function manuscriptInSelectedPeriod(manuscript) {
  return dateInRange(manuscript.manusc_date_sent) || dateInRange(manuscript.manusc_date_solution)
}

const filteredManuscripts = computed(() => {
  if (!dateRange.value) return editorManuscripts.value
  return editorManuscripts.value.filter(manuscriptInSelectedPeriod)
})

const counters = computed(() => ({
  total: filteredManuscripts.value.length,
  inWork: filteredManuscripts.value.filter((manuscript) => manuscript.manusc_state === 'in_work')
    .length,
  published: filteredManuscripts.value.filter((manuscript) => manuscript.manusc_state === 'publish')
    .length,
  declined: filteredManuscripts.value.filter(
    (manuscript) => manuscript.manusc_state === 'decline' || manuscript.manusc_state === 'declined',
  ).length,
}))

function monthKey(dateValue) {
  if (!dateValue) return ''
  return dateValue.slice(0, 7)
}

function monthTitle(key) {
  const date = parseDate(`${key}-01`)
  if (!date) return key

  return new Intl.DateTimeFormat('ru-RU', {
    month: 'short',
    year: 'numeric',
  }).format(date)
}

function monthKeysBetween(startValue, endValue) {
  if (!startValue || !endValue) return []

  const start = parseDate(startValue)
  const end = parseDate(endValue)

  if (!start || !end) return []

  const cursor = new Date(start.getFullYear(), start.getMonth(), 1)
  const last = new Date(end.getFullYear(), end.getMonth(), 1)
  const keys = []

  while (cursor <= last) {
    keys.push(`${cursor.getFullYear()}-${String(cursor.getMonth() + 1).padStart(2, '0')}`)
    cursor.setMonth(cursor.getMonth() + 1)
  }

  return keys
}

const chartMonthKeys = computed(() => {
  if (period.value === 'all') {
    const sentKeys = editorManuscripts.value
      .map((manuscript) => monthKey(manuscript.manusc_date_sent))
      .filter(Boolean)
    const solutionKeys = editorManuscripts.value
      .map((manuscript) => monthKey(manuscript.manusc_date_solution))
      .filter(Boolean)

    const keys = [...new Set([...sentKeys, ...solutionKeys])].sort()
    return keys.length ? keys : [toDateString(today).slice(0, 7)]
  }

  const range = dateRange.value
  if (!range) return [toDateString(today).slice(0, 7)]

  return monthKeysBetween(range.start, range.end)
})

const applicationsChart = computed(() =>
  chartMonthKeys.value.map((key) => ({
    key,
    label: monthTitle(key),
    value: filteredManuscripts.value.filter(
      (manuscript) => monthKey(manuscript.manusc_date_sent) === key,
    ).length,
  })),
)

const decisionsChart = computed(() =>
  chartMonthKeys.value.map((key) => {
    const published = filteredManuscripts.value.filter(
      (manuscript) =>
        monthKey(manuscript.manusc_date_solution) === key && manuscript.manusc_state === 'publish',
    ).length

    const declined = filteredManuscripts.value.filter(
      (manuscript) =>
        monthKey(manuscript.manusc_date_solution) === key &&
        (manuscript.manusc_state === 'decline' || manuscript.manusc_state === 'declined'),
    ).length

    return {
      key,
      label: monthTitle(key),
      published,
      declined,
      total: published + declined,
    }
  }),
)

function chartMaximum(items, getValue) {
  const maximum = Math.max(0, ...items.map(getValue))
  return Math.max(5, Math.ceil(maximum / 5) * 5)
}

const applicationsMaximum = computed(() =>
  chartMaximum(applicationsChart.value, (item) => item.value),
)

const decisionsMaximum = computed(() => chartMaximum(decisionsChart.value, (item) => item.total))

function chartScale(maximum) {
  const values = []
  for (let value = maximum; value >= 0; value -= 5) values.push(value)
  return values
}

const activeManuscripts = computed(() => {
  if (!dateRange.value) {
    return editorManuscripts.value.filter((manuscript) => manuscript.manusc_state === 'in_work')
  }

  return editorManuscripts.value.filter(
    (manuscript) =>
      manuscript.manusc_state === 'in_work' && dateInRange(manuscript.manusc_date_sent),
  )
})

function activeStatus(manuscript) {
  if (!(manuscript.reviews || []).length && !(manuscript.reviewers_accept || []).length) {
    const hasReviewers =
      (manuscript.reviewers_invited || []).length ||
      (manuscript.reviewers_accept || []).length ||
      (manuscript.reviewers_declined || []).length

    return hasReviewers ? 'waiting_reviews' : 'waiting_invites'
  }

  if ((manuscript.reviews || []).length) return 'ready'

  if ((manuscript.reviewers_accept || []).length) return 'waiting_reviews'

  return 'waiting_invites'
}

const activeStatuses = computed(() => {
  const result = {
    waiting_invites: [],
    waiting_reviews: [],
    ready: [],
  }

  activeManuscripts.value.forEach((manuscript) => {
    result[activeStatus(manuscript)].push(manuscript)
  })

  return result
})

const pieParts = computed(() => {
  const total =
    activeStatuses.value.waiting_invites.length +
    activeStatuses.value.waiting_reviews.length +
    activeStatuses.value.ready.length

  if (!total) {
    return [
      { label: 'Ожидают приглашения рецензентов', value: 0, percent: 0, color: '#810E16' },
      { label: 'Ожидают рецензий', value: 0, percent: 0, color: '#E4B611' },
      { label: 'Готовы к решению', value: 0, percent: 0, color: '#3F9326' },
    ]
  }

  const waitingInvites = activeStatuses.value.waiting_invites.length
  const waitingReviews = activeStatuses.value.waiting_reviews.length
  const ready = activeStatuses.value.ready.length

  return [
    {
      label: 'Ожидают приглашения рецензентов',
      value: waitingInvites,
      percent: (waitingInvites / total) * 100,
      color: '#810E16',
    },
    {
      label: 'Ожидают рецензий',
      value: waitingReviews,
      percent: (waitingReviews / total) * 100,
      color: '#E4B611',
    },
    {
      label: 'Готовы к решению',
      value: ready,
      percent: (ready / total) * 100,
      color: '#3F9326',
    },
  ]
})

const pieGradient = computed(() => {
  const parts = pieParts.value
  const total = parts.reduce((sum, part) => sum + part.value, 0)

  if (!total) return 'conic-gradient(#E6E6E6 0deg 360deg)'

  let cursor = 0
  const sections = parts.map((part) => {
    const degrees = (part.value / total) * 360
    const section = `${part.color} ${cursor}deg ${cursor + degrees}deg`
    cursor += degrees
    return section
  })

  return `conic-gradient(${sections.join(', ')})`
})

function authorNames(manuscript) {
  const authors = users.value.filter((user) =>
    (manuscript.manusc_authors_id || []).some((authorId) => String(authorId) === String(user.id)),
  )

  if (authors.length) return authors.map(formatUserName).join(', ')
  return 'Автор не указан'
}

function statusLabel(manuscript) {
  switch (activeStatus(manuscript)) {
    case 'waiting_invites':
      return 'Ожидают приглашения рецензентов'
    case 'waiting_reviews':
      return 'Ожидают рецензий'
    default:
      return 'Готовы к решению'
  }
}

function selectPeriod(event) {
  period.value = event.target.value
  showCustomPeriod.value = period.value === 'custom'

  if (period.value !== 'custom') {
    customStart.value = ''
    customEnd.value = ''
  }
}

function applyCustomPeriod() {
  if (!customStart.value || !customEnd.value) return
  showCustomPeriod.value = false
}

async function loadData() {
  isLoading.value = true
  error.value = ''

  try {
    const [{ data: manuscriptData }, { data: userData }] = await Promise.all([
      getManuscripts(),
      getUsers(),
    ])

    manuscripts.value = Array.isArray(manuscriptData) ? manuscriptData : []
    users.value = Array.isArray(userData) ? userData : []
  } catch (loadError) {
    error.value =
      loadError.response?.data?.message || loadError.message || 'Не удалось загрузить аналитику.'
  } finally {
    isLoading.value = false
  }
}

onMounted(loadData)
</script>

<template>
  <section class="content-block-vertical analytics-module">
    <span class="text-h2">Аналитика</span>

    <label class="period-filter">
      <span class="basic-text-bold">Период</span>
      <select class="enter-box" :value="period" @change="selectPeriod">
        <option v-for="option in periodOptions" :key="option.value" :value="option.value">
          {{ option.label }}
        </option>
      </select>
    </label>

    <div v-if="showCustomPeriod" class="content-block-horizontal custom-period">
      <label class="content-block-vertical">
        <span class="basic-text-bold">Начало периода</span>
        <input v-model="customStart" type="date" class="enter-box" :max="toDateString(today)" />
      </label>

      <label class="content-block-vertical">
        <span class="basic-text-bold">Конец периода</span>
        <input
          v-model="customEnd"
          type="date"
          class="enter-box"
          :min="customStart"
          :max="toDateString(today)"
          @change="applyCustomPeriod"
        />
      </label>
    </div>

    <span v-if="isLoading" class="basic-text" role="status">Загрузка аналитики...</span>
    <span v-else-if="error" class="basic-text" role="alert">{{ error }}</span>

    <template v-else>
      <div class="content-block-horizontal">
        <article class="analityc-bage">
          <span class="basic-text-bold">Всего рукописей</span>
          <span class="text-h2">{{ counters.total }}</span>
        </article>

        <article class="analityc-bage">
          <span class="basic-text-bold">В работе</span>
          <span class="text-h2">{{ counters.inWork }}</span>
        </article>

        <article class="analityc-bage">
          <span class="basic-text-bold">Опубликовано</span>
          <span class="text-h2">{{ counters.published }}</span>
        </article>

        <article class="analityc-bage">
          <span class="basic-text-bold">Отклонено</span>
          <span class="text-h2">{{ counters.declined }}</span>
        </article>
      </div>

      <div class="content-block-horizontal">
        <article class="analityc-bage">
          <span class="text-h2">Решения за период</span>

          <div class="bar-chart">
            <div class="chart-y-axis">
              <span v-for="value in chartScale(decisionsMaximum)" :key="value">
                {{ value }}
              </span>
            </div>

            <div class="chart-area">
              <div class="chart-grid">
                <span
                  v-for="value in chartScale(decisionsMaximum)"
                  :key="`grid-decisions-${value}`"
                />
              </div>

              <div class="bars">
                <div v-for="item in decisionsChart" :key="item.key" class="bar-column">
                  <div class="bar-wrapper">
                    <div
                      v-if="item.declined"
                      class="bar-segment declined"
                      :style="{ height: `${item.declined * 10}px` }"
                      :title="`Отклонено: ${item.declined}`"
                    />
                    <div
                      v-if="item.published"
                      class="bar-segment published"
                      :style="{ height: `${item.published * 10}px` }"
                      :title="`Опубликовано: ${item.published}`"
                    />
                  </div>

                  <span class="month-label">{{ item.label }}</span>
                </div>
              </div>
            </div>
          </div>

          <div class="chart-legend">
            <span><i class="declined-marker" /> Отклонено</span>
            <span><i class="published-marker" /> Опубликовано</span>
          </div>
        </article>

        <article class="analityc-bage">
          <span class="text-h2">Изначально заявок за период</span>

          <div class="bar-chart">
            <div class="chart-y-axis">
              <span v-for="value in chartScale(applicationsMaximum)" :key="value">
                {{ value }}
              </span>
            </div>

            <div class="chart-area">
              <div class="chart-grid">
                <span
                  v-for="value in chartScale(applicationsMaximum)"
                  :key="`grid-applications-${value}`"
                />
              </div>

              <div class="bars">
                <div v-for="item in applicationsChart" :key="item.key" class="bar-column">
                  <div class="bar-wrapper">
                    <div
                      v-if="item.value"
                      class="applications-bar"
                      :style="{ height: `${item.value * 10}px` }"
                      :title="`Заявок: ${item.value}`"
                    />
                  </div>

                  <span class="month-label">{{ item.label }}</span>
                </div>
              </div>
            </div>
          </div>
        </article>
      </div>

      <article class="analityc-bage">
        <span class="text-h2">Активные заявки</span>

        <div class="pie-layout">
          <div
            class="pie-chart"
            :style="{ background: pieGradient }"
            role="img"
            aria-label="Диаграмма активных заявок"
          />

          <div class="pie-legend">
            <div v-for="part in pieParts" :key="part.label" class="pie-legend-row">
              <i :style="{ background: part.color }" />
              <span>{{ part.label }}</span>
              <strong>{{ part.percent.toFixed(1) }}%</strong>
            </div>
          </div>
        </div>

        <div class="active-table-wrapper">
          <table class="active-table">
            <thead>
              <tr>
                <th>Название</th>
                <th>Дата отправки</th>
                <th>Авторы</th>
                <th>Текущая задача</th>
                <th>Заметка</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="manuscript in activeManuscripts" :key="manuscript.id">
                <td>{{ manuscript.manusc_title }}</td>
                <td>{{ manuscript.manusc_date_sent || 'Не указана' }}</td>
                <td>{{ authorNames(manuscript) }}</td>
                <td>{{ statusLabel(manuscript) }}</td>
                <td>{{ manuscript.manusc_note || '—' }}</td>
              </tr>
              <tr v-if="!activeManuscripts.length">
                <td colspan="5">Активных заявок нет.</td>
              </tr>
            </tbody>
          </table>
        </div>
      </article>
    </template>
  </section>
</template>

<style scoped>
.analytics-module {
  width: 100%;
}

.period-filter {
  display: flex;
  flex-direction: column;
  gap: 8px;
  width: 260px;
}

.period-filter .enter-box {
  cursor: pointer;
}

.custom-period {
  max-width: 620px;
}

.custom-period label {
  width: 260px;
}

.badges,
.charts-row {
  align-items: stretch;
}

.analityc-bage {
  display: flex;
  flex-direction: column;
  align-items: center;
  box-sizing: border-box;
  padding: 24px;
  gap: 16px;
  flex: 1 1 220px;
  height: fit-content;
  background: #ffffff;
  border: 2px solid var(--red-editor);
  border-radius: 16px;
}

.chart-bage {
  flex: 1 1 480px;
  align-items: stretch;
  min-width: 0;
}

.active-bage {
  width: 100%;
  align-items: stretch;
}

.badges .analityc-bage {
  min-height: 128px;
  justify-content: center;
  text-align: center;
}

.badges .analityc-bage:first-child {
  flex-basis: 100%;
  max-width: none;
}

.bar-chart {
  display: flex;
  gap: 8px;
  height: 260px;
  box-sizing: border-box;
}

.chart-y-axis {
  display: flex;
  flex-direction: column-reverse;
  justify-content: space-between;
  width: 36px;
  height: 210px;
  text-align: right;
  font-size: 12px;
  line-height: 1;
}

.chart-area {
  position: relative;
  flex: 1;
  height: 210px;
  border-left: 1px solid var(--gray-third);
  border-bottom: 1px solid var(--gray-third);
}

.chart-grid {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column-reverse;
  justify-content: space-between;
  pointer-events: none;
}

.chart-grid span {
  width: 100%;
  border-top: 1px solid var(--gray-second);
}

.bars {
  position: relative;
  z-index: 1;
  display: flex;
  align-items: flex-end;
  justify-content: space-around;
  height: 100%;
  gap: 12px;
  padding: 0 12px;
}

.bar-column {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: flex-end;
  flex: 1;
  height: 100%;
  min-width: 40px;
}

.bar-wrapper {
  display: flex;
  flex-direction: column-reverse;
  align-items: center;
  justify-content: flex-start;
  height: 210px;
  width: 44px;
}

.bar-segment,
.applications-bar {
  width: 44px;
  min-height: 0;
  box-sizing: border-box;
}

.bar-segment.declined,
.declined-marker {
  background: #810e16;
}

.bar-segment.published,
.published-marker {
  background: #3f9326;
}

.applications-bar {
  background: #3a6ec0;
}

.month-label {
  position: absolute;
  bottom: -32px;
  font-size: 12px;
  white-space: nowrap;
}

.chart-legend {
  display: flex;
  justify-content: center;
  flex-wrap: wrap;
  gap: 16px;
  margin-top: 16px;
  font-size: 14px;
}

.chart-legend span {
  display: flex;
  align-items: center;
  gap: 6px;
}

.chart-legend i,
.pie-legend i {
  display: inline-block;
  width: 14px;
  height: 14px;
  border-radius: 2px;
}

.pie-layout {
  display: flex;
  align-items: center;
  gap: 32px;
  width: 100%;
}

.pie-chart {
  width: 220px;
  height: 220px;
  flex: 0 0 220px;
  border-radius: 50%;
}

.pie-legend {
  display: flex;
  flex-direction: column;
  gap: 12px;
  flex: 1;
}

.pie-legend-row {
  display: grid;
  grid-template-columns: 16px 1fr auto;
  align-items: center;
  gap: 8px;
}

.pie-legend-row i {
  border-radius: 50%;
}

.active-table-wrapper {
  width: 100%;
  overflow-x: auto;
}

.active-table {
  width: 100%;
  border-collapse: collapse;
}

.active-table th,
.active-table td {
  padding: 10px 12px;
  border: 1px solid var(--gray-second);
  text-align: left;
  vertical-align: top;
}
</style>
