import { useEffect, useState } from "react";
import { useAuth } from "../contexts/AuthContext";
import CandidateVideoCall from "../components/CandidateVideoCall";
import ResumeAnalyzer from "../components/ResumeAnalyzer";
import { candidateDirectoryAPI } from "../services/api";
import type { AtsAnalysis } from "../services/resumeService";
import type { ParsedResumeProfile } from "../utils/resumeParser";

interface IncomingCall {
  id: number;
  recruiter: { name: string; company: string; position: string };
  matchScore: number;
}

const RECRUITERS = [
  { name: "Sarah Wilson", company: "TechCorp", position: "Senior Recruiter" },
  { name: "Mike Thompson", company: "StartupXYZ", position: "Talent Acquisition" },
  { name: "Lisa Chen", company: "Stripe", position: "Engineering Recruiter" },
];

const HISTORY = [
  { id: 1, recruiter: "Sarah Wilson", company: "TechCorp", date: "Jan 15", duration: "5:30", decision: "YES" },
  { id: 2, recruiter: "Mike Thompson", company: "StartupXYZ", date: "Jan 14", duration: "4:45", decision: "MAYBE" },
  { id: 3, recruiter: "Lisa Chen", company: "Stripe", date: "Jan 13", duration: "6:15", decision: "NO" },
];

