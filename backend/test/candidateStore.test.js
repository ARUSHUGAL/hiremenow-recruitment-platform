const fs = require('fs');
const os = require('os');
const path = require('path');

const dataDirectory = fs.mkdtempSync(path.join(os.tmpdir(), 'hiremenow-store-test-'));
process.env.HIREMENOW_DATA_DIR = dataDirectory;

const { getCandidate, listCandidates, saveCandidate } = require('../candidateStore');

afterAll(() => {
  fs.rmSync(dataDirectory, { recursive: true, force: true });
});

test('saves, retrieves, and updates a candidate profile', () => {
  const saved = saveCandidate({
    id: 'candidate-1',
    name: 'Test Candidate',
    email: 'candidate@example.com',
    title: 'Frontend Developer',
    experience: '4 years',
    skills: ['React', 'TypeScript'],
    atsScore: 82.5,
  });

  expect(saved.id).toBe('candidate-1');
  expect(saved.experienceYears).toBe(4);
  expect(saved.atsScore).toBe(82.5);
  expect(getCandidate('candidate-1').name).toBe('Test Candidate');
  expect(listCandidates()).toHaveLength(1);

  const updated = saveCandidate({
    id: 'candidate-1',
    name: 'Updated Candidate',
    skills: ['React', 'Node.js'],
  });

  expect(updated.createdAt).toBe(saved.createdAt);
  expect(updated.name).toBe('Updated Candidate');
  expect(updated.skills).toEqual(['React', 'Node.js']);
  expect(listCandidates()).toHaveLength(1);
});

test('normalizes invalid scores and limits skill count', () => {
  const saved = saveCandidate({
    id: 'candidate-2',
    name: 'Another Candidate',
    skills: Array.from({ length: 80 }, (_, index) => `Skill ${index}`),
    atsScore: 150,
  });

  expect(saved.skills).toHaveLength(50);
  expect(saved.atsScore).toBe(100);
});
