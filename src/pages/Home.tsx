import { Link } from "react-router-dom";
import { useState } from "react";
import { useAuth } from "../contexts/AuthContext";
import AuthModal from "../components/AuthModal";
import WebRTCVideoCall from "../components/WebRTCVideoCall";
import CandidateVideoCall from "../components/CandidateVideoCall";
import CandidateProfile from "../components/CandidateProfile";
import CandidateStats from "../components/CandidateStats";
import RecruiterFilters from "../components/RecruiterFilters";
import CandidateList from "../components/CandidateList";
import ResumeReview from "../components/ResumeReview";

export default function Home() {
  const { user, isAuthenticated } = useAuth();
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [showWebRTCCall, setShowWebRTCCall] = useState(false);
  const [showCandidateCall, setShowCandidateCall] = useState(false);
  const [showCandidateProfile, setShowCandidateProfile] = useState(false);
  const [showCandidateStats, setShowCandidateStats] = useState(false);
  const [showRecruiterFilters, setShowRecruiterFilters] = useState(false);
  const [showCandidateList, setShowCandidateList] = useState(false);
  const [showResumeReview, setShowResumeReview] = useState(false);
  const [currentFilters, setCurrentFilters] = useState<any>(null);
  const [userRole, setUserRole] = useState<'recruiter' | 'candidate' | null>(null);

  const effectiveRole = user?.role ?? userRole;

  const handleApplyFilters = (filters: any) => {
    setCurrentFilters(filters);
    setShowCandidateList(true);
  };

  const handleStartInterview = (_candidate: any) => {
    setShowCandidateList(false);
    setShowWebRTCCall(true);
  };

  return (
    <div className="min-h-screen" style={{ background: '#080810' }}>
      {/* Ambient background glow */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        <div className="absolute top-[-20%] left-[30%] w-[600px] h-[600px] rounded-full opacity-[0.07]"
          style={{ background: 'radial-gradient(circle, #6366f1, transparent 70%)' }} />
        <div className="absolute bottom-[-10%] right-[20%] w-[500px] h-[500px] rounded-full opacity-[0.05]"
          style={{ background: 'radial-gradient(circle, #8b5cf6, transparent 70%)' }} />
      </div>

      <div className="relative z-10 max-w-5xl mx-auto px-6">

        {/* ── Hero ── */}
        <section className="pt-32 pb-24 text-center animate-fade-in">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-medium text-indigo-300 mb-8"
            style={{ background: 'rgba(99,102,241,0.12)', border: '1px solid rgba(99,102,241,0.25)' }}>
            <span className="w-1.5 h-1.5 rounded-full bg-indigo-400 animate-pulse inline-block"></span>
            AI-powered recruitment
          </div>

          <h1 className="text-6xl sm:text-7xl font-semibold tracking-tight text-white leading-[1.05] mb-6">
            Hire smarter.<br />
            <span style={{ background: 'linear-gradient(135deg, #818cf8 0%, #c084fc 100%)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
              Connect faster.
            </span>
          </h1>

          <p className="text-lg text-white/40 max-w-xl mx-auto mb-12 leading-relaxed">
            AI matches recruiters with candidates in real time. Five-minute video calls. Instant decisions. No noise.
          </p>

          {/* CTA */}
          {!isAuthenticated && !userRole && (
            <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
              <button
                onClick={() => { setUserRole('recruiter'); setShowAuthModal(true); }}
                className="btn-primary px-8 py-3.5 text-base"
              >
                I'm a Recruiter
              </button>
              <button
                onClick={() => { setUserRole('candidate'); setShowAuthModal(true); }}
                className="btn-secondary px-8 py-3.5 text-base"
              >
                I'm a Candidate
              </button>
            </div>
          )}

          {/* Authenticated actions */}
          {isAuthenticated && (
            <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
              {effectiveRole === 'recruiter' && (
                <>
                  <button onClick={() => setShowRecruiterFilters(true)} className="btn-primary px-8 py-3.5 text-base">
                    Filter Candidates
                  </button>
                  <button onClick={() => setShowWebRTCCall(true)} className="btn-secondary px-8 py-3.5 text-base">
                    Start Video Call
                  </button>
                  <Link to="/recruiter" className="btn-secondary px-8 py-3.5 text-base">
                    Dashboard
                  </Link>
                </>
              )}
              {effectiveRole === 'candidate' && (
                <>
                  <button onClick={() => setShowCandidateCall(true)} className="btn-primary px-8 py-3.5 text-base">
                    Find Recruiters
                  </button>
                  <button onClick={() => setShowCandidateProfile(true)} className="btn-secondary px-8 py-3.5 text-base">
                    Edit Profile
                  </button>
                  <Link to="/candidate" className="btn-secondary px-8 py-3.5 text-base">
                    Dashboard
                  </Link>
                </>
              )}
            </div>
          )}

          {/* Role selected but not signed in */}
          {!isAuthenticated && userRole && (
            <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
              <button onClick={() => setShowAuthModal(true)} className="btn-primary px-8 py-3.5 text-base">
                Continue as {userRole === 'recruiter' ? 'Recruiter' : 'Candidate'}
              </button>
              <button onClick={() => setUserRole(null)} className="btn-secondary px-8 py-3.5 text-base">
                Change role
              </button>
            </div>
          )}
        </section>

        {/* ── Stats bar ── */}
        <section className="mb-24 animate-slide-up">
          <div className="glass rounded-2xl px-8 py-6 grid grid-cols-3 divide-x divide-white/[0.06]">
            {[
              { value: '< 5 min', label: 'Average call length' },
              { value: '94%', label: 'Match accuracy' },
              { value: '3×', label: 'Faster than traditional hiring' },
            ].map((s) => (
              <div key={s.label} className="text-center px-6">
                <p className="text-3xl font-semibold text-white mb-1">{s.value}</p>
                <p className="text-sm text-white/35">{s.label}</p>
              </div>
            ))}
          </div>
        </section>

        {/* ── How it works ── */}
        <section className="mb-24">
          <p className="section-title text-center mb-12">How it works</p>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { step: '01', title: 'Set constraints', desc: 'Recruiters define hard and soft matching criteria using predicate logic.' },
              { step: '02', title: 'Build your profile', desc: 'Candidates upload a resume. AI extracts skills, experience, and fit signals.' },
              { step: '03', title: 'Instant match', desc: 'The engine pairs recruiter and candidate for a live 5-minute video call.' },
              { step: '04', title: 'AI summary', desc: 'Every call is transcribed and summarised automatically. Decide in one click.' },
            ].map((item) => (
              <div key={item.step} className="glass rounded-2xl p-6 hover:bg-white/[0.06] transition-colors duration-200">
                <p className="text-xs font-mono text-indigo-400/70 mb-4">{item.step}</p>
                <h3 className="text-base font-semibold text-white mb-2">{item.title}</h3>
                <p className="text-sm text-white/35 leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* ── Features ── */}
        <section className="mb-24">
          <p className="section-title text-center mb-12">Built for speed</p>
          <div className="grid sm:grid-cols-3 gap-4">
            {[
              {
                icon: (
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9.75 3.104v5.714a2.25 2.25 0 01-.659 1.591L5 14.5M9.75 3.104c-.251.023-.501.05-.75.082m.75-.082a24.301 24.301 0 014.5 0m0 0v5.714c0 .597.237 1.17.659 1.591L19.8 15.3M14.25 3.104c.251.023.501.05.75.082M19.8 15.3l-1.57.393A9.065 9.065 0 0112 15a9.065 9.065 0 00-6.23-.693L5 14.5m14.8.8l1.402 1.402c1.232 1.232.65 3.318-1.067 3.611A48.309 48.309 0 0112 21c-2.773 0-5.491-.235-8.135-.687-1.718-.293-2.3-2.379-1.067-3.61L5 14.5" />
                  </svg>
                ),
                title: 'AI Matching',
                desc: 'Predicate logic with weighted hard and soft constraints. Every match is scored and explained.',
              },
              {
                icon: (
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15.75 10.5l4.72-4.72a.75.75 0 011.28.53v11.38a.75.75 0 01-1.28.53l-4.72-4.72M4.5 18.75h9a2.25 2.25 0 002.25-2.25v-9a2.25 2.25 0 00-2.25-2.25h-9A2.25 2.25 0 002.25 7.5v9a2.25 2.25 0 002.25 2.25z" />
                  </svg>
                ),
                title: 'WebRTC Video',
                desc: 'Peer-to-peer encrypted video calls. No plugins, no downloads. Works in any modern browser.',
              },
              {
                icon: (
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" />
                  </svg>
                ),
                title: 'Resume Parsing',
                desc: 'Upload once. AI extracts skills, experience, and generates a professional summary automatically.',
              },
            ].map((f) => (
              <div key={f.title} className="glass rounded-2xl p-6 hover:bg-white/[0.06] transition-colors duration-200">
                <div className="w-9 h-9 rounded-xl flex items-center justify-center text-indigo-400 mb-4"
                  style={{ background: 'rgba(99,102,241,0.12)' }}>
                  {f.icon}
                </div>
                <h3 className="text-base font-semibold text-white mb-2">{f.title}</h3>
                <p className="text-sm text-white/35 leading-relaxed">{f.desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* ── Footer ── */}
        <footer className="border-t border-white/[0.06] py-10 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="text-sm text-white/20">© 2025 HireMeNow · Built by Arush & Pranjal</p>
          <div className="flex items-center gap-6">
            <Link to="/about" className="text-sm text-white/20 hover:text-white/50 transition-colors">About</Link>
            <Link to="/learn-more" className="text-sm text-white/20 hover:text-white/50 transition-colors">How it works</Link>
          </div>
        </footer>
      </div>

      {/* Modals */}
      <AuthModal isOpen={showAuthModal} onClose={() => setShowAuthModal(false)} onSuccess={() => setShowAuthModal(false)} />

      {showWebRTCCall && (
        <WebRTCVideoCall
          roomName={`hiremenow-${Date.now()}`}
          identity={user?.displayName || 'Recruiter'}
          onCallEnd={() => setShowWebRTCCall(false)}
          onCallDecision={(d) => { console.log('Decision:', d); setShowWebRTCCall(false); }}
        />
      )}

      {showCandidateCall && <CandidateVideoCall onCallEnd={() => setShowCandidateCall(false)} />}
      {showCandidateProfile && <CandidateProfile onClose={() => setShowCandidateProfile(false)} />}
      {showCandidateStats && <CandidateStats onClose={() => setShowCandidateStats(false)} />}

      {showResumeReview && (
        <ResumeReview
          onComplete={() => { setShowResumeReview(false); setShowWebRTCCall(true); }}
          onSkip={() => { setShowResumeReview(false); setShowWebRTCCall(true); }}
          onSkipCandidate={() => setShowResumeReview(false)}
        />
      )}

      {showRecruiterFilters && (
        <RecruiterFilters onClose={() => setShowRecruiterFilters(false)} onApplyFilters={handleApplyFilters} />
      )}

      {showCandidateList && currentFilters && (
        <CandidateList
          filters={currentFilters}
          onClose={() => setShowCandidateList(false)}
          onStartInterview={handleStartInterview}
        />
      )}
    </div>
  );
}
