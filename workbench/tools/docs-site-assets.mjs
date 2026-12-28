export const docsCss = `:root, [data-theme="light"] {
  --bg-workspace: #f6f7f9;
  --bg-card: #ffffff;
  --bg-elevated: #eef1f5;
  --bg-code: #f3f5f8;
  --ink-primary: #11141a;
  --ink-secondary: #4c5564;
  --ink-tertiary: #757f90;
  --border-subtle: rgba(17, 20, 26, 0.08);
  --border-strong: rgba(17, 20, 26, 0.14);
  --accent: #2563eb;
  --accent-soft: rgba(37, 99, 235, 0.09);
  --accent-ink: #1d4ed8;
  --ok: #15803d;
  --ok-soft: rgba(21, 128, 61, 0.1);
  --warn: #b45309;
  --warn-soft: rgba(180, 83, 9, 0.1);
  --shadow-sm: 0 1px 2px rgba(17, 20, 26, 0.04);
  --shadow-lg: 0 18px 48px rgba(17, 20, 26, 0.14);
  color-scheme: light;
}
[data-theme="dark"] {
  --bg-workspace: #0d0f12;
  --bg-card: #14171c;
  --bg-elevated: #1b1f26;
  --bg-code: #101318;
  --ink-primary: #f2f5f9;
  --ink-secondary: #a2adbe;
  --ink-tertiary: #737e91;
  --border-subtle: rgba(255, 255, 255, 0.08);
  --border-strong: rgba(255, 255, 255, 0.15);
  --accent: #3b82f6;
  --accent-soft: rgba(59, 130, 246, 0.14);
  --accent-ink: #93c5fd;
  --ok: #4ade80;
  --ok-soft: rgba(74, 222, 128, 0.12);
  --warn: #fbbf24;
  --warn-soft: rgba(251, 191, 36, 0.12);
  --shadow-sm: 0 1px 2px rgba(0, 0, 0, 0.25);
  --shadow-lg: 0 24px 64px rgba(0, 0, 0, 0.58);
  color-scheme: dark;
}
* { box-sizing: border-box; }
html, body { margin: 0; padding: 0; background: var(--bg-workspace); color: var(--ink-primary); font-family: -apple-system, BlinkMacSystemFont, "Inter", "Segoe UI", Roboto, sans-serif; font-size: 14px; line-height: 1.6; -webkit-font-smoothing: antialiased; }
a { color: inherit; text-decoration: none; }
code, pre { font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace; }
img { max-width: 100%; height: auto; display: block; }
.skip-link { position: absolute; left: -9999px; top: 8px; padding: 8px 12px; background: var(--bg-card); border: 1px solid var(--border-strong); border-radius: 8px; z-index: 200; }
.skip-link:focus { left: 12px; }

/* Top Header */
.topbar { position: sticky; top: 0; z-index: 50; height: 56px; border-bottom: 1px solid var(--border-subtle); background: color-mix(in srgb, var(--bg-workspace) 88%, transparent); backdrop-filter: blur(12px); }
.topbar-inner { max-width: 1320px; margin: 0 auto; height: 100%; padding: 0 20px; display: flex; align-items: center; gap: 20px; min-width: 0; }
.brand { display: inline-flex; align-items: center; gap: 8px; font-weight: 650; font-size: 15px; letter-spacing: -0.02em; white-space: nowrap; flex: none; }
.brand-mark { width: 22px; height: 22px; border-radius: 6px; background: var(--ink-primary); color: var(--bg-card); display: inline-grid; place-items: center; font-size: 12px; font-weight: 700; }
.topnav { display: flex; align-items: center; gap: 4px; min-width: 0; }
.topnav a { padding: 6px 10px; border-radius: 7px; font-size: 13.5px; color: var(--ink-secondary); font-weight: 500; transition: background 0.12s, color 0.12s; white-space: nowrap; }
.topnav a:hover, .topnav a[aria-current="page"] { color: var(--ink-primary); background: var(--bg-elevated); }
.topbar-actions { margin-left: auto; display: flex; align-items: center; gap: 8px; }
.search-trigger { display: inline-flex; align-items: center; gap: 8px; height: 32px; padding: 0 10px; border-radius: 8px; border: 1px solid var(--border-subtle); background: var(--bg-card); color: var(--ink-secondary); font-size: 12.5px; cursor: pointer; min-width: 180px; justify-content: space-between; }
.search-trigger:hover { border-color: var(--border-strong); color: var(--ink-primary); }
.kbd { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 11px; padding: 1px 5px; border-radius: 5px; border: 1px solid var(--border-subtle); background: var(--bg-elevated); color: var(--ink-tertiary); }
.icon-btn { display: inline-flex; align-items: center; justify-content: center; height: 32px; padding: 0 10px; border-radius: 8px; border: 1px solid var(--border-subtle); background: var(--bg-card); color: var(--ink-secondary); font-size: 12.5px; font-weight: 500; cursor: pointer; gap: 6px; white-space: nowrap; }
.icon-btn:hover { border-color: var(--border-strong); color: var(--ink-primary); }

/* Container & Layout */
.container { max-width: 1200px; margin: 0 auto; padding: 40px 20px 80px; }
.docs-shell { max-width: 1320px; margin: 0 auto; padding: 0 20px; display: grid; grid-template-columns: 248px minmax(0, 1fr); gap: 36px; align-items: start; }
.sidebar { position: sticky; top: 56px; max-height: calc(100dvh - 56px); overflow-y: auto; padding: 24px 12px 48px 0; border-right: 1px solid var(--border-subtle); }
.sidebar-group { margin-bottom: 20px; }
.sidebar-group h3 { margin: 0 0 6px; padding: 0 8px; font-size: 11.5px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.05em; color: var(--ink-tertiary); }
.sidebar-links { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 2px; }
.sidebar-links a { display: flex; align-items: center; justify-content: space-between; gap: 6px; padding: 5px 8px; border-radius: 6px; font-size: 13px; color: var(--ink-secondary); }
.sidebar-links a:hover { background: var(--bg-elevated); color: var(--ink-primary); }
.sidebar-links a[aria-current="page"] { background: var(--accent-soft); color: var(--accent-ink); font-weight: 600; }
.sidebar-sub { font-size: 11.5px; color: var(--ink-tertiary); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.docs-main { min-width: 0; padding: 28px 0 80px; }

/* Landing Hero */
.hero { display: grid; grid-template-columns: minmax(0, 1.05fr) minmax(0, 1.15fr); gap: 40px; align-items: center; padding: 24px 0 48px; }
.eyebrow { display: inline-flex; align-items: center; gap: 8px; padding: 4px 10px; border-radius: 999px; border: 1px solid var(--border-subtle); background: var(--bg-card); font-size: 12px; font-weight: 500; color: var(--ink-secondary); margin-bottom: 16px; }
.eyebrow-dot { width: 6px; height: 6px; border-radius: 50%; background: var(--accent); }
.hero h1 { margin: 0 0 14px; font-size: clamp(34px, 4.2vw, 50px); line-height: 1.06; letter-spacing: -0.035em; font-weight: 680; }
.hero-lead { margin: 0 0 24px; font-size: 16.5px; line-height: 1.6; color: var(--ink-secondary); max-width: 540px; }
.cta-row { display: flex; flex-wrap: wrap; gap: 10px; align-items: center; margin-bottom: 18px; }
.btn { display: inline-flex; align-items: center; justify-content: center; gap: 6px; height: 38px; padding: 0 16px; border-radius: 8px; font-size: 13.5px; font-weight: 550; border: 1px solid var(--border-strong); background: var(--bg-card); color: var(--ink-primary); cursor: pointer; }
.btn:hover { background: var(--bg-elevated); }
.btn-primary { background: var(--ink-primary); color: var(--bg-card); border-color: transparent; }
.btn-primary:hover { opacity: 0.9; background: var(--ink-primary); }
.install-box { display: inline-flex; align-items: center; justify-content: space-between; gap: 10px; padding: 8px 12px; border-radius: 8px; border: 1px solid var(--border-subtle); background: var(--bg-card); font-size: 13px; color: var(--ink-primary); max-width: 100%; }
.install-box code { white-space: nowrap; overflow-x: auto; min-width: 0; }
.copy-btn { padding: 3px 8px; border-radius: 6px; border: 1px solid var(--border-subtle); background: var(--bg-elevated); color: var(--ink-secondary); font-size: 11.5px; cursor: pointer; flex: none; }
.copy-btn:hover { color: var(--ink-primary); border-color: var(--border-strong); }
.metrics { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 12px; margin-top: 22px; padding-top: 20px; border-top: 1px solid var(--border-subtle); }
.metric strong { display: block; font-size: 20px; font-weight: 650; font-variant-numeric: tabular-nums; letter-spacing: -0.02em; }
.metric span { font-size: 12px; color: var(--ink-tertiary); }

/* Showcase Frame (stable height/aspect ratio) */
.showcase-card { border-radius: 12px; border: 1px solid var(--border-subtle); background: var(--bg-card); overflow: hidden; box-shadow: var(--shadow-sm); min-width: 0; }
.showcase-bar { display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 10px; padding: 10px 14px; border-bottom: 1px solid var(--border-subtle); }
.showcase-tabs { display: inline-flex; flex-wrap: wrap; gap: 2px; padding: 2px; border-radius: 7px; background: var(--bg-elevated); border: 1px solid var(--border-subtle); max-width: 100%; }
.showcase-tab { border: 0; background: transparent; color: var(--ink-secondary); font-size: 12px; font-weight: 500; padding: 4px 10px; border-radius: 5px; cursor: pointer; }
.showcase-tab[aria-selected="true"] { background: var(--bg-card); color: var(--ink-primary); box-shadow: var(--shadow-sm); }
.showcase-frame { position: relative; aspect-ratio: 16 / 10; background: #0d0f12; overflow: hidden; }
.showcase-frame img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; object-position: top left; }
.showcase-frame img[hidden] { display: none; }

/* Sections & Cards */
.section { padding: 40px 0; border-top: 1px solid var(--border-subtle); }
.section-head { display: flex; align-items: flex-end; justify-content: space-between; gap: 16px; margin-bottom: 22px; flex-wrap: wrap; }
.section-head h2 { margin: 0 0 6px; font-size: 24px; letter-spacing: -0.025em; font-weight: 650; }
.section-head p { margin: 0; color: var(--ink-secondary); font-size: 14.5px; }
.hero > *, .grid-3 > *, .grid-2 > *, .comp-grid > *, .guidance-grid > * { min-width: 0; }
.grid-3 { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 16px; }
.grid-2 { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px; }
.card { border-radius: 10px; border: 1px solid var(--border-subtle); background: var(--bg-card); padding: 18px 20px; display: flex; flex-direction: column; gap: 8px; min-width: 0; }
.card h3 { margin: 0; font-size: 15.5px; font-weight: 620; letter-spacing: -0.015em; }
.card p { margin: 0; color: var(--ink-secondary); font-size: 13.5px; }
.card-link { transition: border-color 0.12s, background 0.12s; }
.card-link:hover { border-color: var(--border-strong); background: color-mix(in srgb, var(--bg-card) 94%, var(--ink-primary)); }
.shot-card { padding: 0; overflow: hidden; }
.shot-card .shot-wrap { aspect-ratio: 16 / 10; background: var(--bg-elevated); border-bottom: 1px solid var(--border-subtle); overflow: hidden; }
.shot-card .shot-wrap img { width: 100%; height: 100%; object-fit: cover; object-position: top left; }
.shot-card .shot-body { padding: 14px 16px; display: flex; flex-direction: column; gap: 4px; }
.pill-row { display: flex; flex-wrap: wrap; gap: 6px; }
.pill { display: inline-flex; align-items: center; padding: 2px 8px; border-radius: 6px; border: 1px solid var(--border-subtle); background: var(--bg-elevated); font-size: 11.5px; color: var(--ink-secondary); font-family: ui-monospace, SFMono-Regular, Menlo, monospace; }
.pill-accent { background: var(--accent-soft); color: var(--accent-ink); border-color: transparent; }
.pill-ok { background: var(--ok-soft); color: var(--ok); border-color: transparent; }
.pill-warn { background: var(--warn-soft); color: var(--warn); border-color: transparent; }

/* Prose & API Tables */
.breadcrumbs { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; font-size: 12.5px; color: var(--ink-tertiary); margin-bottom: 14px; }
.breadcrumbs a:hover { color: var(--ink-primary); }
.page-title { margin: 0 0 8px; font-size: clamp(26px, 3vw, 34px); letter-spacing: -0.03em; font-weight: 670; }
.page-subtitle { margin: 0 0 20px; font-size: 15px; color: var(--ink-secondary); max-width: 720px; }
.meta-strip { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 24px; }
.code-block { position: relative; border-radius: 10px; border: 1px solid var(--border-subtle); background: var(--bg-code); overflow: hidden; margin: 12px 0 20px; max-width: 100%; }
.code-block-head { display: flex; align-items: center; justify-content: space-between; padding: 8px 12px; border-bottom: 1px solid var(--border-subtle); font-size: 12px; color: var(--ink-tertiary); }
.code-block pre { margin: 0; padding: 14px 16px; overflow-x: auto; font-size: 12.5px; line-height: 1.55; color: var(--ink-primary); }
.table-wrap { width: 100%; overflow-x: auto; border: 1px solid var(--border-subtle); border-radius: 10px; background: var(--bg-card); margin: 12px 0 24px; }
table.api { width: 100%; border-collapse: collapse; text-align: left; font-size: 13px; }
table.api th { padding: 10px 14px; font-size: 12px; font-weight: 600; color: var(--ink-tertiary); border-bottom: 1px solid var(--border-subtle); background: var(--bg-elevated); white-space: nowrap; }
table.api td { padding: 10px 14px; border-bottom: 1px solid var(--border-subtle); vertical-align: top; }
table.api tr:last-child td { border-bottom: 0; }
table.api td:first-child { white-space: nowrap; }
table.api code { font-size: 12px; background: var(--bg-code); padding: 1px 5px; border-radius: 4px; word-break: break-word; }
.guidance-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px; margin: 16px 0 28px; }
.comp-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px; }
.comp-card { padding: 14px 16px; border-radius: 10px; border: 1px solid var(--border-subtle); background: var(--bg-card); display: flex; flex-direction: column; gap: 6px; min-height: 108px; }
.comp-card:hover { border-color: var(--border-strong); }
.comp-card-top { display: flex; align-items: baseline; justify-content: space-between; gap: 8px; }
.comp-card-name { font-weight: 620; font-size: 14px; color: var(--ink-primary); }
.comp-card-zh { font-size: 12px; color: var(--ink-tertiary); }
.comp-card-desc { margin: 0; font-size: 12.5px; color: var(--ink-secondary); display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
.h2-section { margin: 32px 0 12px; font-size: 19px; font-weight: 640; letter-spacing: -0.02em; }
.h3-section { margin: 22px 0 8px; font-size: 15px; font-weight: 620; }
details.fold { border: 1px solid var(--border-subtle); border-radius: 10px; background: var(--bg-card); margin: 14px 0 24px; }
details.fold summary { padding: 11px 14px; cursor: pointer; font-size: 13px; font-weight: 550; color: var(--ink-secondary); }
details.fold[open] summary { border-bottom: 1px solid var(--border-subtle); }

/* Fixed-size Command Search Modal (zero resize jitter) */
.modal-backdrop { position: fixed; inset: 0; z-index: 120; background: rgba(0, 0, 0, 0.52); display: grid; place-items: center; padding: 16px; }
.modal-backdrop[hidden] { display: none; }
.search-modal { width: min(620px, 100%); height: min(500px, 78dvh); border-radius: 12px; border: 1px solid var(--border-strong); background: var(--bg-card); box-shadow: var(--shadow-lg); display: grid; grid-template-rows: auto minmax(0, 1fr) auto; overflow: hidden; }
.search-head { display: flex; align-items: center; gap: 10px; padding: 12px 14px; border-bottom: 1px solid var(--border-subtle); }
.search-head input { flex: 1; border: 0; outline: 0; background: transparent; color: var(--ink-primary); font-size: 14.5px; }
.search-results { overflow-y: auto; padding: 8px; display: flex; flex-direction: column; gap: 2px; }
.search-item { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 9px 10px; border-radius: 8px; color: var(--ink-primary); }
.search-item:hover, .search-item[data-active="true"] { background: var(--bg-elevated); }
.search-item-meta { font-size: 12px; color: var(--ink-tertiary); white-space: nowrap; }
.search-item-desc { display: block; font-size: 12px; color: var(--ink-secondary); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; max-width: 400px; }
.search-empty { padding: 48px 16px; text-align: center; color: var(--ink-tertiary); font-size: 13.5px; }
.search-foot { padding: 8px 14px; border-top: 1px solid var(--border-subtle); display: flex; justify-content: space-between; font-size: 11.5px; color: var(--ink-tertiary); background: var(--bg-elevated); }

/* Footer */
.footer { border-top: 1px solid var(--border-subtle); padding: 28px 20px; color: var(--ink-tertiary); font-size: 12.5px; }
.footer-inner { max-width: 1200px; margin: 0 auto; display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 12px; }
.footer-links { display: flex; flex-wrap: wrap; gap: 16px; }
.footer-links a:hover { color: var(--ink-primary); }

@media (max-width: 960px) {
  .hero { grid-template-columns: 1fr; }
  .docs-shell { grid-template-columns: 1fr; gap: 0; }
  .sidebar { position: static; max-height: none; border-right: 0; border-bottom: 1px solid var(--border-subtle); padding: 16px 0; }
  .grid-3, .comp-grid, .guidance-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}
@media (max-width: 640px) {
  .topbar-inner { gap: 8px; padding: 0 12px; }
  .topnav { overflow-x: auto; scrollbar-width: none; }
  .topnav::-webkit-scrollbar { display: none; }
  .topbar-actions { gap: 6px; flex: none; }
  .topbar-actions a.icon-btn { display: none; }
  .search-trigger { min-width: 0; padding: 0 8px; }
  .search-trigger .search-label { display: none; }
  .grid-3, .grid-2, .comp-grid, .guidance-grid { grid-template-columns: 1fr; }
  .metrics { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .install-box { display: flex; width: 100%; }
}
`

