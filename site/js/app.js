import { TEMPLATES, STATUSES, PLATFORMS, NUMBER_SLOT, createList, createEntry, normalizeList, templateOf, hasNumberSlot, slotMatches } from './templates.js';
import { loadState, saveState, uid } from './storage.js';
import { renderPoster, loadImage, SIZES, THEMES, TILE_SHAPES } from './poster.js';
import { searchGames } from './rawg.js';
import { $, escapeHtml, slugify, downloadBlob, downloadJson, imageFileToDataUrl, encodeShare, decodeShare } from './util.js';

const state = loadState();
const main = $('#main');

let coverTargetId = null;
let renderTimer = null;
let renderSeq = 0;

const activeList = () => state.lists.find((l) => l.id === state.activeId) || null;
const findEntry = (id) => activeList()?.entries.find((e) => e.id === id) || null;

// ---------- persistence ----------

function persist() {
  if (!saveState(state)) {
    toast('Browser storage is full. Use searched or linked covers instead of uploads, or remove some covers.', 'error');
  }
}

function touch() {
  const list = activeList();
  if (!list) return;
  list.updatedAt = Date.now();
  persist();
  schedulePoster();
}

// ---------- rendering ----------

function renderAll() {
  renderSidebar();
  renderMain();
}

function renderSidebar() {
  const nav = $('#list-nav');
  if (!state.lists.length) {
    nav.innerHTML = '<li class="nav-empty">No lists yet</li>';
    return;
  }
  nav.innerHTML = [...state.lists]
    .sort((a, b) => b.createdAt - a.createdAt)
    .map((l) => {
      const t = templateOf(l);
      const filled = l.entries.filter((e) => e.title.trim()).length;
      const meta = t.slots ? `${filled}/${l.entries.length}` : `${filled} game${filled === 1 ? '' : 's'}`;
      return `<li><button class="nav-item ${l.id === state.activeId ? 'active' : ''}" data-action="open-list" data-id="${l.id}">
        <span class="nav-icon">${t.icon}</span>
        <span class="nav-text"><span class="nav-title">${escapeHtml(l.title || 'Untitled')}</span><span class="nav-meta">${meta} · ${t.name}</span></span>
      </button></li>`;
    })
    .join('');
}

function templateCards() {
  return Object.entries(TEMPLATES)
    .map(
      ([id, t]) => `<button class="template-card" data-action="create-list" data-template="${id}">
        <span class="template-icon">${t.icon}</span><strong>${t.name}</strong><span>${t.description}</span>
      </button>`,
    )
    .join('');
}

