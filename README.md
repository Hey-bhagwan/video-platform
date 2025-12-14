# 🎬 Video Platform (React + Secure HLS + Docker)

A full video upload, encoding, and streaming pipeline using **React**, **Node.js**, **BullMQ**, **FFmpeg**, and **secure HLS**, all orchestrated with **Docker Compose**.

---

## ✨ Features

* Chunked upload for large video files
* Asynchronous video encoding with FFmpeg
* Secure HLS streaming using short-lived JWT tokens
* React frontend with adaptive playback (HLS.js + native HLS)
* Fully containerized setup (single command startup)

---

## 📦 Tech Stack

* **Frontend:** React (Vite) + HLS.js
* **Backend:** Node.js + Express
* **Queue:** BullMQ + Redis
* **Encoding:** FFmpeg
* **Streaming:** Secure HLS (.m3u8 + .ts)
* **Infra:** Docker & Docker Compose

---

## ✅ Prerequisites

* Docker (v20+ recommended)
* Docker Compose (v2+)
* ~10–20 GB free disk space (depends on video size)

---

## 🚀 Run Locally (Docker)

### 1️⃣ Clone the repository

```bash
git clone <your-repo-url>
cd video-platform
```

---

### 2️⃣ Create storage directory (required)

```bash
mkdir -p storage
```

This folder is mounted into containers and stores:

* raw uploads
* encoded HLS files
* temporary chunks

---

### 3️⃣ Build & start all services

```bash
docker compose up --build
```

This starts:

* Redis
* Upload service
* Encoding worker
* Streaming server
* Frontend

---

### 4️⃣ Open the frontend

```
http://localhost:3000
```

---

## 📤 Upload & Playback Flow

1. Select and upload a large video file
2. File uploads in chunks
3. Encoding worker processes the video asynchronously
4. A playback token is issued automatically
5. Once encoding finishes, the video becomes playable in the UI

⏳ Encoding time depends on video length and resolution.

---

## 🔐 API Endpoints

### Upload Service (port 4000)

* Chunk upload

  ```bash
  POST /upload/chunk
  ```

* Merge chunks & enqueue encoding

  ```bash
  POST /upload/merge
  ```

* Generate playback token

  ```bash
  POST /auth/token
  ```

---

### Streaming Server (port 5000)

* Secure HLS playback

  ```bash
  GET /play/:videoId/master.m3u8?token=<JWT>
  ```

⚠️ HLS authentication is done via **query token**, not headers
(required for browser compatibility).

---

## 🛑 Stop Services

```bash
docker compose down
```

To remove all containers **and data**:

```bash
docker compose down -v
rm -rf storage/*
```

---

## 🧪 Troubleshooting

### Video not playing?

* Check encoding logs:

  ```bash
  docker compose logs -f worker
  ```

* Ensure `.m3u8` and `.ts` files exist:

  ```bash
  docker exec -it upload ls /data/hls
  ```

* Verify network requests return `200`
  (Browser DevTools → Network tab)

---
