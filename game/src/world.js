// world.js — Arus Rimba: terrain, sea, sky, vegetation and the five landmarks.
'use strict';

const MAT = (color, opts) => new THREE.MeshLambertMaterial(Object.assign({ color }, opts || {}));
AR.mat = MAT;

function box(w, h, d, color, x, y, z, ry) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), MAT(color));
  m.position.set(x || 0, y || 0, z || 0);
  if (ry) m.rotation.y = ry;
  return m;
}
AR.box = box;
function cyl(rt, rb, h, color, x, y, z, seg) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg || 10), MAT(color));
  m.position.set(x || 0, y || 0, z || 0);
  return m;
}
AR.cyl = cyl;
function cone(r, h, color, x, y, z, seg) {
  const m = new THREE.Mesh(new THREE.ConeGeometry(r, h, seg || 10), MAT(color));
  m.position.set(x || 0, y || 0, z || 0);
  return m;
}
AR.cone = cone;
function ball(r, color, x, y, z, opts) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 10), MAT(color, opts));
  m.position.set(x || 0, y || 0, z || 0);
  return m;
}
AR.ball = ball;

// Canvas sprite with an emoji/letter — used for NPC markers and signs.
AR.makeSprite = function makeSprite(text, scale, bg) {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d');
  if (bg) { g.fillStyle = bg; g.beginPath(); g.arc(64, 64, 56, 0, 7); g.fill();
    g.lineWidth = 7; g.strokeStyle = '#fff'; g.stroke(); }
  g.font = '72px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(text, 64, 68);
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false }));
  sp.scale.set(scale, scale, 1);
  return sp;
};

// ---------- Terrain ----------
AR.buildTerrain = function buildTerrain(scene) {
  const SIZE = 560, SEG = 150;
  const geo = new THREE.PlaneGeometry(SIZE, SIZE, SEG, SEG);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const cSand = new THREE.Color(0xf2d492), cGrass = new THREE.Color(0x58b368),
    cForest = new THREE.Color(0x2e7d4f), cRock = new THREE.Color(0x8a7a68),
    cVolc = new THREE.Color(0x5d4a42), cSea = new THREE.Color(0xc9b083), tmp = new THREE.Color();
  const g = AR.landmark('gunung');
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i);
    const h = AR.terrainHeight(x, z);
    pos.setY(i, h);
    const gd = Math.hypot(x - g.x, z - g.z);
    if (h < 0.4) tmp.copy(cSea);
    else if (h < 1.3) tmp.copy(cSand);
    else if (gd < 78 && h > 9) tmp.copy(cVolc).lerp(cRock, AR.clamp((h - 9) / 26, 0, 0.55));
    else if (h > 15) tmp.copy(cRock);
    else tmp.copy(cGrass).lerp(cForest, AR.clamp((h - 2.5) / 7, 0, 1));
    const jitter = 0.94 + ((Math.sin(x * 12.9898 + z * 78.233) * 43758.5453) % 1) * 0.1;
    colors[i * 3] = tmp.r * jitter; colors[i * 3 + 1] = tmp.g * jitter; colors[i * 3 + 2] = tmp.b * jitter;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  const terrain = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true }));
  scene.add(terrain);
  return terrain;
};

// ---------- Sea ----------
AR.buildSea = function buildSea(scene) {
  const geo = new THREE.PlaneGeometry(900, 900, 56, 56);
  geo.rotateX(-Math.PI / 2);
  const sea = new THREE.Mesh(geo, new THREE.MeshPhongMaterial({
    color: 0x1287a8, transparent: true, opacity: 0.82, shininess: 140, specular: 0xbfefff,
  }));
  sea.position.y = 0;
  scene.add(sea);
  AR.sea = sea;
  AR.animateSea = function animateSea(t) {
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i);
      p.setY(i, Math.sin(x * 0.08 + t * 1.6) * 0.16 + Math.cos(z * 0.07 + t * 1.25) * 0.16);
    }
    p.needsUpdate = true;
  };
  return sea;
};

