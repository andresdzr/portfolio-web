// All the text on the site. Sections on the home page show a summary; each topic page
// (/cloud, /data, /telecom, /experience, /projects/incident-agent) shows the rest.

export const profile = {
  name: 'Andrés Díaz Ruano',
  title: 'Cloud & DevOps Engineer',
  degree: 'Engineer in Data Science and Telecommunication Technologies',
  fullDegree:
    'Dual Degree in Data Science and Engineering and Telecommunication Technologies Engineering',
  programNote: 'Program taught entirely in English.',
  schools: 'Universidad Carlos III de Madrid (UC3M)',
  abroad: 'Abroad studies: Politecnico di Milano',
  summary:
    'Telecommunications and Data Science engineer focused on cloud-native platforms, DevOps and data engineering. I build on AWS with Terraform, containers and CI/CD, and I ship data pipelines and AI agents in production.',
  location: 'Madrid, Spain',
  email: 'diazruanoandres@gmail.com',
  github: 'https://github.com/andresdzr',
  linkedin:
    'https://www.linkedin.com/in/andr%C3%A9s-d%C3%ADaz-ruano-9a96b73b9/?isSelfProfile=true',
};

export const navItems = [
  { id: 'home', label: 'Home' },
  { id: 'profile', label: 'Profile' },
  { id: 'agent', label: 'AWS Incident Agent' },
  { id: 'cloud', label: 'Cloud & DevOps' },
  { id: 'data', label: 'Data Science & AI' },
  { id: 'telecom', label: 'Telecommunications' },
  { id: 'experience', label: 'Experience' },
  { id: 'projects', label: 'Projects' },
  { id: 'credentials', label: 'Certifications' },
  { id: 'skills', label: 'Technical Skills' },
  { id: 'contact', label: 'Contact' },
];

export const profileFacts = [
  { value: 'Dual degree', label: 'Data Science and Engineering + Telecommunication Technologies, UC3M' },
  { value: '8 / 10', label: 'GPA, with the Academic Excellence Scholarship' },
  { value: 'Milan', label: 'Study abroad at the Politecnico di Milano, 2023-2024' },
  { value: 'C1', label: 'Cambridge Certificate in Advanced English' },
];

// ---------- the featured project ----------

