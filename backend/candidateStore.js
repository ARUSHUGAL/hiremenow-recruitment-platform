const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

const DATA_DIR = process.env.HIREMENOW_DATA_DIR || path.join(__dirname, 'data');
const DATA_FILE = path.join(DATA_DIR, 'candidates.json');

function cleanString(value, maxLength = 500) {
  return typeof value === 'string' ? value.trim().slice(0, maxLength) : '';
}

function readCandidates() {
  try {
    const parsed = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeCandidates(candidates) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const temporaryFile = `${DATA_FILE}.${process.pid}.tmp`;
  fs.writeFileSync(temporaryFile, JSON.stringify(candidates, null, 2));
  fs.renameSync(temporaryFile, DATA_FILE);
}

function normalizeCandidate(input, existing = {}) {
  const now = new Date().toISOString();
  const experience = cleanString(input.experience, 40) || existing.experience || '0 years';
  const parsedYears = parseInt(experience, 10);
  const suppliedYears = Number(input.experienceYears);
  const experienceYears = Number.isFinite(suppliedYears)
    ? Math.max(0, Math.min(50, suppliedYears))
    : Number.isFinite(parsedYears)
      ? Math.max(0, Math.min(50, parsedYears))
      : existing.experienceYears || 0;

  const skills = Array.isArray(input.skills)
    ? input.skills
        .map((skill) => cleanString(skill, 60))
        .filter(Boolean)
        .slice(0, 50)
    : existing.skills || [];

  return {
    id: cleanString(input.id, 120) || existing.id || crypto.randomUUID(),
    name: cleanString(input.name, 120) || existing.name || 'Unnamed Candidate',
    email: cleanString(input.email, 200) || existing.email || '',
    phone: cleanString(input.phone, 60) || existing.phone || '',
    location: cleanString(input.location, 160) || existing.location || '',
    title: cleanString(input.title, 160) || existing.title || 'Candidate',
    experience,
    experienceYears,
    skills,
    education: cleanString(input.education, 300) || existing.education || '',
    summary: cleanString(input.summary, 2_000) || existing.summary || '',
    availability: cleanString(input.availability, 80) || existing.availability || 'Immediate',
    salary: cleanString(input.salary, 80) || existing.salary || '',
    remote: typeof input.remote === 'boolean' ? input.remote : existing.remote || false,
    atsScore:
      Number.isFinite(Number(input.atsScore)) && input.atsScore !== null
        ? Math.max(0, Math.min(100, Number(input.atsScore)))
        : existing.atsScore ?? null,
    createdAt: existing.createdAt || now,
    updatedAt: now,
  };
}

function listCandidates() {
  return readCandidates().sort(
    (left, right) => new Date(right.updatedAt).getTime() - new Date(left.updatedAt).getTime()
  );
}

function getCandidate(id) {
  return readCandidates().find((candidate) => candidate.id === id) || null;
}

function saveCandidate(input) {
  const candidates = readCandidates();
  const requestedId = cleanString(input.id, 120);
  const index = requestedId
    ? candidates.findIndex((candidate) => candidate.id === requestedId)
    : -1;
  const existing = index >= 0 ? candidates[index] : {};
  const candidate = normalizeCandidate({ ...input, id: requestedId || existing.id }, existing);

  if (index >= 0) {
    candidates[index] = candidate;
  } else {
    candidates.unshift(candidate);
  }

  writeCandidates(candidates);
  return candidate;
}

module.exports = {
  getCandidate,
  listCandidates,
  saveCandidate,
};
