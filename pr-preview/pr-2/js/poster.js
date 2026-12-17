import { STATUSES, DONE_STATUSES, templateOf } from './templates.js';

export const SIZES = {
  portrait: { label: 'Portrait 4:5 · 1080×1350', w: 1080, h: 1350 },
  square: { label: 'Square · 1080×1080', w: 1080, h: 1080 },
  story: { label: 'Story 9:16 · 1080×1920', w: 1080, h: 1920 },
  landscape: { label: 'Landscape 16:9 · 1920×1080', w: 1920, h: 1080 },
  a4: { label: 'Print A4 · 2480×3508', w: 2480, h: 3508 },
};

export const TILE_SHAPES = {
  portrait: { label: 'Box art (3:4)', ratio: 3 / 4 },
  square: { label: 'Square', ratio: 1 },
  wide: { label: 'Wide (16:9)', ratio: 16 / 9 },
};

export const THEMES = {
  midnight: { label: 'Midnight', bg: ['#090d1c', '#131b3a', '#1c2858'], text: '#f2f5ff', muted: '#9aa6c8', accent: '#5cc8ff', tile: '#1a2246' },
  aurora: { label: 'Aurora', bg: ['#160a2a', '#3b1863', '#0d5866'], text: '#fbf6ff', muted: '#c8b8dc', accent: '#7dffcf', tile: '#291644' },
  sunset: { label: 'Sunset', bg: ['#26103a', '#8e2763', '#e5793f'], text: '#fff7f0', muted: '#ffd6c2', accent: '#ffd36e', tile: '#3a1640' },
  gold: { label: 'Black & Gold', bg: ['#0a0907', '#17130c', '#272013'], text: '#f7ead0', muted: '#b9a882', accent: '#e8b85b', tile: '#2a2214' },
  neon: { label: 'Neon', bg: ['#040406', '#0a0a14', '#120a1c'], text: '#ffffff', muted: '#8f92ad', accent: '#ff4df0', tile: '#161627' },
  paper: { label: 'Paper', bg: ['#f6f1e7', '#efe7d7', '#e6dcc8'], text: '#1f1c17', muted: '#6e675b', accent: '#d9480f', tile: '#d8cdb9', light: true },
};

const SANS = 'Inter, system-ui, -apple-system, "Segoe UI", sans-serif';
const DISPLAY = '"Bebas Neue", Impact, "Arial Narrow", sans-serif';
const APP_NAME = 'Trophy Lists';

// ---------- image + font loading ----------

const imageCache = new Map();

/** Resolves to an image usable on a canvas, or null when it cannot be loaded (or the host blocks CORS). */
export function loadImage(src) {
  if (!src) return Promise.resolve(null);
  if (!imageCache.has(src)) {
    imageCache.set(
      src,
      new Promise((resolve) => {
        const img = new Image();
        if (!src.startsWith('data:')) img.crossOrigin = 'anonymous';
        img.onload = () => resolve(img);
        img.onerror = () => {
          imageCache.delete(src); // allow a retry later
          resolve(null);
        };
        img.src = src;
      }),
    );
  }
  return imageCache.get(src);
}

let fontsReady;
function ensureFonts() {
  fontsReady ??= Promise.race([
    Promise.all(['400 40px "Bebas Neue"', '500 20px Inter', '600 20px Inter', '700 20px Inter', '800 20px Inter'].map((f) => document.fonts.load(f).catch(() => null))),
    new Promise((r) => setTimeout(r, 3000)),
  ]);
  return fontsReady;
}

// ---------- public entry point ----------

/** Draws the poster for `list` onto `canvas` at full resolution. */
export async function renderPoster(canvas, list, isStale = () => false) {
  const p = list.poster;
  const size = SIZES[p.size] || SIZES.portrait;
  const theme = THEMES[p.theme] || THEMES.midnight;
  const shape = TILE_SHAPES[p.tile] || TILE_SHAPES.portrait;
  const t = templateOf(list);
  const items = t.slots ? list.entries : list.entries.filter((e) => e.title.trim() || e.cover);

  await ensureFonts();
  const images = await Promise.all(items.map((e) => loadImage(e.cover)));
  if (isStale()) return;

  const { w: W, h: H } = size;
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  const u = Math.min(W, H) / 1080; // layout unit: 1 at Instagram sizes
  const pad = 64 * u;
  const o = { theme, shape, t, p, u };

  drawBackground(ctx, W, H, theme);
  const headerBottom = drawHeader(ctx, list, items, o, pad, W);
  const footerTop = drawFooter(ctx, list, o, pad, W, H);
  const top = headerBottom + 40 * u;
  drawGrid(ctx, items, images, { x: pad, y: top, w: W - pad * 2, h: footerTop - 32 * u - top }, o);
  return { missing: items.filter((e, i) => e.cover && !images[i]).length };
}

