const { execFile } = require('child_process');
const path = require('path');

const ENGINE_DIR = path.join(__dirname, '..', 'resume_engine');
const ENGINE_SCRIPT = path.join(ENGINE_DIR, 'score_resume.py');

function runEngine(payload) {
  return new Promise((resolve, reject) => {
    const child = execFile(
      process.env.PYTHON_PATH || 'python3',
      [ENGINE_SCRIPT],
      {
        cwd: ENGINE_DIR,
        timeout: 120_000,
        maxBuffer: 10 * 1024 * 1024,
      },
      (error, stdout, stderr) => {
        let response;
        try {
          response = JSON.parse(stdout);
        } catch {
          response = null;
        }

        if (response) {
          resolve(response);
          return;
        }
        if (error) {
          reject(new Error(stderr || error.message));
          return;
        }
        reject(new Error(`Invalid engine output: ${stdout.slice(0, 200)}`));
      }
    );

    child.stdin.end(JSON.stringify(payload));
  });
}

test('scores resume text against a job description', async () => {
  const response = await runEngine({
    action: 'score',
    resume_text: [
      'Jordan Lee',
      'Backend Developer',
      '6 years of experience with Python, Django, PostgreSQL, Docker, and AWS.',
      'Led a team of 5 engineers building REST APIs.',
    ].join('\n'),
    job_description: [
      'Backend Developer with Python, Django, PostgreSQL, Docker and AWS experience.',
      'Lead engineers and build REST APIs.',
    ].join('\n'),
  });

  expect(response.success).toBe(true);
  expect(response.data.analysis.total_score).toBeGreaterThan(0);
  expect(response.data.analysis.total_score).toBeLessThanOrEqual(100);
  expect(response.data.analysis.matched_keywords).toEqual(
    expect.arrayContaining(['python'])
  );
  expect(response.data.resume_text).toContain('Jordan Lee');
}, 120_000);

test('rejects an empty resume', async () => {
  const response = await runEngine({ action: 'extract', resume_text: '' });
  expect(response.success).toBe(false);
  expect(response.error).toMatch(/no readable text/i);
});
