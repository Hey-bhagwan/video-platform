require('dotenv').config();
const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const path = require('path');
const fs = require('fs-extra');
const { Queue } = require('bullmq');
const IORedis = require('ioredis');

const uploadRouter = require('./routes/upload');
const authRouter = require('./routes/auth');

const app = express();
app.use(cors());
app.use(morgan('dev'));
app.use(express.json());

const STORAGE_DIR = process.env.STORAGE_DIR || '/storage';
fs.ensureDirSync(path.join(STORAGE_DIR, 'raw'));
fs.ensureDirSync(path.join(STORAGE_DIR, 'hls'));

const connection = new IORedis(process.env.REDIS_URL);
const encodeQueue = new Queue('encode:queue', { connection });

app.use('/upload', (req, res, next) => {
  req.encodeQueue = encodeQueue;
  req.storageDir = STORAGE_DIR;
  next();
}, uploadRouter);

app.use('/auth', authRouter);

app.listen(4000, () =>
  console.log('upload-service running on 4000')
);
