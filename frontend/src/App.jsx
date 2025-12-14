import React, { useState } from 'react';
import { uploadFileInChunks } from './uploader';
import Player from './player';

const UPLOAD_URL = import.meta.env.VITE_UPLOAD_URL || 'http://localhost:4000';
const STREAM_URL = import.meta.env.VITE_STREAM_URL || 'http://localhost:5000';

// wait until master.m3u8 exists
async function waitForStream(videoId, token) {
  const url = `${STREAM_URL}/play/${videoId}/master.m3u8?token=${token}`;

  for (let i = 0; i < 60; i++) { // ~2 minutes
    const res = await fetch(url, { method: 'HEAD' });
    if (res.ok) return;
    await new Promise(r => setTimeout(r, 2000));
  }
  throw new Error('Encoding timeout');
}

export default function App() {
  const [file, setFile] = useState(null);
  const [progress, setProgress] = useState(null);
  const [videoId, setVideoId] = useState(null);
  const [token, setToken] = useState(null);
  const [status, setStatus] = useState('');

  async function handleUpload() {
    try {
      setStatus('Uploading...');
      const res = await uploadFileInChunks(file, {
        uploadUrl: UPLOAD_URL,
        onProgress: ({ uploaded, total }) =>
          setProgress(Math.round((uploaded / total) * 100))
      });

      const outPath = res.file;
      const basename = outPath.split('/').pop().split('.')[0];
      setVideoId(basename);

      setStatus('Requesting token...');
      const tokenRes = await fetch(`${UPLOAD_URL}/auth/token`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ videoId: basename, expiresInSeconds: 3600 })
      });
      const tjson = await tokenRes.json();
      setToken(tjson.token);

      setStatus('Waiting for encoding...');
      await waitForStream(basename, tjson.token);

      setStatus('Ready to play');
    } catch (err) {
      console.error(err);
      setStatus('Error: ' + (err.message || err));
    }
  }

  return (
    <div>
      <h2>Video Upload (large file support)</h2>

      <input type="file" onChange={e => setFile(e.target.files[0])} />

      <div style={{ marginTop: 8 }}>
        <button onClick={handleUpload} disabled={!file}>
          Upload
        </button>
      </div>

      {progress != null && <div>Upload progress: {progress}%</div>}
      <div style={{ marginTop: 12 }}>{status}</div>

      {videoId && token && status === 'Ready to play' && (
        <div style={{ marginTop: 24 }}>
          <h3>Player</h3>
          <Player
            videoId={videoId}
            token={token}
            streamingBase={STREAM_URL}
          />
        </div>
      )}
    </div>
  );
}