function renderMain() {
  const list = activeList();
  if (!list) {
    main.innerHTML = `<section class="welcome">
      <h1>Turn your gaming history into a poster</h1>
      <p class="lead">Pick a list type, add your games and covers, and download a poster to share with your fellow trophy hunters.</p>
      <div class="template-grid">${templateCards()}</div>
      <p class="hint">Already have a PSNP+ gamelist or a backup? <button class="link" data-action="import">Import it</button>.</p>
    </section>`;
    return;
  }
  const t = templateOf(list);
  const p = list.poster;
  main.innerHTML = `<div class="workspace">
    <section class="panel editor">
      <div class="panel-head">
        <span class="tag">${t.icon} ${t.name}</span>
        <div class="button-row">
          <button class="btn ghost small" data-action="duplicate-list">Duplicate</button>
          <button class="btn ghost small danger" data-action="delete-list">Delete</button>
        </div>
      </div>
      <div class="meta-fields">
        <label class="field wide"><span>Title</span><input data-field="title" value="${escapeHtml(list.title)}" maxlength="120" /></label>
        <label class="field"><span>Subtitle</span><input data-field="subtitle" value="${escapeHtml(list.subtitle)}" placeholder="e.g. Started January ${new Date().getFullYear()}" maxlength="160" /></label>
        <label class="field"><span>Your name / PSN ID</span><input data-field="author" value="${escapeHtml(list.author)}" placeholder="Shown on the poster" maxlength="60" /></label>
      </div>
      <div class="entries-head">
        <h2>Games <span class="count" id="entry-count"></span></h2>
        ${
          t.slots
            ? t.numberSlot
              ? `<label class="check" title="Adds one extra game whose title starts with a number"><input type="checkbox" data-toggle="number-slot" ${hasNumberSlot(list) ? 'checked' : ''} /> Add a 0–9 game</label>`
              : ''
            : '<button class="btn small" data-action="add-entry">+ Add game</button>'
        }
      </div>
      <ol class="entries" id="entries"></ol>
      ${t.slots ? '' : '<button class="btn ghost add-bottom" data-action="add-entry">+ Add game</button>'}
    </section>
    <section class="panel preview">
      <div class="poster-options">
        ${selectField('size', 'Size', SIZES, p.size)}
        ${selectField('theme', 'Theme', THEMES, p.theme)}
        ${selectField('tile', 'Tiles', TILE_SHAPES, p.tile)}
        <div class="checks">
          ${checkField('showTitles', 'Titles', p.showTitles)}
          ${checkField('showBadges', 'Status badges', p.showBadges)}
          ${checkField('showStats', 'Stats', p.showStats)}
          ${checkField('dimUnfinished', 'Dim unfinished', p.dimUnfinished)}
        </div>
      </div>
      <div class="canvas-wrap">
        <canvas id="poster" role="img" aria-label="Poster preview"></canvas>
        <div class="canvas-loading" id="canvas-loading">Rendering…</div>
      </div>
      <p class="hint error" id="poster-warning" hidden></p>
      <div class="button-row preview-actions">
        <button class="btn primary" data-action="download">⬇ Download PNG</button>
        <button class="btn ghost" data-action="share">🔗 Copy share link</button>
        <button class="btn ghost" data-action="export-list">Export JSON</button>
      </div>
    </section>
  </div>`;
  renderEntries();
  schedulePoster(0);
}

const selectField = (name, label, options, value) =>
  `<label class="field compact"><span>${label}</span><select data-pfield="${name}">${Object.entries(options)
    .map(([k, o]) => `<option value="${k}" ${k === value ? 'selected' : ''}>${o.label}</option>`)
    .join('')}</select></label>`;

const checkField = (name, label, checked) =>
  `<label class="check"><input type="checkbox" data-pfield="${name}" ${checked ? 'checked' : ''} /> ${label}</label>`;

function renderEntries() {
  const list = activeList();
  const el = $('#entries');
  if (!list || !el) return;
  const t = templateOf(list);
  el.classList.toggle('ranked', !!t.ranked);
  el.innerHTML = list.entries.length
    ? list.entries.map((e, i) => entryRow(e, i, list, t)).join('')
    : '<li class="entries-empty">No games yet. Add your first one!</li>';
  updateCount();
}