// ---------- Sky: sun, moon, stars, clouds ----------
AR.buildSky = function buildSky(scene) {
  AR.sunLight = new THREE.DirectionalLight(0xfff2d8, 1.15);
  AR.sunLight.position.set(120, 180, 60);
  scene.add(AR.sunLight);
  AR.ambient = new THREE.AmbientLight(0xbfe3ff, 0.62);
  scene.add(AR.ambient);
  AR.hemi = new THREE.HemisphereLight(0xbfe8ff, 0x3d6b4f, 0.5);
  scene.add(AR.hemi);

  AR.sunBall = ball(13, 0xffdf7e, 0, 0, 0, { emissive: 0xffc93c, emissiveIntensity: 1 });
  AR.moonBall = ball(8, 0xe8eef7, 0, 0, 0, { emissive: 0xaFC4e8, emissiveIntensity: 0.7 });
  scene.add(AR.sunBall, AR.moonBall);

  const starGeo = new THREE.BufferGeometry();
  const sp = new Float32Array(700 * 3);
  for (let i = 0; i < 700; i++) {
    const a = AR.rand() * Math.PI * 2, e = Math.acos(AR.rand() * 0.95);
    sp[i * 3] = Math.cos(a) * Math.sin(e) * 520;
    sp[i * 3 + 1] = Math.cos(e) * 520 + 10;
    sp[i * 3 + 2] = Math.sin(a) * Math.sin(e) * 520;
  }
  starGeo.setAttribute('position', new THREE.BufferAttribute(sp, 3));
  AR.stars = new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xffffff, size: 2.2, sizeAttenuation: false, transparent: true, opacity: 0 }));
  scene.add(AR.stars);

  AR.clouds = new THREE.Group();
  for (let i = 0; i < 26; i++) {
    const cloud = new THREE.Group();
    const n = 3 + Math.floor(AR.rand() * 3);
    for (let j = 0; j < n; j++) {
      const puff = ball(AR.randRange(5, 10), 0xffffff, j * 7 - n * 3.5, AR.randRange(-1, 1.5), AR.randRange(-3, 3),
        { transparent: true, opacity: 0.88 });
      puff.scale.y = 0.45;
      cloud.add(puff);
    }
    cloud.position.set(AR.randRange(-320, 320), AR.randRange(72, 105), AR.randRange(-320, 320));
    AR.clouds.add(cloud);
  }
  scene.add(AR.clouds);
};

// Day-night: t in [0,1), 0.3 = morning. Returns a label for the HUD clock.
AR.updateSky = function updateSky(scene, t, focus) {
  const ang = (t - 0.25) * Math.PI * 2; // sunrise at t=0.25
  const sunH = Math.sin(ang);
  const R = 460;
  AR.sunBall.position.set(focus.x + Math.cos(ang) * R, sunH * R * 0.72, focus.z + 130);
  AR.moonBall.position.set(focus.x - Math.cos(ang) * R, -sunH * R * 0.6, focus.z - 110);
  AR.sunLight.position.set(focus.x + Math.cos(ang) * 220, Math.max(18, sunH * 260), focus.z + 90);
  AR.sunLight.target.position.copy(focus);
  AR.sunLight.target.updateMatrixWorld();
  const day = AR.clamp(sunH * 2.4 + 0.25, 0, 1);
  const dusk = AR.clamp(1 - Math.abs(sunH) * 3.2, 0, 1);
  AR.sunLight.intensity = 0.16 + day * 1.05;
  AR.sunLight.color.setHSL(0.1, 0.75 * dusk + 0.12, 0.72);
  AR.ambient.intensity = 0.24 + day * 0.42;
  AR.hemi.intensity = 0.16 + day * 0.4;
  AR.stars.material.opacity = AR.clamp(-sunH * 2.2, 0, 0.95);
  const skyDay = new THREE.Color(0x7ec8e8), skyDusk = new THREE.Color(0xff9e5e), skyNight = new THREE.Color(0x0d2138);
  const sky = skyNight.clone().lerp(skyDay, day).lerp(skyDusk, dusk * 0.55);
  scene.background = sky;
  scene.fog.color.copy(sky);
  AR.dayFactor = day;
  if (t < 0.22 || t > 0.82) return '🌙 Malam';
  if (t < 0.34) return '🌅 Pagi';
  if (t < 0.58) return '☀️ Siang';
  if (t < 0.72) return '🌇 Sore';
  return '🌆 Senja';
};

