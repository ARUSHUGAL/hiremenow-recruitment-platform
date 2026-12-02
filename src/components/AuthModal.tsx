import { useState } from 'react';
import authService from '../services/authService';
import type { RecruiterSignupData, CandidateSignupData } from '../types/auth';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

type Mode = 'login' | 'signup-recruiter' | 'signup-candidate';

export default function AuthModal({ isOpen, onClose, onSuccess }: AuthModalProps) {
  const [mode, setMode] = useState<Mode>('login');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const [loginData, setLoginData] = useState({ email: '', password: '' });
  const [recruiterData, setRecruiterData] = useState<RecruiterSignupData>({
    email: '', password: '', displayName: '', companyId: '', companyName: '',
  });
  const [candidateData, setCandidateData] = useState<CandidateSignupData>({
    email: '', password: '', displayName: '', linkedinProfile: '',
  });

  if (!isOpen) return null;

  const reset = () => {
    setMode('login'); setError(null); setDone(false); setLoading(false);
    setLoginData({ email: '', password: '' });
    setRecruiterData({ email: '', password: '', displayName: '', companyId: '', companyName: '' });
    setCandidateData({ email: '', password: '', displayName: '', linkedinProfile: '' });
  };

  const close = () => { reset(); onClose(); };

  const finish = () => {
    setDone(true);
    setTimeout(() => { onSuccess(); close(); }, 1000);
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true); setError(null);
    try {
      await authService.signIn(loginData.email, loginData.password);
      finish();
    } catch (err: any) {
      setError(err.message);
    } finally { setLoading(false); }
  };

  const handleRecruiterSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true); setError(null);
    try {
      const data = {
        email: recruiterData.email || `recruiter-${Date.now()}@hiremenow.demo`,
        password: recruiterData.password || 'demo123456',
        displayName: recruiterData.displayName || 'Recruiter',
        companyId: recruiterData.companyId || 'DEMO123',
        companyName: recruiterData.companyName || 'My Company',
      };
      await authService.signUpRecruiter(data);
      finish();
    } catch (err: any) { setError(err.message); }
    finally { setLoading(false); }
  };

  const handleCandidateSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true); setError(null);
    try {
      const data = {
        email: candidateData.email || `candidate-${Date.now()}@hiremenow.demo`,
        password: candidateData.password || 'demo123456',
        displayName: candidateData.displayName || 'Candidate',
        linkedinProfile: candidateData.linkedinProfile || 'https://linkedin.com/in/demo',
      };
      await authService.signUpCandidate(data);
      finish();
    } catch (err: any) { setError(err.message); }
    finally { setLoading(false); }
  };

  const titles: Record<Mode, string> = {
    'login': 'Welcome back',
    'signup-recruiter': 'Create recruiter account',
    'signup-candidate': 'Create candidate account',
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: 'rgba(0,0,0,0.7)', backdropFilter: 'blur(8px)' }}
      onClick={(e) => { if (e.target === e.currentTarget) close(); }}
    >
      <div
        className="glass-strong rounded-2xl w-full max-w-sm p-8 animate-slide-up"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <h2 className="text-xl font-semibold text-white">{titles[mode]}</h2>
          <button onClick={close} className="text-white/30 hover:text-white/60 transition-colors">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Success */}
        {done && (
          <div className="text-center py-6">
            <div className="w-12 h-12 rounded-full flex items-center justify-center mx-auto mb-4"
              style={{ background: 'rgba(99,102,241,0.15)' }}>
              <svg className="w-6 h-6 text-indigo-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
            </div>
            <p className="text-white font-medium">You're in</p>
          </div>
        )}

        {/* Error */}
        {error && !done && (
          <div className="mb-5 px-4 py-3 rounded-xl text-sm text-red-300"
            style={{ background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.2)' }}>
            {error}
          </div>
        )}

        {authService.demoMode && !done && (
          <p className="mb-5 text-xs leading-relaxed text-white/30">
            Local demo mode: accounts stay in this browser. Use any password to sign in to an existing demo account.
          </p>
        )}

        {/* Login form */}
        {!done && mode === 'login' && (
          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="field-label">Email</label>
              <input type="email" value={loginData.email} onChange={e => setLoginData({ ...loginData, email: e.target.value })}
                className="input-field" placeholder="you@company.com" required />
            </div>
            <div>
              <label className="field-label">Password</label>
              <input type="password" value={loginData.password} onChange={e => setLoginData({ ...loginData, password: e.target.value })}
                className="input-field" placeholder="••••••••" required />
            </div>
            <button type="submit" disabled={loading} className="btn-primary w-full mt-2">
              {loading ? 'Signing in…' : 'Sign in'}
            </button>
          </form>
        )}

        {/* Recruiter signup */}
        {!done && mode === 'signup-recruiter' && (
          <form onSubmit={handleRecruiterSignup} className="space-y-4">
            <div>
              <label className="field-label">Full name</label>
              <input type="text" value={recruiterData.displayName} onChange={e => setRecruiterData({ ...recruiterData, displayName: e.target.value })}
                className="input-field" placeholder="Jane Smith" />
            </div>
            <div>
              <label className="field-label">Work email</label>
              <input type="email" value={recruiterData.email} onChange={e => setRecruiterData({ ...recruiterData, email: e.target.value })}
                className="input-field" placeholder="jane@company.com" />
            </div>
            <div>
              <label className="field-label">Company name</label>
              <input type="text" value={recruiterData.companyName} onChange={e => setRecruiterData({ ...recruiterData, companyName: e.target.value })}
                className="input-field" placeholder="Acme Corp" />
            </div>
            <div>
              <label className="field-label">Company ID <span className="normal-case text-white/20 ml-1">e.g. ABC123</span></label>
              <input type="text" value={recruiterData.companyId} onChange={e => setRecruiterData({ ...recruiterData, companyId: e.target.value })}
                className="input-field" placeholder="ABC123" />
            </div>
            <div>
              <label className="field-label">Password</label>
              <input type="password" value={recruiterData.password} onChange={e => setRecruiterData({ ...recruiterData, password: e.target.value })}
                className="input-field" placeholder="••••••••" />
            </div>
            <button type="submit" disabled={loading} className="btn-primary w-full mt-2">
              {loading ? 'Creating account…' : 'Create account'}
            </button>
          </form>
        )}

        {/* Candidate signup */}
        {!done && mode === 'signup-candidate' && (
          <form onSubmit={handleCandidateSignup} className="space-y-4">
            <div>
              <label className="field-label">Full name</label>
              <input type="text" value={candidateData.displayName} onChange={e => setCandidateData({ ...candidateData, displayName: e.target.value })}
                className="input-field" placeholder="Alex Johnson" />
            </div>
            <div>
              <label className="field-label">Email</label>
              <input type="email" value={candidateData.email} onChange={e => setCandidateData({ ...candidateData, email: e.target.value })}
                className="input-field" placeholder="alex@email.com" />
            </div>
            <div>
              <label className="field-label">LinkedIn URL</label>
              <input type="url" value={candidateData.linkedinProfile} onChange={e => setCandidateData({ ...candidateData, linkedinProfile: e.target.value })}
                className="input-field" placeholder="https://linkedin.com/in/yourprofile" />
            </div>
            <div>
              <label className="field-label">Password</label>
              <input type="password" value={candidateData.password} onChange={e => setCandidateData({ ...candidateData, password: e.target.value })}
                className="input-field" placeholder="••••••••" />
            </div>
            <button type="submit" disabled={loading} className="btn-primary w-full mt-2">
              {loading ? 'Creating account…' : 'Create account'}
            </button>
          </form>
        )}

        {/* Mode switcher */}
        {!done && (
          <div className="mt-6 pt-6 border-t border-white/[0.06] space-y-2">
            {mode === 'login' ? (
              <>
                <button onClick={() => { setMode('signup-recruiter'); setError(null); }}
                  className="w-full text-sm text-white/40 hover:text-white/70 transition-colors py-1">
                  Sign up as a recruiter
                </button>
                <button onClick={() => { setMode('signup-candidate'); setError(null); }}
                  className="w-full text-sm text-white/40 hover:text-white/70 transition-colors py-1">
                  Sign up as a candidate
                </button>
              </>
            ) : (
              <button onClick={() => { setMode('login'); setError(null); }}
                className="w-full text-sm text-white/40 hover:text-white/70 transition-colors py-1">
                Already have an account? Sign in
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
