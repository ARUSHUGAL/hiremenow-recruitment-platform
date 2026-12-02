import { useState, useEffect, useRef, useCallback } from 'react';

interface WebRTCVideoCallProps {
  roomName: string;
  identity: string;
  onCallEnd: () => void;
  onCallDecision?: (decision: 'yes' | 'no' | 'maybe') => void;
}

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || 'http://localhost:3001';

const RTC_CONFIG: RTCConfiguration = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
    { urls: 'stun:stun2.l.google.com:19302' },
  ],
};

export default function WebRTCVideoCall({ roomName, identity, onCallEnd, onCallDecision }: WebRTCVideoCallProps) {
  const [status, setStatus] = useState<'requesting' | 'connecting' | 'connected' | 'error'>('requesting');
  const [error, setError] = useState<string | null>(null);
  const [callDuration, setCallDuration] = useState(0);
  const [isMuted, setIsMuted] = useState(false);
  const [isVideoOn, setIsVideoOn] = useState(true);
  const [isScreenSharing, setIsScreenSharing] = useState(false);
  const [showDecisionModal, setShowDecisionModal] = useState(false);
  const [remoteConnected, setRemoteConnected] = useState(false);

  const localVideoRef = useRef<HTMLVideoElement>(null);
  const remoteVideoRef = useRef<HTMLVideoElement>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  const peerConnectionRef = useRef<RTCPeerConnection | null>(null);
  const socketRef = useRef<WebSocket | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const originalStreamRef = useRef<MediaStream | null>(null);

  const cleanup = useCallback(() => {
    if (timerRef.current) clearInterval(timerRef.current);
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach(t => t.stop());
      localStreamRef.current = null;
    }
    if (peerConnectionRef.current) {
      peerConnectionRef.current.close();
      peerConnectionRef.current = null;
    }
    if (socketRef.current) {
      socketRef.current.close();
      socketRef.current = null;
    }
  }, []);

  useEffect(() => {
    startCall();
    return cleanup;
  }, []);

  const startCall = async () => {
    setStatus('requesting');
    setError(null);

    // Step 1: get camera/mic
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        video: { width: { ideal: 1280 }, height: { ideal: 720 }, frameRate: { ideal: 30 } },
        audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
      });
    } catch (err: any) {
      const msg = err.name === 'NotAllowedError'
        ? 'Camera/microphone access denied. Please allow access in your browser and try again.'
        : `Could not access camera: ${err.message}`;
      setError(msg);
      setStatus('error');
      return;
    }

    localStreamRef.current = stream;
    originalStreamRef.current = stream;

    if (localVideoRef.current) {
      localVideoRef.current.srcObject = stream;
    }

    setStatus('connecting');

    // Step 2: connect to signaling server via Socket.IO-compatible WebSocket
    // We use the simple-server.js which uses Socket.IO, so connect via socket.io-client
    connectSignaling(stream);
  };

  const connectSignaling = (stream: MediaStream) => {
    // Use socket.io-client dynamically to avoid import issues
    import('socket.io-client').then(({ io }) => {
      const socket = io(SOCKET_URL, { transports: ['websocket', 'polling'] });

      socket.on('connect', () => {
        console.log('✅ Connected to signaling server');
        socket.emit('join-room', { roomName, identity });
      });

      socket.on('connect_error', (err) => {
        console.warn('⚠️ Signaling server not reachable:', err.message);
        // Still show local video — just can't connect to remote
        setStatus('connected');
        setRemoteConnected(false);
        startTimer();
      });

      socket.on('user-joined', async (data: { identity: string }) => {
        console.log('👤 Remote user joined:', data.identity);
        setRemoteConnected(true);
        await createOffer(socket, stream);
      });

      socket.on('offer', async (offer: RTCSessionDescriptionInit) => {
        await handleOffer(socket, stream, offer);
      });

      socket.on('answer', async (answer: RTCSessionDescriptionInit) => {
        if (peerConnectionRef.current) {
          await peerConnectionRef.current.setRemoteDescription(answer);
        }
      });

      socket.on('ice-candidate', async (candidate: RTCIceCandidateInit) => {
        if (peerConnectionRef.current) {
          try { await peerConnectionRef.current.addIceCandidate(candidate); } catch {}
        }
      });

      socket.on('user-left', () => {
        setRemoteConnected(false);
        if (remoteVideoRef.current) remoteVideoRef.current.srcObject = null;
      });

      // Store socket ref for cleanup (socket.io socket isn't a WebSocket but has .close())
      socketRef.current = { close: () => socket.disconnect() } as any;

      setStatus('connected');
      startTimer();
    }).catch(() => {
      // socket.io-client not available or server down — still show local video
      setStatus('connected');
      startTimer();
    });
  };

  const createPeerConnection = (socket: any, stream: MediaStream): RTCPeerConnection => {
    const pc = new RTCPeerConnection(RTC_CONFIG);
    peerConnectionRef.current = pc;

    stream.getTracks().forEach(track => pc.addTrack(track, stream));

    pc.ontrack = (event) => {
      const remoteStream = event.streams[0];
      if (remoteVideoRef.current) {
        remoteVideoRef.current.srcObject = remoteStream;
      }
      setRemoteConnected(true);
    };

    pc.onicecandidate = (event) => {
      if (event.candidate) {
        socket.emit('ice-candidate', event.candidate);
      }
    };

    pc.onconnectionstatechange = () => {
      if (pc.connectionState === 'connected') setRemoteConnected(true);
      if (pc.connectionState === 'disconnected' || pc.connectionState === 'failed') {
        setRemoteConnected(false);
      }
    };

    return pc;
  };

  const createOffer = async (socket: any, stream: MediaStream) => {
    const pc = createPeerConnection(socket, stream);
    const offer = await pc.createOffer();
    await pc.setLocalDescription(offer);
    socket.emit('offer', offer);
  };

  const handleOffer = async (socket: any, stream: MediaStream, offer: RTCSessionDescriptionInit) => {
    const pc = createPeerConnection(socket, stream);
    await pc.setRemoteDescription(offer);
    const answer = await pc.createAnswer();
    await pc.setLocalDescription(answer);
    socket.emit('answer', answer);
  };

  const startTimer = () => {
    timerRef.current = setInterval(() => setCallDuration(d => d + 1), 1000);
  };

  const toggleMute = () => {
    if (!localStreamRef.current) return;
    const track = localStreamRef.current.getAudioTracks()[0];
    if (track) {
      track.enabled = !track.enabled;
      setIsMuted(!track.enabled);
    }
  };

  const toggleVideo = () => {
    if (!localStreamRef.current) return;
    const track = localStreamRef.current.getVideoTracks()[0];
    if (track) {
      track.enabled = !track.enabled;
      setIsVideoOn(track.enabled);
    }
  };

  const toggleScreenShare = async () => {
    if (isScreenSharing) {
      // Restore camera
      if (originalStreamRef.current && peerConnectionRef.current) {
        const camTrack = originalStreamRef.current.getVideoTracks()[0];
        const sender = peerConnectionRef.current.getSenders().find(s => s.track?.kind === 'video');
        if (sender && camTrack) await sender.replaceTrack(camTrack);
        if (localVideoRef.current) localVideoRef.current.srcObject = originalStreamRef.current;
      }
      setIsScreenSharing(false);
    } else {
      try {
        const screenStream = await navigator.mediaDevices.getDisplayMedia({ video: true });
        const screenTrack = screenStream.getVideoTracks()[0];
        if (peerConnectionRef.current) {
          const sender = peerConnectionRef.current.getSenders().find(s => s.track?.kind === 'video');
          if (sender) await sender.replaceTrack(screenTrack);
        }
        if (localVideoRef.current) localVideoRef.current.srcObject = screenStream;
        screenTrack.onended = () => {
          setIsScreenSharing(false);
          if (originalStreamRef.current && localVideoRef.current) {
            localVideoRef.current.srcObject = originalStreamRef.current;
          }
        };
        setIsScreenSharing(true);
      } catch {}
    }
  };

  const endCall = () => {
    cleanup();
    if (onCallDecision) {
      setShowDecisionModal(true);
    } else {
      onCallEnd();
    }
  };

  const handleDecision = (decision: 'yes' | 'no' | 'maybe') => {
    if (onCallDecision) onCallDecision(decision);
    setShowDecisionModal(false);
    onCallEnd();
  };

  const formatTime = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

  if (status === 'requesting') {
    return (
      <div className="fixed inset-0 bg-black z-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-white mx-auto mb-4"></div>
          <h2 className="text-2xl font-bold mb-2">Requesting Camera Access...</h2>
          <p className="text-white/70">Please allow camera and microphone access</p>
        </div>
      </div>
    );
  }

  if (status === 'error') {
    return (
      <div className="fixed inset-0 bg-black z-50 flex items-center justify-center">
        <div className="text-center max-w-md mx-4">
          <div className="text-6xl mb-4">❌</div>
          <h2 className="text-2xl font-bold mb-4">Camera Access Failed</h2>
          <p className="text-white/80 mb-6">{error}</p>
          <div className="space-x-4">
            <button onClick={startCall} className="bg-blue-600 hover:bg-blue-700 px-6 py-3 rounded-lg font-bold transition-colors">
              Try Again
            </button>
            <button onClick={onCallEnd} className="bg-gray-600 hover:bg-gray-700 px-6 py-3 rounded-lg font-bold transition-colors">
              Cancel
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 bg-black z-50 flex flex-col">
      {/* Decision Modal */}
      {showDecisionModal && (
        <div className="fixed inset-0 bg-black/80 z-[60] flex items-center justify-center">
          <div className="bg-white rounded-2xl p-8 max-w-md mx-4 text-center">
            <div className="text-6xl mb-4">🤔</div>
            <h2 className="text-2xl font-bold text-gray-900 mb-4">Call Complete!</h2>
            <p className="text-gray-600 mb-6">Duration: {formatTime(callDuration)}<br />What's your decision?</p>
            <div className="space-y-3">
              <button onClick={() => handleDecision('yes')} className="w-full bg-green-600 hover:bg-green-700 text-white py-3 rounded-lg font-bold transition-colors">
                ✅ YES — Move Forward
              </button>
              <button onClick={() => handleDecision('maybe')} className="w-full bg-yellow-500 hover:bg-yellow-600 text-white py-3 rounded-lg font-bold transition-colors">
                🤔 MAYBE — Keep in Mind
              </button>
              <button onClick={() => handleDecision('no')} className="w-full bg-red-600 hover:bg-red-700 text-white py-3 rounded-lg font-bold transition-colors">
                ❌ NO — Not a Fit
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Header */}
      <div className="bg-black/60 backdrop-blur-lg border-b border-white/20 px-6 py-3 flex justify-between items-center flex-shrink-0">
        <div className="flex items-center space-x-3">
          <div className={`w-3 h-3 rounded-full animate-pulse ${remoteConnected ? 'bg-green-500' : 'bg-yellow-400'}`}></div>
          <span className={`font-bold text-sm ${remoteConnected ? 'text-green-400' : 'text-yellow-300'}`}>
            {remoteConnected ? 'CONNECTED' : status === 'connecting' ? 'CONNECTING...' : 'WAITING FOR PEER'}
          </span>
          <span className="text-white/60 text-sm">{formatTime(callDuration)}</span>
        </div>
        <div className="text-center">
          <h2 className="text-lg font-bold">Video Call</h2>
          <p className="text-white/60 text-xs">Room: {roomName}</p>
        </div>
        <button onClick={endCall} className="bg-red-600 hover:bg-red-700 px-4 py-2 rounded-lg font-bold text-sm transition-colors">
          End Call
        </button>
      </div>

      {/* Video Area */}
      <div className="flex flex-1 min-h-0">
        {/* Remote Video */}
        <div className="flex-1 bg-gray-900 relative">
          <video
            ref={remoteVideoRef}
            className="w-full h-full object-cover"
            autoPlay
            playsInline
          />
          {!remoteConnected && (
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="text-center">
                <div className="w-28 h-28 bg-gradient-to-br from-purple-600 to-blue-600 rounded-full flex items-center justify-center text-5xl mb-4 mx-auto">
                  👤
                </div>
                <p className="text-white/70 text-lg font-semibold">Waiting for other participant...</p>
                <p className="text-white/40 text-sm mt-1">Share the room name: <span className="text-white/70 font-mono">{roomName}</span></p>
              </div>
            </div>
          )}
        </div>

        {/* Local Video */}
        <div className="w-72 bg-gray-800 relative flex-shrink-0">
          <video
            ref={localVideoRef}
            className="w-full h-full object-cover"
            autoPlay
            playsInline
            muted
          />
          {!isVideoOn && (
            <div className="absolute inset-0 bg-gray-900 flex items-center justify-center">
              <div className="text-center">
                <div className="text-4xl mb-2">📷</div>
                <p className="text-white/60 text-sm">Camera off</p>
              </div>
            </div>
          )}
          {/* Name tag */}
          <div className="absolute bottom-2 left-2 bg-black/60 rounded px-2 py-1 text-xs text-white">
            {identity} (You)
          </div>
          {/* Mic indicator */}
          <div className="absolute top-2 right-2">
            <div className={`w-2.5 h-2.5 rounded-full ${isMuted ? 'bg-red-500' : 'bg-green-500 animate-pulse'}`}></div>
          </div>
        </div>
      </div>

      {/* Controls */}
      <div className="bg-black/60 backdrop-blur-lg border-t border-white/20 p-4 flex-shrink-0">
        <div className="flex justify-center space-x-4">
          <button
            onClick={toggleMute}
            title={isMuted ? 'Unmute' : 'Mute'}
            className={`w-14 h-14 rounded-full flex items-center justify-center text-xl transition-colors ${isMuted ? 'bg-red-600 hover:bg-red-700' : 'bg-white/20 hover:bg-white/30'}`}
          >
            {isMuted ? '🔇' : '🎤'}
          </button>
          <button
            onClick={toggleVideo}
            title={isVideoOn ? 'Turn off camera' : 'Turn on camera'}
            className={`w-14 h-14 rounded-full flex items-center justify-center text-xl transition-colors ${!isVideoOn ? 'bg-red-600 hover:bg-red-700' : 'bg-white/20 hover:bg-white/30'}`}
          >
            {isVideoOn ? '📹' : '📷'}
          </button>
          <button
            onClick={toggleScreenShare}
            title={isScreenSharing ? 'Stop sharing' : 'Share screen'}
            className={`w-14 h-14 rounded-full flex items-center justify-center text-xl transition-colors ${isScreenSharing ? 'bg-blue-600 hover:bg-blue-700' : 'bg-white/20 hover:bg-white/30'}`}
          >
            🖥️
          </button>
          <button
            onClick={endCall}
            title="End call"
            className="w-14 h-14 rounded-full bg-red-600 hover:bg-red-700 flex items-center justify-center text-xl transition-colors"
          >
            📵
          </button>
        </div>
      </div>
    </div>
  );
}