// ---------- Vegetation & rocks (instanced) ----------
AR.buildVegetation = function buildVegetation(scene) {
  const spots = [];
  let guard = 0;
  while (spots.length < 430 && guard++ < 9000) {
    const x = AR.randRange(-235, 235), z = AR.randRange(-235, 235);
    const h = AR.terrainHeight(x, z);
    if (h < 1.1 || h > 17) continue;
    let nearPlace = false;
    for (const l of AR.LANDMARKS) if (Math.hypot(x - l.x, z - l.z) < 13 && l.id !== 'bakau') nearPlace = true;
    if (nearPlace) continue;
    spots.push({ x, z, h, palm: h < 3.2, s: AR.randRange(0.8, 1.5), r: AR.rand() * 6.28 });
  }
  const dummy = new THREE.Object3D();
  const trunk = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.22, 0.34, 3.4, 6), MAT(0x7a5230), spots.length);
  const canopy = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(2.1, 0), MAT(0xffffff), spots.length);
  const fronds = new THREE.InstancedMesh(new THREE.ConeGeometry(2.0, 1.0, 7), MAT(0x35b06a), spots.length);
  const cTmp = new THREE.Color();
  spots.forEach((s, i) => {
    dummy.position.set(s.x, s.h + 1.6 * s.s, s.z);
    dummy.rotation.set(s.palm ? 0.14 : 0, s.r, s.palm ? 0.1 : 0);
    dummy.scale.setScalar(s.s);
    dummy.updateMatrix(); trunk.setMatrixAt(i, dummy.matrix);
    dummy.position.y = s.h + (s.palm ? 3.6 : 4.4) * s.s;
    dummy.rotation.set(0, s.r, 0);
    dummy.scale.set(s.s, s.s * (s.palm ? 0.55 : 1.15), s.s);
    dummy.updateMatrix(); canopy.setMatrixAt(i, dummy.matrix);
    canopy.setColorAt(i, cTmp.setHSL(0.34 + AR.rand() * 0.06, 0.62, 0.3 + AR.rand() * 0.14));
    dummy.position.y = s.h + 3.9 * s.s;
    dummy.scale.setScalar(s.palm ? s.s : 0.001);
    dummy.updateMatrix(); fronds.setMatrixAt(i, dummy.matrix);
  });
  scene.add(trunk, canopy, fronds);

  // Rocks and flowers for ground detail.
  const rocks = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(0.9, 0), MAT(0x8d99ae), 130);
  const flowers = new THREE.InstancedMesh(new THREE.SphereGeometry(0.3, 7, 6),
    new THREE.MeshLambertMaterial({ color: 0xffffff, emissive: 0x222222 }), 260);
  for (let i = 0; i < 130; i++) {
    let x, z, h, tries = 0;
    do { x = AR.randRange(-230, 230); z = AR.randRange(-230, 230); h = AR.terrainHeight(x, z); } while ((h < -1 || h > 26) && tries++ < 40);
    dummy.position.set(x, Math.max(h, -0.4) + 0.3, z);
    dummy.rotation.set(AR.rand() * 3, AR.rand() * 3, 0);
    dummy.scale.setScalar(AR.randRange(0.5, 2.1));
    dummy.updateMatrix(); rocks.setMatrixAt(i, dummy.matrix);
  }
  for (let i = 0; i < 260; i++) {
    let x, z, h, tries = 0;
    do { x = AR.randRange(-210, 210); z = AR.randRange(-210, 210); h = AR.terrainHeight(x, z); } while ((h < 1.2 || h > 12) && tries++ < 40);
    dummy.position.set(x, h + 0.42, z);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.setScalar(AR.randRange(0.8, 1.6));
    dummy.updateMatrix(); flowers.setMatrixAt(i, dummy.matrix);
    flowers.setColorAt(i, cTmp.setHSL(AR.rand(), 0.85, 0.62));
  }
  scene.add(rocks, flowers);
};

