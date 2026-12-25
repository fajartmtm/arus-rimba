// config.js — Arus Rimba: world data, landmarks, deterministic random, terrain height.
'use strict';
const AR = window.AR = {};

// Deterministic seeded random so the world is identical every run.
function makeRandom(seed) {
  let s = seed >>> 0;
  return function rand() {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}
AR.rand = makeRandom(20261225);
AR.randRange = (a, b) => a + AR.rand() * (b - a);
AR.pick = (arr) => arr[Math.floor(AR.rand() * arr.length)];
AR.clamp = (v, a, b) => Math.max(a, Math.min(b, v));
AR.lerp = (a, b, t) => a + (b - a) * t;
AR.dist2D = (ax, az, bx, bz) => Math.hypot(ax - bx, az - bz);

// The five landmarks of the archipelago. x = east, z = south.
AR.LANDMARKS = [
  { id: 'pasar',    icon: '🏮', name: 'Pasar Terapung',  x: -78,  z: 58,   r: 58, h: 8,  color: '#ffb03a' },
  { id: 'mercusuar',icon: '🗼', name: 'Mercusuar Tua',   x: 112,  z: 96,   r: 40, h: 10, color: '#ff5a4e' },
  { id: 'bakau',    icon: '🌿', name: 'Hutan Bakau',     x: -112, z: -72,  r: 62, h: 4.5,color: '#37d67a' },
  { id: 'desa',     icon: '🏠', name: 'Desa Panggung',   x: 72,   z: -82,  r: 56, h: 9,  color: '#4ecdc4' },
  { id: 'gunung',   icon: '🌋', name: 'Gunung Arus',     x: -18,  z: -158, r: 74, h: 0,  color: '#ff7a45' },
];
AR.landmark = (id) => AR.LANDMARKS.find((l) => l.id === id);
AR.WORLD_R = 235;

// Terrain height: gaussian islands over a seabed, plus the volcano cone.
AR.terrainHeight = function terrainHeight(x, z) {
  let h = -7;
  for (const l of AR.LANDMARKS) {
    if (l.id === 'gunung') continue;
    const d = Math.hypot(x - l.x, z - l.z);
    h += l.h * Math.exp(-(d * d) / (2 * (l.r * 0.52) * (l.r * 0.52))) + 5.5 * Math.exp(-(d * d) / (2 * l.r * l.r));
  }
  // Volcano: broad cone with a crater dip.
  const g = AR.landmark('gunung');
  const gd = Math.hypot(x - g.x, z - g.z);
  h += 46 * Math.max(0, 1 - gd / 92) ** 1.6;
  h -= 9 * Math.exp(-(gd * gd) / (2 * 13 * 13));
  // Gentle rolling noise so shores and hills are not perfect domes.
  h += Math.sin(x * 0.045 + 1.7) * Math.cos(z * 0.05 - 0.6) * 1.1;
  h += Math.sin(x * 0.16) * Math.sin(z * 0.14 + 2.1) * 0.35;
  // Fall off to open sea at the world edge.
  const edge = Math.hypot(x, z);
  if (edge > AR.WORLD_R) h -= (edge - AR.WORLD_R) * 0.25;
  return h;
};

// Lantern collectibles scattered along routes and landmarks.
AR.LANTERN_SPOTS = [
  [-78, 86], [-52, 66], [-96, 40], [-30, 92], [18, 108], [78, 112],
  [104, 78], [-58, -8], [-104, -58], [-128, -88], [30, -44], [66, -66],
];

// NPCs who live in the world (quest givers first).
AR.NPCS = [
  { id: 'sari',  name: 'Nenek Sari',      role: 'Penjaga Pasar Terapung', x: -74, z: 72,  color: 0xe84393, hat: 0xffd166 },
  { id: 'bimo',  name: 'Pak Bimo',        role: 'Penjaga Mercusuar',      x: 106, z: 88,  color: 0x2471a3, hat: 0xf4f6f7 },
  { id: 'laras', name: 'Laras',           role: 'Peramu Bakau',           x: -100, z: -64, color: 0x1e8449, hat: 0xf9e79f },
  { id: 'darto', name: 'Kepala Desa Darto', role: 'Desa Panggung',        x: 68,  z: -74, color: 0x935116, hat: 0x2e4053 },
  { id: 'wulan', name: 'Wulan',           role: 'Pedagang Buah',          x: -86, z: 64,  color: 0x8e44ad, hat: 0xf5b7b1 },
  { id: 'joko',  name: 'Joko',            role: 'Nelayan',                x: 80,  z: -92, color: 0x148f77, hat: 0xf0d27a },
];
