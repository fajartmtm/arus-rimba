// hud.js — Arus Rimba: minimap, big map, compass, quest panel, dialogue and toasts.
'use strict';

const $ = (id) => document.getElementById(id);
AR.el = $;

// Pre-render the archipelago from the same height function the world uses,
// so the map always matches the terrain.
AR.renderMapBase = function renderMapBase(size) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(size / 2, size / 2, size * 0.1, size / 2, size / 2, size * 0.72);
  grad.addColorStop(0, '#1593b8'); grad.addColorStop(1, '#0a4a6e');
  g.fillStyle = grad; g.fillRect(0, 0, size, size);
  const step = 4, range = 255;
  for (let py = 0; py < size; py += step) {
    for (let px = 0; px < size; px += step) {
      const x = (px / size - 0.5) * range * 2;
      const z = (py / size - 0.5) * range * 2;
      const h = AR.terrainHeight(x, z);
      if (h < -0.6) continue;
      g.fillStyle = h < 0.7 ? '#f2d492' : h < 3 ? '#7ec850' : h < 9 ? '#3f9e57' : h < 18 ? '#2e7d4f' : '#7a6a5c';
      g.fillRect(px, py, step + 0.5, step + 0.5);
    }
  }
  return c;
};

AR.mapToPx = function mapToPx(x, z, size) {
  const range = 255;
  return [(x / (range * 2) + 0.5) * size, (z / (range * 2) + 0.5) * size];
};

// Draw one map (minimap or big map) with landmarks, route, target and player.
AR.drawMap = function drawMap(canvas, base, state, big) {
  const g = canvas.getContext('2d');
  const size = canvas.width;
  g.clearRect(0, 0, size, size);
  g.drawImage(base, 0, 0, size, size);
  // Sailing route between landmarks.
  g.strokeStyle = 'rgba(255,255,255,0.75)';
  g.lineWidth = big ? 3 : 2;
  g.setLineDash([7, 6]);
  const route = ['pasar', 'mercusuar', 'desa', 'bakau', 'pasar'];
  g.beginPath();
  route.forEach((id, i) => {
    const l = AR.landmark(id);
    const [px, py] = AR.mapToPx(l.x, l.z, size);
    if (i === 0) g.moveTo(px, py); else g.lineTo(px, py);
  });
  g.stroke();
  g.setLineDash([]);
  // Landmarks.
  g.textAlign = 'center'; g.textBaseline = 'middle';
  for (const l of AR.LANDMARKS) {
    const [px, py] = AR.mapToPx(l.x, l.z, size);
    g.beginPath(); g.arc(px, py, big ? 17 : 11, 0, 7);
    g.fillStyle = 'rgba(8,44,58,0.88)'; g.fill();
    g.lineWidth = 2.5; g.strokeStyle = l.color; g.stroke();
    g.font = (big ? 21 : 14) + 'px sans-serif';
    g.fillText(l.icon, px, py + 1);
    if (big) {
      g.font = 'bold 16px sans-serif';
      g.fillStyle = '#ffffff';
      g.strokeStyle = 'rgba(0,0,0,0.65)'; g.lineWidth = 4;
      g.strokeText(l.name, px, py + 30);
      g.fillText(l.name, px, py + 30);
    }
  }
  // Untaken lanterns.
  g.font = (big ? 15 : 10) + 'px sans-serif';
  for (const l of AR.lanterns) {
    if (l.userData.taken) continue;
    const [px, py] = AR.mapToPx(l.position.x, l.position.z, size);
    g.fillText('🏮', px, py);
  }
  // Quest target star.
  const target = AR.QUESTS[state.quest].target(state);
  const [tx, ty] = AR.mapToPx(target.x, target.z, size);
  const pulse = 1 + Math.sin(performance.now() * 0.006) * 0.18;
  g.font = (big ? 34 : 24) * pulse + 'px sans-serif';
  g.fillText('⭐', tx, ty);
  // Player arrow.
  const [px, py] = AR.mapToPx(state.pos.x, state.pos.z, size);
  g.save();
  g.translate(px, py);
  g.rotate(Math.atan2(Math.sin(state.heading), -Math.cos(state.heading)) + Math.PI);
  g.beginPath();
  g.moveTo(0, big ? -15 : -11); g.lineTo(big ? 10 : 7.5, big ? 11 : 8); g.lineTo(big ? -10 : -7.5, big ? 11 : 8);
  g.closePath();
  g.fillStyle = '#ffffff'; g.fill();
  g.lineWidth = 2.5; g.strokeStyle = '#e84393'; g.stroke();
  g.restore();
};

AR.buildCompass = function buildCompass() {
  const points = ['U', 'TL', 'T', 'TG', 'S', 'BD', 'B', 'BL'];
  let html = '';
  for (let rep = 0; rep < 3; rep++)
    for (const p of points)
      html += `<span style="display:inline-block;width:90px;text-align:center">${p.length === 1 ? '<b>' + p + '</b>' : p}</span>`;
  $('compass-strip').innerHTML = html;
};
AR.updateCompass = function updateCompass(heading) {
  // heading PI = north, PI/2 = east; one full turn is 8 points x 90px.
  const frac = (((Math.PI - heading) / (Math.PI * 2)) % 1 + 1) % 1;
  $('compass-strip').style.transform = `translateX(${170 - 45 - 720 - frac * 720}px)`;
};

let toastTimer = 0;
AR.toast = function toast(text, ms) {
  const el = $('toast');
  el.textContent = text;
  el.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.add('hidden'), ms || 3400);
};

AR.updateQuestPanel = function updateQuestPanel(state) {
  const q = AR.QUESTS[state.quest];
  $('quest-name').textContent = q.name;
  $('quest-desc').textContent = q.desc;
  let progress = '';
  if (q.need) progress = `Kemajuan: ${Math.min(state.questCount, q.need)} / ${q.need}`;
  const target = q.target(state);
  const d = Math.round(AR.dist2D(state.pos.x, state.pos.z, target.x, target.z));
  if (state.quest < AR.QUESTS.length - 1) progress += (progress ? ' · ' : '') + `⭐ ${d} m`;
  $('quest-progress').textContent = progress;
};

// Dialogue runner: shows lines one by one, calls back at the end.
AR.dialogue = { lines: null, index: 0, done: null };
AR.startDialogue = function startDialogue(lines, done) {
  AR.dialogue = { lines, index: 0, done };
  AR.showDialogueLine();
};
AR.showDialogueLine = function showDialogueLine() {
  const d = AR.dialogue;
  if (!d.lines || d.index >= d.lines.length) {
    $('dialogue').classList.add('hidden');
    const done = d.done;
    AR.dialogue = { lines: null, index: 0, done: null };
    if (done) done();
    return;
  }
  $('dialogue-name').textContent = d.lines[d.index][0];
  $('dialogue-text').textContent = d.lines[d.index][1];
  $('dialogue').classList.remove('hidden');
};
AR.advanceDialogue = function advanceDialogue() {
  if (!AR.dialogue.lines) return false;
  AR.dialogue.index++;
  AR.showDialogueLine();
  return true;
};
