// Single source of truth. The page and the JSON API both read this file.

export const me = {
  name: 'Sonu Sharma',
  title: 'QA Analyst',
  headline: 'I break software before users do.',
  summary:
    'Computer Science graduate working in web application QA. I find and report defects, run functional, regression and UI testing, and work directly with developers in Agile teams. Right now I test FigsFlow, a practice management platform, and its client portal at Sterling Wells Services.',
  highlights: ['find and report defects', 'functional, regression and UI testing', 'FigsFlow'],
  location: 'Chabahil, Kathmandu, Nepal',
  email: 'sonushar059@gmail.com',
  phone: '+977-986-047-6428',
  availability: 'Open to QA & test automation roles',
  github: 'https://github.com/SonuSharma2',
  linkedin: 'https://www.linkedin.com/in/sonu-sharmaa/',
  instagram: 'https://www.instagram.com/____sonu01____/',
  resume: '/Sonu_Sharma_CV.pdf',
};

export interface Skill { name: string; short?: string; usedAt?: string }

// The hero map, the strip and the JSON API. usedAt says where the skill was used. Leave it out rather than guess.
export const skills: { group: string; items: Skill[] }[] = [
  {
    group: 'Testing',
    items: [
      { name: 'Functional testing', short: 'Functional', usedAt: 'Sterling Wells, Brahmabyte, Heal Home Care' },
      { name: 'Regression testing', short: 'Regression', usedAt: 'Sterling Wells, Brahmabyte' },
      { name: 'UI/UX testing', short: 'UI/UX', usedAt: 'Brahmabyte, Heal Home Care' },
      { name: 'Exploratory testing', short: 'Exploratory' },
      { name: 'Test case design', short: 'Test cases', usedAt: 'Brahmabyte' },
    ],
  },
  {
    group: 'Automation',
    items: [
      { name: 'Selenium (Python)', short: 'Selenium', usedAt: 'Brahmabyte, SauceDemo project' },
      { name: 'Playwright', usedAt: 'Brahmabyte, this site' },
      { name: 'Pytest', usedAt: 'SauceDemo project' },
      { name: 'Page Object Model', short: 'POM', usedAt: 'Brahmabyte, SauceDemo project' },
    ],
  },
  {
    group: 'Tools',
    items: [
      { name: 'Azure Boards', usedAt: 'Sterling Wells' },
      { name: 'ClickUp', usedAt: 'Brahmabyte, Heal Home Care' },
      { name: 'Jira' },
      { name: 'Git', usedAt: 'SauceDemo project, this site' },
      { name: 'Figma' },
    ],
  },
  {
    group: 'API & load',
    items: [
      { name: 'Postman', usedAt: 'Sterling Wells' },
      { name: 'JMeter' },
    ],
  },
  {
    group: 'Code',
    items: [
      { name: 'Python', usedAt: 'Brahmabyte, SauceDemo project' },
      { name: 'MySQL' },
      { name: 'HTML & CSS', usedAt: 'Brahmabyte, Freelancer Unit' },
      { name: 'WordPress', usedAt: 'Freelancer Unit' },
    ],
  },
];

// Skills section: the Technical Skills block of the CV. Its Tools line is the Tools section below.
export const technical = [
  { group: 'Manual testing', items: ['Functional testing', 'Regression testing', 'UI testing', 'Exploratory testing', 'Test case design', 'Bug reporting'] },
  { group: 'Automation', items: ['Selenium (Python)', 'Playwright', 'Pytest', 'Page Object Model'] },
  { group: 'API testing', items: ['Postman'] },
  { group: 'Performance testing', items: ['JMeter'] },
  { group: 'Programming and web', items: ['Python', 'C', 'HTML', 'CSS'] },
  { group: 'Database', items: ['MySQL (CRUD operations)'] },
  { group: 'Methodologies', items: ['SDLC', 'STLC', 'Agile (Scrum)'] },
];

// Tools section: five main tools, then the rest. `logo` is a file in public/logos.
export const featured = [
  { name: 'Playwright', logo: 'playwright', line: 'Scripts for key business workflows in a SaaS chatbot platform.', where: 'Brahmabyte Lab' },
  { name: 'Selenium', logo: 'selenium', line: 'Browser tests in Python, built on page objects.', where: 'Brahmabyte Lab' },
  { name: 'Postman', logo: 'postman', line: 'Checking API requests and responses.', where: 'Sterling Wells Services' },
  { name: 'Azure Boards', logo: 'azuredevops', line: 'Logging defects with steps and screenshots, then verifying the fix.', where: 'Sterling Wells Services' },
  { name: 'Pytest', logo: 'pytest', line: 'Running my Python tests and reporting what breaks.', where: 'Practice project' },
];
export const moreTools = [
  { name: 'ClickUp', logo: 'clickup' }, { name: 'Jira', logo: 'jira' }, { name: 'Trello', logo: 'trello' }, { name: 'JMeter', logo: 'apachejmeter' },
  { name: 'Git', logo: 'git' }, { name: 'Figma', logo: 'figma' }, { name: 'Notion', logo: 'notion' },
];