export const agent = {
  name: 'AWS Incident Agent',
  tagline: 'An AI agent that diagnoses AWS incidents on its own.',
  summary:
    'When a CloudWatch alarm fires, an event-driven agent on Amazon Bedrock reads the logs, metrics, configuration and IAM policy of the failing Lambda, looks up the right runbook and sends the root cause and the fix to Telegram. Serverless end to end, deployed with Terraform from GitHub Actions.',
  repo: 'https://github.com/andresdzr/aws-incident-agent',
  stats: [
    { value: '~80 s', label: 'from the fault to the alarm reaching the agent' },
    { value: '~5 s', label: 'for the agent to investigate and answer' },
    { value: '< $0.005', label: 'per diagnosis, Bedrock included' },
    { value: '3 / 3', label: 'injected faults diagnosed with the right runbook' },
  ],
  stack: [
    'Amazon Bedrock (Nova 2 Lite)',
    'Converse tool use',
    'S3 Vectors (RAG)',
    'Lambda',
    'EventBridge',
    'CloudWatch',
    'DynamoDB',
    'SQS DLQ',
    'API Gateway',
    'IAM',
    'Terraform',
    'GitHub Actions (OIDC)',
    'Python, pytest, moto',
  ],
  // The pipeline drawn on the project page, in the order an incident travels through it.
  pipeline: [
    {
      id: 'fault',
      name: 'Fault',
      service: 'API Gateway + Lambda',
      text: 'A demo API is broken on purpose: a timeout, a missing IAM permission or a function throttled to zero.',
    },
    {
      id: 'alarm',
      name: 'Alarm',
      service: 'CloudWatch',
      text: 'Alarms on Errors, Duration and Throttles move to ALARM about 80 seconds later.',
    },
    {
      id: 'event',
      name: 'Event',
      service: 'EventBridge',
      text: 'The state change is routed to the agent. Failed deliveries go to an SQS dead-letter queue.',
    },
    {
      id: 'dedupe',
      name: 'Dedupe',
      service: 'DynamoDB',
      text: 'A conditional write locks the function for 5 minutes, so one fault is one incident, not three.',
    },
    {
      id: 'investigate',
      name: 'Investigate',
      service: 'Bedrock tool use',
      text: 'The model chooses read-only tools: logs, metrics, function configuration and an IAM policy simulation. Capped at 6 calls and 45 s.',
    },
    {
      id: 'runbook',
      name: 'Runbook',
      service: 'S3 Vectors',
      text: 'It searches nine runbooks by meaning and cites the one it follows. A runbook it did not retrieve is rejected.',
    },
    {
      id: 'notify',
      name: 'Notify',
      service: 'Telegram + DynamoDB',
      text: 'Cause, evidence, fix, tokens and cost are stored and sent to Telegram.',
    },
  ],
  // Live runs of 2026-12-12 (agent v2 with runbook retrieval), one injected fault each.
  results: [
    {
      fault: 'throttle',
      label: 'Throttling',
      category: 'throttling',
      runbook: 'lambda-throttling-reserved-concurrency',
      finding: 'Function blocked by a reserved concurrency of 0; fix with delete-function-concurrency.',
      tools: 4,
      seconds: 4.4,
      cost: 0.0033,
    },
    {
      fault: 'iam',
      label: 'Missing permission',
      category: 'permisos',
      runbook: 'iam-access-denied-missing-action',
      finding: 'Role lacks dynamodb:UpdateItem on the table, confirmed by a policy simulation (implicitDeny).',
      tools: 5,
      seconds: 6.4,
      cost: 0.005,
    },
    {
      fault: 'timeout',
      label: 'Timeout',
      category: 'timeout',
      runbook: 'lambda-timeout-slow-dependency',
      finding: 'Function hits its 3 s timeout; points to a slow dependency, as the runbook suggests.',
      tools: 4,
      seconds: 5.1,
      cost: 0.0039,
    },
  ],
  decisions: [
    { title: 'Nothing always on', text: 'Every component is serverless and pay-per-use, under a 3 USD/month AWS Budget with four alerts.' },
    { title: 'Read-only agent', text: 'Each tool only reads, and only resources named incident-agent-*, whatever a log line tells the model.' },
    { title: 'Least privilege', text: 'One IAM statement per API call the agent makes, scoped to the project and to one Bedrock model.' },
    { title: 'No long-lived keys', text: 'GitHub Actions deploys through two OIDC roles: plan on pull requests, apply on main.' },
    { title: 'Failure handled', text: 'If Bedrock fails the lock is released and Lambda retries once; then the event goes to a dead-letter queue.' },
    { title: 'Grounded answers', text: 'Logs go to the model as data inside tags; the JSON answer is validated before it is sent.' },
  ],
};

// ---------- the three disciplines ----------

export const cloud = {
  path: '/cloud',
  intro:
    'Infrastructure as code, containers and CI/CD on AWS, from static sites to event-driven agents.',
  highlights: ['AWS', 'Terraform', 'Kubernetes', 'Docker', 'GitHub Actions', 'Ansible'],
  certification: 'AWS Certified Cloud Practitioner',
  devops: ['Kubernetes', 'Docker', 'Terraform', 'Ansible', 'CI/CD pipelines', 'GitHub Actions', 'OIDC', 'Git/GitHub'],
  awsGroups: [
    { group: 'Compute', services: ['EC2', 'Lambda', 'Auto Scaling', 'ELB'] },
    { group: 'Networking', services: ['VPC', 'Security Groups', 'NACLs', 'Route 53', 'CloudFront', 'API Gateway'] },
    { group: 'Storage & data', services: ['S3', 'S3 Vectors', 'EBS', 'EFS', 'RDS', 'DynamoDB'] },
    { group: 'Events & AI', services: ['EventBridge', 'SQS', 'Bedrock', 'SES'] },
    { group: 'Security & cost', services: ['IAM', 'SSM Parameter Store', 'CloudWatch', 'Budgets', 'Cost Explorer'] },
  ],
  projects: [
    {
      name: 'AWS Incident Agent',
      to: '/projects/incident-agent',
      text: 'Event-driven AI agent that diagnoses Lambda incidents with Bedrock, RAG on S3 Vectors and Terraform.',
    },
    {
      name: 'This website on AWS',
      text: 'Deployed from GitHub with a CI/CD pipeline to S3, CloudFront (OAC) and Route 53. The contact form runs on API Gateway, Lambda and SES, with cost monitoring in Cost Explorer.',
    },
    {
      name: 'VMware virtualization lab',
      text: 'Deploying and managing virtualized infrastructure with VMware vSphere: ESXi hosts and vCenter.',
    },
  ],
  items: [
    'Dynamic databases with Firebase, MySQL and PostgreSQL',
    'Cybersecurity and GDPR / data protection compliance',
  ],
};

