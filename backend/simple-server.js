const express = require('express');
const cors = require('cors');
const twilio = require('twilio');
const { createServer } = require('http');
const { Server } = require('socket.io');
const { spawn } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');
const multer = require('multer');
const { getCandidate, listCandidates, saveCandidate } = require('./candidateStore');

const app = express();
const server = createServer(app);
const io = new Server(server, {
  cors: {
    origin: process.env.CORS_ORIGIN || 'http://localhost:5173',
    methods: ['GET', 'POST'],
  },
});

const PORT = Number(process.env.PORT) || 3001;
const ENGINE_DIR = path.join(__dirname, 'resume_engine');
const ENGINE_SCRIPT = path.join(ENGINE_DIR, 'score_resume.py');
const PYTHON_PATH = process.env.PYTHON_PATH || 'python3';
const ENGINE_TIMEOUT_MS = Number(process.env.RESUME_ENGINE_TIMEOUT_MS) || 120_000;

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 1 },
  fileFilter: (_req, file, callback) => {
    const extension = path.extname(file.originalname).toLowerCase();
    if (['.pdf', '.txt', '.md'].includes(extension)) {
      callback(null, true);
    } else {
      callback(new Error('Upload a PDF, TXT, or Markdown resume.'));
    }
  },
});

// Middleware
app.use(cors({ origin: process.env.CORS_ORIGIN || 'http://localhost:5173' }));
app.use(express.json({ limit: '1mb' }));

// Twilio credentials - Use environment variables
const ACCOUNT_SID = process.env.TWILIO_ACCOUNT_SID || 'your_account_sid_here';
const API_KEY_SID = process.env.TWILIO_API_KEY_SID || 'your_api_key_sid_here';
const API_KEY_SECRET = process.env.TWILIO_API_KEY_SECRET || 'your_api_key_secret_here';

function runResumeEngine(payload) {
  return new Promise((resolve, reject) => {
    const child = spawn(PYTHON_PATH, [ENGINE_SCRIPT], {
      cwd: ENGINE_DIR,
      env: { ...process.env, PYTHONUNBUFFERED: '1' },
      stdio: ['pipe', 'pipe', 'pipe'],
    });

    let stdout = '';
    let stderr = '';
    let settled = false;

    const finish = (callback, value) => {
      if (settled) return;
      settled = true;
      clearTimeout(timeout);
      callback(value);
    };

    const timeout = setTimeout(() => {
      child.kill('SIGKILL');
      finish(reject, new Error('Resume analysis timed out. Try a shorter resume or job description.'));
    }, ENGINE_TIMEOUT_MS);

    child.stdout.on('data', (chunk) => {
      if (stdout.length < 10 * 1024 * 1024) stdout += chunk.toString();
    });
    child.stderr.on('data', (chunk) => {
      if (stderr.length < 64 * 1024) stderr += chunk.toString();
    });
    child.on('error', (error) => {
      finish(reject, new Error(`Could not start Python: ${error.message}`));
    });
    child.on('close', (code) => {
      let response;
      try {
        response = JSON.parse(stdout);
      } catch {
        const detail = stderr.trim().split('\n').slice(-2).join(' ');
        finish(
          reject,
          new Error(
            code === 0
              ? 'Resume engine returned an invalid response.'
              : `Resume engine failed${detail ? `: ${detail}` : '.'}`
          )
        );
        return;
      }

      if (code !== 0 || !response.success) {
        finish(reject, new Error(response.error || 'Resume analysis failed.'));
        return;
      }
      finish(resolve, response.data);
    });

    child.stdin.end(JSON.stringify(payload));
  });
}

async function handleResumeRequest(req, res, action) {
  let temporaryDirectory = null;

  try {
    const jobDescription = req.body?.jobDescription || '';
    const payload = {
      action,
      job_description: jobDescription,
      resume_text: req.body?.resumeText || '',
    };

    if (req.file) {
      temporaryDirectory = await fs.promises.mkdtemp(path.join(os.tmpdir(), 'hiremenow-'));
      const extension = path.extname(req.file.originalname).toLowerCase();
      const resumePath = path.join(temporaryDirectory, `resume${extension}`);
      await fs.promises.writeFile(resumePath, req.file.buffer);
      payload.resume_file = resumePath;
    }

    if (!req.file && !payload.resume_text.trim()) {
      return res.status(400).json({ success: false, error: 'Upload a resume or paste resume text.' });
    }

    const data = await runResumeEngine(payload);
    return res.json({ success: true, data });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Resume analysis failed.';
    const status = message.includes('Could not start Python') ? 503 : 422;
    return res.status(status).json({ success: false, error: message });
  } finally {
    if (temporaryDirectory) {
      fs.promises.rm(temporaryDirectory, { recursive: true, force: true }).catch(() => {});
    }
  }
}

// Health check
app.get('/api/health', (_req, res) => {
  res.json({
    status: 'OK',
    message: 'Backend is running',
    resumeEngine: fs.existsSync(ENGINE_SCRIPT) ? 'available' : 'missing',
    timestamp: new Date().toISOString(),
  });
});

