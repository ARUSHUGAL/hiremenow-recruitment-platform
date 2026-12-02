import apiClient from '../config/api';

export interface AtsAnalysis {
  total_score: number;
  rating: string;
  likelihood: string;
  keyword_score: number;
  phrase_score: number;
  weighted_score: number;
  semantic_score: number;
  bm25_score: number;
  matched_keywords: string[];
  missing_keywords: string[];
  matched_phrases: string[];
  missing_phrases: string[];
  readability?: { score: number; grade: string };
  job_title_match?: { score: number; extracted_title: string };
  domain?: { detected: string; confidence: number };
  nlp_features?: Record<string, boolean | number>;
}

export interface ResumeEngineResult {
  resume_text: string;
  analysis: AtsAnalysis;
}

interface ApiEnvelope<T> {
  success: boolean;
  data: T;
  error?: string;
}

interface AnalyzeResumeInput {
  file?: File | null;
  resumeText?: string;
  jobDescription: string;
}

export async function analyzeResume({
  file,
  resumeText,
  jobDescription,
}: AnalyzeResumeInput): Promise<ResumeEngineResult> {
  const formData = new FormData();
  if (file) formData.append('resume', file);
  if (resumeText) formData.append('resumeText', resumeText);
  formData.append('jobDescription', jobDescription);

  const response = (await apiClient.post('/resume/analyze', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
    timeout: 120_000,
  })) as unknown as ApiEnvelope<ResumeEngineResult>;

  if (!response.success) {
    throw new Error(response.error || 'Resume analysis failed.');
  }
  return response.data;
}

export async function extractResume(file: File): Promise<string> {
  const formData = new FormData();
  formData.append('resume', file);

  const response = (await apiClient.post('/resume/extract', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
    timeout: 30_000,
  })) as unknown as ApiEnvelope<{ resume_text: string }>;

  if (!response.success) {
    throw new Error(response.error || 'Could not read this resume.');
  }
  return response.data.resume_text;
}
