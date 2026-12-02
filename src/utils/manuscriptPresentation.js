/* Утилита для отображения разделов и файлов */

export const sectionNames = {
  congrat: 'Поздравительный',
  astronomy: 'Астрономия',
  dyn_multi_media: 'Динамика многофазных сред',
  math: 'Математика',
  math_model: 'Математическое моделирование',
  mechanic: 'Механика',
  it: 'Информатика, вычислительная техника и управление',
  physic: 'Физика',
}

export function formatUserName(user) {
  return [user?.last_name, user?.first_name, user?.patronymic].filter(Boolean).join(' ')
}

export function toPublicFileUrl(filePath = '') {
  if (!filePath) return ''

  const normalizedPath = filePath.replace(/^(\.\.\/)*public\//, '').replace(/^\/+/, '')

  return `/${normalizedPath.split('/').map(encodeURIComponent).join('/')}`
}

export function fileName(filePath = '') {
  return filePath.split('/').pop() || filePath
}
