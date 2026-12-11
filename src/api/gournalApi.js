import axios from 'axios'

const api = axios.create({
  baseURL: 'http://localhost:3001',
})

export const getUsers = () => api.get('/users')
export const getManuscripts = () => api.get('/manuscripts')
export const getReviews = () => api.get('/reviews')
export const getVolumes = () => api.get('/volumes')
export const getRealeses = () => api.get('/realeses')

/* Подключение к API загрузки файлов. Использует переменную окружения VITE_UPLOAD_API_URL, если она определена, иначе использует локальный адрес. */
const uploadApi = axios.create({
  baseURL: import.meta.env.VITE_UPLOAD_API_URL || 'http://localhost:3002',
})

/*Фнкция проверки корректности даты в формате YYYY-MM-DD.*/
function isValidDate(date) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return false

  const parsedDate = new Date(`${date}T00:00:00Z`)

  return !Number.isNaN(parsedDate.getTime()) && parsedDate.toISOString().slice(0, 10) === date
}

/* Функция получения последнего опубликованного тома.
Если опубликованных томов нет, выбрасывает ошибку.
Если у опубликованного тома не указана дата, выбрасывает ошибку.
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

/*Функция получения последнего опубликованного выпуска из последнего опубликованного тома.
Если у опубликованного выпуска не указана дата, выбрасывает ошибку.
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

/* Функция получения рукописей, входящих в указанный выпуск.
Если выпуск не найден, выбрасывает ошибку.
Если в выпуске нет рукописей, выбрасывает ошибку.
Если рукописи не найдены, выбрасывает ошибку. */
export const getManuscriptsInVolume = async (volumeOrId) => {
  let volume = volumeOrId

  if (typeof volumeOrId === 'string') {
    const { data: volumes } = await getVolumes()
    volume = volumes.find((item) => item.id === volumeOrId)

    if (!volume) {
      throw new Error(`Том с идентификатором ${volumeOrId} не найден`)
    }
  }

  if (!Array.isArray(volume?.manuscs_id) || volume.manuscs_id.length === 0) {
    throw new Error('В указанном томе нет рукописей')
  }

  const { data: manuscripts } = await getManuscripts()
  const manuscriptsById = new Map(manuscripts.map((manuscript) => [manuscript.id, manuscript]))

  const volumeManuscripts = volume.manuscs_id
    .map((manuscriptId) => manuscriptsById.get(manuscriptId))
    .filter(Boolean)

  if (volumeManuscripts.length === 0) {
    throw new Error('Для указанного тома рукописи не найдены')
  }

  return volumeManuscripts
}

/* Создание и добавление новой рукописи в базу данных. */
export const createManuscript = (manuscript) => api.post('/manuscripts', manuscript)

/* Функция получения рукописи по идентификатору. */
export const getManuscriptById = (id) => api.get(`/manuscripts/${encodeURIComponent(id)}`)

/* Обновление информации о рукописи по идентификатору. */
export const updateManuscript = (id, changes) =>
  api.patch(`/manuscripts/${encodeURIComponent(id)}`, changes)

/* Удаление рукописи по идентификатору. */
export const deleteManuscript = (id) => api.delete(`/manuscripts/${encodeURIComponent(id)}`)

/* Создание и добавление нового отзыва в базу данных. */
export const createReview = (review) => api.post('/reviews', review)

/* Обновление информации о отзыве по идентификатору. */
export const updateReview = (id, changes) =>
  api.patch(`/reviews/${encodeURIComponent(id)}`, changes)

/* Удаление отзыва по идентификатору. */
export const deleteReview = (id) => api.delete(`/reviews/${encodeURIComponent(id)}`)

/* Получение информации о пользователе по идентификатору. */
export const getUserById = (id) => api.get(`/users/${encodeURIComponent(id)}`)

/* Удаление пользователя по идентификатору. */
export const deleteUser = (id) => api.delete(`/users/${encodeURIComponent(id)}`)

/* Обновление информации о пользователе по идентификатору. */
export const updateUser = (id, changes) => api.patch(`/users/${encodeURIComponent(id)}`, changes)

/* Загрузка файла рукописи. */
export const uploadManuscriptFile = async (file, directory) => {
  const body = new FormData()
  body.append('kind', directory.includes('/media/') ? 'cover' : 'manuscript')
  body.append('file', file)

  const { data } = await uploadApi.post('/uploads/manuscripts', body)
  return data
}

/* Загрузка файла рецензии */
export const uploadReviewFile = async (file) => {
  const body = new FormData()
  body.append('file', file)

  const { data } = await uploadApi.post('/uploads/reviews', body)
  return data
}

export const updateVolume = (id, changes) =>
  api.patch(`/volumes/${encodeURIComponent(id)}`, changes)