// ---------- Buildings ----------
AR.makeHouse = function makeHouse(wallColor, roofColor, scale) {
  const g = new THREE.Group();
  const s = scale || 1;
  // Stilts (rumah panggung).
  for (const [sx, sz] of [[-2.2, -1.7], [2.2, -1.7], [-2.2, 1.7], [2.2, 1.7], [0, -1.7], [0, 1.7]])
    g.add(cyl(0.16, 0.16, 3.2, 0x6b4a2f, sx, 1.6, sz, 6));
  g.add(box(6, 0.35, 4.8, 0x9c6b43, 0, 3.3, 0));                 // floor deck
  g.add(box(5.2, 2.9, 4, wallColor, 0, 4.9, 0));                 // walls
  const roof = cone(4.6, 2.6, roofColor, 0, 7.6, 0, 4);          // pyramid roof
  roof.rotation.y = Math.PI / 4; roof.scale.set(1.25, 1, 0.95);
  g.add(roof);
  g.add(box(1.1, 2, 0.14, 0x5d3a1a, 0, 4.5, 2.05));             // door
  const winMat = new THREE.MeshLambertMaterial({ color: 0xffd98a, emissive: 0xffb03a, emissiveIntensity: 0.85 });
  for (const wx of [-1.7, 1.7]) {
    const win = new THREE.Mesh(new THREE.BoxGeometry(1.05, 1.05, 0.12), winMat);
    win.position.set(wx, 5.3, 2.03); g.add(win);
  }
  for (let i = 0; i < 4; i++) g.add(box(1.5, 0.22, 0.55, 0x9c6b43, 0, 0.7 + i * 0.72, 3.4 - i * 0.5)); // steps
  const lamp = ball(0.34, 0xffc456, 2.9, 5.6, 2.2, { emissive: 0xff9d2e, emissiveIntensity: 1.4 });
  g.add(lamp);
  g.scale.setScalar(s);
  return g;
};

function placeOnGround(obj, x, z, ry, sink) {
  obj.position.set(x, AR.terrainHeight(x, z) - (sink || 0.25), z);
  if (ry !== undefined) obj.rotation.y = ry;
  return obj;
}
AR.placeOnGround = placeOnGround;

AR.buildVillage = function buildVillage(scene) {
  const d = AR.landmark('desa');
  const walls = [0xf6e3c5, 0xf9c6d3, 0xbfe3dd, 0xfde9a8, 0xd6eaf8, 0xf5CBA7];
  const roofs = [0xc0392b, 0x935116, 0x1a7a6d, 0x7d3c98];
  for (let i = 0; i < 11; i++) {
    const a = (i / 11) * Math.PI * 2 + 0.3;
    const r = 15 + (i % 3) * 9;
    const x = d.x + Math.cos(a) * r, z = d.z + Math.sin(a) * r;
    if (AR.terrainHeight(x, z) < 0.8) continue;
    const house = AR.makeHouse(AR.pick(walls), AR.pick(roofs), AR.randRange(0.9, 1.3));
    scene.add(placeOnGround(house, x, z, -a + Math.PI / 2 + AR.randRange(-0.3, 0.3)));
  }
  // Festival stage + banner poles in the village centre.
  const stage = new THREE.Group();
  stage.add(box(11, 0.7, 8, 0x9c6b43, 0, 0.6, 0));
  for (const px of [-5, 5]) stage.add(cyl(0.18, 0.18, 7.5, 0x6b4a2f, px, 3.8, -3.4, 6));
  const banner = box(10.4, 1.7, 0.16, 0xe84393, 0, 6.6, -3.4);
  stage.add(banner);
  for (let i = 0; i < 9; i++) {
    const flag = cone(0.55, 1.15, [0xff5a4e, 0xffc456, 0x37d67a, 0x4ecdc4, 0xe84393][i % 5], -4.6 + i * 1.15, 5.45, -3.4, 4);
    flag.rotation.x = Math.PI;
    stage.add(flag);
  }
  scene.add(placeOnGround(stage, d.x, d.z - 2, 0.4));
  AR.festivalStage = stage;
};