// ---------- layout pieces ----------

function drawBackground(ctx, W, H, theme) {
  const g = ctx.createLinearGradient(0, 0, W * 0.6, H);
  theme.bg.forEach((c, i) => g.addColorStop(i / (theme.bg.length - 1), c));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  const R = Math.max(W, H);
  const glow = ctx.createRadialGradient(W * 0.92, H * 0.04, 0, W * 0.92, H * 0.04, R * 0.65);
  glow.addColorStop(0, rgba(theme.accent, theme.light ? 0.14 : 0.24));
  glow.addColorStop(1, rgba(theme.accent, 0));
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);

  const glow2 = ctx.createRadialGradient(0, H, 0, 0, H, R * 0.55);
  glow2.addColorStop(0, rgba(theme.accent, theme.light ? 0.06 : 0.1));
  glow2.addColorStop(1, rgba(theme.accent, 0));
  ctx.fillStyle = glow2;
  ctx.fillRect(0, 0, W, H);

  // faint dot grid for texture
  const step = Math.min(W, H) / 36;
  const r = step * 0.06;
  ctx.beginPath();
  for (let y = step / 2; y < H; y += step) {
    for (let x = step / 2; x < W; x += step) {
      ctx.moveTo(x + r, y);
      ctx.arc(x, y, r, 0, Math.PI * 2);
    }
  }
  ctx.fillStyle = rgba(theme.text, theme.light ? 0.07 : 0.045);
  ctx.fill();
}

function drawHeader(ctx, list, items, o, pad, W) {
  const { theme, t, u } = o;
  const maxW = W - pad * 2;
  let y = pad;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';

  // kicker
  const kickerSize = 22 * u;
  ctx.font = `700 ${kickerSize}px ${SANS}`;
  setSpacing(ctx, 5 * u);
  ctx.fillStyle = theme.accent;
  ctx.fillText(t.name.toUpperCase(), pad, y + kickerSize * 0.8);
  setSpacing(ctx, 0);
  y += kickerSize + 20 * u;

  // title
  const title = (list.title.trim() || 'Untitled list').toUpperCase();
  // Big lists need the room for their tiles, so their title starts a bit smaller.
  const maxTitle = (items.length > 12 ? 112 : 136) * u;
  const fit = fitText(ctx, title, maxW, 2, maxTitle, 56 * u, (s) => `400 ${s}px ${DISPLAY}`);
  ctx.fillStyle = theme.text;
  for (const line of fit.lines) {
    ctx.fillText(line, pad, y + fit.size * 0.78);
    y += fit.size * 0.9;
  }

  // subtitle
  if (list.subtitle.trim()) {
    const s = 30 * u;
    y += 12 * u;
    ctx.font = `500 ${s}px ${SANS}`;
    ctx.fillStyle = theme.muted;
    for (const line of wrapText(ctx, list.subtitle.trim(), maxW, 2)) {
      ctx.fillText(line, pad, y + s * 0.8);
      y += s * 1.3;
    }
  }

  if (list.poster.showStats) y = drawStats(ctx, items, o, pad, y + 28 * u, maxW);
  return y;
}

