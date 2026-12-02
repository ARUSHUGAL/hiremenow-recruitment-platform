# HireMeNow — How to Run

## Quick Start

### 1. Start the backend (WebRTC signaling server)
Open a terminal and run:
```bash
cd hiremenow-recruitment-platform/backend
node simple-server.js
```
You should see:
```
🚀 WebRTC signaling server running on port 3001
```

### 2. Start the frontend
Open a second terminal and run:
```bash
cd hiremenow-recruitment-platform
npm run dev
```
Then open http://localhost:5173

---

## How to use

### As a Recruiter
1. Click **Sign In** → **Sign Up as Recruiter**
2. Fill in your name and company (or leave blank for demo defaults)
3. Click **Create Recruiter Account**
4. You'll be redirected — click **Recruiter Dashboard** or go to `/recruiter`
5. Click **Activate** then **Find Random Match** to get a candidate
6. Click **📹 Start Video Call** — your camera will open
7. Share the room name with someone else to connect peer-to-peer

### As a Candidate
1. Click **Sign In** → **Sign Up as Candidate**
2. Fill in your name (or leave blank for demo defaults)
3. Click **Create Candidate Account**
4. Go to `/candidate` or click **Candidate Dashboard**
5. Click **Go Online** then **Simulate Incoming Call**
6. Click **✅ Accept** — your real camera opens

### Video Calling (WebRTC)
- Works peer-to-peer when both users are on the same network or the backend is reachable
- Uses Google STUN servers for NAT traversal
- If the signaling server (port 3001) is not running, local camera still works — you just won't see the remote participant

---

## Environment Variables (optional)
Copy `env.example` to `.env` and fill in real Firebase/Twilio credentials for full auth and Twilio video.

```
VITE_API_URL=http://localhost:3001
VITE_SOCKET_URL=http://localhost:3001
```
