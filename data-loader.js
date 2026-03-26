// Shared data loader for all pages
let _skillsData = null;

async function loadSkills() {
  if (_skillsData) return _skillsData;
  try {
    const res = await fetch('/data/skills.json');
    _skillsData = await res.json();
    return _skillsData;
  } catch (err) {
    console.error('Failed to load skills data:', err);
    return { totalCount: 0, skills: [] };
  }
}

function renderSkillCard(skill) {
  const desc = skill.description || '';
  const date = skill.pushedAt || '';
  const stars = skill.stars >= 1000 ? (skill.stars / 1000).toFixed(1) + 'k' : skill.stars;
  const from = `${skill.owner}/${skill.repo}`;

  return `
    <div class="skill-card" data-id="${skill.id}" onclick="window.location.href='skill-detail.html?id=${skill.id}'">
      <div class="card-header">
        <div class="terminal-dots small"><span class="dot red"></span><span class="dot yellow"></span><span class="dot green"></span></div>
        <span class="card-name">${escapeHtml(skill.name)}</span>
        <span class="card-stars">⭐ ${stars}</span>
      </div>
      <div class="card-from">
        <span class="from-badge">🔴</span>
        <span>from "${escapeHtml(from)}"</span>
      </div>
      <p class="card-desc">${escapeHtml(desc)}</p>
      <div class="card-footer">
        <span class="card-date">${date}</span>
        <span class="card-fav" onclick="event.stopPropagation(); toggleFav(this)">♡</span>
      </div>
    </div>
  `;
}

function toggleFav(el) {
  if (el.textContent === '♡') {
    el.textContent = '♥';
    el.style.color = '#ef4444';
  } else {
    el.textContent = '♡';
    el.style.color = '';
  }
}

function renderCategoryCard(category, count) {
  const icons = {
    'Tools': '🛠', 'Business': '💼', 'Development': '💻',
    'Data & AI': '🤖', 'Testing & Security': '🔒', 'DevOps': '🎨',
    'Documentation': '📖', 'Content & Media': '✏️', 'Research': '🔬',
    'Lifestyle': '🌿', 'Databases': '🗄', 'Blockchain': '⛓',
  };
  const icon = icons[category] || '📦';

  return `
    <a href="search.html?category=${encodeURIComponent(category)}" class="category-card" style="text-decoration:none;color:inherit;">
      <span class="cat-icon">${icon}</span>
      <span class="cat-tag">module</span>
      <div class="cat-info">
        <span class="cat-label">type:</span> "${escapeHtml(category)}"
        <br><span class="cat-label">exports:</span> ${count} // skills
        <br><span class="cat-label">$</span> cd ${category.toLowerCase().replace(/[^a-z]/g, '-')} && ls
      </div>
    </a>
  `;
}

function escapeHtml(str) {
  if (!str) return '';
  return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function groupByCategory(skills) {
  const groups = {};
  for (const s of skills) {
    if (!groups[s.category]) groups[s.category] = [];
    groups[s.category].push(s);
  }
  return groups;
}