export default function Candidate() {
  const { user } = useAuth();
  const [profile, setProfile] = useState({
    name: user?.displayName || "Alex Johnson",
    email: user?.email || "",
    title: "Software Engineer",
    skills: ["JavaScript", "React", "Node.js"],
    experience: 3,
    location: "San Francisco, CA",
    availability: "available",
  });
  const [resumeScore, setResumeScore] = useState<number | null>(null);
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const [isOnline, setIsOnline] = useState(false);
  const [incomingCall, setIncomingCall] = useState<IncomingCall | null>(null);
  const [activeCall, setActiveCall] = useState(false);

  useEffect(() => {
    if (!user?.uid) return;
    let active = true;

    candidateDirectoryAPI.get(user.uid)
      .then((saved) => {
        if (!active) return;
        setProfile({
          name: saved.name,
          email: saved.email || user.email,
          title: saved.title || 'Software Engineer',
          skills: saved.skills,
          experience: saved.experienceYears,
          location: saved.location || '',
          availability: saved.availability || 'available',
        });
        setResumeScore(saved.atsScore ?? null);
      })
      .catch(() => {
        // A new candidate does not have a saved profile yet.
      });

    return () => { active = false; };
  }, [user?.uid, user?.email]);

  const handleResumeAnalyzed = ({
    parsed,
    analysis,
  }: {
    parsed: ParsedResumeProfile;
    analysis: AtsAnalysis;
  }) => {
    setProfile((current) => ({
      ...current,
      name: parsed.name || current.name,
      email: parsed.email || current.email,
      title: parsed.title || current.title,
      location: parsed.location || current.location,
      skills: parsed.skills.length > 0 ? parsed.skills : current.skills,
      experience: parsed.experienceYears ?? current.experience,
    }));
    setResumeScore(analysis.total_score);
    setSaveStatus('idle');
  };

  const handleSaveProfile = async () => {
    if (!user) return;
    setSaveStatus('saving');
    try {
      await candidateDirectoryAPI.saveProfile({
        id: user.uid,
        name: profile.name,
        email: profile.email,
        title: profile.title,
        skills: profile.skills,
        experience: `${profile.experience} years`,
        experienceYears: profile.experience,
        location: profile.location,
        availability: profile.availability,
        atsScore: resumeScore,
      });
      setSaveStatus('saved');
    } catch {
      setSaveStatus('error');
    }
  };

  const simulateCall = () => {
    const r = RECRUITERS[Math.floor(Math.random() * RECRUITERS.length)];
    setIncomingCall({ id: Date.now(), recruiter: r, matchScore: Math.floor(Math.random() * 25) + 75 });
  };

  const decisionColor = (d: string) =>
    d === 'YES' ? 'text-green-300' : d === 'MAYBE' ? 'text-yellow-300' : 'text-red-300';
  const decisionBg = (d: string) =>
    d === 'YES' ? 'rgba(74,222,128,0.1)' : d === 'MAYBE' ? 'rgba(250,204,21,0.1)' : 'rgba(248,113,113,0.1)';
  const decisionBorder = (d: string) =>
    d === 'YES' ? 'rgba(74,222,128,0.2)' : d === 'MAYBE' ? 'rgba(250,204,21,0.2)' : 'rgba(248,113,113,0.2)';

  return (
    <div className="min-h-screen px-6 py-10" style={{ background: '#080810' }}>
      {activeCall && <CandidateVideoCall onCallEnd={() => setActiveCall(false)} />}

      {/* Incoming call overlay */}
      {incomingCall && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4"
          style={{ background: 'rgba(0,0,0,0.75)', backdropFilter: 'blur(12px)' }}>
          <div className="glass-strong rounded-2xl p-8 max-w-sm w-full text-center animate-slide-up">
            {/* Pulsing ring */}
            <div className="relative w-16 h-16 mx-auto mb-6">
              <div className="absolute inset-0 rounded-full bg-indigo-500/20 animate-ping"></div>
              <div className="relative w-16 h-16 rounded-full flex items-center justify-center"
                style={{ background: 'rgba(99,102,241,0.15)', border: '1px solid rgba(99,102,241,0.3)' }}>
                <svg className="w-7 h-7 text-indigo-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M2.25 6.75c0 8.284 6.716 15 15 15h2.25a2.25 2.25 0 002.25-2.25v-1.372c0-.516-.351-.966-.852-1.091l-4.423-1.106c-.44-.11-.902.055-1.173.417l-.97 1.293c-.282.376-.769.542-1.21.38a12.035 12.035 0 01-7.143-7.143c-.162-.441.004-.928.38-1.21l1.293-.97c.363-.271.527-.734.417-1.173L6.963 3.102a1.125 1.125 0 00-1.091-.852H4.5A2.25 2.25 0 002.25 4.5v2.25z" />
                </svg>
              </div>
            </div>
            <p className="text-xs text-white/30 uppercase tracking-widest mb-2">Incoming call</p>
            <h2 className="text-xl font-semibold text-white mb-1">{incomingCall.recruiter.name}</h2>
            <p className="text-sm text-white/40 mb-1">{incomingCall.recruiter.position}</p>
            <p className="text-sm text-white/40 mb-4">{incomingCall.recruiter.company}</p>
            <span className="badge text-indigo-300 text-xs font-medium px-3 py-1 mb-8 inline-block"
              style={{ background: 'rgba(99,102,241,0.12)', border: '1px solid rgba(99,102,241,0.25)' }}>
              {incomingCall.matchScore}% match
            </span>
            <div className="flex gap-3 mt-2">
              <button onClick={() => { setIncomingCall(null); setActiveCall(true); }}
                className="btn-primary flex-1">
                Accept
              </button>
              <button onClick={() => setIncomingCall(null)}
                className="btn-secondary flex-1">
                Decline
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="max-w-5xl mx-auto">
        {/* Header */}
        <div className="mb-10">
          <p className="section-title mb-2">Candidate</p>
          <h1 className="text-3xl font-semibold text-white">Dashboard</h1>
        </div>

        <div className="grid lg:grid-cols-3 gap-5 mb-8">
          {/* Profile */}
          <div className="glass rounded-2xl p-6 lg:col-span-2">
            <div className="flex items-center justify-between gap-4 mb-5">
              <p className="section-title">Your profile</p>
              <button
                type="button"
                onClick={handleSaveProfile}
                disabled={saveStatus === 'saving'}
                className="btn-primary py-2 px-4 text-sm disabled:opacity-40"
              >
                {saveStatus === 'saving' ? 'Saving…' : 'Save profile'}
              </button>
            </div>
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="field-label">Full name</label>
                <input value={profile.name} onChange={e => setProfile({ ...profile, name: e.target.value })}
                  className="input-field" />
              </div>
              <div>
                <label className="field-label">Email</label>
                <input type="email" value={profile.email} onChange={e => setProfile({ ...profile, email: e.target.value })}
                  className="input-field" />
              </div>
              <div>
                <label className="field-label">Job title</label>
                <input value={profile.title} onChange={e => setProfile({ ...profile, title: e.target.value })}
                  className="input-field" />
              </div>
              <div>
                <label className="field-label">Location</label>
                <input value={profile.location} onChange={e => setProfile({ ...profile, location: e.target.value })}
                  className="input-field" />
              </div>
              <div>
                <label className="field-label">Skills <span className="normal-case text-white/20">comma separated</span></label>
                <input
                  value={profile.skills.join(', ')}
                  onChange={e => setProfile({ ...profile, skills: e.target.value.split(',').map(s => s.trim()).filter(Boolean) })}
                  className="input-field" placeholder="React, Node.js, Python" />
              </div>
              <div>
                <label className="field-label">Experience (years)</label>
                <input type="number" min="0" max="50" value={profile.experience}
                  onChange={e => setProfile({ ...profile, experience: parseInt(e.target.value) || 0 })}
                  className="input-field" />
              </div>
              <div>
                <label className="field-label">Availability</label>
                <select value={profile.availability} onChange={e => setProfile({ ...profile, availability: e.target.value })}
                  className="input-field">
                  <option value="available" className="bg-gray-900">Available</option>
                  <option value="busy" className="bg-gray-900">Busy</option>
                  <option value="unavailable" className="bg-gray-900">Unavailable</option>
                </select>
              </div>
            </div>
            {saveStatus === 'saved' && (
              <p className="text-xs text-green-300 mt-4">Profile saved. Recruiters can now find you.</p>
            )}
            {saveStatus === 'error' && (
              <p className="text-xs text-red-300 mt-4">Could not save. Start the backend and try again.</p>
            )}
            {resumeScore !== null && (
              <p className="text-xs text-white/30 mt-4">Latest resume match: {Math.round(resumeScore)}%</p>
            )}
          </div>

          {/* Status + actions */}
          <div className="glass rounded-2xl p-6 flex flex-col gap-4">
            <div>
              <p className="section-title mb-4">Status</p>
              <div className="flex items-center gap-3 mb-6">
                <div className={`w-2 h-2 rounded-full ${isOnline ? 'bg-green-400 animate-pulse' : 'bg-white/20'}`}></div>
                <span className={`text-sm font-medium ${isOnline ? 'text-green-400' : 'text-white/30'}`}>
                  {isOnline ? 'Online' : 'Offline'}
                </span>
              </div>
            </div>
            <button onClick={() => setIsOnline(!isOnline)}
              className={isOnline ? 'btn-danger w-full' : 'btn-primary w-full'}>
              {isOnline ? 'Go offline' : 'Go online'}
            </button>
            <button onClick={simulateCall} disabled={!isOnline}
              className="btn-secondary w-full disabled:opacity-30 disabled:cursor-not-allowed">
              Simulate call
            </button>
          </div>
        </div>

        <ResumeAnalyzer onAnalyzed={handleResumeAnalyzed} />

        {/* Stats */}
        <div className="grid grid-cols-3 gap-4 mb-8">
          {[
            { value: '8', label: 'Total calls' },
            { value: '3', label: 'Positive responses' },
            { value: resumeScore !== null ? `${Math.round(resumeScore)}%` : '—', label: 'Resume match score' },
          ].map(s => (
            <div key={s.label} className="glass rounded-2xl p-5 text-center">
              <p className="text-2xl font-semibold text-white mb-1">{s.value}</p>
              <p className="text-xs text-white/30">{s.label}</p>
            </div>
          ))}
        </div>

        {/* Call history */}
        <div className="glass rounded-2xl p-6">
          <p className="section-title mb-4">Recent calls</p>
          <div className="space-y-0">
            {HISTORY.map((call, i) => (
              <div key={call.id} className={`flex items-center justify-between py-4 ${i < HISTORY.length - 1 ? 'border-b border-white/[0.05]' : ''}`}>
                <div>
                  <p className="text-sm font-medium text-white/80">{call.recruiter}</p>
                  <p className="text-xs text-white/30 mt-0.5">{call.company} · {call.date} · {call.duration}</p>
                </div>
                <span className={`badge text-xs font-semibold px-2.5 py-1 ${decisionColor(call.decision)}`}
                  style={{ background: decisionBg(call.decision), border: `1px solid ${decisionBorder(call.decision)}` }}>
                  {call.decision}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