export const dataScience = {
  path: '/data',
  intro:
    'Data pipelines, models and AI agents that turn raw data into decisions, in production.',
  highlights: ['ETL', 'Power BI', 'RAG', 'AI agents', 'PyTorch', 'Kafka'],
  skills: [
    'ETL',
    'Power BI',
    'Kafka',
    'Pandas',
    'NumPy',
    'scikit-learn',
    'PyTorch',
    'TensorFlow',
    'Deep Learning',
    'Computer Vision',
    'RAG',
    'AI Agents',
  ],
  projects: [
    {
      name: 'RAG agent at Repsol',
      text: 'An AI agent that lets users find data in natural language, without writing queries, and detects data errors.',
    },
    {
      name: 'AI agents at TK Elevator',
      text: 'Custom agents that automate the internal workflows of the Design and Quality departments.',
    },
    {
      name: 'Undergraduate thesis, Data Science',
      text: 'Predicting surgical phases and duration in skull-base endoscopy with deep learning.',
    },
    {
      name: 'Hiili (UC3M)',
      text: 'Ad-budget allocation algorithms balancing profitability against CO₂ emissions.',
    },
    {
      name: 'Neural networks',
      text: 'Deep learning projects applied to image and audio processing.',
    },
  ],
};

export const telecom = {
  path: '/telecom',
  intro:
    'The full telecommunications stack, from signal theory and RF to networks and embedded hardware.',
  highlights: ['RF', '5G', 'TCP/IP', 'Signal processing', 'STM32', 'MATLAB'],
  items: [
    'Signal processing and spectrum simulation',
    'Digital communications and RF: modulation, channel coding, antennas',
    'Networking: TCP/IP, routing, switching (Cisco Networking Academy)',
    '5G and satellite communications',
    'Quantum communications fundamentals (QKD)',
    'MATLAB and Python for systems modeling',
    'Lab instrumentation: oscilloscopes, signal generators',
    'Embedded systems: STM32, C, VHDL, Arduino',
  ],
  projects: [
    {
      name: 'Undergraduate thesis, Telecommunications',
      text: 'Developed a nanoplasmonic sensor, studying deposition techniques for plasmonic nanoparticles on surfaces.',
    },
  ],
};

// ---------- experience, projects, credentials ----------

export const experience = [
  {
    company: 'Repsol',
    role: 'Data Engineer',
    period: 'Sep 2026 – Present',
    summary: 'Data pipelines, a RAG agent and Power BI.',
    points: [
      'Design, develop and maintain data pipelines and ETL processes, ensuring data quality, reliability and integrity.',
      'Deployed a Retrieval-Augmented Generation (RAG) AI agent that lets users find data in natural language, without writing queries, and detects data errors.',
      'Built Power BI dashboards, dataflows and semantic models, optimizing data loads and cost control.',
    ],
  },
  {
    company: 'TK Elevator',
    role: 'Process Automation Engineer',
    period: 'Apr 2026 – Aug 2026',
    summary: 'AI agents for Design and Quality.',
    points: [
      'Designed and developed custom AI agents for process automation, optimizing the internal workflows of the Design and Quality departments and reducing processing times.',
      'Supervised, programmed and validated complex mechanical and electrical schematics, ensuring compliance with technical regulations and global quality standards.',
    ],
  },
  {
    company: 'Amazon',
    role: 'Logistics Operations',
    period: 'Jun 2025 – Jul 2025',
    summary: 'High-demand logistics.',
    points: ['Met daily productivity targets in a high-demand logistics environment using internal tracking systems.'],
  },
];

export const education = [
  {
    school: 'Universidad Carlos III de Madrid (UC3M)',
    place: 'Madrid',
    period: '2021 – 2026',
    degree: 'Dual Degree in Data Science and Engineering – Telecommunication Technologies Engineering',
    points: [
      'GPA 8/10 · Academic Excellence Scholarship · University entrance exam 13.48/14',
      'Matrícula de Honor (highest distinction) in Linear Algebra, Linear Systems, Physics and Neural Networks',
      'Program taught entirely in English',
    ],
  },
  {
    school: 'Politecnico di Milano',
    place: 'Milan',
    period: '2023 – 2024',
    degree: 'Study abroad',
    points: [],
  },
];