function drawStats(ctx, items, o, x0, y, maxW) {
  const { theme, t, u } = o;
  const filled = items.filter((e) => e.title.trim());
  const counts = Object.fromEntries(Object.keys(STATUSES).map((k) => [k, filled.filter((e) => e.status === k).length]));

  if (t.slots) {
    const done = filled.filter((e) => DONE_STATUSES.includes(e.status)).length;
    const pct = items.length ? done / items.length : 0;
    const s = 24 * u;
    ctx.font = `700 ${s}px ${SANS}`;
    ctx.fillStyle = theme.text;
    ctx.fillText(`${done} / ${items.length} completed`, x0, y + s * 0.8);
    ctx.textAlign = 'right';
    ctx.fillStyle = theme.accent;
    ctx.fillText(`${Math.round(pct * 100)}%`, x0 + maxW, y + s * 0.8);
    ctx.textAlign = 'left';
    y += s + 14 * u;

    const bh = 12 * u;
    roundRect(ctx, x0, y, maxW, bh, bh / 2);
    ctx.fillStyle = rgba(theme.text, 0.12);
    ctx.fill();
    if (pct > 0) {
      const g = ctx.createLinearGradient(x0, 0, x0 + maxW, 0);
      g.addColorStop(0, rgba(theme.accent, 0.75));
      g.addColorStop(1, theme.accent);
      roundRect(ctx, x0, y, Math.max(bh, maxW * pct), bh, bh / 2);
      ctx.fillStyle = g;
      ctx.fill();
    }
    y += bh + 22 * u;
  }

  const chips = [];
  if (!t.slots) chips.push({ label: `${filled.length} game${filled.length === 1 ? '' : 's'}` });
  for (const [key, st] of Object.entries(STATUSES)) {
    const n = counts[key];
    if (n) chips.push({ label: `${n} ${n === 1 ? st.one : st.many}`, icon: key, color: theme.light ? st.ink : st.color });
  }

  const ch = 46 * u;
  const fs = 22 * u;
  const icon = 24 * u;
  ctx.font = `600 ${fs}px ${SANS}`;
  let x = x0;
  for (const c of chips) {
    const textW = ctx.measureText(c.label).width;
    const w = textW + 40 * u + (c.icon ? icon + 10 * u : 0);
    if (x + w > x0 + maxW) break;
    roundRect(ctx, x, y, w, ch, ch / 2);
    ctx.fillStyle = rgba(theme.text, theme.light ? 0.08 : 0.1);
    ctx.fill();
    let tx = x + 20 * u;
    if (c.icon) {
      drawIcon(ctx, c.icon, tx + icon / 2, y + ch / 2, icon, c.color);
      tx += icon + 10 * u;
    }
    ctx.fillStyle = theme.text;
    ctx.textBaseline = 'middle';
    ctx.fillText(c.label, tx, y + ch / 2 + u);
    ctx.textBaseline = 'alphabetic';
    x += w + 12 * u;
  }
  return chips.length ? y + ch : y;
}

/** Draws the footer and returns the y where it starts. */
function drawFooter(ctx, list, o, pad, W, H) {
  const { theme, u } = o;
  const s = 22 * u;
  const baseline = H - pad * 0.8;
  const author = list.author.trim();
  ctx.textBaseline = 'alphabetic';
  if (author) {
    ctx.beginPath();
    ctx.arc(pad + 6 * u, baseline - s * 0.36, 6 * u, 0, Math.PI * 2);
    ctx.fillStyle = theme.accent;
    ctx.fill();
    ctx.font = `700 ${s * 1.1}px ${SANS}`;
    ctx.fillStyle = theme.text;
    ctx.fillText(ellipsize(ctx, author, W * 0.45), pad + 22 * u, baseline);
  }
  const date = new Date().toLocaleDateString('en-GB', { month: 'long', year: 'numeric' });
  ctx.font = `500 ${s * 0.9}px ${SANS}`;
  ctx.fillStyle = theme.muted;
  ctx.textAlign = 'right';
  ctx.fillText(`${date}  ·  made with ${APP_NAME}`, W - pad, baseline);
  ctx.textAlign = 'left';
  return baseline - s;
}

function bestGrid(n, aw, ah, ratio, gap) {
  let best = null;
  for (let cols = 1; cols <= n; cols++) {
    const rows = Math.ceil(n / cols);
    const tw = Math.min((aw - gap * (cols - 1)) / cols, ((ah - gap * (rows - 1)) / rows) * ratio);
    if (tw > 0 && (!best || tw > best.tw + 0.01)) best = { cols, rows, tw, th: tw / ratio };
  }
  return best;
}

function drawGrid(ctx, items, images, area, o) {
  const { theme, u } = o;
  if (!items.length || area.h <= 0) {
    ctx.font = `500 ${30 * u}px ${SANS}`;
    ctx.fillStyle = theme.muted;
    ctx.textAlign = 'center';
    ctx.fillText('Add games to see them here', area.x + area.w / 2, area.y + Math.max(area.h, 0) / 2);
    ctx.textAlign = 'left';
    return;
  }
  const gap = items.length > 12 ? 14 * u : 22 * u;
  const g = bestGrid(items.length, area.w, area.h, o.shape.ratio, gap);
  if (!g) return;
  const gridH = g.rows * g.th + (g.rows - 1) * gap;
  const y0 = area.y + Math.max(0, (area.h - gridH) / 2);
  items.forEach((entry, i) => {
    const row = Math.floor(i / g.cols);
    const col = i % g.cols;
    const inRow = row === g.rows - 1 ? items.length - row * g.cols : g.cols;
    const rowW = inRow * g.tw + (inRow - 1) * gap;
    const x = area.x + (area.w - rowW) / 2 + col * (g.tw + gap);
    const y = y0 + row * (g.th + gap);
    drawTile(ctx, x, y, g.tw, g.th, entry, images[i], i, o);
  });
}

