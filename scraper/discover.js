const { GITHUB_API, HEADERS } = require('./config');

// Discover SKILL.md files via GitHub Trees API for a specific repo
async function discoverFromTree(owner, repo, branch = 'main') {
  const url = `${GITHUB_API}/repos/${owner}/${repo}/git/trees/${branch}?recursive=1`;
  console.log(`  [Trees] Fetching tree for ${owner}/${repo}@${branch}...`);

  const res = await fetch(url, { headers: HEADERS });
  if (!res.ok) {
    console.log(`  [Trees] Failed for ${owner}/${repo}: ${res.status} ${res.statusText}`);
    return [];
  }

  const data = await res.json();
  const skills = [];

  if (data.tree) {
    for (const item of data.tree) {
      if (item.type === 'blob' && item.path.endsWith('SKILL.md')) {
        skills.push({
          owner,
          repo,
          path: item.path,
          branch,
        });
      }
    }
  }

  console.log(`  [Trees] Found ${skills.length} SKILL.md files in ${owner}/${repo}`);
  return skills;
}

// Discover SKILL.md files via GitHub Code Search API
async function discoverFromCodeSearch(maxPages = 5) {
  const skills = [];
  const perPage = 100;

  for (let page = 1; page <= maxPages; page++) {
    const url = `${GITHUB_API}/search/code?q=filename:SKILL.md+path:/&per_page=${perPage}&page=${page}`;
    console.log(`  [Search] Fetching page ${page}...`);

    const res = await fetch(url, { headers: HEADERS });

    if (res.status === 403 || res.status === 429) {
      console.log(`  [Search] Rate limited at page ${page}. Waiting 60s...`);
      await sleep(60000);
      page--; // retry
      continue;
    }

    if (!res.ok) {
      console.log(`  [Search] Failed: ${res.status} ${res.statusText}`);
      break;
    }

    const data = await res.json();
    if (!data.items || data.items.length === 0) break;

    for (const item of data.items) {
      skills.push({
        owner: item.repository.owner.login,
        repo: item.repository.name,
        path: item.path,
        branch: item.repository.default_branch || 'main',
      });
    }

    console.log(`  [Search] Page ${page}: ${data.items.length} results (total so far: ${skills.length})`);

    // Rate limit: 10 req/min for code search
    await sleep(7000);

    if (skills.length >= data.total_count) break;
  }

  return skills;
}

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

// Deduplicate discovered skills by owner/repo/path
function deduplicateSkills(skills) {
  const seen = new Set();
  return skills.filter(s => {
    const key = `${s.owner}/${s.repo}/${s.path}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

module.exports = { discoverFromTree, discoverFromCodeSearch, deduplicateSkills };
