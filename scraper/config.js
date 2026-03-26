const GITHUB_TOKEN = process.env.GITHUB_TOKEN || '';

const GITHUB_API = 'https://api.github.com';
const GITHUB_GRAPHQL = 'https://api.github.com/graphql';
const GITHUB_RAW = 'https://raw.githubusercontent.com';

// Seed repositories known to contain large collections of SKILL.md files
const SEED_REPOS = [
  { owner: 'openclaw', repo: 'skills', branch: 'main' },
  { owner: 'anthropics', repo: 'skills', branch: 'main' },
  { owner: 'mukul975', repo: 'Anthropic-Cybersecurity-Skills', branch: 'main' },
  { owner: 'alirezarezvani', repo: 'claude-skills', branch: 'main' },
  { owner: 'daymade', repo: 'claude-code-skills', branch: 'main' },
  { owner: 'microsoft', repo: 'skills', branch: 'main' },
  { owner: 'sickn33', repo: 'antigravity-awesome-skills', branch: 'main' },
];

// Categories for classification
const CATEGORIES = {
  'Tools': ['debug', 'tool', 'cli', 'plugin', 'ide', 'automation', 'utility', 'productivity'],
  'Business': ['sales', 'marketing', 'finance', 'payment', 'commerce', 'project management', 'business'],
  'Development': ['frontend', 'backend', 'fullstack', 'react', 'vue', 'angular', 'node', 'api', 'framework', 'architecture', 'mobile', 'game'],
  'Data & AI': ['ai', 'ml', 'machine learning', 'data', 'llm', 'gpt', 'claude', 'neural', 'nlp', 'analytics'],
  'Testing & Security': ['test', 'security', 'vulnerability', 'triage', 'quality', 'lint', 'audit', 'pentest'],
  'DevOps': ['docker', 'kubernetes', 'ci/cd', 'deploy', 'cloud', 'aws', 'azure', 'gcp', 'monitor', 'git', 'devops', 'container'],
  'Documentation': ['doc', 'readme', 'wiki', 'knowledge', 'education', 'tutorial', 'guide'],
  'Content & Media': ['content', 'write', 'blog', 'media', 'image', 'video', 'design', 'creative'],
  'Research': ['research', 'academic', 'science', 'bioinformatics', 'chemistry', 'physics', 'math'],
  'Lifestyle': ['health', 'fitness', 'recipe', 'travel', 'music', 'art', 'craft', 'wellness'],
  'Databases': ['database', 'sql', 'postgres', 'mysql', 'mongo', 'redis', 'migration', 'orm', 'prisma', 'drizzle'],
  'Blockchain': ['blockchain', 'web3', 'solidity', 'smart contract', 'defi', 'nft', 'ethereum', 'crypto'],
};

function classifySkill(name, description) {
  const text = `${name} ${description}`.toLowerCase();
  let bestCategory = 'Tools';
  let bestScore = 0;

  for (const [category, keywords] of Object.entries(CATEGORIES)) {
    let score = 0;
    for (const kw of keywords) {
      if (text.includes(kw)) score++;
    }
    if (score > bestScore) {
      bestScore = score;
      bestCategory = category;
    }
  }
  return bestCategory;
}

const HEADERS = {
  'Authorization': `Bearer ${GITHUB_TOKEN}`,
  'Accept': 'application/vnd.github.v3+json',
  'User-Agent': 'SkillsMarketplace-Scraper/1.0',
};

module.exports = {
  GITHUB_TOKEN,
  GITHUB_API,
  GITHUB_GRAPHQL,
  GITHUB_RAW,
  SEED_REPOS,
  CATEGORIES,
  HEADERS,
  classifySkill,
};