// Resume engine
app.post('/api/resume/analyze', (req, res) => {
  upload.single('resume')(req, res, (error) => {
    if (error) {
      return res.status(400).json({ success: false, error: error.message });
    }
    return handleResumeRequest(req, res, 'score');
  });
});

app.post('/api/resume/extract', (req, res) => {
  upload.single('resume')(req, res, (error) => {
    if (error) {
      return res.status(400).json({ success: false, error: error.message });
    }
    return handleResumeRequest(req, res, 'extract');
  });
});

// Candidate profiles
app.get('/api/candidates', (_req, res) => {
  res.json({ success: true, data: listCandidates() });
});

app.get('/api/candidates/:id', (req, res) => {
  const candidate = getCandidate(req.params.id);
  if (!candidate) {
    return res.status(404).json({ success: false, error: 'Candidate not found.' });
  }
  return res.json({ success: true, data: candidate });
});

function saveProfile(req, res) {
  try {
    const candidate = saveCandidate(req.body || {});
    return res.json({ success: true, data: candidate });
  } catch {
    return res.status(500).json({ success: false, error: 'Could not save candidate profile.' });
  }
}

app.post('/api/candidates/profile', saveProfile);
app.put('/api/candidates/profile', saveProfile);
app.post('/api/candidates', saveProfile);

// Live matching status
app.get('/api/live-status', (_req, res) => {
  const totalActiveCalls = activeCalls.size;
  const totalParticipants = Array.from(activeCalls.values()).reduce(
    (sum, call) => sum + call.participants.length,
    0
  );

  const activeCallsList = Array.from(activeCalls.values()).map((call) => ({
    roomName: call.roomName,
    participantCount: call.participants.length,
    duration: Math.floor((new Date() - call.startTime) / 1000),
    participants: call.participants.map((participant) => ({
      identity: participant.identity,
      joinedAt: participant.joinedAt,
    })),
  }));

  res.json({
    success: true,
    data: {
      totalActiveCalls,
      totalParticipants,
      activeCalls: activeCallsList,
      lastUpdated: new Date().toISOString(),
    },
  });
});

// Generate Twilio Video access token
app.post('/api/video/token', (req, res) => {
  try {
    const { roomName, identity } = req.body;

    if (!roomName || !identity) {
      return res.status(400).json({
        success: false,
        error: 'Room name and identity are required',
      });
    }

    const token = new twilio.jwt.AccessToken(ACCOUNT_SID, API_KEY_SID, API_KEY_SECRET, {
      identity,
    });

    const videoGrant = new twilio.jwt.AccessToken.VideoGrant({ room: roomName });
    token.addGrant(videoGrant);

    const tokenData = {
      token: token.toJwt(),
      roomName,
      identity,
      expiresAt: new Date(Date.now() + 3600000),
      capabilities: {
        video: true,
        audio: true,
        screenShare: true,
      },
    };

    return res.json({
      success: true,
      message: 'Access token generated',
      data: tokenData,
    });
  } catch (error) {
    console.error('Error generating video token:', error);
    return res.status(500).json({
      success: false,
      error: 'Failed to generate access token',
    });
  }
});

// Socket.IO WebRTC signaling
const rooms = new Map();
const activeCalls = new Map();

io.on('connection', (socket) => {
  console.log('User connected:', socket.id);

  socket.on('join-room', (data) => {
    const { roomName, identity } = data;
    console.log(`${identity} joining room: ${roomName}`);

    socket.join(roomName);
    socket.roomName = roomName;
    socket.identity = identity;

    if (!rooms.has(roomName)) {
      rooms.set(roomName, new Set());
    }
    rooms.get(roomName).add(socket.id);

    socket.to(roomName).emit('user-joined', { identity, socketId: socket.id });

    if (!activeCalls.has(roomName)) {
      activeCalls.set(roomName, {
        participants: [],
        startTime: new Date(),
        roomName,
      });
    }

    const call = activeCalls.get(roomName);
    call.participants.push({ identity, socketId: socket.id, joinedAt: new Date() });
  });

  socket.on('offer', (offer) => {
    socket.to(socket.roomName).emit('offer', offer);
  });

  socket.on('answer', (answer) => {
    socket.to(socket.roomName).emit('answer', answer);
  });

  socket.on('ice-candidate', (candidate) => {
    socket.to(socket.roomName).emit('ice-candidate', candidate);
  });

  socket.on('disconnect', () => {
    if (socket.roomName && rooms.has(socket.roomName)) {
      rooms.get(socket.roomName).delete(socket.id);

      socket.to(socket.roomName).emit('user-left', {
        identity: socket.identity,
        socketId: socket.id,
      });

      if (rooms.get(socket.roomName).size === 0) {
        rooms.delete(socket.roomName);
        activeCalls.delete(socket.roomName);
      } else {
        const call = activeCalls.get(socket.roomName);
        if (call) {
          call.participants = call.participants.filter(
            (participant) => participant.socketId !== socket.id
          );
        }
      }
    }
  });
});

server.listen(PORT, () => {
  console.log(`HireMeNow backend running on port ${PORT}`);
  console.log(`Resume engine: ${ENGINE_SCRIPT}`);
  console.log(`Socket.IO endpoint: ws://localhost:${PORT}`);
});