function drawTile(ctx, x, y, w, h, e, img, index, o) {
  const { theme, t, p, u } = o;
  const r = Math.min(w, h) * 0.07;
  const title = e.title.trim();
  const isEmpty = !title && !img;
  const finished = !!title && DONE_STATUSES.includes(e.status);

  // drop shadow + base
  ctx.save();
  if (!isEmpty) {
    ctx.shadowColor = theme.light ? 'rgba(60,40,10,0.25)' : 'rgba(0,0,0,0.45)';
    ctx.shadowBlur = 18 * u;
    ctx.shadowOffsetY = 6 * u;
  }
  roundRect(ctx, x, y, w, h, r);
  ctx.fillStyle = isEmpty ? rgba(theme.text, theme.light ? 0.05 : 0.04) : theme.tile;
  ctx.fill();
  ctx.restore();

  ctx.save();
  roundRect(ctx, x, y, w, h, r);
  ctx.clip();
  if (img) {
    drawCover(ctx, img, x, y, w, h);
  } else if (title) {
    drawTitlePlaceholder(ctx, x, y, w, h, e, u);
  } else if (e.slot) {
    ctx.font = `400 ${h * (e.slot.length > 1 ? 0.34 : 0.5)}px ${DISPLAY}`;
    ctx.fillStyle = rgba(theme.text, 0.16);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(e.slot, x + w / 2, y + h * 0.53);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
  }

  if (p.dimUnfinished && !finished && !isEmpty) {
    ctx.fillStyle = theme.light ? 'rgba(246,241,231,0.62)' : 'rgba(5,7,15,0.62)';
    ctx.fillRect(x, y, w, h);
  }

  // On very small tiles a title is unreadable and only hides the cover.
  if (p.showTitles && title && img && w >= 96 * u) drawTitleOverlay(ctx, x, y, w, h, e, u);
  ctx.restore();

  // borders
  ctx.save();
  roundRect(ctx, x, y, w, h, r);
  if (isEmpty) {
    ctx.setLineDash([8 * u, 7 * u]);
    ctx.lineWidth = Math.max(1, 2 * u);
    ctx.strokeStyle = rgba(theme.text, 0.25);
    ctx.stroke();
  } else if (title && e.status === 'platinum' && p.showBadges) {
    ctx.lineWidth = Math.max(2, 3 * u);
    ctx.strokeStyle = STATUSES.platinum.color;
    ctx.shadowColor = STATUSES.platinum.color;
    ctx.shadowBlur = 14 * u;
    ctx.stroke();
  }
  ctx.restore();

  const cornerLabel = t.slots ? e.slot : t.ranked ? String(index + 1) : null;
  let labelSize = 0;
  if (cornerLabel && !isEmpty) labelSize = drawCornerLabel(ctx, cornerLabel, x, y, w, o);
  if (p.showBadges && title) drawStatusBadge(ctx, e, x, y, w, u, labelSize);
}

function drawCover(ctx, img, x, y, w, h) {
  const iw = img.naturalWidth || img.width;
  const ih = img.naturalHeight || img.height;
  const s = Math.max(w / iw, h / ih);
  ctx.drawImage(img, x + (w - iw * s) / 2, y + (h - ih * s) / 2, iw * s, ih * s);
}