export const languages = [
  { name: 'Spanish', level: 'Native' },
  { name: 'English', level: 'C1, Cambridge Advanced' },
  { name: 'Italian', level: 'Basic' },
];

export const projects = [
  {
    name: 'AWS Incident Agent',
    year: '2026',
    kind: 'Cloud · AI',
    to: '/projects/incident-agent',
    description: 'Event-driven AI agent that diagnoses AWS incidents and sends the root cause to Telegram. Live demo inside.',
  },
  {
    name: 'Portfolio on AWS',
    year: '2026',
    kind: 'Cloud',
    to: '/cloud',
    description: 'This site: GitHub Actions to S3, CloudFront (OAC) and Route 53, contact form on Lambda and SES.',
  },
  {
    name: 'VMware vSphere lab',
    year: '2026',
    kind: 'Infrastructure',
    to: '/cloud',
    description: 'Virtualized infrastructure deployed and managed with ESXi and vCenter.',
  },
  {
    name: 'NewScroll',
    year: '2026',
    kind: 'Mobile · Data',
    description: 'Android news app with infinite scroll, API and web-scraping ingestion and a Firebase backend.',
  },
  {
    name: 'Flexible Flight Finder',
    year: '2025',
    kind: 'Data · Web',
    description: 'Flight route optimization with predictive ticket-price models, API and scraping pipelines and interactive map dashboards.',
  },
  {
    name: 'Hiili (UC3M)',
    year: '2025',
    kind: 'Optimization',
    description: 'Ad-budget allocation algorithms balancing profitability against CO₂ emissions.',
  },
];

export const credentials = [
  {
    name: 'AWS Certified Cloud Practitioner',
    issuer: 'Amazon Web Services',
    status: 'Certified',
    detail: 'Cloud concepts, core AWS services, security, pricing and support.',
  },
  {
    name: 'AWS Certified Solutions Architect – Associate',
    issuer: 'Amazon Web Services',
    status: 'In preparation',
    detail: 'Designing resilient, secure and cost-optimized architectures on AWS.',
  },
  {
    name: 'Networking Basics',
    issuer: 'Cisco Networking Academy',
    status: 'Certified',
    detail: 'Network types, IP addressing, Ethernet, switching, routing and the protocols that connect them.',
  },
  {
    name: 'Certificate in Advanced English (C1)',
    issuer: 'Cambridge',
    status: 'Certified',
    detail: 'English at C1 level; my whole degree was taught in English.',
  },
];

export const skillCategories = [
  {
    category: 'DevOps & IaC',
    color: 'emerald',
    skills: ['Kubernetes', 'Docker', 'Terraform', 'Ansible', 'CI/CD', 'GitHub Actions', 'Git/GitHub'],
  },
  {
    category: 'AWS',
    color: 'purple',
    skills: ['EC2', 'VPC', 'S3', 'CloudFront', 'Route 53', 'IAM', 'Lambda', 'API Gateway', 'DynamoDB', 'RDS', 'EventBridge', 'Bedrock', 'CloudWatch'],
  },
  {
    category: 'Programming',
    color: 'cyan',
    skills: ['Python', 'SQL', 'C++', 'C', 'C#', 'Java', 'Kotlin', 'JavaScript', 'R', 'Bash', 'VHDL', 'MATLAB'],
  },
  {
    category: 'Data & AI',
    color: 'purple',
    skills: ['ETL', 'Power BI', 'Kafka', 'Pandas', 'NumPy', 'scikit-learn', 'PyTorch', 'TensorFlow', 'RAG', 'AI agents'],
  },
  {
    category: 'Databases & Web',
    color: 'emerald',
    skills: ['PostgreSQL', 'MySQL', 'DynamoDB', 'Firebase', 'REST APIs', 'React', 'HTML/CSS', 'Web scraping'],
  },
  {
    category: 'Systems & Networks',
    color: 'cyan',
    skills: ['Linux (Ubuntu)', 'VMware vSphere', 'TCP/IP', 'Routing', 'Switching', '5G', 'Cybersecurity', 'GDPR'],
  },
];