export const docsJs = `(function () {
  const root = document.documentElement;
  const basePath = root.dataset.basePath || '';

  // Theme toggle
  const toggleBtn = document.getElementById('theme-toggle');
  function syncThemeLabel() {
    if (!toggleBtn) return;
    const isDark = root.getAttribute('data-theme') === 'dark';
    toggleBtn.textContent = isDark ? 'Light' : 'Dark';
    toggleBtn.setAttribute('aria-label', isDark ? 'Switch to light theme' : 'Switch to dark theme');
  }
  syncThemeLabel();
  if (toggleBtn) {
    toggleBtn.addEventListener('click', () => {
      const next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      root.setAttribute('data-theme', next);
      try { localStorage.setItem('steady-docs-theme', next); } catch {}
      syncThemeLabel();
    });
  }

  // Copy buttons
  document.addEventListener('click', async (event) => {
    const btn = event.target.closest('[data-copy]');
    if (!btn) return;
    const text = btn.getAttribute('data-copy') || '';
    try {
      await navigator.clipboard.writeText(text);
      const prev = btn.textContent;
      btn.textContent = 'Copied';
      setTimeout(() => { btn.textContent = prev; }, 1400);
    } catch {}
  });

  // Showcase tabs
  document.querySelectorAll('[data-showcase]').forEach((card) => {
    const tabs = [...card.querySelectorAll('[role="tab"]')];
    const imgs = [...card.querySelectorAll('img[data-panel]')];
    function select(id) {
      tabs.forEach((tab) => tab.setAttribute('aria-selected', String(tab.dataset.tab === id)));
      imgs.forEach((img) => { img.hidden = img.dataset.panel !== id; });
    }
    tabs.forEach((tab) => tab.addEventListener('click', () => select(tab.dataset.tab)));
  });

  // Command search modal (Cmd+K / Ctrl+K)
  const backdrop = document.getElementById('search-backdrop');
  const input = document.getElementById('search-input');
  const resultsEl = document.getElementById('search-results');
  const trigger = document.getElementById('search-trigger');
  let indexCache = null;
  let activeIdx = 0;
  let rendered = [];

  async function loadIndex() {
    if (indexCache) return indexCache;
    const res = await fetch(basePath + '/search-index.json');
    indexCache = await res.json();
    return indexCache;
  }

  function renderResults(query) {
    if (!indexCache || !resultsEl) return;
    const terms = query.trim().toLowerCase().split(/\\s+/).filter(Boolean);
    rendered = indexCache.filter((item) => {
      if (!terms.length) return true;
      const hay = (item.title + ' ' + item.subtitle + ' ' + item.kind + ' ' + (item.keywords || '')).toLowerCase();
      return terms.every((t) => hay.includes(t));
    }).slice(0, 40);
    activeIdx = 0;
    if (!rendered.length) {
      resultsEl.innerHTML = '<div class="search-empty">No matching components, recipes, or pages.</div>';
      return;
    }
    resultsEl.innerHTML = rendered.map((item, idx) =>
      '<a class="search-item" href="' + basePath + item.url + '" data-idx="' + idx + '"' + (idx === 0 ? ' data-active="true"' : '') + '>' +
      '<span><strong>' + escapeHtml(item.title) + '</strong>' +
      '<span class="search-item-desc">' + escapeHtml(item.subtitle) + '</span></span>' +
      '<span class="search-item-meta">' + escapeHtml(item.kind) + '</span></a>'
    ).join('');
  }

  function escapeHtml(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function setActive(next) {
    if (!rendered.length || !resultsEl) return;
    activeIdx = (next + rendered.length) % rendered.length;
    resultsEl.querySelectorAll('.search-item').forEach((el, idx) => {
      if (idx === activeIdx) {
        el.setAttribute('data-active', 'true');
        el.scrollIntoView({ block: 'nearest' });
      } else {
        el.removeAttribute('data-active');
      }
    });
  }

  async function openSearch() {
    if (!backdrop || !input) return;
    backdrop.hidden = false;
    input.value = '';
    input.focus();
    await loadIndex();
    renderResults('');
  }

  function closeSearch() {
    if (!backdrop) return;
    backdrop.hidden = true;
    if (trigger) trigger.focus();
  }

  if (trigger) trigger.addEventListener('click', openSearch);
  if (backdrop) {
    backdrop.addEventListener('click', (e) => { if (e.target === backdrop) closeSearch(); });
  }
  if (input) {
    input.addEventListener('input', () => renderResults(input.value));
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') { e.preventDefault(); closeSearch(); }
      else if (e.key === 'ArrowDown') { e.preventDefault(); setActive(activeIdx + 1); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); setActive(activeIdx - 1); }
      else if (e.key === 'Enter' && rendered[activeIdx]) {
        e.preventDefault();
        location.href = basePath + rendered[activeIdx].url;
      }
    });
  }
  document.addEventListener('keydown', (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      if (backdrop && !backdrop.hidden) closeSearch(); else openSearch();
    } else if (e.key === 'Escape' && backdrop && !backdrop.hidden) {
      closeSearch();
    }
  });
})();
`