function drawTitlePlaceholder(ctx, x, y, w, h, e, u) {
  const hue = hashHue(e.title);
  const g = ctx.createLinearGradient(x, y, x + w, y + h);
  g.addColorStop(0, `hsl(${hue},48%,34%)`);
  g.addColorStop(1, `hsl(${(hue + 45) % 360},55%,16%)`);
  ctx.fillStyle = g;
  ctx.fillRect(x, y, w, h);

  const s = clamp(w * 0.12, 11 * u, 42 * u);
  ctx.font = `800 ${s}px ${SANS}`;
  const lines = wrapText(ctx, e.title.trim(), w * 0.82, 5);
  const lh = s * 1.15;
  let ty = y + h / 2 - ((lines.length - 1) * lh) / 2;
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const line of lines) {
    ctx.fillText(line, x + w / 2, ty);
    ty += lh;
  }
  if (w > 150 * u && e.platform) {
    ctx.font = `600 ${s * 0.55}px ${SANS}`;
    ctx.fillStyle = 'rgba(255,255,255,0.65)';
    ctx.fillText(e.platform, x + w / 2, ty + s * 0.2);
  }
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
}

function drawTitleOverlay(ctx, x, y, w, h, e, u) {
  const s = clamp(w * 0.085, 11 * u, 30 * u);
  ctx.font = `700 ${s}px ${SANS}`;
  const lines = wrapText(ctx, e.title.trim(), w - s * 1.4, 2);
  const showPlatform = w > 170 * u && e.platform;
  const blockH = lines.length * s * 1.2 + (showPlatform ? s * 1.1 : 0) + s * 0.9;
  const g = ctx.createLinearGradient(0, y + h - blockH * 1.9, 0, y + h);
  g.addColorStop(0, 'rgba(0,0,0,0)');
  g.addColorStop(0.55, 'rgba(0,0,0,0.65)');
  g.addColorStop(1, 'rgba(0,0,0,0.9)');
  ctx.fillStyle = g;
  ctx.fillRect(x, y + h - blockH * 1.9, w, blockH * 1.9);

  let ty = y + h - s * 0.75 - (showPlatform ? s * 1.1 : 0) - (lines.length - 1) * s * 1.2;
  ctx.fillStyle = '#fff';
  for (const line of lines) {
    ctx.fillText(line, x + s * 0.7, ty);
    ty += s * 1.2;
  }
  if (showPlatform) {
    ctx.font = `600 ${s * 0.68}px ${SANS}`;
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    ctx.fillText(e.platform, x + s * 0.7, ty - s * 0.1);
  }
}

/** Letter (A–Z) or rank number in the top-left corner. Returns its diameter. */
function drawCornerLabel(ctx, text, x, y, w, o) {
  const { theme, u } = o;
  const d = clamp(w * 0.22, 26 * u, 66 * u);
  const inset = clamp(w * 0.045, 5 * u, 14 * u);
  const cx = x + inset + d / 2;
  const cy = y + inset + d / 2;
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.4)';
  ctx.shadowBlur = 8 * u;
  ctx.beginPath();
  ctx.arc(cx, cy, d / 2, 0, Math.PI * 2);
  ctx.fillStyle = theme.accent;
  ctx.fill();
  ctx.restore();
  ctx.font = `400 ${d * [0.7, 0.7, 0.58, 0.46][Math.min(text.length, 3)]}px ${DISPLAY}`;
  ctx.fillStyle = theme.light ? '#fff' : '#0a0d18';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, cx, cy + d * 0.05);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  return d;
}

function drawStatusBadge(ctx, e, x, y, w, u, labelSize) {
  const st = STATUSES[e.status] || STATUSES.completed;
  const size = clamp(w * 0.17, 20 * u, 44 * u);
  const inset = clamp(w * 0.045, 5 * u, 14 * u);
  ctx.font = `700 ${size * 0.38}px ${SANS}`;
  setSpacing(ctx, size * 0.04);
  const textW = ctx.measureText(st.short).width;
  const pillW = size + textW + size * 0.5;
  // Spell out the status only on big tiles; small ones get just the icon.
  const pill = w >= 220 * u && pillW + labelSize + inset * 3 < w;
  const bw = pill ? pillW : size;
  const bx = x + w - inset - bw;
  const by = y + inset;
  roundRect(ctx, bx, by, bw, size, size / 2);
  ctx.fillStyle = 'rgba(8,10,20,0.78)';
  ctx.fill();
  drawIcon(ctx, e.status, bx + size / 2, by + size / 2, size * 0.6, st.color);
  if (pill) {
    ctx.fillStyle = st.color;
    ctx.textBaseline = 'middle';
    ctx.fillText(st.short, bx + size * 0.92, by + size / 2 + u);
    ctx.textBaseline = 'alphabetic';
  }
  setSpacing(ctx, 0);
}

