import { useEffect, useState } from "react";
import { useAuth } from "../contexts/AuthContext";
import { candidateDirectoryAPI } from "../services/api";
import RecruiterFilters from "../components/RecruiterFilters";
import CandidateList from "../components/CandidateList";
import WebRTCVideoCall from "../components/WebRTCVideoCall";

interface MatchedCandidate {
  id: string | number;
  name: string;
  skills: string[];
  experience: number;
  location: string;
  matchScore: number;
}

const MOCK: MatchedCandidate[] = [
  { id: 1, name: "Alex Johnson", skills: ["JavaScript", "React", "Node.js"], experience: 3, location: "San Francisco", matchScore: 87 },
  { id: 2, name: "Sarah Chen", skills: ["Python", "ML", "TensorFlow"], experience: 5, location: "Seattle", matchScore: 92 },
  { id: 3, name: "Mike Rodriguez", skills: ["Java", "Spring Boot", "AWS"], experience: 4, location: "Austin", matchScore: 78 },
];

export default function Recruiter() {
  const { user } = useAuth();
  const [profile, setProfile] = useState({
    company: user?.companyName || "My Company",
    position: "Senior Recruiter",
    companySize: "medium",
  });
  const [isActive, setIsActive] = useState(false);
  const [currentMatch, setCurrentMatch] = useState<MatchedCandidate | null>(null);
  const [showFilters, setShowFilters] = useState(false);
  const [showCandidateList, setShowCandidateList] = useState(false);
  const [appliedFilters, setAppliedFilters] = useState<Record<string, unknown> | null>(null);
  const [activeCall, setActiveCall] = useState<{ roomName: string; identity: string } | null>(null);
  const [decisions, setDecisions] = useState<{ name: string; decision: string }[]>([]);
  const [candidatePool, setCandidatePool] = useState<MatchedCandidate[]>(MOCK);

  useEffect(() => {
    let active = true;

    candidateDirectoryAPI.list()
      .then((saved) => {
        if (!active) return;
        const savedCandidates = saved.map((candidate) => ({
          id: candidate.id,
          name: candidate.name,
          skills: candidate.skills,
          experience: candidate.experienceYears,
          location: candidate.location || 'Not specified',
          matchScore: candidate.atsScore ?? 75,
        }));
        setCandidatePool([...savedCandidates, ...MOCK]);
      })
      .catch(() => {
        // Random matching still has demo candidates when the backend is offline.
      });

    return () => { active = false; };
  }, []);

  const findMatch = () => {
    const pool = candidatePool.length > 0 ? candidatePool : MOCK;
    setCurrentMatch(pool[Math.floor(Math.random() * pool.length)]);
  };

  const startCall = () => {
    setActiveCall({
      roomName: `hiremenow-${Date.now()}`,
      identity: user?.displayName || profile.company || 'Recruiter',
    });
    setCurrentMatch(null);
  };

  const handleDecision = (decision: 'yes' | 'no' | 'maybe') => {
    if (currentMatch) setDecisions(d => [...d, { name: currentMatch.name, decision }]);
    setActiveCall(null);
  };

  return (
    <div className="min-h-screen px-6 py-10" style={{ background: '#080810' }}>
      {activeCall && (
        <WebRTCVideoCall
          roomName={activeCall.roomName}
          identity={activeCall.identity}
          onCallEnd={() => setActiveCall(null)}
          onCallDecision={handleDecision}
        />
      )}

      <div className="max-w-5xl mx-auto">
        {/* Page header */}
        <div className="mb-10">
          <p className="section-title mb-2">Recruiter</p>
          <h1 className="text-3xl font-semibold text-white">Dashboard</h1>
        </div>

        <div className="grid lg:grid-cols-3 gap-5 mb-8">
          {/* Profile card */}
          <div className="glass rounded-2xl p-6 lg:col-span-2">
            <p className="section-title mb-5">Company profile</p>
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="field-label">Company name</label>
                <input value={profile.company} onChange={e => setProfile({ ...profile, company: e.target.value })}
                  className="input-field" />
              </div>
              <div>
                <label className="field-label">Your position</label>
                <input value={profile.position} onChange={e => setProfile({ ...profile, position: e.target.value })}
                  className="input-field" />
              </div>
              <div>
                <label className="field-label">Company size</label>
                <select value={profile.companySize} onChange={e => setProfile({ ...profile, companySize: e.target.value })}
                  className="input-field">
                  {['startup','small','medium','large','enterprise'].map(s => (
                    <option key={s} value={s} className="bg-gray-900 capitalize">{s.charAt(0).toUpperCase()+s.slice(1)}</option>
                  ))}
                </select>
              </div>
              {user && (
                <div className="flex flex-col justify-end">
                  <p className="text-sm text-white/60 font-medium">{user.displayName}</p>
                  <p className="text-xs text-white/25">{user.email}</p>
                </div>
              )}
            </div>
          </div>

          {/* Status card */}
          <div className="glass rounded-2xl p-6 flex flex-col justify-between">
            <div>
              <p className="section-title mb-5">Status</p>
              <div className="flex items-center gap-3 mb-6">
                <div className={`w-2 h-2 rounded-full ${isActive ? 'bg-green-400' : 'bg-white/20'}`}></div>
                <span className={`text-sm font-medium ${isActive ? 'text-green-400' : 'text-white/30'}`}>
                  {isActive ? 'Active' : 'Inactive'}
                </span>
              </div>
            </div>
            <button
              onClick={() => setIsActive(!isActive)}
              className={isActive ? 'btn-danger w-full' : 'btn-primary w-full'}
            >
              {isActive ? 'Deactivate' : 'Go active'}
            </button>
          </div>
        </div>

        {/* Actions */}
        <div className="glass rounded-2xl p-6 mb-8">
          <p className="section-title mb-5">Find candidates</p>
          <div className="flex flex-wrap gap-3">
            <button onClick={() => setShowFilters(true)} className="btn-primary">
              Filter candidates
            </button>
            <button onClick={findMatch} disabled={!isActive} className="btn-secondary disabled:opacity-30 disabled:cursor-not-allowed">
              Random match
            </button>
            <button onClick={() => startCall()} className="btn-secondary">
              Start video call
            </button>
          </div>
          {!isActive && (
            <p className="text-xs text-white/25 mt-3">Go active to use random matching</p>
          )}
          <p className="text-xs text-white/25 mt-2">
            {candidatePool.length} candidates in the local pool
          </p>
        </div>

        {/* Match result */}
        {currentMatch && (
          <div className="glass rounded-2xl p-6 mb-8 animate-slide-up">
            <div className="flex items-start justify-between mb-5">
              <div>
                <p className="section-title mb-1">Match found</p>
                <h2 className="text-xl font-semibold text-white">{currentMatch.name}</h2>
              </div>
              <span className="badge text-indigo-300 text-sm font-semibold px-3 py-1"
                style={{ background: 'rgba(99,102,241,0.15)', border: '1px solid rgba(99,102,241,0.25)' }}>
                {currentMatch.matchScore}% match
              </span>
            </div>
            <div className="grid grid-cols-3 gap-4 mb-6">
              <div>
                <p className="field-label">Experience</p>
                <p className="text-sm text-white/70">{currentMatch.experience} years</p>
              </div>
              <div>
                <p className="field-label">Location</p>
                <p className="text-sm text-white/70">{currentMatch.location}</p>
              </div>
              <div>
                <p className="field-label">Skills</p>
                <p className="text-sm text-white/70">{currentMatch.skills.slice(0,2).join(', ')}{currentMatch.skills.length > 2 ? ` +${currentMatch.skills.length-2}` : ''}</p>
              </div>
            </div>
            <div className="flex gap-3">
              <button onClick={() => startCall()} className="btn-primary">
                Start interview
              </button>
              <button onClick={() => setCurrentMatch(null)} className="btn-secondary">
                Skip
              </button>
            </div>
          </div>
        )}

        {/* Stats */}
        <div className="grid grid-cols-3 gap-4 mb-8">
          {[
            { value: decisions.length, label: 'Calls this session' },
            { value: decisions.filter(d => d.decision === 'yes').length, label: 'Yes decisions' },
            { value: '87%', label: 'Avg match score' },
          ].map(s => (
            <div key={s.label} className="glass rounded-2xl p-5 text-center">
              <p className="text-2xl font-semibold text-white mb-1">{s.value}</p>
              <p className="text-xs text-white/30">{s.label}</p>
            </div>
          ))}
        </div>

        {/* Decisions log */}
        {decisions.length > 0 && (
          <div className="glass rounded-2xl p-6">
            <p className="section-title mb-4">Decisions</p>
            <div className="space-y-2">
              {decisions.map((d, i) => (
                <div key={i} className="flex items-center justify-between py-3 border-b border-white/[0.05] last:border-0">
                  <span className="text-sm text-white/70">{d.name}</span>
                  <span className={`badge text-xs font-semibold px-2.5 py-1 ${
                    d.decision === 'yes' ? 'text-green-300' :
                    d.decision === 'maybe' ? 'text-yellow-300' : 'text-red-300'
                  }`} style={{
                    background: d.decision === 'yes' ? 'rgba(74,222,128,0.1)' :
                                d.decision === 'maybe' ? 'rgba(250,204,21,0.1)' : 'rgba(248,113,113,0.1)',
                    border: `1px solid ${d.decision === 'yes' ? 'rgba(74,222,128,0.2)' : d.decision === 'maybe' ? 'rgba(250,204,21,0.2)' : 'rgba(248,113,113,0.2)'}`,
                  }}>
                    {d.decision.toUpperCase()}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {showFilters && (
        <RecruiterFilters onClose={() => setShowFilters(false)} onApplyFilters={(f) => { setAppliedFilters(f); setShowCandidateList(true); setShowFilters(false); }} />
      )}
      {showCandidateList && appliedFilters && (
        <CandidateList filters={appliedFilters} onClose={() => setShowCandidateList(false)}
          onStartInterview={() => { setShowCandidateList(false); startCall(); }} />
      )}
    </div>
  );
}
