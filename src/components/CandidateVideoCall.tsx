import { useState, useEffect, useRef } from 'react';

interface CandidateVideoCallProps {
  onCallEnd: () => void;
}

const QUESTIONS = [
  'Tell me about your experience with React and Node.js',
  "What's your approach to debugging complex applications?",
  'How do you handle state management in large applications?',
  "Describe a challenging project you've worked on recently",
  "What's your experience with testing frameworks?",
];

export default function CandidateVideoCall({ onCallEnd }: CandidateVideoCallProps) {
  const [phase, setPhase] = useState<'connecting' | 'active' | 'ended'>('connecting');
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [callDuration, setCallDuration] = useState(0);
  const [isMuted, setIsMuted] = useState(false);
  const [isVideoOn, setIsVideoOn] = useState(true);
  const [currentQuestion, setCurrentQuestion] = useState(0);

  const localVideoRef = useRef<HTMLVideoElement>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const questionTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const recruiterInfo = { name: 'Sarah Wilson', company: 'TechCorp', position: 'Senior Recruiter' };

  useEffect(() => {
    initCamera();
    // Simulate recruiter connecting after 2s
    const connectTimer = setTimeout(() => setPhase('active'), 2000);
    return () => {
      clearTimeout(connectTimer);
      stopAll();
    };
  }, []);

  useEffect(() => {
    if (phase === 'active') {
      timerRef.current = setInterval(() => setCallDuration(d => d + 1), 1000);
      // Advance question every 45 seconds
      questionTimerRef.current = setInterval(() => {
        setCurrentQuestion(q => Math.min(q + 1, QUESTIONS.length - 1));
      }, 45000);
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      if (questionTimerRef.current) clearInterval(questionTimerRef.current);
    };
  }, [phase]);

  const initCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: { echoCancellation: true, noiseSuppression: true },
      });
      localStreamRef.current = stream;
      if (localVideoRef.current) {
        localVideoRef.current.srcObject = stream;
      }
    } catch (err: any) {
      setCameraError(err.name === 'NotAllowedError'
        ? 'Camera access denied. Please allow camera access.'
        : `Camera error: ${err.message}`);
    }
  };

  const stopAll = () => {
    if (timerRef.current) clearInterval(timerRef.current);
    if (questionTimerRef.current) clearInterval(questionTimerRef.current);
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach(t => t.stop());
      localStreamRef.current = null;
    }
  };

  const toggleMute = () => {
    const track = localStreamRef.current?.getAudioTracks()[0];
    if (track) { track.enabled = !track.enabled; setIsMuted(!track.enabled); }
  };

  const toggleVideo = () => {
    const track = localStreamRef.current?.getVideoTracks()[0];
    if (track) { track.enabled = !track.enabled; setIsVideoOn(track.enabled); }
  };

  const endCall = () => {
    stopAll();
    onCallEnd();
  };

  const fmt = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

  if (phase === 'connecting') {
    return (
      <div className="fixed inset-0 bg-black z-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-white mx-auto mb-4"></div>
          <h2 className="text-2xl font-bold mb-2">Connecting to Recruiter...</h2>
          <p className="text-white/70 mb-4">Finding matching recruiters for your profile</p>
          <div className="text-sm text-white/50 space-y-1">
            <p>✅ Profile visible to recruiters</p>
            <p>✅ AI matching in progress</p>
            <p>🔄 Connecting to {recruiterInfo.name}...</p>
          </div>
          {cameraError && (
            <div className="mt-4 bg-yellow-500/20 border border-yellow-500/50 rounded-lg p-3 max-w-sm mx-auto">
              <p className="text-yellow-200 text-sm">⚠️ {cameraError}</p>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 bg-black z-50 flex flex-col">
      {/* Header */}
      <div className="bg-black/60 backdrop-blur-lg border-b border-white/20 px-6 py-3 flex justify-between items-center flex-shrink-0">
        <div className="flex items-center space-x-3">
          <div className="w-3 h-3 rounded-full bg-green-500 animate-pulse"></div>
          <span className="text-green-400 font-bold text-sm">LIVE</span>
          <span className="text-white/60 text-sm">{fmt(callDuration)}</span>
        </div>
        <div className="text-center">
          <h2 className="text-lg font-bold">Interview with {recruiterInfo.name}</h2>
          <p className="text-white/60 text-xs">{recruiterInfo.position} · {recruiterInfo.company}</p>
        </div>
        <button onClick={endCall} className="bg-red-600 hover:bg-red-700 px-4 py-2 rounded-lg font-bold text-sm transition-colors">
          End Call
        </button>
      </div>

      {/* Video Area */}
      <div className="flex flex-1 min-h-0">
        {/* Recruiter side (simulated — no real remote stream) */}
        <div className="flex-1 bg-gradient-to-br from-purple-900 to-blue-900 relative flex items-center justify-center">
          <div className="text-center">
            <div className="w-32 h-32 bg-gradient-to-br from-purple-500 to-blue-500 rounded-full flex items-center justify-center text-6xl mb-4 mx-auto shadow-2xl">
              👩‍💼
            </div>
            <h3 className="text-2xl font-bold mb-1">{recruiterInfo.name}</h3>
            <p className="text-white/70 mb-6">{recruiterInfo.position} · {recruiterInfo.company}</p>
            <div className="bg-white/10 backdrop-blur rounded-xl p-4 max-w-sm mx-auto border border-white/20">
              <p className="text-xs text-white/50 uppercase tracking-wider mb-2 font-semibold">Current Question</p>
              <p className="text-sm text-white leading-relaxed">"{QUESTIONS[currentQuestion]}"</p>
              <p className="text-xs text-white/40 mt-2">{currentQuestion + 1} / {QUESTIONS.length}</p>
            </div>
          </div>
        </div>

        {/* Your camera */}
        <div className="w-72 bg-gray-900 relative flex-shrink-0">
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
          {cameraError && (
            <div className="absolute inset-0 bg-gray-900 flex items-center justify-center p-4">
              <div className="text-center">
                <div className="text-4xl mb-2">⚠️</div>
                <p className="text-white/60 text-xs">{cameraError}</p>
              </div>
            </div>
          )}
          <div className="absolute bottom-2 left-2 bg-black/60 rounded px-2 py-1 text-xs text-white">You</div>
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
