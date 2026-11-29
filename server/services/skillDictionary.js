/**
 * Skill dictionary.
 *
 * Each entry has one canonical name (what the user sees) and optional aliases.
 *   aliases: matched without caring about upper or lower case.
 *   exact:   matched only with this exact casing. Use it for short or ambiguous
 *            words. For example "Excel" should match, but "excel at teamwork"
 *            should not.
 *
 * To support a new skill, add one line here. Nothing else needs to change.
 */
const SKILLS = [
  // Languages
  { name: 'JavaScript', aliases: ['ECMAScript', 'ES6'], exact: ['JS'] },
  { name: 'TypeScript', exact: ['TS'] },
  { name: 'Python' },
  { name: 'Java' },
  { name: 'C++', aliases: ['CPP'] },
  { name: 'C#', aliases: ['C Sharp', 'CSharp'] },
  { name: 'PHP' },
  { name: 'Ruby' },
  { name: 'Kotlin' },
  { name: 'Swift', exact: ['Swift'], noDefault: true },
  { name: 'Go', aliases: ['Golang'], exact: ['Go'], noDefault: true },
  { name: 'Rust', exact: ['Rust'], noDefault: true },
  { name: 'Dart', exact: ['Dart'], noDefault: true },
  { name: 'Scala' },
  { name: 'SQL' },
  { name: 'HTML', aliases: ['HTML5'] },
  { name: 'CSS', aliases: ['CSS3'] },
  { name: 'Bash', aliases: ['Shell Scripting'] },
  { name: 'MATLAB' },

  // Frontend
  { name: 'React', aliases: ['React.js', 'ReactJS'] },
  { name: 'React Native' },
  { name: 'Next.js', aliases: ['NextJS'] },
  { name: 'Angular', aliases: ['AngularJS'] },
  { name: 'Vue', aliases: ['Vue.js', 'VueJS'] },
  { name: 'Redux' },
  { name: 'Tailwind CSS', aliases: ['Tailwind', 'TailwindCSS'] },
  { name: 'Bootstrap' },
  { name: 'jQuery' },
  { name: 'Sass', aliases: ['SCSS'] },
  { name: 'Webpack' },

  // Backend
  { name: 'Node.js', aliases: ['NodeJS', 'Node JS', 'Node'] },
  { name: 'Express.js', aliases: ['ExpressJS'], exact: ['Express'] },
  { name: 'Django' },
  { name: 'Flask', exact: ['Flask'], noDefault: true },
  { name: 'FastAPI' },
  { name: 'Spring Boot', aliases: ['SpringBoot', 'Spring Framework', 'Spring MVC'] },
  { name: 'Hibernate' },
  { name: '.NET', aliases: ['ASP.NET', 'dotnet', '.NET Core'] },
  { name: 'Laravel' },
  { name: 'REST APIs', aliases: ['REST API', 'RESTful APIs', 'RESTful API', 'RESTful'], exact: ['REST'], noDefault: true },
  { name: 'GraphQL' },
  { name: 'Microservices', aliases: ['Microservice'] },
  { name: 'JWT', aliases: ['JSON Web Token', 'JSON Web Tokens'] },
  { name: 'WebSockets', aliases: ['WebSocket', 'Socket.io'] },

  // Databases
  { name: 'MongoDB', aliases: ['Mongo DB', 'Mongo'] },
  { name: 'Mongoose' },
  { name: 'MySQL' },
  { name: 'PostgreSQL', aliases: ['Postgres'] },
  { name: 'Redis' },
  { name: 'Firebase' },
  { name: 'SQLite' },
  { name: 'SQL Server', aliases: ['MSSQL'] },
  { name: 'NoSQL' },
  { name: 'DBMS', aliases: ['Database Management'] },

  // Data and AI
  { name: 'Machine Learning', exact: ['ML'] },
  { name: 'Deep Learning' },
  { name: 'Data Analysis', aliases: ['Data Analytics'] },
  { name: 'Data Structures & Algorithms', aliases: ['Data Structures and Algorithms', 'Data Structures', 'Algorithms'], exact: ['DSA'], noDefault: true },
  { name: 'TensorFlow' },
  { name: 'PyTorch' },
  { name: 'Scikit-learn', aliases: ['sklearn'] },
  { name: 'Pandas' },
  { name: 'NumPy' },
  { name: 'NLP', aliases: ['Natural Language Processing'] },
  { name: 'Generative AI', aliases: ['GenAI', 'Large Language Models'], exact: ['LLM', 'LLMs'] },
  { name: 'Power BI', aliases: ['PowerBI'] },
  { name: 'Tableau' },
  { name: 'Excel', aliases: ['Microsoft Excel', 'MS Excel'], exact: ['Excel'], noDefault: true },

  // Cloud and DevOps
  { name: 'AWS', aliases: ['Amazon Web Services'] },
  { name: 'Azure', aliases: ['Microsoft Azure'] },
  { name: 'Google Cloud', aliases: ['Google Cloud Platform', 'GCP'] },
  { name: 'Docker' },
  { name: 'Kubernetes', aliases: ['K8s'] },
  { name: 'CI/CD', aliases: ['CI CD', 'Continuous Integration', 'Continuous Deployment'] },
  { name: 'Jenkins' },
  { name: 'GitHub Actions' },
  { name: 'Terraform' },
  { name: 'Linux', aliases: ['Unix'] },
  { name: 'Git' },
  { name: 'GitHub' },
  { name: 'GitLab' },
  { name: 'DevOps' },
  { name: 'Nginx' },

  // Testing and tools
  { name: 'Jest' },
  { name: 'Selenium' },
  { name: 'Cypress' },
  { name: 'JUnit' },
  { name: 'Unit Testing', aliases: ['Unit Tests'] },
  { name: 'Postman' },
  { name: 'Jira' },
  { name: 'Figma' },
  { name: 'Maven' },

  // Concepts
  { name: 'OOP', aliases: ['Object Oriented Programming', 'Object-Oriented Programming', 'OOPs'] },
  { name: 'Operating Systems' },
  { name: 'Computer Networks', aliases: ['Networking'] },
  { name: 'System Design' },
  { name: 'Agile' },
  { name: 'Scrum' },
  { name: 'Cybersecurity', aliases: ['Cyber Security'] },
  { name: 'UI/UX', aliases: ['UI Design', 'UX Design'], exact: ['UX'] },
  { name: 'Responsive Design' },
  { name: 'Android' },
  { name: 'iOS', exact: ['iOS'], noDefault: true },
  { name: 'Embedded Systems' },
  { name: 'Arduino' },
  { name: 'AutoCAD' },
  { name: 'SolidWorks' },

  // Soft skills
  { name: 'Communication' },
  { name: 'Leadership' },
  { name: 'Teamwork', aliases: ['Collaboration'] },
  { name: 'Problem Solving', aliases: ['Problem-Solving'] },
  { name: 'Time Management' },
  { name: 'Critical Thinking' },
  { name: 'Public Speaking' },
];

