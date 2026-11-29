import axios from 'axios'

const api = axios.create({
  baseURL: 'http://localhost:3001',
})

export const getUsers = () => api.get('/users')
export const getManuscripts = () => api.get('/manuscripts')
export const getReviews = () => api.get('/reviews')
export const getVolumes = () => api.get('/volumes')
export const getRealeses = () => api.get('/realeses')

/*Фнкция проверки корректности даты в формате YYYY-MM-DD.*/
function isValidDate(date) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return false

  const parsedDate = new Date(`${date}T00:00:00Z`)

  return !Number.isNaN(parsedDate.getTime()) && parsedDate.toISOString().slice(0, 10) === date
}

/* Функция получения последнего опубликованного выпуска.
Если опубликованных выпусков нет, выбрасывает ошибку.
Если у опубликованного выпуска не указана дата, выбрасывает ошибку.
Если дата некорректная, выбрасывает ошибку. */
export const getLastRealese = async () => {
  const { data: realeses } = await getRealeses()

  const publishedRealeses = realeses.filter((release) => release.rel_state === 'publish')

  if (publishedRealeses.length === 0) {
    throw new Error('Опубликованные выпуски не найдены')
  }

  for (const release of publishedRealeses) {
    if (!release.rel_date) {
      throw new Error(`У опубликованного выпуска ${release.id} не указана дата`)
    }

    const isValid_Date = isValidDate(release.rel_date)
    const parsedDate = new Date(`${release.rel_date}T00:00:00Z`)
    const hasValidCalendarDate =
      !Number.isNaN(parsedDate.getTime()) &&
      parsedDate.toISOString().slice(0, 10) === release.rel_date

    if (!isValid_Date || !hasValidCalendarDate) {
      throw new Error(`Некорректная дата у опубликованного выпуска ${release.id}`)
    }
  }

  return publishedRealeses.reduce((latest, release) =>
    release.rel_date > latest.rel_date ? release : latest,
  )
}

/*Функция получения последнего опубликованного тома из последнего опубликованного выпуска.
Если у опубликованного тома не указана дата, выбрасывает ошибку.
Если дата некорректная, выбрасывает ошибку. */
export const getLastVolumes = async () => {
  const latestRelease = await getLastRealese()
  const { data: volumes } = await getVolumes()

  const publishedVolumes = volumes.filter(
    (volume) => volume.rel_id === latestRelease.id && volume.vol_state === 'publish',
  )

  if (publishedVolumes.length === 0) {
    throw new Error('В последнем опубликованном выпуске нет опубликованных томов')
  }

  for (const volume of publishedVolumes) {
    if (!volume.vol_date || !isValidDate(volume.vol_date)) {
      throw new Error(`У опубликованного тома ${volume.id} отсутствует или некорректна дата`)
    }
  }

  return publishedVolumes.reduce((latest, volume) =>
    volume.vol_date > latest.vol_date ? volume : latest,
  )
}
