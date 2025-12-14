require('dotenv').config();
const { Worker } = require('bullmq');
const IORedis = require('ioredis');
const path = require('path');
const fs = require('fs-extra');
const { spawn } = require('child_process');

const connection = new IORedis(process.env.REDIS_URL);

new Worker('encode:queue', async job => {
  const { filepath } = job.data;
  const videoId = path.basename(filepath, path.extname(filepath));
  const outDir = `/storage/hls/${videoId}`;
  await fs.ensureDir(outDir);

  const cmd = `
ffmpeg -y -i "${filepath}" \
-map 0:v -map 0:a? \
-c:v libx264 -c:a aac -b:a 128k \
-f hls -hls_time 6 -hls_playlist_type vod \
-hls_segment_filename "${outDir}/seg_%03d.ts" \
"${outDir}/master.m3u8"
`;

  await new Promise((res, rej) => {
    const p = spawn('bash', ['-c', cmd], { stdio: 'inherit' });
    p.on('close', c => c === 0 ? res() : rej());
  });

  return { videoId };
}, { connection });

console.log('encoding-worker running');

