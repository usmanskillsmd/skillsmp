const fs = require('fs');
const path = require('path');
const { SEED_REPOS, classifySkill } = require('./config');
const { discoverFromTree, discoverFromCodeSearch, deduplicateSkills } = require('./discover');
const { fetchBatchGraphQL } = require('./fetch-content');
const { parseSkillMd } = require('./parse-skill');

async function main() {
  console.log('=== Skills Marketplace Scraper ===\n');

  // Phase 1: Discovery
  console.log('[Phase 1] Discovering SKILL.md files...\n');

  let allDiscovered = [];

  // Discover from seed repos via Trees API
  for (const seed of SEED_REPOS) {
    const found = await discoverFromTree(seed.owner, seed.repo, seed.branch || 'main');
    allDiscovered.push(...found);
  }

  // Discover via Code Search
  console.log('\n  Starting Code Search discovery...');
  const searchResults = await discoverFromCodeSearch(10); // 10 pages = up to 1000 results
  allDiscovered.push(...searchResults);

  // Deduplicate
  allDiscovered = deduplicateSkills(allDiscovered);
  console.log(`\n  Total unique SKILL.md files discovered: ${allDiscovered.length}\n`);

  if (allDiscovered.length === 0) {
    console.log('No skills found. Check your token and network.');
    process.exit(1);
  }

  // Phase 2: Fetch content + metadata
  console.log('[Phase 2] Fetching content and metadata...\n');
  const fetched = await fetchBatchGraphQL(allDiscovered);
  console.log(`\n  Fetched ${fetched.length} skills\n`);

  // Phase 3: Parse and transform
  console.log('[Phase 3] Parsing SKILL.md files...\n');
  const skills = [];

  for (const item of fetched) {
    if (!item.content) continue;

    // Derive a name from the path
    const pathParts = item.path.split('/');
    const derivedName = pathParts.length > 1
      ? pathParts[pathParts.length - 2] // parent folder name
      : pathParts[0].replace('.md', '');

    const parsed = parseSkillMd(item.content, {
      name: derivedName,
      owner: item.owner,
    });

    const id = `${item.owner}-${item.repo}-${derivedName}`.replace(/[^a-zA-Z0-9-]/g, '-');
    const category = classifySkill(parsed.name, parsed.description);

    skills.push({
      id,
      name: parsed.name,
      description: parsed.description,
      license: parsed.license,
      compatibility: parsed.compatibility,
      author: parsed.author,
      tags: parsed.tags,
      owner: item.owner,
      repo: item.repo,
      repoUrl: item.repoUrl || `https://github.com/${item.owner}/${item.repo}`,
      path: item.path,
      rawUrl: `https://raw.githubusercontent.com/${item.owner}/${item.repo}/${item.branch}/${item.path}`,
      stars: item.stars || 0,
      pushedAt: item.pushedAt ? item.pushedAt.split('T')[0] : null,
      category,
      bodyHtml: parsed.bodyHtml.slice(0, 5000),
    });
  }

  // Sort by stars descending, then by date
  skills.sort((a, b) => {
    if (b.stars !== a.stars) return b.stars - a.stars;
    return (b.pushedAt || '').localeCompare(a.pushedAt || '');
  });

  // Phase 4: Write output
  const output = {
    generatedAt: new Date().toISOString(),
    totalCount: skills.length,
    skills,
  };

  const outputPath = path.join(__dirname, '..', 'data', 'skills.json');
  fs.mkdirSync(path.dirname(outputPath), { recursive: true });
  fs.writeFileSync(outputPath, JSON.stringify(output, null, 2));

  console.log(`\n[Done] Wrote ${skills.length} skills to ${outputPath}`);
  console.log(`  Categories: ${[...new Set(skills.map(s => s.category))].join(', ')}`);
}

main().catch(err => {
  console.error('Scraper failed:', err);
  process.exit(1);
});
