import { useRef, useState, type FormEvent } from 'react';
import { analyzeResume, type AtsAnalysis } from '../services/resumeService';
import { parseResumeText, type ParsedResumeProfile } from '../utils/resumeParser';

interface AnalyzedResume {
  resumeText: string;
  analysis: AtsAnalysis;
  parsed: ParsedResumeProfile;
}

interface ResumeAnalyzerProps {
  onAnalyzed: (result: AnalyzedResume) => void;
}

type InputMode = 'upload' | 'paste';

function errorMessage(error: unknown) {
  if (typeof error === 'object' && error !== null && 'error' in error) {
    return String((error as { error: string }).error);
  }
  return error instanceof Error ? error.message : 'Resume analysis failed.';
}

function scoreColor(score: number) {
  if (score >= 80) return 'text-green-300';
  if (score >= 60) return 'text-yellow-300';
  return 'text-red-300';
}

export default function ResumeAnalyzer({ onAnalyzed }: ResumeAnalyzerProps) {
  const [mode, setMode] = useState<InputMode>('upload');
  const [file, setFile] = useState<File | null>(null);
  const [resumeText, setResumeText] = useState('');
  const [jobDescription, setJobDescription] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<AtsAnalysis | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);

    if (mode === 'upload' && !file) {
      setError('Choose a PDF, TXT, or Markdown resume.');
      return;
    }
    if (mode === 'paste' && !resumeText.trim()) {
      setError('Paste your resume text.');
      return;
    }
    if (jobDescription.trim().length < 20) {
      setError('Paste a job description of at least 20 characters.');
      return;
    }

    setLoading(true);
    try {
      const data = await analyzeResume({
        file: mode === 'upload' ? file : null,
        resumeText: mode === 'paste' ? resumeText : undefined,
        jobDescription,
      });
      setResult(data.analysis);
      onAnalyzed({
        resumeText: data.resume_text,
        analysis: data.analysis,
        parsed: parseResumeText(data.resume_text),
      });
    } catch (caught) {
      setError(errorMessage(caught));
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="glass rounded-2xl p-6 mb-8" aria-labelledby="resume-match-title">
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3 mb-6">
        <div>
          <p className="section-title mb-2">Resume engine</p>
          <h2 id="resume-match-title" className="text-xl font-semibold text-white">
            Match your resume to a job
          </h2>
          <p className="text-sm text-white/35 mt-1">
            Get an ATS-style breakdown and fill your candidate profile from the resume.
          </p>
        </div>
        <span className="badge text-xs text-indigo-300 px-3 py-1 self-start"
          style={{ background: 'rgba(99,102,241,0.12)', border: '1px solid rgba(99,102,241,0.25)' }}>
          Runs locally
        </span>
      </div>

      <form onSubmit={handleSubmit} className="grid lg:grid-cols-2 gap-6">
        <div className="space-y-4">
          <div className="flex gap-2" role="tablist" aria-label="Resume input method">
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'upload'}
              onClick={() => setMode('upload')}
              className={mode === 'upload' ? 'btn-primary py-2 px-4 text-sm' : 'btn-secondary py-2 px-4 text-sm'}
            >
              Upload file
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'paste'}
              onClick={() => setMode('paste')}
              className={mode === 'paste' ? 'btn-primary py-2 px-4 text-sm' : 'btn-secondary py-2 px-4 text-sm'}
            >
              Paste text
            </button>
          </div>

          {mode === 'upload' ? (
            <div>
              <label htmlFor="resume-file" className="field-label">Resume (PDF, TXT, or Markdown)</label>
              <input
                ref={fileInput}
                id="resume-file"
                type="file"
                accept=".pdf,.txt,.md,application/pdf,text/plain,text/markdown"
                onChange={(event) => {
                  const selected = event.target.files?.[0] || null;
                  if (selected && selected.size > 5 * 1024 * 1024) {
                    setError('Resume file must be 5 MB or smaller.');
                    event.target.value = '';
                    setFile(null);
                    return;
                  }
                  setError(null);
                  setFile(selected);
                }}
                className="input-field file:mr-4 file:rounded-lg file:border-0 file:bg-indigo-500/20 file:px-3 file:py-2 file:text-sm file:text-indigo-200"
              />
              {file && <p className="text-xs text-white/35 mt-2">{file.name}</p>}
            </div>
          ) : (
            <div>
              <label htmlFor="resume-text" className="field-label">Resume text</label>
              <textarea
                id="resume-text"
                value={resumeText}
                onChange={(event) => setResumeText(event.target.value)}
                rows={7}
                className="input-field resize-y"
                placeholder="Paste the text from your resume..."
              />
            </div>
          )}

          <div>
            <label htmlFor="job-description" className="field-label">Job description</label>
            <textarea
              id="job-description"
              value={jobDescription}
              onChange={(event) => setJobDescription(event.target.value)}
              rows={7}
              className="input-field resize-y"
              placeholder="Paste the job posting, including required skills and responsibilities..."
            />
          </div>

          <button type="submit" disabled={loading} className="btn-primary w-full disabled:opacity-40">
            {loading ? 'Analyzing resume…' : 'Analyze match'}
          </button>
          {loading && (
            <p className="text-xs text-white/30 text-center">
              The first analysis can take a minute while the local language model loads.
            </p>
          )}
          {error && (
            <p role="alert" className="text-sm text-red-300 rounded-xl px-4 py-3"
              style={{ background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.2)' }}>
              {error}
            </p>
          )}
        </div>

        <div aria-live="polite">
          {!result ? (
            <div className="h-full min-h-64 rounded-2xl flex items-center justify-center text-center p-8"
              style={{ background: 'rgba(255,255,255,0.025)', border: '1px dashed rgba(255,255,255,0.1)' }}>
              <div>
                <p className="text-sm text-white/50 mb-2">Your match report will appear here</p>
                <p className="text-xs text-white/25 leading-relaxed">
                  Scores are guidance for improving a resume, not automated hiring decisions.
                </p>
              </div>
            </div>
          ) : (
            <div className="space-y-5">
              <div className="flex items-center gap-5">
                <div className={`text-5xl font-semibold ${scoreColor(result.total_score)}`}>
                  {Math.round(result.total_score)}%
                </div>
                <div>
                  <p className="text-white font-medium">{result.rating}</p>
                  <p className="text-sm text-white/35">{result.likelihood}</p>
                  {result.domain?.detected && (
                    <p className="text-xs text-white/25 mt-1 capitalize">
                      {result.domain.detected.replace(/_/g, ' ')} role
                    </p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                {[
                  ['Keywords', result.keyword_score],
                  ['Phrases', result.phrase_score],
                  ['Industry terms', result.weighted_score],
                  ['Semantic fit', result.semantic_score],
                ].map(([label, score]) => (
                  <div key={label} className="rounded-xl p-3" style={{ background: 'rgba(255,255,255,0.035)' }}>
                    <p className="text-xs text-white/30 mb-1">{label}</p>
                    <p className="text-lg font-medium text-white/80">{Math.round(Number(score))}%</p>
                  </div>
                ))}
              </div>

              {result.missing_keywords.length > 0 && (
                <div>
                  <p className="field-label">Missing keywords</p>
                  <div className="flex flex-wrap gap-2">
                    {result.missing_keywords.slice(0, 12).map((keyword, index) => (
                      <span key={`${keyword}-${index}`} className="badge text-xs px-2.5 py-1 text-red-300"
                        style={{ background: 'rgba(248,113,113,0.08)', border: '1px solid rgba(248,113,113,0.18)' }}>
                        {keyword.replace(/\*$/, '')}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {result.matched_keywords.length > 0 && (
                <div>
                  <p className="field-label">Matched keywords</p>
                  <div className="flex flex-wrap gap-2">
                    {result.matched_keywords.slice(0, 12).map((keyword, index) => (
                      <span key={`${keyword}-${index}`} className="badge text-xs px-2.5 py-1 text-green-300"
                        style={{ background: 'rgba(74,222,128,0.08)', border: '1px solid rgba(74,222,128,0.18)' }}>
                        {keyword.replace(/\*$/, '')}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              <p className="text-xs text-indigo-300/70">
                Profile fields were updated from this resume. Review them above and save your profile.
              </p>
            </div>
          )}
        </div>
      </form>
    </section>
  );
}