// The list above is written in groups. Each entry here names the first skill
// of a group, so every skill can be given a group without tagging each line.
const GROUP_STARTS = {
  JavaScript: 'Languages',
  React: 'Frontend',
  'Node.js': 'Backend',
  MongoDB: 'Databases',
  'Machine Learning': 'Data and AI',
  AWS: 'Cloud and DevOps',
  Jest: 'Testing and tools',
  OOP: 'Concepts',
  Communication: 'Soft skills',
};

const SKILL_GROUP = new Map();
SKILLS.reduce((group, skill) => {
  const current = GROUP_STARTS[skill.name] || group;
  SKILL_GROUP.set(skill.name, current);
  return current;
}, 'Other');

// For example skillGroup('React') returns 'Frontend'.
function skillGroup(name) {
  return SKILL_GROUP.get(name) || 'Other';
}

function buildRegex(term, flags) {
  const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  // The lookarounds stop "Java" matching inside "JavaScript" and "C" inside "C++".
  return new RegExp(`(?<![A-Za-z0-9])${escaped}(?![A-Za-z0-9+#])`, flags);
}

// One flat list of every searchable term, longest first, so "React Native"
// is consumed before "React" gets a chance to match the same words.
const TERMS = SKILLS.flatMap((skill) => {
  const loose = [...(skill.noDefault ? [] : [skill.name]), ...(skill.aliases || [])];
  const exact = skill.exact || [];
  return [
    ...loose.map((term) => ({ term, name: skill.name, flags: 'gi' })),
    ...exact.map((term) => ({ term, name: skill.name, flags: 'g' })),
  ];
}).sort((a, b) => b.term.length - a.term.length);

function findSkills(text) {
  let remaining = String(text || '');
  const found = new Set();

  TERMS.forEach(({ term, name, flags }) => {
    const matcher = buildRegex(term, flags);
    if (!matcher.test(remaining)) return;
    found.add(name);
    remaining = remaining.replace(buildRegex(term, flags), ' ');
  });

  // Return in dictionary order so the output is stable.
  return SKILLS.map((skill) => skill.name).filter((name) => found.has(name));
}

module.exports = { SKILLS, findSkills, skillGroup };
