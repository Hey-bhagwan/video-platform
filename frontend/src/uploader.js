export async function uploadFileInChunks(file, opts = {}) {
    const chunkSize = opts.chunkSize || 10 * 1024 * 1024; // 10MB
    const total = Math.ceil(file.size / chunkSize);
    const uploadId = `${Date.now()}-${Math.random().toString(36).slice(2,9)}`;
  
    for (let i = 0; i < total; i++) {
      const start = i * chunkSize;
      const end = Math.min(file.size, start + chunkSize);
      const chunk = file.slice(start, end);
  
      const form = new FormData();
      form.append('chunk', chunk);
      form.append('index', i);
      form.append('totalChunks', total);
      form.append('filename', file.name);
      form.append('uploadId', uploadId);
  
      // retry logic basic
      let ok = false;
      for (let attempt = 0; attempt < 3 && !ok; attempt++) {
        const resp = await fetch(`${opts.uploadUrl}/upload/chunk`, { method: 'POST', body: form });
        if (resp.ok) ok = true; else await new Promise(r => setTimeout(r, 1000));
      }
      if (!ok) throw new Error('failed uploading chunk ' + i);
  
      if (opts.onProgress) opts.onProgress({ uploaded: i + 1, total });
    }
  
    // merge
    const mergeRes = await fetch(`${opts.uploadUrl}/upload/merge`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ filename: file.name, uploadId })
    });
    const mergeJson = await mergeRes.json();
    if (!mergeRes.ok) throw new Error(mergeJson.error || 'merge failed');
    return mergeJson; // contains file and jobId
  }
  