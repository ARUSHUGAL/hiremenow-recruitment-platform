export interface ParsedResumeProfile {
  name?: string;
  email?: string;
  phone?: string;
  location?: string;
  title?: string;
  experienceYears?: number;
  skills: string[];
  summary?: string;
}

const SKILLS = [
  'JavaScript', 'TypeScript', 'React', 'Next.js', 'Node.js', 'Express', 'Python',
  'Java', 'C++', 'C#', 'Go', 'Rust', 'Ruby', 'PHP', 'Swift', 'Kotlin', 'SQL',
  'PostgreSQL', 'MySQL', 'MongoDB', 'Redis', 'AWS', 'Azure', 'Google Cloud',
  'Docker', 'Kubernetes', 'Terraform', 'Git', 'GitHub', 'Linux', 'HTML', 'CSS',
  'Tailwind CSS', 'Django', 'Flask', 'Spring Boot', 'GraphQL', 'REST',
  'Machine Learning', 'TensorFlow', 'PyTorch', 'Pandas', 'NumPy', 'Power BI',
  'Tableau', 'Excel', 'Splunk', 'CrowdStrike', 'MITRE ATT&CK', 'Wireshark',
  'SIEM', 'CI/CD', 'Agile', 'Scrum', 'Leadership',
];

const TITLES = [
  'Software Engineer', 'Frontend Developer', 'Backend Developer',
  'Full Stack Developer', 'Data Scientist', 'Data Analyst', 'DevOps Engineer',
  'Product Manager', 'UX Designer', 'Security Analyst', 'SOC Analyst',
  'Machine Learning Engineer', 'Engineering Manager',
];

function escapeRegExp(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function parseResumeText(text: string): ParsedResumeProfile {
  const lines = text.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
  const email = text.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/)?.[0];
  const phone = text.match(/(?:\+?\d{1,2}[-.\s]?)?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}/)?.[0];
  const location = text.match(/\b[A-Z][a-zA-Z]+(?:\s+[A-Z][a-zA-Z]+)*,\s*(?:[A-Z]{2}|[A-Z][a-zA-Z]+)\b/)?.[0];

  const name = lines.slice(0, 12).find((line) => {
    const words = line.split(/\s+/);
    return (
      words.length >= 2 &&
      words.length <= 4 &&
      /^[A-Za-z][A-Za-z .'-]+$/.test(line) &&
      !/resume|curriculum|vitae/i.test(line)
    );
  });

  const title = TITLES.find((candidate) =>
    new RegExp(`\\b${escapeRegExp(candidate)}\\b`, 'i').test(text)
  );

  const experienceMatches = Array.from(
    text.matchAll(/(\d{1,2})\s*\+?\s*(?:years|yrs)\b/gi),
    (match) => Number(match[1])
  );
  const experienceYears = experienceMatches.length
    ? Math.min(50, Math.max(...experienceMatches))
    : undefined;

  const skills = SKILLS.filter((skill) =>
    new RegExp(`(^|[^a-z0-9])${escapeRegExp(skill)}([^a-z0-9]|$)`, 'i').test(text)
  );

  const summaryIndex = lines.findIndex((line) =>
    /^(professional\s+)?(summary|profile|objective)$/i.test(line)
  );
  const summary = summaryIndex >= 0 ? lines[summaryIndex + 1]?.slice(0, 500) : undefined;

  return { name, email, phone, location, title, experienceYears, skills, summary };
}
