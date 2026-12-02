export default function About() {
  return (
    <div className="min-h-screen px-6 py-20" style={{ background: '#080810' }}>
      <div className="max-w-2xl mx-auto animate-fade-in">
        <p className="section-title mb-4">About</p>
        <h1 className="text-4xl font-semibold text-white mb-6 leading-tight">
          Rethinking how companies find talent.
        </h1>
        <p className="text-base text-white/40 leading-relaxed mb-12">
          HireMeNow was built by Arush and Pranjal to solve a simple problem: traditional hiring is slow, noisy, and biased toward resumes over people. We built a platform where a five-minute conversation replaces a week of back-and-forth.
        </p>

        <div className="space-y-8">
          {[
            { title: 'AI-first matching', body: 'Our engine uses predicate logic — hard constraints that must be met, and soft constraints that are scored and weighted. Every match is explainable.' },
            { title: 'Real conversations', body: 'WebRTC peer-to-peer video calls. No third-party plugins. No scheduling. You connect, you talk, you decide.' },
            { title: 'Built for speed', body: 'From sign-up to first call in under two minutes. Decisions are recorded instantly. AI summaries are generated automatically.' },
          ].map(item => (
            <div key={item.title} className="glass rounded-2xl p-6">
              <h3 className="text-base font-semibold text-white mb-2">{item.title}</h3>
              <p className="text-sm text-white/40 leading-relaxed">{item.body}</p>
            </div>
          ))}
        </div>

        <div className="mt-16 pt-8 border-t border-white/[0.06]">
          <p className="text-sm text-white/20">Built with React, TypeScript, WebRTC, Firebase, and Socket.IO.</p>
        </div>
      </div>
    </div>
  );
}