function entryRow(e, i, list, t) {
  const label = t.slots ? e.slot : t.ranked ? `#${i + 1}` : String(i + 1);
  const warning = letterWarning(e, t);
  const cover = e.cover ? `<img src="${escapeHtml(e.cover)}" alt="" loading="lazy" />` : '<span>+ Cover</span>';
  const last = list.entries.length - 1;
  return `<li class="entry" data-id="${e.id}" data-status="${e.status}">
    <span class="slot ${t.slots ? 'letter' : ''} ${label.length > 2 ? 'long' : ''}">${escapeHtml(label)}</span>
    <button class="cover-btn" data-action="cover" title="Set cover (or drop an image here)">${cover}</button>
    <div class="entry-fields">
      <input class="title-input" data-efield="title" value="${escapeHtml(e.title)}" placeholder="${!t.slots ? 'Game title' : e.slot === NUMBER_SLOT ? 'A game starting with a number…' : `A game starting with ${e.slot}…`}" maxlength="120" aria-label="Game title" />
      <div class="entry-row">
        <select data-efield="status" aria-label="Status">${Object.entries(STATUSES)
          .map(([k, s]) => `<option value="${k}" ${k === e.status ? 'selected' : ''}>${s.label}</option>`)
          .join('')}</select>
        <select data-efield="platform" aria-label="Platform">${PLATFORMS.map((pl) => `<option ${pl === e.platform ? 'selected' : ''}>${pl}</option>`).join('')}</select>
        <input type="date" data-efield="date" value="${escapeHtml(e.date)}" title="Date earned / finished" aria-label="Date" />
      </div>
      <p class="warn" ${warning ? '' : 'hidden'}>${warning}</p>
    </div>
    <div class="entry-actions">
      ${
        t.slots
          ? `<button class="icon-btn" data-action="clear-entry" title="Clear this letter" aria-label="Clear">⌫</button>`
          : `<button class="icon-btn" data-action="move-up" title="Move up" aria-label="Move up" ${i === 0 ? 'disabled' : ''}>↑</button>
             <button class="icon-btn" data-action="move-down" title="Move down" aria-label="Move down" ${i === last ? 'disabled' : ''}>↓</button>
             <button class="icon-btn danger" data-action="remove-entry" title="Remove" aria-label="Remove">✕</button>`
      }
    </div>
  </li>`;
}

function letterWarning(e, t) {
  if (!t.slots || !e.title.trim() || slotMatches(e.slot, e.title)) return '';
  return e.slot === NUMBER_SLOT ? "Doesn't start with a number" : `Doesn't start with “${e.slot}”`;
}

function updateCount() {
  const list = activeList();
  const el = $('#entry-count');
  if (!list || !el) return;
  const filled = list.entries.filter((e) => e.title.trim()).length;
  el.textContent = templateOf(list).slots ? `${filled}/${list.entries.length}` : String(list.entries.length);
}

// ---------- poster ----------

function schedulePoster(delay = 200) {
  clearTimeout(renderTimer);
  renderTimer = setTimeout(drawPosterNow, delay);
}

async function drawPosterNow() {
  clearTimeout(renderTimer);
  const list = activeList();
  const canvas = $('#poster');
  if (!list || !canvas) return;
  const seq = ++renderSeq;
  $('#canvas-loading')?.classList.add('show');
  try {
    const result = await renderPoster(canvas, list, () => seq !== renderSeq);
    if (result) {
      const warn = $('#poster-warning');
      warn.hidden = !result.missing;
      warn.textContent = result.missing
        ? `${result.missing} cover${result.missing > 1 ? 's' : ''} could not be loaded. Try another image URL or upload the file instead.`
        : '';
    }
  } catch (err) {
    console.error(err);
    toast(`Could not draw the poster: ${err.message}`, 'error');
  } finally {
    if (seq === renderSeq) $('#canvas-loading')?.classList.remove('show');
  }
}

async function downloadPoster() {
  const list = activeList();
  await drawPosterNow();
  const canvas = $('#poster');
  try {
    canvas.toBlob((blob) => {
      if (!blob) return toast('Could not create the image.', 'error');
      downloadBlob(blob, `${slugify(list.title) || 'game-list'}.png`);
      toast('Poster downloaded 🎉');
    }, 'image/png');
  } catch {
    toast('One of the covers blocks downloading. Upload that image instead of linking it.', 'error');
  }
}

async function shareList() {
  const list = activeList();
  const code = await encodeShare(list);
  const url = `${location.origin}${location.pathname}#share=${code}`;
  const note = list.entries.some((e) => e.cover.startsWith('data:')) ? ' Uploaded covers are not included in links.' : '';
  try {
    await navigator.clipboard.writeText(url);
    toast(`Share link copied!${note}`);
  } catch {
    prompt('Copy this link:', url);
  }
}

// ---------- adding lists ----------

function addLists(lists) {
  state.lists.push(...lists);
  state.activeId = lists[0].id;
  persist();
  renderAll();
}

async function importData(data) {
  const raws = Array.isArray(data?.lists) ? data.lists : [data];
  const lists = raws.map(normalizeList);
  if (!lists.length) throw new Error('No lists found');
  addLists(lists);
  toast(`Imported ${lists.length === 1 ? `“${lists[0].title}”` : `${lists.length} lists`}`);
}

