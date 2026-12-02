export default function LearnMore() {
  const steps = [
    {
      n: '01',
      role: 'Recruiter',
      title: 'Define your criteria',
      body: 'Set hard constraints (must-haves) and soft constraints (nice-to-haves) with weights. The AI uses these to score every candidate.',
    },
    {
      n: '02',
      role: 'Candidate',
      title: 'Build your profile',
      body: 'Upload your resume. AI extracts your skills, experience, and generates a professional summary. Go online when you\'re ready.',
    },
    {
      n: '03',
      role: 'Both',
      title: 'Instant match',
      body: 'The engine finds the best match in real time and connects both parties for a live video call — no scheduling, no waiting.',
    },
    {
      n: '04',
      role: 'Recruiter',
      title: 'Decide in one click',
      body: 'After the call, mark YES, MAYBE, or NO. The AI generates a transcript and summary automatically.',
    },
  ];

  return (
    <div className="min-h-screen px-6 py-20" style={{ background: '#080810' }}>
      <div className="max-w-3xl mx-auto animate-fade-in">
        <p className="section-title mb-4 text-center">How it works</p>
        <h1 className="text-4xl font-semibold text-white mb-4 text-center leading-tight">
          From sign-up to first call<br />in under two minutes.
        </h1>
        <p className="text-base text-white/35 text-center mb-16 max-w-lg mx-auto">
          No scheduling. No back-and-forth. Just a direct connection between the right recruiter and the right candidate.
        </p>

        <div className="space-y-4">
          {steps.map((s) => (
            <div key={s.n} className="glass rounded-2xl p-6 flex gap-6">
              <div className="flex-shrink-0">
                <span className="text-xs font-mono text-indigo-400/60">{s.n}</span>
              </div>
              <div>
                <div className="flex items-center gap-2 mb-2">
                  <h3 className="text-base font-semibold text-white">{s.title}</h3>
                  <span className="badge text-xs text-white/30 px-2 py-0.5"
                    style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.08)' }}>
                    {s.role}
                  </span>
                </div>
                <p className="text-sm text-white/40 leading-relaxed">{s.body}</p>
              </div>
            </div>
          ))}
        </div>

        <div className="mt-16 glass rounded-2xl p-8 text-center">
          <h2 className="text-xl font-semibold text-white mb-3">Ready to try it?</h2>
          <p className="text-sm text-white/35 mb-6">Sign up in 30 seconds. No credit card required.</p>
          <a href="/" className="btn-primary inline-flex">
            Get started
          </a>
        </div>
      </div>
    </div>
  );
}
