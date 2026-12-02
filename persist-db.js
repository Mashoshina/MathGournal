import fs from 'node:fs'
import path from 'node:path'
import process from 'node:process'

const databasePath = path.resolve('db.json')
const sourceDirectory = path.resolve('json_data_base')

let timer
let lastSignature = ''

function getSignature() {
  try {
    const { size, mtimeMs } = fs.statSync(databasePath)
    return `${size}:${mtimeMs}`
  } catch {
    return ''
  }
}

function persistDatabase() {
  let database

  try {
    database = JSON.parse(fs.readFileSync(databasePath, 'utf8'))
  } catch {
    // JSON Server мог быть в середине записи файла — повторим чтение позже.
    schedulePersist()
    return
  }

  fs.mkdirSync(sourceDirectory, { recursive: true })

  for (const [collection, records] of Object.entries(database)) {
    if (!Array.isArray(records)) continue

    const targetPath = path.join(sourceDirectory, `js_${collection}.json`)
    const temporaryPath = `${targetPath}.tmp`

    fs.writeFileSync(temporaryPath, `${JSON.stringify(records, null, 2)}\n`)
    fs.renameSync(temporaryPath, targetPath)
  }

  lastSignature = getSignature()
  console.log('Изменения db.json сохранены в json_data_base/js_*.json')
}

function schedulePersist() {
  clearTimeout(timer)
  timer = setTimeout(persistDatabase, 250)
}

// Не считаем исходную базу изменением при старте.
lastSignature = getSignature()

fs.watchFile(databasePath, { interval: 100 }, () => {
  const signature = getSignature()
  if (!signature || signature === lastSignature) return

  schedulePersist()
})

function stop() {
  clearTimeout(timer)
  fs.unwatchFile(databasePath)
  process.exit(0)
}

process.on('SIGINT', stop)
process.on('SIGTERM', stop)

console.log('Синхронизация db.json -> json_data_base/js_*.json запущена')