function drawIcon(ctx, kind, cx, cy, s, color) {
  ctx.save();
  ctx.fillStyle = color;
  ctx.strokeStyle = color;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  if (kind === 'platinum') {
    // trophy cup
    ctx.moveTo(cx - 0.3 * s, cy - 0.4 * s);
    ctx.lineTo(cx + 0.3 * s, cy - 0.4 * s);
    ctx.lineTo(cx + 0.3 * s, cy - 0.14 * s);
    ctx.quadraticCurveTo(cx + 0.3 * s, cy + 0.16 * s, cx, cy + 0.16 * s);
    ctx.quadraticCurveTo(cx - 0.3 * s, cy + 0.16 * s, cx - 0.3 * s, cy - 0.14 * s);
    ctx.closePath();
    ctx.fill();
    ctx.fillRect(cx - 0.06 * s, cy + 0.12 * s, 0.12 * s, 0.18 * s);
    ctx.fillRect(cx - 0.22 * s, cy + 0.28 * s, 0.44 * s, 0.12 * s);
    ctx.lineWidth = 0.09 * s;
    ctx.beginPath();
    ctx.arc(cx - 0.3 * s, cy - 0.2 * s, 0.13 * s, Math.PI * 0.5, Math.PI * 1.5);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx + 0.3 * s, cy - 0.2 * s, 0.13 * s, -Math.PI * 0.5, Math.PI * 0.5);
    ctx.stroke();
  } else if (kind === 'completed') {
    ctx.lineWidth = 0.16 * s;
    ctx.moveTo(cx - 0.3 * s, cy + 0.02 * s);
    ctx.lineTo(cx - 0.08 * s, cy + 0.24 * s);
    ctx.lineTo(cx + 0.32 * s, cy - 0.24 * s);
    ctx.stroke();
  } else if (kind === 'playing') {
    ctx.moveTo(cx - 0.2 * s, cy - 0.32 * s);
    ctx.lineTo(cx + 0.32 * s, cy);
    ctx.lineTo(cx - 0.2 * s, cy + 0.32 * s);
    ctx.closePath();
    ctx.fill();
  } else {
    ctx.lineWidth = 0.1 * s;
    ctx.arc(cx, cy, 0.32 * s, 0, Math.PI * 2);
    ctx.moveTo(cx, cy - 0.18 * s);
    ctx.lineTo(cx, cy);
    ctx.lineTo(cx + 0.13 * s, cy + 0.08 * s);
    ctx.stroke();
  }
  ctx.restore();
}

// ---------- helpers ----------

function roundRect(ctx, x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function breakLines(ctx, text, maxW) {
  const lines = [];
  let cur = '';
  for (const word of String(text).split(/\s+/).filter(Boolean)) {
    const test = cur ? `${cur} ${word}` : word;
    if (cur && ctx.measureText(test).width > maxW) {
      lines.push(cur);
      cur = word;
    } else cur = test;
  }
  if (cur) lines.push(cur);
  return lines;
}

function ellipsize(ctx, text, maxW) {
  if (ctx.measureText(text).width <= maxW) return text;
  while (text.length > 1 && ctx.measureText(text + '…').width > maxW) text = text.slice(0, -1);
  return text.trimEnd() + '…';
}

function wrapText(ctx, text, maxW, maxLines) {
  const lines = breakLines(ctx, text, maxW);
  if (lines.length > maxLines) {
    const kept = lines.slice(0, maxLines);
    kept[maxLines - 1] = lines.slice(maxLines - 1).join(' ');
    return kept.map((l) => ellipsize(ctx, l, maxW));
  }
  return lines.map((l) => ellipsize(ctx, l, maxW));
}

function fitText(ctx, text, maxW, maxLines, maxSize, minSize, font) {
  for (let s = maxSize; s >= minSize; s -= 2) {
    ctx.font = font(s);
    const lines = breakLines(ctx, text, maxW);
    if (lines.length <= maxLines && lines.every((l) => ctx.measureText(l).width <= maxW)) return { size: s, lines };
  }
  ctx.font = font(minSize);
  return { size: minSize, lines: wrapText(ctx, text, maxW, maxLines) };
}

function setSpacing(ctx, px) {
  if ('letterSpacing' in ctx) ctx.letterSpacing = `${px}px`;
}

function rgba(hex, a) {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
}

const clamp = (v, min, max) => Math.min(max, Math.max(min, v));

function hashHue(text) {
  let h = 0;
  for (const c of text) h = (h * 31 + c.codePointAt(0)) >>> 0;
  return h % 360;
}