AR.buildMarket = function buildMarket(scene) {
  const p = AR.landmark('pasar');
  // Shore houses behind the floating market.
  for (let i = 0; i < 6; i++) {
    const x = p.x - 22 + i * 9, z = p.z - 16 + (i % 2) * 6;
    if (AR.terrainHeight(x, z) < 0.8) continue;
    scene.add(placeOnGround(AR.makeHouse(AR.pick([0xf6e3c5, 0xbfe3dd, 0xfde9a8]), AR.pick([0xc0392b, 0x1a7a6d]), 1), x, z, AR.randRange(-0.4, 0.4)));
  }
  // Market boats with striped canopies, crates and umbrellas.
  AR.marketBoats = [];
  const canopyCols = [0xe84393, 0xff8c42, 0x2ec4b6, 0xffc456, 0x7d3c98, 0x2471a3];
  for (let i = 0; i < 13; i++) {
    const a = -0.5 + i * 0.24;
    const r = 34 + (i % 3) * 7;
    const x = p.x + Math.sin(a) * r, z = p.z + Math.cos(a) * r * 0.82;
    const boat = AR.makeBoatHull(canopyCols[i % canopyCols.length], true);
    boat.position.set(x, 0.15, z);
    boat.rotation.y = a + Math.PI / 2 + AR.randRange(-0.25, 0.25);
    boat.userData.bobPhase = AR.rand() * 6.28;
    scene.add(boat);
    AR.marketBoats.push(boat);
  }
  // Wooden dock reaching into the water.
  const dock = new THREE.Group();
  for (let i = 0; i < 12; i++) dock.add(box(3.4, 0.28, 1.7, i % 2 ? 0xa4713f : 0x8f5f33, 0, 0, i * 1.72));
  for (let i = 0; i < 6; i++) for (const sx of [-1.5, 1.5]) dock.add(cyl(0.16, 0.16, 2.6, 0x6b4a2f, sx, -1.1, i * 3.4, 6));
  dock.position.set(p.x + 4, 1.05, p.z + 15);
  dock.rotation.y = 0.22;
  scene.add(dock);
};

AR.buildLighthouse = function buildLighthouse(scene) {
  const l = AR.landmark('mercusuar');
  const g = new THREE.Group();
  const baseY = AR.terrainHeight(l.x, l.z);
  const bands = [0xf4f6f7, 0xe74c3c, 0xf4f6f7, 0xe74c3c, 0xf4f6f7];
  bands.forEach((c, i) => {
    g.add(cyl(2.5 - i * 0.24, 2.75 - i * 0.24, 4.4, c, 0, 2.2 + i * 4.4, 0, 14));
  });
  g.add(cyl(2.15, 2.15, 0.5, 0x2e4053, 0, 22.3, 0, 14));            // gallery
  const lampRoom = cyl(1.35, 1.35, 2.3, 0xffd98a, 0, 23.7, 0, 10);
  lampRoom.material = new THREE.MeshLambertMaterial({ color: 0xffd98a, emissive: 0xffb03a, emissiveIntensity: 1.5 });
  g.add(lampRoom);
  g.add(cone(1.9, 1.9, 0xc0392b, 0, 25.8, 0, 10));
  g.add(box(1.3, 2.4, 0.2, 0x5d3a1a, 0, 1.4, 2.72));
  // Rotating light beam.
  const beamGeo = new THREE.ConeGeometry(4.2, 46, 14, 1, true);
  beamGeo.translate(0, -23, 0); beamGeo.rotateZ(Math.PI / 2 - 0.1);
  AR.lighthouseBeam = new THREE.Mesh(beamGeo, new THREE.MeshBasicMaterial({
    color: 0xffe9a8, transparent: true, opacity: 0.22, depthWrite: false, side: THREE.DoubleSide,
  }));
  AR.lighthouseBeam.position.y = 23.7;
  g.add(AR.lighthouseBeam);
  g.position.set(l.x, baseY - 0.4, l.z);
  scene.add(g);
  AR.lighthouse = g;
  const keeper = AR.makeHouse(0xd6eaf8, 0xc0392b, 0.95);
  scene.add(placeOnGround(keeper, l.x - 11, l.z - 7, 0.8));
};

AR.buildMangroves = function buildMangroves(scene) {
  const b = AR.landmark('bakau');
  for (let i = 0; i < 46; i++) {
    const a = AR.rand() * Math.PI * 2, r = AR.randRange(6, 52);
    const x = b.x + Math.cos(a) * r, z = b.z + Math.sin(a) * r;
    const h = AR.terrainHeight(x, z);
    if (h < -2.6 || h > 2.4) continue;
    const tree = new THREE.Group();
    for (let j = 0; j < 5; j++) {
      const root = cyl(0.09, 0.13, 2.6, 0x5d4037, Math.cos(j * 1.26) * 0.8, 0.7, Math.sin(j * 1.26) * 0.8, 5);
      root.rotation.z = Math.cos(j * 1.26) * 0.5; root.rotation.x = -Math.sin(j * 1.26) * 0.5;
      tree.add(root);
    }
    tree.add(cyl(0.24, 0.36, 3.2, 0x6b4a2f, 0, 2.6, 0, 7));
    const canopy = ball(AR.randRange(1.9, 2.7), AR.pick([0x1e8449, 0x27ae60, 0x148f77]), 0, 5.1, 0);
    canopy.scale.y = 0.78;
    tree.add(canopy);
    tree.add(ball(1.4, 0x2ecc71, 1.3, 4.4, 0.6));
    tree.position.set(x, Math.max(h, -0.7), z);
    tree.scale.setScalar(AR.randRange(0.9, 1.5));
    scene.add(tree);
  }
};