async function checkSharedLink() {
  const match = location.hash.match(/^#share=(.+)$/);
  if (!match) return;
  history.replaceState(null, '', location.pathname + location.search);
  try {
    const list = normalizeList(await decodeShare(match[1]));
    if (confirm(`Someone shared the list “${list.title}” with you.\n\nAdd it to your lists?`)) {
      addLists([list]);
      toast('Shared list added');
    }
  } catch (err) {
    console.error(err);
    toast('This share link is invalid or incomplete.', 'error');
  }
}

// ---------- cover dialog ----------

function openCoverDialog(entryId) {
  const entry = findEntry(entryId);
  if (!entry) return;
  coverTargetId = entryId;
  const dlg = $('#cover-dialog');
  const hasKey = !!state.settings.rawgKey;
  const search = $('#cover-search');
  $('#cover-for').textContent = entry.title || (entry.slot ? `letter ${entry.slot}` : 'this game');
  search.q.value = entry.title;
  search.q.disabled = !hasKey;
  search.querySelector('button').disabled = !hasKey;
  $('#cover-search-hint').innerHTML = hasKey
    ? ''
    : 'Add a free RAWG API key in <button class="link" type="button" data-action="settings">Settings</button> to search game covers.';
  $('#cover-results').innerHTML = '';
  $('#cover-url').url.value = entry.cover.startsWith('data:') ? '' : entry.cover;
  $('#cover-url-error').hidden = true;
  $('#cover-remove').hidden = !entry.cover;
  if (!dlg.open) dlg.showModal();
  if (hasKey && entry.title.trim()) runCoverSearch(entry.title.trim());
}

async function runCoverSearch(query) {
  const results = $('#cover-results');
  results.innerHTML = '<p class="hint">Searching…</p>';
  try {
    const games = await searchGames(query, state.settings.rawgKey);
    if (!games.length) {
      results.innerHTML = '<p class="hint">No results. Try a shorter title.</p>';
      return;
    }
    results.innerHTML = games
      .map(
        (g, i) => `<button class="result" type="button" data-i="${i}">
          <img src="${escapeHtml(g.image)}" alt="" loading="lazy" />
          <span>${escapeHtml(g.name)}${g.year ? ` <small>${g.year}</small>` : ''}</span>
        </button>`,
      )
      .join('');
    results.onclick = (ev) => {
      const btn = ev.target.closest('.result');
      if (btn) applyCover(games[btn.dataset.i].image, games[btn.dataset.i].name);
    };
  } catch (err) {
    results.innerHTML = `<p class="hint error">${escapeHtml(err.message)}</p>`;
  }
}

function applyCover(src, title) {
  const entry = findEntry(coverTargetId);
  if (!entry) return;
  entry.cover = src;
  if (title && !entry.title.trim()) entry.title = title;
  touch();
  renderEntries();
  renderSidebar();
  $('#cover-dialog').close();
}

async function coverFromFile(file) {
  if (!file?.type.startsWith('image/')) return toast('That file is not an image.', 'error');
  try {
    applyCover(await imageFileToDataUrl(file));
  } catch {
    toast('Could not read that image.', 'error');
  }
}

$('#cover-search').addEventListener('submit', (e) => {
  e.preventDefault();
  const q = e.target.q.value.trim();
  if (q) runCoverSearch(q);
});

$('#cover-url').addEventListener('submit', async (e) => {
  e.preventDefault();
  const url = e.target.url.value.trim();
  const error = $('#cover-url-error');
  error.hidden = true;
  if (!(await loadImage(url))) {
    error.textContent = 'This image could not be loaded, or its website does not allow using it in posters. Download it and upload it instead.';
    error.hidden = false;
    return;
  }
  applyCover(url);
});

$('#cover-file').addEventListener('change', (e) => {
  coverFromFile(e.target.files[0]);
  e.target.value = '';
});

const drop = $('#cover-drop');
drop.addEventListener('dragover', (e) => {
  e.preventDefault();
  drop.classList.add('drag');
});
drop.addEventListener('dragleave', () => drop.classList.remove('drag'));
drop.addEventListener('drop', (e) => {
  e.preventDefault();
  drop.classList.remove('drag');
  coverFromFile(e.dataTransfer.files[0]);
});

$('#cover-remove').addEventListener('click', () => applyCover(''));

// Drop an image straight onto a cover button in the list.
main.addEventListener('dragover', (e) => {
  const btn = e.target.closest('.cover-btn');
  if (btn && e.dataTransfer.types.includes('Files')) {
    e.preventDefault();
    btn.classList.add('drag');
  }
});
main.addEventListener('dragleave', (e) => e.target.closest?.('.cover-btn')?.classList.remove('drag'));
main.addEventListener('drop', (e) => {
  const btn = e.target.closest('.cover-btn');
  if (!btn) return;
  e.preventDefault();
  btn.classList.remove('drag');
  coverTargetId = btn.closest('.entry').dataset.id;
  coverFromFile(e.dataTransfer.files[0]);
});

// ---------- settings + import ----------

function openSettings() {
  $('#settings-form').rawgKey.value = state.settings.rawgKey || '';
  $('#settings-dialog').showModal();
}

$('#settings-form').addEventListener('submit', (e) => {
  e.preventDefault();
  state.settings.rawgKey = e.target.rawgKey.value.trim();
  persist();
  $('#settings-dialog').close();
  toast('Settings saved');
  if ($('#cover-dialog').open) openCoverDialog(coverTargetId);
});

$('#import-input').addEventListener('change', async (e) => {
  const file = e.target.files[0];
  e.target.value = '';
  if (!file) return;
  try {
    await importData(JSON.parse(await file.text()));
    closeDialogs();
  } catch (err) {
    toast(`Could not import: ${err.message}`, 'error');
  }
});

$('#import-url').addEventListener('submit', async (e) => {
  e.preventDefault();
  const btn = e.target.querySelector('button');
  btn.disabled = true;
  try {
    const res = await fetch(e.target.url.value.trim());
    if (!res.ok) throw new Error(`the server answered ${res.status}`);
    await importData(await res.json());
    e.target.reset();
    closeDialogs();
  } catch (err) {
    toast(`Could not import: ${err.message}`, 'error');
  } finally {
    btn.disabled = false;
  }
});

function closeDialogs() {
  document.querySelectorAll('dialog[open]').forEach((d) => d.close());
}

/** Adds or removes the extra 0–9 slot of an A–Z list. Returns false when the user keeps it. */
function setNumberSlot(list, on) {
  const existing = list.entries.find((e) => e.slot === NUMBER_SLOT);
  if (on && !existing) {
    list.entries.push(createEntry({ slot: NUMBER_SLOT, status: templateOf(list).defaultStatus }));
  } else if (!on && existing) {
    if ((existing.title.trim() || existing.cover) && !confirm(`Remove “${existing.title.trim() || 'the 0–9 game'}” from this list?`)) return false;
    list.entries = list.entries.filter((e) => e !== existing);
  }
  return true;
}

// ---------- events ----------

main.addEventListener('input', (e) => {
  const el = e.target;
  const list = activeList();
  if (!list) return;
  if (el.dataset.field) {
    list[el.dataset.field] = el.value;
    if (el.dataset.field === 'title') renderSidebar();
  } else if (el.dataset.efield) {
    const li = el.closest('.entry');
    const entry = findEntry(li.dataset.id);
    entry[el.dataset.efield] = el.value;
    if (el.dataset.efield === 'status') li.dataset.status = el.value;
    if (el.dataset.efield === 'title') {
      const warn = li.querySelector('.warn');
      warn.textContent = letterWarning(entry, templateOf(list));
      warn.hidden = !warn.textContent;
      updateCount();
      renderSidebar();
    }
  } else if (el.dataset.pfield) {
    list.poster[el.dataset.pfield] = el.type === 'checkbox' ? el.checked : el.value;
  } else if (el.dataset.toggle === 'number-slot') {
    if (!setNumberSlot(list, el.checked)) {
      el.checked = true;
      return;
    }
    renderEntries();
    renderSidebar();
  } else return;
  touch();
});

document.addEventListener('click', async (e) => {
  const btn = e.target.closest('[data-action]');
  if (!btn) return;
  const list = activeList();
  const entryId = btn.closest('.entry')?.dataset.id;
  switch (btn.dataset.action) {
    case 'new-list':
      $('#template-dialog').showModal();
      break;
    case 'create-list': {
      closeDialogs();
      addLists([createList(btn.dataset.template)]);
      $('[data-field="title"]')?.select();
      break;
    }
    case 'open-list':
      state.activeId = btn.dataset.id;
      persist();
      renderAll();
      break;
    case 'duplicate-list': {
      const copy = structuredClone(list);
      Object.assign(copy, { id: uid(), title: `${list.title} (copy)`, createdAt: Date.now(), updatedAt: Date.now() });
      copy.entries.forEach((x) => (x.id = uid()));
      addLists([copy]);
      break;
    }
    case 'delete-list':
      if (confirm(`Delete “${list.title}”? This cannot be undone.`)) {
        state.lists = state.lists.filter((l) => l !== list);
        state.activeId = state.lists[0]?.id ?? null;
        persist();
        renderAll();
      }
      break;
    case 'add-entry': {
      list.entries.push(createEntry({ status: templateOf(list).defaultStatus }));
      touch();
      renderEntries();
      renderSidebar();
      const rows = main.querySelectorAll('.entry .title-input');
      rows[rows.length - 1]?.focus();
      break;
    }
    case 'remove-entry':
      list.entries = list.entries.filter((x) => x.id !== entryId);
      touch();
      renderEntries();
      renderSidebar();
      break;
    case 'clear-entry':
      Object.assign(findEntry(entryId), { title: '', cover: '', date: '', status: templateOf(list).defaultStatus });
      touch();
      renderEntries();
      renderSidebar();
      break;
    case 'move-up':
    case 'move-down': {
      const i = list.entries.findIndex((x) => x.id === entryId);
      const j = btn.dataset.action === 'move-up' ? i - 1 : i + 1;
      if (j < 0 || j >= list.entries.length) break;
      [list.entries[i], list.entries[j]] = [list.entries[j], list.entries[i]];
      touch();
      renderEntries();
      main.querySelector(`.entry[data-id="${entryId}"] [data-action="${btn.dataset.action}"]:not(:disabled)`)?.focus();
      break;
    }
    case 'cover':
      openCoverDialog(entryId);
      break;
    case 'download':
      downloadPoster();
      break;
    case 'share':
      shareList();
      break;
    case 'export-list':
      downloadJson(list, slugify(list.title));
      break;
    case 'export-all':
      downloadJson({ app: 'trophy-lists', version: 1, lists: state.lists }, 'trophy-lists-backup');
      break;
    case 'import':
      closeDialogs();
      $('#import-dialog').showModal();
      break;
    case 'import-file':
      $('#import-input').click();
      break;
    case 'settings':
      openSettings();
      break;
  }
});

// Close any dialog by clicking its backdrop.
document.querySelectorAll('dialog').forEach((d) =>
  d.addEventListener('click', (e) => {
    if (e.target !== d) return;
    const r = d.getBoundingClientRect();
    const outside = e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    if (outside) d.close();
  }),
);

let toastTimer;
function toast(message, kind = 'info') {
  const el = $('#toast');
  el.textContent = message;
  el.className = `toast show ${kind}`;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => (el.className = 'toast'), kind === 'error' ? 6000 : 3000);
}

// ---------- start ----------

$('#template-grid').innerHTML = templateCards();
renderAll();
checkSharedLink();
window.addEventListener('hashchange', checkSharedLink);
