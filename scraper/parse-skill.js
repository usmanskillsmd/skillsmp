const matter = require('gray-matter');
const { marked } = require('marked');

function parseSkillMd(rawContent, metadata = {}) {
  try {
    const { data: frontmatter, content: body } = matter(rawContent);

    const name = frontmatter.name || metadata.name || 'Unknown Skill';
    let description = frontmatter.description || body.split('\n').find(l => l.trim().length > 0) || '';
    // Ensure description is a string
    if (typeof description !== 'string') description = String(description);

    // Convert markdown body to HTML
    let bodyHtml = '';
    try {
      bodyHtml = marked(body);
    } catch (e) {
      bodyHtml = `<pre>${body}</pre>`;
    }

    return {
      name,
      description: description.slice(0, 500),
      license: frontmatter.license || null,
      compatibility: frontmatter.compatibility || frontmatter.tools || null,
      author: frontmatter.author || metadata.owner || null,
      tags: frontmatter.tags || frontmatter.keywords || [],
      body: body.slice(0, 2000), // Truncate for storage
      bodyHtml,
      frontmatter,
    };
  } catch (err) {
    console.log(`  [Parse] Failed to parse SKILL.md: ${err.message}`);
    return {
      name: metadata.name || 'Unknown Skill',
      description: rawContent.slice(0, 200),
      license: null,
      compatibility: null,
      author: metadata.owner || null,
      tags: [],
      body: rawContent.slice(0, 2000),
      bodyHtml: `<pre>${rawContent.slice(0, 2000)}</pre>`,
      frontmatter: {},
    };
  }
}

module.exports = { parseSkillMd };
