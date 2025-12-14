import React, { useEffect, useRef } from 'react';
import Hls from 'hls.js';

export default function Player({ videoId, token, streamingBase }) {
  const videoRef = useRef(null);

  useEffect(() => {
    if (!videoId || !token) return;

    const video = videoRef.current;
    const src = `${streamingBase}/play/${videoId}/master.m3u8?token=${token}`;

    // Safari / iOS (native HLS)
    if (video.canPlayType('application/vnd.apple.mpegurl')) {
      video.src = src;
      return;
    }

    // Chrome / Firefox
    if (Hls.isSupported()) {
      const hls = new Hls();
      hls.loadSource(src);
      hls.attachMedia(video);

      return () => hls.destroy();
    }
  }, [videoId, token, streamingBase]);

  return (
    <video
      ref={videoRef}
      controls
      playsInline
      style={{ width: '100%', maxWidth: 900, background: '#000' }}
    />
  );
}
