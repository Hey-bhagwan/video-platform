require('dotenv').config();
const express = require('express');
const jwt = require('jsonwebtoken');
const path = require('path');
const fs = require('fs-extra');
const cors = require('cors');

const app = express();
app.use(cors());

const HLS_DIR = process.env.HLS_DIR;
const JWT_SECRET = process.env.JWT_SECRET;

app.get('/play/:videoId/:file', async (req, res) => {
  const token = req.query.token;
  if (!token) return res.sendStatus(401);

  const payload = jwt.verify(token, JWT_SECRET);
  if (payload.vid !== req.params.videoId) return res.sendStatus(403);

  const filePath = path.join(HLS_DIR, req.params.videoId, req.params.file);
  if (!await fs.pathExists(filePath)) return res.sendStatus(404);

  res.sendFile(filePath);
});

app.listen(5000, () =>
  console.log('streaming-server running on 5000')
);
