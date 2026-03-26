const { GITHUB_GRAPHQL, GITHUB_RAW, GITHUB_TOKEN, HEADERS } = require('./config');

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

// Fetch SKILL.md content via raw.githubusercontent.com
async function fetchRaw(owner, repo, branch, path) {
  const url = `${GITHUB_RAW}/${owner}/${repo}/${branch}/${path}`;
  try {
    const res = await fetch(url);
    if (!res.ok) return null;
    return await res.text();
  } catch (err) {
    return null;
  }
}

// Fetch repo metadata via REST API
async function fetchRepoMeta(owner, repo) {
  const url = `https://api.github.com/repos/${owner}/${repo}`;
  try {
    const res = await fetch(url, { headers: HEADERS });
    if (!res.ok) return null;
    return await res.json();
  } catch (err) {
    return null;
  }
}

// Batch fetch using GraphQL (up to 20 repos at a time)
async function fetchBatchGraphQL(skills) {
  const batchSize = 20;
  const results = [];

  for (let i = 0; i < skills.length; i += batchSize) {
    const batch = skills.slice(i, i + batchSize);
    console.log(`  [GraphQL] Batch ${Math.floor(i / batchSize) + 1}/${Math.ceil(skills.length / batchSize)} (${batch.length} items)...`);

    // Group by repo
    const repoGroups = {};
    for (const skill of batch) {
      const key = `${skill.owner}/${skill.repo}`;
      if (!repoGroups[key]) {
        repoGroups[key] = { owner: skill.owner, repo: skill.repo, skills: [] };
      }
      repoGroups[key].skills.push(skill);
    }

    // Build GraphQL query
    let queryParts = [];
    let aliasMap = {};
    let repoIdx = 0;

    for (const [key, group] of Object.entries(repoGroups)) {
      const repoAlias = `repo${repoIdx}`;
      let skillParts = [];

      group.skills.forEach((skill, sIdx) => {
        const skillAlias = `skill${sIdx}`;
        const expr = `${skill.branch}:${skill.path}`;
        skillParts.push(`${skillAlias}: object(expression: "${expr}") { ... on Blob { text } }`);
        aliasMap[`${repoAlias}.${skillAlias}`] = skill;
      });

      queryParts.push(`
        ${repoAlias}: repository(owner: "${group.owner}", name: "${group.repo}") {
          stargazerCount
          pushedAt
          description
          url
          defaultBranchRef { name }
          ${skillParts.join('\n          ')}
        }
      `);
      repoIdx++;
    }

    const query = `query { ${queryParts.join('\n')} }`;

    try {
      const res = await fetch(GITHUB_GRAPHQL, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${GITHUB_TOKEN}`,
          'Content-Type': 'application/json',
          'User-Agent': 'SkillsMarketplace-Scraper/1.0',
        },
        body: JSON.stringify({ query }),
      });

      if (!res.ok) {
        console.log(`  [GraphQL] HTTP ${res.status}. Falling back to raw fetch for this batch.`);
        // Fall back to raw fetch
        for (const skill of batch) {
          const content = await fetchRaw(skill.owner, skill.repo, skill.branch, skill.path);
          const meta = await fetchRepoMeta(skill.owner, skill.repo);
          results.push({
            ...skill,
            content,
            stars: meta?.stargazers_count || 0,
            pushedAt: meta?.pushed_at || null,
            repoDescription: meta?.description || '',
            repoUrl: meta?.html_url || '',
          });
          await sleep(100);
        }
        continue;
      }

      const data = await res.json();

      if (data.errors) {
        console.log(`  [GraphQL] Errors:`, data.errors.map(e => e.message).join(', '));
      }

      // Extract results from GraphQL response
      repoIdx = 0;
      for (const [key, group] of Object.entries(repoGroups)) {
        const repoAlias = `repo${repoIdx}`;
        const repoData = data.data?.[repoAlias];

        if (!repoData) {
          // Fallback for missing repo
          for (const skill of group.skills) {
            const content = await fetchRaw(skill.owner, skill.repo, skill.branch, skill.path);
            results.push({ ...skill, content, stars: 0, pushedAt: null, repoDescription: '', repoUrl: '' });
          }
          repoIdx++;
          continue;
        }

        group.skills.forEach((skill, sIdx) => {
          const skillAlias = `skill${sIdx}`;
          const content = repoData[skillAlias]?.text || null;

          results.push({
            ...skill,
            content,
            stars: repoData.stargazerCount || 0,
            pushedAt: repoData.pushedAt || null,
            repoDescription: repoData.description || '',
            repoUrl: repoData.url || '',
          });
        });

        repoIdx++;
      }

    } catch (err) {
      console.log(`  [GraphQL] Error: ${err.message}. Falling back to raw fetch.`);
      for (const skill of batch) {
        const content = await fetchRaw(skill.owner, skill.repo, skill.branch, skill.path);
        results.push({ ...skill, content, stars: 0, pushedAt: null, repoDescription: '', repoUrl: '' });
        await sleep(100);
      }
    }

    // Brief pause between batches
    await sleep(500);
  }

  // For any null content, try raw fetch fallback
  for (let i = 0; i < results.length; i++) {
    if (!results[i].content) {
      console.log(`  [Raw] Fallback fetch: ${results[i].owner}/${results[i].repo}/${results[i].path}`);
      results[i].content = await fetchRaw(results[i].owner, results[i].repo, results[i].branch, results[i].path);
      await sleep(100);
    }
  }

  return results;
}

module.exports = { fetchBatchGraphQL, fetchRaw, fetchRepoMeta };