AR.buildVolcano = function buildVolcano(scene) {
  const g = AR.landmark('gunung');
  const topY = AR.terrainHeight(g.x, g.z);
  const lava = new THREE.Mesh(new THREE.CircleGeometry(10.5, 22),
    new THREE.MeshBasicMaterial({ color: 0xff6a1f }));
  lava.rotation.x = -Math.PI / 2;
  lava.position.set(g.x, topY + 2.6, g.z);
  scene.add(lava);
  AR.lava = lava;
  // Smoke puffs.
  AR.smoke = [];
  for (let i = 0; i < 14; i++) {
    const puff = ball(AR.randRange(3, 6.5), 0xd8dde3, g.x, topY + 6 + i * 3.4, g.z,
      { transparent: true, opacity: 0.5 });
    puff.userData.phase = i / 14;
    scene.add(puff);
    AR.smoke.push(puff);
  }
  AR.volcanoTop = new THREE.Vector3(g.x, topY, g.z);
};

// Route buoys marking the sailing lanes between landmarks.
AR.buildBuoys = function buildBuoys(scene) {
  AR.buoys = [];
  const lanes = [['pasar', 'mercusuar'], ['pasar', 'bakau'], ['bakau', 'desa'], ['desa', 'mercusuar'], ['pasar', 'desa']];
  for (const [a, b] of lanes) {
    const A = AR.landmark(a), B = AR.landmark(b);
    const steps = Math.floor(Math.hypot(B.x - A.x, B.z - A.z) / 17);
    for (let i = 1; i < steps; i++) {
      const t = i / steps;
      const x = AR.lerp(A.x, B.x, t), z = AR.lerp(A.z, B.z, t);
      if (AR.terrainHeight(x, z) > -1.2) continue;
      const buoy = new THREE.Group();
      buoy.add(cone(0.75, 1.7, i % 2 ? 0xe74c3c : 0xf4f6f7, 0, 0.8, 0, 9));
      buoy.add(ball(0.34, 0xffc456, 0, 1.95, 0, { emissive: 0xff9d2e, emissiveIntensity: 1.2 }));
      buoy.position.set(x, 0, z);
      buoy.userData.bobPhase = AR.rand() * 6.28;
      scene.add(buoy);
      AR.buoys.push(buoy);
    }
  }
};

// Glowing festival lanterns to collect.
AR.buildLanterns = function buildLanterns(scene) {
  AR.lanterns = AR.LANTERN_SPOTS.map(([x, z], i) => {
    const g = new THREE.Group();
    const groundY = AR.terrainHeight(x, z);
    const baseY = Math.max(groundY, 0);
    g.add(cyl(0.09, 0.12, 3.1, 0x8a6d3b, 0, 1.55, 0, 6));
    const orb = ball(0.62, 0xffc456, 0, 3.45, 0, { emissive: 0xff9d2e, emissiveIntensity: 1.7 });
    orb.scale.y = 1.18;
    g.add(orb);
    g.add(cyl(0.4, 0.4, 0.16, 0xc0392b, 0, 4.22, 0, 9));
    g.add(cyl(0.4, 0.4, 0.16, 0xc0392b, 0, 2.7, 0, 9));
    const glow = AR.makeSprite('✨', 3.4);
    glow.position.y = 3.45;
    g.add(glow);
    g.position.set(x, baseY, z);
    g.userData = { index: i, taken: false, orb, glow, baseY };
    scene.add(g);
    return g;
  });
};

// Landmark signs with emoji icons floating over each place.
AR.buildSigns = function buildSigns(scene) {
  for (const l of AR.LANDMARKS) {
    const y = l.id === 'gunung' ? 52 : Math.max(AR.terrainHeight(l.x, l.z), 0) + 14;
    const sign = AR.makeSprite(l.icon, 5.6, 'rgba(8,44,58,0.82)');
    sign.position.set(l.x, y, l.z);
    scene.add(sign);
  }
};
