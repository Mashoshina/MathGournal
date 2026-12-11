import crypto from 'node:crypto'
import fs from 'node:fs/promises'
import path from 'node:path'
import { cwd } from 'node:process'

import cors from 'cors'
import express from 'express'
import multer from 'multer'

const app = express()
const port = 3002

app.use(cors({ origin: 'http://localhost:5173' }))

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 20 * 1024 * 1024 },
  defParamCharset: 'utf8',
})

function sanitizeFilename(originalName) {
  // Убираем путь, который клиент мог передать вместе с именем файла.
  const input = String(originalName || '')
    .normalize('NFC')
    .replaceAll('\\', '/')
  const originalFilename = path.posix.basename(input)

  // Сохраняем исходное имя, заменяя символы, небезопасные для имён файлов.
  const safeFilename = originalFilename
    .replace(/[<>:"/\\|?*\u0000-\u001f]/g, '_')
    .replace(/[. ]+$/g, '')
    .trim()

  if (!safeFilename || safeFilename === '.' || safeFilename === '..') {
    throw new Error('Не удалось определить имя файла.')
  }

  return safeFilename
}

async function saveWithUniqueName(directory, requestedFilename, buffer) {
  const extension = path.extname(requestedFilename)
  const requestedStem = path.basename(requestedFilename, extension)

  // Если имя свободно — оставляем его без изменений.
  try {
    const handle = await fs.open(path.join(directory, requestedFilename), 'wx')
    try {
      await handle.writeFile(buffer)
    } finally {
      await handle.close()
    }
    return requestedFilename
  } catch (error) {
    if (error.code !== 'EEXIST') throw error
  }

  // При коллизии находим наибольший числовой суффикс:
  // paper.docx → paper1.docx → paper2.docx.
  const suffixMatch = requestedStem.match(/^(.*?)(\d+)$/)
  const baseStem = suffixMatch ? suffixMatch[1] : requestedStem
  const escapedStem = baseStem.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const escapedExtension = extension.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const pattern = new RegExp(`^${escapedStem}(\\d*)${escapedExtension}$`, 'i')
  const names = await fs.readdir(directory)

  let maxSuffix = suffixMatch ? Number(suffixMatch[2]) : 0

  for (const name of names) {
    const match = name.match(pattern)
    if (match) maxSuffix = Math.max(maxSuffix, match[1] ? Number(match[1]) : 0)
  }

  // Эксклюзивное создание защищает от перезаписи при совпавшем имени.
  for (let suffix = maxSuffix + 1; ; suffix += 1) {
    const filename = `${baseStem}${suffix}${extension}`

    try {
      const handle = await fs.open(path.join(directory, filename), 'wx')
      try {
        await handle.writeFile(buffer)
      } finally {
        await handle.close()
      }
      return filename
    } catch (error) {
      if (error.code !== 'EEXIST') throw error
    }
  }
}

app.post('/uploads/manuscripts', upload.single('file'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'Файл не получен.' })
    }

    const isCover = req.body.kind === 'cover'
    const allowedExtensions = isCover ? ['.png', '.jpg'] : ['.dox', '.docx', '.tex']
    const extension = path.extname(req.file.originalname).toLowerCase()

    if (!allowedExtensions.includes(extension)) {
      return res.status(400).json({ message: 'Недопустимый формат файла.' })
    }

    const relativeDirectory = isCover ? 'public/manuscripts/media' : 'public/manuscripts'
    const targetDirectory = path.resolve(cwd(), relativeDirectory)

    await fs.mkdir(targetDirectory, { recursive: true })

    const requestedFilename = sanitizeFilename(req.file.originalname)
    const filename = await saveWithUniqueName(targetDirectory, requestedFilename, req.file.buffer)

    return res.json({ filename })
  } catch (error) {
    console.error('Ошибка сохранения файла:', error)
    return res.status(500).json({ message: 'Не удалось сохранить файл.' })
  }
})

app.post('/uploads/reviews', upload.single('file'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'Файл не получен.' })
    }

    const allowedExtensions = ['.dox', '.docx', '.pdf', '.txt']
    const extension = path.extname(req.file.originalname).toLowerCase()

    if (!allowedExtensions.includes(extension)) {
      return res.status(400).json({ message: 'Допустимые форматы: docx, dox, pdf, txt.' })
    }

    const targetDirectory = path.resolve(cwd(), 'public/reviews')
    await fs.mkdir(targetDirectory, { recursive: true })

    const requestedFilename = sanitizeFilename(req.file.originalname)
    const filename = await saveWithUniqueName(targetDirectory, requestedFilename, req.file.buffer)

    return res.json({ filename })
  } catch (error) {
    console.error('Ошибка сохранения рецензии:', error)
    return res.status(500).json({ message: 'Не удалось сохранить файл рецензии.' })
  }
})

app.listen(port, () => {
  console.log(`Upload server запущен: http://localhost:${port}`)
})
