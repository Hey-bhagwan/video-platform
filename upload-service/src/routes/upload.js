const express = require('express');
const multer = require('multer');
const fs = require('fs-extra');
const path = require('path');

const router = express.Router();

/**
 * Base storage directory
 * In docker-compose:
 *   STORAGE_DIR=/data
 * Volume:
 *   ./storage:/data
 */
const BASE_STORAGE = process.env.STORAGE_DIR || '/data';

const tempDir = path.join(BASE_STORAGE, 'temp_chunks');
const uploadsDir = path.join(BASE_STORAGE, 'uploads');
const rawDir = path.join(BASE_STORAGE, 'raw');

// Ensure required directories exist
fs.ensureDirSync(tempDir);
fs.ensureDirSync(uploadsDir);
fs.ensureDirSync(rawDir);

// Multer setup (write chunks to temp directory)
const upload = multer({ dest: tempDir });

/**
 * POST /upload/chunk
 * Receives a single chunk
 */
router.post('/chunk', upload.single('chunk'), async (req, res) => {
  try {
    const { index, uploadId } = req.body;

    if (index === undefined || !uploadId) {
      return res.status(400).json({ error: 'index and uploadId required' });
    }

    const uploadFolder = path.join(uploadsDir, uploadId);
    await fs.ensureDir(uploadFolder);

    const destPath = path.join(uploadFolder, String(index));
    await fs.move(req.file.path, destPath, { overwrite: true });

    res.json({ ok: true, index: Number(index) });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'chunk upload failed' });
  }
});

/**
 * POST /upload/merge
 * Merges chunks and enqueues encoding job
 */
router.post('/merge', async (req, res) => {
  try {
    const { filename, uploadId } = req.body;

    if (!filename || !uploadId) {
      return res.status(400).json({ error: 'filename and uploadId required' });
    }

    const uploadFolder = path.join(uploadsDir, uploadId);
    if (!await fs.pathExists(uploadFolder)) {
      return res.status(400).json({ error: 'uploadId not found' });
    }

    const parts = (await fs.readdir(uploadFolder))
      .filter(f => !f.startsWith('.'))
      .sort((a, b) => Number(a) - Number(b));

    const outPath = path.join(rawDir, `${Date.now()}-${filename}`);
    const writeStream = fs.createWriteStream(outPath);

    for (const part of parts) {
      const partPath = path.join(uploadFolder, part);
      writeStream.write(await fs.readFile(partPath));
    }

    writeStream.end();
    await new Promise((resolve, reject) => {
      writeStream.on('finish', resolve);
      writeStream.on('error', reject);
    });

    // Cleanup chunk folder
    await fs.remove(uploadFolder);

    // Enqueue encoding job
    const job = await req.encodeQueue.add('encode', {
      filepath: outPath
    });

    res.json({
      ok: true,
      file: outPath,
      jobId: job.id
    });

  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'merge failed' });
  }
});

module.exports = router;
