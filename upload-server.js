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
})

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

    const filename = `${crypto.randomUUID()}${extension}`
    await fs.writeFile(path.join(targetDirectory, filename), req.file.buffer)

    return res.json({ filename })
  } catch (error) {
    console.error('Ошибка сохранения файла:', error)
    return res.status(500).json({ message: 'Не удалось сохранить файл.' })
  }
})

app.listen(port, () => {
  console.log(`Upload server запущен: http://localhost:${port}`)
})
