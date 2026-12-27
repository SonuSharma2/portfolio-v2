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

// usedAt says where the skill was used. Leave it out rather than guess.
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

// Toolkit cards, biggest first. `skill` must match a name above; `scene` picks the animation.
export const featured = [
  { skill: 'Playwright', scene: 'browser', line: 'I automated key business workflows in Chatboq, a SaaS chatbot platform. It also tests this site before every deploy.' },
  { skill: 'Selenium (Python)', scene: 'cart', line: 'A full SauceDemo purchase, from login to checkout, with a page object for each screen.' },
  { skill: 'Pytest', scene: 'tests', line: 'Runs my SauceDemo suite, including the logins that should fail.' },
  { skill: 'Postman', scene: 'request', line: 'API requests and responses, checked while testing FigsFlow.' },
  { skill: 'Azure Boards', scene: 'board', line: 'FigsFlow defects logged with steps, logs and screenshots, then verified once fixed.' },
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
    period: 'Mar 2026 – Jun 2026', current: false, url: 'https://brahmabytelab.com/',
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
    summary: 'Practice management software and a client portal. Proposals, compliance checks and signatures pass through it, so a missed defect lands on a real client.',
    coverage: {
      'Task management': ['Task workflows', 'Timesheets', 'Team assignments', 'Deadline tracking', 'Service pipelines'],
      'Client portal': ['Client onboarding', 'KYC/AML checks', 'Proposals', 'Engagement letters', 'E-signatures'],
    },
    stack: ['Manual', 'Regression', 'Postman', 'Azure Boards'],
  },
  {
    title: 'SauceDemo automation', kind: 'Personal project', year: '2026', url: 'https://github.com/SonuSharma2/SauceDemo-Automation',
    summary: 'An end-to-end purchase in Selenium and Pytest: log in, add three items, sort the list, check out and return to the store. Each screen has its own page object.',
    code: {
      file: 'page/cart.py',
      text: `class cartpage:
    def __init__(self, driver):
        self.driver = driver
        self.cart_button = (By.CLASS_NAME, "shopping_cart_link")

    def cart_btn(self):
        self.driver.find_element(*self.cart_button).click()`,
    },
    stack: ['Python', 'Selenium', 'Pytest', 'Page Object Model'],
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

export const academic = [
  { title: 'Blockchain voting system', year: '2022', text: 'Final year project on Ethereum, trialled with 150 participants.' },
  { title: 'Bus ticket booking', year: '2021', text: 'Java app with seat tracking, fares, cancellations and an admin schedule.' },
];

export const education = [
  { degree: 'Bachelor in Computer Science (Hons)', school: 'Sunway International Business School, IUKL', year: '2022', result: '3.46 GPA' },
  { degree: '+2, NEB Board', school: 'St. Lawrence College, Kathmandu', year: '2017', result: '66.4%' },
  { degree: 'SLC, NEB Board', school: 'Shubharambha Secondary School, Kathmandu', year: '2015', result: '75%' },
];

export const api: Record<string, unknown> = { me, skills, experience, projects, education };