export const experience = [
  {
    role: 'QA Analyst', company: 'Sterling Wells Services', type: 'Full-time',
    period: 'Sep 2026 – Present', current: true, url: 'https://sterlingwells.com.np/',
    highlights: [
      'Test FigsFlow, a practice and task management platform, and its client portal',
      'Cover task workflows, timesheets, team assignments, deadlines and service delivery pipelines',
      'Validate client onboarding, KYC/AML checks, proposals, engagement letters and e-signatures',
      'Log defects in Azure Boards with steps, logs and screenshots, then verify fixes before deployment',
    ],
  },
  {
    role: 'QA Intern', company: 'Brahmabyte Lab', type: 'Internship',
    period: 'Mar 2026 – Jun 2026', current: false, url: '', // their website is down
    highlights: [
      'Tested Chatboq, a SaaS chatbot platform, across inbox, tickets, visitors, clients, billing and AI modules',
      'Wrote and executed test cases for regression, functional, UI/UX and validation testing',
      'Built and maintained Playwright and Selenium scripts in Python using the Page Object Model',
      'Reported bugs in ClickUp with steps, expected and actual results, severity and priority',
    ],
  },
  {
    role: 'QA Assistant', company: 'Heal Home Care', type: 'Full-time',
    period: 'Nov 2023 – Feb 2025', current: false, url: 'https://www.healhomecare.com/',
    highlights: [
      'Tested web and mobile app features and documented functional and UI issues',
      'Reported bugs in ClickUp with detailed steps and screenshots',
      'Worked directly with developers to verify fixes before release',
      'Maintained the company website and suggested usability improvements',
    ],
  },
  {
    role: 'Web Designer (WordPress)', company: 'Freelancer Unit Pvt. Ltd.', type: 'Contract',
    period: 'Aug 2022 – Sep 2023', current: false, url: 'https://freelancernepal.com.np/',
    highlights: [
      'Built and maintained WordPress websites from client requirements',
      'Checked features worked before each deployment',
    ],
  },
];

export const projects = [
  {
    title: 'FigsFlow', kind: 'Sterling Wells Services', year: '2026 – now', url: 'https://figsflow.com',
    summary: 'Practice management software for accounting firms. It takes a client from proposal and engagement letter through to jobs, deadlines and billing, all on one record, so a missed defect lands on a real client.',
    coverage: {
      'Task management': ['Task workflows', 'Timesheets', 'Team assignments', 'Deadline tracking', 'Service pipelines'],
      'Client portal': ['Client onboarding', 'KYC/AML checks', 'Proposals', 'Engagement letters', 'E-signatures'],
    },
    stack: ['Manual', 'Regression', 'Postman', 'Azure Boards'],
  },
  {
    title: 'Chatboq', kind: 'Brahmabyte Lab', year: '2026', url: 'https://chatboq.com',
    summary: 'A SaaS chatbot platform. I tested it by hand module by module, then automated key business workflows in Playwright and Selenium.',
    coverage: {
      Modules: ['Inbox', 'Tickets', 'Visitors', 'Clients', 'Billing', 'AI'],
      'Test types': ['Functional', 'Regression', 'UI/UX', 'Validation'],
    },
    stack: ['Playwright', 'Selenium', 'Python', 'ClickUp'],
  },
];

export const sideProjects = [
  { title: 'SauceDemo automation', kind: 'Practice project', year: '2026', stack: 'Python, Selenium, Pytest', text: 'Login and checkout tests for a demo store, with a page object for each screen.', url: 'https://github.com/SonuSharma2/SauceDemo-Automation' },
  { title: 'Blockchain voting system', kind: 'Final year project', year: '2022', stack: 'Ethereum', text: 'A decentralised voting platform, trialled with 150 participants.' },
  { title: 'Bus ticket booking', kind: 'Class project', year: '2021', stack: 'Java', text: 'Search, book and cancel tickets, with live seat tracking, fares and an admin schedule.', url: 'https://github.com/SonuSharma2/BusTicketBooking-System', linkText: 'View the 2027 rebuild' },
];

export const certificates = ['Python (Basic), HackerRank', 'Git workshop', 'Robotics workshop on Arduino'];
export const languages = ['English', 'Nepali', 'Hindi'];

export const education = [
  { degree: 'Bachelor in Computer Science (Hons)', school: 'Sunway International Business School, IUKL', year: '2022', result: '3.46 GPA' },
  { degree: '+2, NEB Board', school: 'St. Lawrence College, Kathmandu', year: '2017', result: '66.4%' },
  { degree: 'SLC, NEB Board', school: 'Shubharambha Secondary School, Kathmandu', year: '2015', result: '75%' },
];

// The JSON API: one file per entry at /api/v1/<name>.json. `cv` is everything in one call.
const { email, phone, github, linkedin, instagram } = me;
// The Skills section's list, with where each was used when the hero map says so.
const sameSkill: Record<string, string> = { 'UI testing': 'UI/UX testing', 'MySQL (CRUD operations)': 'MySQL', HTML: 'HTML & CSS', CSS: 'HTML & CSS' };
const used = new Map(skills.flatMap((g) => g.items.map((i) => [i.name, i.usedAt] as const)));
const parts = {
  me,
  experience,
  skills: technical.map((g) => ({ group: g.group, items: g.items.map((name) => { const usedAt = used.get(sameSkill[name] ?? name); return usedAt ? { name, usedAt } : { name }; }) })),
  tools: [...featured, ...moreTools].map(({ logo, ...tool }) => tool),
  projects: [...projects, ...sideProjects],
  education,
  certificates,
  languages,
  contact: { email, phone, github, linkedin, instagram },
};
export const api: Record<string, unknown> = { ...parts, cv: parts };
export const endpoints: [string, string][] = [
  ['me', 'who I am'], ['experience', 'where I have worked'], ['skills', 'what I can do, and where I used it'], ['tools', 'what I test with'], ['projects', 'what I have tested and built'],
  ['education', 'degrees and results'], ['certificates', 'courses and workshops'], ['languages', 'what I speak'], ['contact', 'how to reach me'], ['cv', 'everything in one call'],
];
