// main.js — Arus Rimba: game state, input, movement, camera, combat, weather and the main loop.
'use strict';

const params = new URLSearchParams(location.search);
const SHOT = params.get('shot');

const renderer = new THREE.WebGLRenderer({ canvas: AR.el('gl'), antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
const scene = new THREE.Scene();
scene.fog = new THREE.Fog(0x7ec8e8, 130, 520);
const camera = new THREE.PerspectiveCamera(58, 1, 0.1, 1200);

function resize() {
  renderer.setSize(innerWidth, innerHeight);
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
}
addEventListener('resize', resize);
resize();

// Build the world.
AR.buildSky(scene);
AR.buildTerrain(scene);
AR.buildSea(scene);
AR.buildVegetation(scene);
AR.buildVillage(scene);
AR.buildMarket(scene);
AR.buildLighthouse(scene);
AR.buildMangroves(scene);
AR.buildVolcano(scene);
AR.buildBuoys(scene);
AR.buildLanterns(scene);
AR.buildSigns(scene);
const { person: playerMesh, boat: boatMesh } = AR.buildPlayer(scene);
const npcs = AR.buildNPCs(scene);
const { crocs, pirate } = AR.buildEnemies(scene);
const particles = AR.makeParticles(scene);

// Golden quest marker beam.
const markerBeam = new THREE.Mesh(
  new THREE.CylinderGeometry(1.1, 1.7, 30, 12, 1, true),
  new THREE.MeshBasicMaterial({ color: 0xffc456, transparent: true, opacity: 0.3, depthWrite: false, side: THREE.DoubleSide }));
scene.add(markerBeam);
const markerStar = AR.makeSprite('⭐', 4.2);
scene.add(markerStar);

// Rain.
const rainGeo = new THREE.BufferGeometry();
const rainPos = new Float32Array(900 * 3);
for (let i = 0; i < 900; i++) {
  rainPos[i * 3] = AR.randRange(-60, 60);
  rainPos[i * 3 + 1] = AR.randRange(0, 55);
  rainPos[i * 3 + 2] = AR.randRange(-60, 60);
}
rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
const rain = new THREE.Points(rainGeo, new THREE.PointsMaterial({ color: 0xbfe3ff, size: 0.32, transparent: true, opacity: 0.75 }));
rain.visible = false;
rain.frustumCulled = false;
scene.add(rain);

// ---------- State ----------
const state = {
  started: false,
  pos: new THREE.Vector3(-70, 0, 80),
  velY: 0, grounded: true,
  heading: Math.PI,           // facing the market (north = -z is 0; start facing -z+)
  camYaw: Math.PI, camPitch: 0.34, camDist: 17,
  mode: 'walk',               // 'walk' | 'boat'
  boatPos: new THREE.Vector3(-58, 0, 94),
  boatHeading: -0.5,
  hp: 100, stamina: 100,
  lanterns: 0,
  quest: 0, questCount: 0,
  timeOfDay: 0.32,            // morning
  raining: false, weatherT: 55,
  swingT: 0, hurtT: 0,
  lighthouseOn: false,
  fireworksT: 0,
  playSeconds: 0,
};
state.pos.y = Math.max(AR.terrainHeight(state.pos.x, state.pos.z), 0.6);
boatMesh.position.copy(state.boatPos);

AR.state = state;
const keys = {};
let dragging = false, lastMouse = null;
addEventListener('keydown', (e) => {
  keys[e.code] = true;
  if (!state.started) return;
  if (e.code === 'KeyE') onInteract();
  if (e.code === 'KeyF') onSwing();
  if (e.code === 'KeyM') toggleBigMap();
  if (e.code === 'Escape') AR.el('bigmap').classList.add('hidden');
  if (e.code === 'KeyH') AR.toast('WASD jalan · E interaksi/perahu · F dayung · M peta · Shift lari · Spasi lompat', 4200);
  if (e.code === 'Space') e.preventDefault();
});
addEventListener('keyup', (e) => { keys[e.code] = false; });
renderer.domElement.addEventListener('mousedown', (e) => { dragging = true; lastMouse = [e.clientX, e.clientY]; });
addEventListener('mouseup', () => { dragging = false; });
addEventListener('mousemove', (e) => {
  if (!dragging || !lastMouse) return;
  state.camYaw -= (e.clientX - lastMouse[0]) * 0.0052;
  state.camPitch = AR.clamp(state.camPitch + (e.clientY - lastMouse[1]) * 0.004, 0.06, 1.15);
  lastMouse = [e.clientX, e.clientY];
});
addEventListener('wheel', (e) => {
  state.camDist = AR.clamp(state.camDist + Math.sign(e.deltaY) * 2.2, 8, 34);
});
renderer.domElement.addEventListener('click', () => {
  if (state.started && !AR.dialogue.lines) onSwing();
});
AR.el('dialogue').addEventListener('click', () => AR.advanceDialogue());

const mapBase = AR.renderMapBase(560);
AR.buildCompass();
AR.el('bigmap-legend').textContent =
  AR.LANDMARKS.map((l) => `${l.icon} ${l.name}`).join('   ·   ') + '   ·   ⭐ Tujuan misi   ·   🏮 Lentera';
function toggleBigMap() {
  const el = AR.el('bigmap');
  el.classList.toggle('hidden');
  if (!el.classList.contains('hidden')) AR.drawMap(AR.el('bigmap-canvas'), mapBase, state, true);
}

// ---------- Quests ----------
function setQuest(n) {
  state.quest = n;
  state.questCount = 0;
  AR.updateQuestPanel(state);
  const q = AR.QUESTS[n];
  if (n > 0 && n < AR.QUESTS.length - 1) AR.toast(`Misi baru: ${q.name}`);
  AR.sfx('quest');
}
function questNpc() {
  const id = AR.QUESTS[state.quest].npc;
  return id ? npcs.find((n) => n.def.id === id) : null;
}

function onInteract() {
  if (AR.dialogue.lines) { AR.advanceDialogue(); return; }
  // Lighthouse switch.
  const lh = AR.landmark('mercusuar');
  if (state.quest === 3 && AR.dist2D(state.pos.x, state.pos.z, lh.x, lh.z) < 9) {
    state.lighthouseOn = true;
    AR.sfx('bell');
    particles.burst(lh.x, AR.terrainHeight(lh.x, lh.z) + 24, lh.z, 0xffd98a, 60, 7, 5);
    AR.toast('🗼 Mercusuar menyala! Kapal-kapal aman lagi.');
    setQuest(4);
    return;
  }
  // Talk to a nearby NPC.
  for (const npc of npcs) {
    if (AR.dist2D(state.pos.x, state.pos.z, npc.person.position.x, npc.person.position.z) > 5.2) continue;
    talkTo(npc);
    return;
  }
  // Board / leave the boat.
  if (state.mode === 'walk' && AR.dist2D(state.pos.x, state.pos.z, state.boatPos.x, state.boatPos.z) < 7) {
    state.mode = 'boat';
    AR.sfx('splash');
    AR.toast('⛵ Berlayar! WASD untuk mengemudi, E untuk turun di pantai.');
    return;
  }
  if (state.mode === 'boat') {
    // Step ashore toward the nearest land in facing direction.
    for (let r = 4; r <= 13; r += 1.5) {
      const x = state.pos.x + Math.sin(state.heading) * r;
      const z = state.pos.z + Math.cos(state.heading) * r;
      if (AR.terrainHeight(x, z) > 0.55) {
        state.mode = 'walk';
        state.pos.set(x, AR.terrainHeight(x, z), z);
        AR.sfx('splash');
        return;
      }
    }
    AR.toast('Terlalu jauh dari pantai untuk turun. Dekati daratan dulu.');
  }
}

function talkTo(npc) {
  const id = npc.def.id;
  npc.person.rotation.y = Math.atan2(state.pos.x - npc.person.position.x, state.pos.z - npc.person.position.z);
  if (state.quest === 0 && id === 'sari') {
    AR.startDialogue(AR.DIALOGUE.sari, () => setQuest(1));
  } else if (state.quest === 2 && id === 'bimo') {
    AR.startDialogue(AR.DIALOGUE.bimo, () => setQuest(3));
  } else if (state.quest === 5 && id === 'darto') {
    AR.startDialogue(AR.DIALOGUE.darto, () => {
      setQuest(6);
      state.fireworksT = 26;
      state.timeOfDay = 0.78; // dusk for the festival
      AR.el('win-text').textContent =
        `Kamu menyalakan kembali Festival Arus dalam ${Math.floor(state.playSeconds / 60)} menit ` +
        `${Math.floor(state.playSeconds % 60)} detik dan mengumpulkan ${state.lanterns} lentera. ` +
        `Mercusuar menyala, buaya terusir, dan seluruh kepulauan berpesta!`;
      AR.el('win').classList.remove('hidden');
    });
  } else if (id === 'laras' && state.quest > 4) {
    AR.startDialogue(AR.DIALOGUE.laras);
  } else if (AR.DIALOGUE[id]) {
    AR.startDialogue(AR.DIALOGUE[id]);
  } else if (AR.DIALOGUE[id + 'Idle']) {
    AR.startDialogue(AR.DIALOGUE[id + 'Idle']);
  } else {
    AR.startDialogue([[npc.def.name, `Halo, Penjaga Arus! Aku ${npc.def.name}, ${npc.def.role}.`]]);
  }
}

function onSwing() {
  if (state.swingT > 0 || AR.dialogue.lines) return;
  state.swingT = 0.42;
  AR.sfx('swing');
  const fx = state.pos.x + Math.sin(state.heading) * 3.2;
  const fz = state.pos.z + Math.cos(state.heading) * 3.2;
  for (const croc of crocs) {
    if (croc.userData.hp <= 0) continue;
    if (AR.dist2D(fx, fz, croc.position.x, croc.position.z) < 3.6) {
      croc.userData.hp--;
      AR.sfx('hit');
      particles.burst(croc.position.x, 1, croc.position.z, 0xbfefff, 26, 4.5, 6);
      croc.position.x += Math.sin(state.heading) * 3;
      croc.position.z += Math.cos(state.heading) * 3;
      if (croc.userData.hp <= 0) {
        croc.rotation.z = Math.PI; // belly up, then it swims away
        croc.position.y = -0.5;
        AR.toast('🐊 Buaya terusir!');
        if (state.quest === 4) {
          state.questCount++;
          AR.updateQuestPanel(state);
          if (state.questCount >= 3) {
            AR.startDialogue(AR.DIALOGUE.laras, () => setQuest(5));
          }
        }
      }
    }
  }
  if (AR.dist2D(fx, fz, pirate.position.x, pirate.position.z) < 6 && pirate.userData.hp > 0) {
    pirate.userData.hp--;
    AR.sfx('hit');
    particles.burst(pirate.position.x, 1.6, pirate.position.z, 0xffd166, 30, 5, 7);
    if (pirate.userData.hp <= 0) AR.toast('🏴‍☠️ Bajak sungai kabur! Rute pelayaran aman.');
  }
}

function hurt(amount, fromX, fromZ) {
  if (state.hurtT > 0) return;
  state.hurtT = 0.9;
  state.hp = Math.max(8, state.hp - amount);
  AR.sfx('hurt');
  AR.el('damage-flash').style.opacity = 1;
  setTimeout(() => { AR.el('damage-flash').style.opacity = 0; }, 160);
  const a = Math.atan2(state.pos.x - fromX, state.pos.z - fromZ);
  state.pos.x += Math.sin(a) * 2.4;
  state.pos.z += Math.cos(a) * 2.4;
  AR.toast('Aduh! Jaga jarak dan ayunkan dayung (F).', 2200);
}

// ---------- Movement ----------
function updateMovement(dt, t) {
  const fwd = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0);
  const strafe = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0);
  const moving = fwd !== 0 || strafe !== 0;
  const sprint = (keys.ShiftLeft || keys.ShiftRight) && state.stamina > 2 && moving;
  if (sprint) state.stamina = Math.max(0, state.stamina - dt * 26);
  else state.stamina = Math.min(100, state.stamina + dt * 15);

  let speed = 0;
  if (moving && !AR.dialogue.lines) {
    const moveAng = state.camYaw + Math.atan2(strafe, fwd);
    // Smoothly turn toward the move direction.
    let diff = moveAng - state.heading;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    state.heading += diff * Math.min(1, dt * 10);
    const groundH = AR.terrainHeight(state.pos.x, state.pos.z);
    if (state.mode === 'boat') speed = sprint ? 21 : 14.5;
    else if (groundH < -0.7) speed = 3.4;                    // swimming
    else speed = sprint ? 11.5 : 7;
    const nx = state.pos.x + Math.sin(state.heading) * speed * dt;
    const nz = state.pos.z + Math.cos(state.heading) * speed * dt;
    if (Math.hypot(nx, nz) < AR.WORLD_R + 26) {
      if (state.mode === 'boat') {
        if (AR.terrainHeight(nx, nz) < -0.55) { state.pos.x = nx; state.pos.z = nz; }
        else speed *= 0.25;
      } else if (AR.terrainHeight(nx, nz) < 24) {
        state.pos.x = nx; state.pos.z = nz;
      }
    }
  }

  const groundH = AR.terrainHeight(state.pos.x, state.pos.z);
  if (state.mode === 'boat') {
    state.boatPos.set(state.pos.x, 0, state.pos.z);
    state.boatHeading = state.heading;
    state.pos.y = 1.28 + Math.sin(t * 1.7) * 0.13;
    if (speed > 4 && Math.random() < 0.55)
      particles.burst(state.pos.x - Math.sin(state.heading) * 3.6, 0.35,
        state.pos.z - Math.cos(state.heading) * 3.6, 0xd8f4ff, 3, 1.6, 2.6);
  } else {
    const floorY = Math.max(groundH, -0.55);
    if (keys.Space && state.grounded && groundH > -0.7) { state.velY = 7.6; state.grounded = false; }
    state.velY -= 21 * dt;
    state.pos.y += state.velY * dt;
    if (state.pos.y <= floorY) { state.pos.y = floorY; state.velY = 0; state.grounded = true; }
    if (groundH < -0.7 && moving && Math.random() < 0.3)
      particles.burst(state.pos.x, 0.3, state.pos.z, 0xbfefff, 2, 1.4, 2.4);
  }

  playerMesh.position.copy(state.pos);
  playerMesh.rotation.y = state.heading;
  AR.animatePerson(playerMesh, state.mode === 'boat' ? 0 : speed, t);
  if (state.mode === 'boat') {
    playerMesh.userData.armL.rotation.x = Math.sin(t * 2.2) * 0.5 - 0.4;
    playerMesh.userData.armR.rotation.x = -Math.sin(t * 2.2) * 0.5 - 0.4;
  }
  if (state.swingT > 0) {
    state.swingT -= dt;
    const k = 1 - state.swingT / 0.42;
    playerMesh.userData.armR.rotation.x = -2.4 * Math.sin(k * Math.PI);
    playerMesh.rotation.y = state.heading + Math.sin(k * Math.PI) * 0.55;
  }
  boatMesh.position.set(state.boatPos.x, 0.12 + Math.sin(t * 1.6 + 1) * 0.13, state.boatPos.z);
  boatMesh.rotation.y = state.boatHeading;
  boatMesh.rotation.z = Math.sin(t * 1.3) * 0.035;
  return speed;
}

// ---------- NPCs, enemies, ambient life ----------
function updateActors(dt, t) {
  const qNpc = questNpc();
  for (const npc of npcs) {
    npc.marker.visible = qNpc === npc;
    if (npc.marker.visible) npc.marker.position.y = 3.9 + Math.sin(t * 4) * 0.18;
    const dPlayer = AR.dist2D(state.pos.x, state.pos.z, npc.person.position.x, npc.person.position.z);
    if (dPlayer < 9) {
      npc.person.rotation.y = Math.atan2(state.pos.x - npc.person.position.x, state.pos.z - npc.person.position.z);
      AR.animatePerson(npc.person, 0, t);
    } else {
      npc.wanderT -= dt;
      if (npc.wanderT <= 0) { npc.wanderT = AR.randRange(3, 7); npc.heading = AR.rand() * Math.PI * 2; }
      const nx = npc.person.position.x + Math.sin(npc.heading) * dt * 1.5;
      const nz = npc.person.position.z + Math.cos(npc.heading) * dt * 1.5;
      if (AR.terrainHeight(nx, nz) > 0.7 && AR.dist2D(nx, nz, npc.home.x, npc.home.z) < 13) {
        npc.person.position.x = nx; npc.person.position.z = nz;
        npc.person.rotation.y = npc.heading;
        AR.animatePerson(npc.person, 2.2, t + npc.home.x);
      } else npc.heading += Math.PI * 0.8;
      npc.person.position.y = Math.max(AR.terrainHeight(npc.person.position.x, npc.person.position.z), 0.4);
    }
  }

  for (const croc of crocs) {
    const u = croc.userData;
    if (u.hp <= 0) continue;
    u.biteCd = Math.max(0, u.biteCd - dt);
    const d = AR.dist2D(state.pos.x, state.pos.z, croc.position.x, croc.position.z);
    const playerInWater = AR.terrainHeight(state.pos.x, state.pos.z) < 0.4 || state.mode === 'boat';
    let target = null, speed = 1.6;
    if (d < 30 && playerInWater) { target = state.pos; speed = state.mode === 'boat' ? 6.4 : 5.2; }
    else if (AR.dist2D(croc.position.x, croc.position.z, u.home.x, u.home.z) > 16) target = u.home;
    if (target) {
      const want = Math.atan2(target.x - croc.position.x, target.z - croc.position.z);
      let diff = want - u.heading;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      u.heading += AR.clamp(diff, -dt * 1.7, dt * 1.7);
      const nx = croc.position.x + Math.sin(u.heading) * speed * dt;
      const nz = croc.position.z + Math.cos(u.heading) * speed * dt;
      if (AR.terrainHeight(nx, nz) < 0.5) { croc.position.x = nx; croc.position.z = nz; }
    }
    croc.rotation.y = u.heading;
    croc.position.y = 0.02 + Math.sin(t * 2 + u.home.x) * 0.07;
    u.tail.rotation.y = Math.sin(t * 5.2 + u.home.z) * 0.42;
    if (d < 3.4 && u.biteCd <= 0 && state.mode === 'walk') {
      u.biteCd = 1.6;
      hurt(11, croc.position.x, croc.position.z);
    }
  }

  // Pirate boat patrol / chase.
  const pu = pirate.userData;
  if (pu.hp > 0) {
    pu.ramCd = Math.max(0, pu.ramCd - dt);
    const d = AR.dist2D(state.pos.x, state.pos.z, pirate.position.x, pirate.position.z);
    let want;
    if (d < 55 && state.mode === 'boat') want = Math.atan2(state.pos.x - pirate.position.x, state.pos.z - pirate.position.z);
    else want = Math.atan2(-84 + Math.cos(t * 0.05) * 46 - pirate.position.x, -34 + Math.sin(t * 0.05) * 30 - pirate.position.z);
    let diff = want - pu.heading;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    pu.heading += AR.clamp(diff, -dt * 0.9, dt * 0.9);
    const sp = d < 55 && state.mode === 'boat' ? 11.5 : 7;
    const nx = pirate.position.x + Math.sin(pu.heading) * sp * dt;
    const nz = pirate.position.z + Math.cos(pu.heading) * sp * dt;
    if (AR.terrainHeight(nx, nz) < -0.8) { pirate.position.x = nx; pirate.position.z = nz; }
    else pu.heading += dt * 1.6;
    pirate.rotation.y = pu.heading;
    pirate.position.y = 0.1 + Math.sin(t * 1.5) * 0.12;
    if (d < 6.5 && state.mode === 'boat' && pu.ramCd <= 0) {
      pu.ramCd = 2.2;
      hurt(9, pirate.position.x, pirate.position.z);
      AR.toast('🏴‍☠️ Perahu bajak menabrakmu! Ayunkan dayung (F) untuk melawan.');
    }
  } else {
    pirate.position.x += Math.sin(pu.heading) * dt * 9;
    pirate.position.z += Math.cos(pu.heading) * dt * 9;
    pirate.rotation.y = pu.heading;
  }

  for (const b of AR.marketBoats) {
    b.position.y = 0.12 + Math.sin(t * 1.5 + b.userData.bobPhase) * 0.13;
    b.rotation.z = Math.sin(t * 1.2 + b.userData.bobPhase) * 0.03;
  }
  for (const b of AR.buoys) {
    b.position.y = Math.sin(t * 1.9 + b.userData.bobPhase) * 0.2;
    b.rotation.x = Math.sin(t * 1.6 + b.userData.bobPhase) * 0.14;
  }
  for (const l of AR.lanterns) {
    if (l.userData.taken) continue;
    l.userData.orb.position.y = 3.45 + Math.sin(t * 2.4 + l.userData.index) * 0.14;
    l.userData.glow.material.opacity = 0.55 + (1 - (AR.dayFactor || 1)) * 0.45;
    if (AR.dist2D(state.pos.x, state.pos.z, l.position.x, l.position.z) < 3.4 &&
        Math.abs(state.pos.y - l.userData.baseY) < 5) {
      l.userData.taken = true;
      l.visible = false;
      state.lanterns++;
      AR.sfx('pickup');
      particles.burst(l.position.x, l.userData.baseY + 3.4, l.position.z, 0xffc456, 34, 3.6, 6);
      AR.el('lantern-count').textContent = `🏮 ${state.lanterns} / 12`;
      if (state.quest === 1) {
        state.questCount++;
        if (state.questCount >= 3) {
          AR.toast('🏮 Tiga lentera terkumpul! Kembali ke Nenek Sari.');
          AR.startDialogue(AR.DIALOGUE.sariDone, () => setQuest(2));
        } else AR.toast(`🏮 Lentera terkumpul (${state.questCount}/3)`);
      } else AR.toast(`🏮 Lentera festival ${state.lanterns}/12`);
      AR.updateQuestPanel(state);
    }
  }
  // Volcano smoke + lava pulse.
  const top = AR.volcanoTop;
  for (const puff of AR.smoke) {
    puff.userData.phase += dt * 0.045;
    if (puff.userData.phase > 1) puff.userData.phase -= 1;
    const k = puff.userData.phase;
    puff.position.set(top.x + k * 16, top.y + 7 + k * 42, top.z + k * 6);
    puff.scale.setScalar(0.7 + k * 1.7);
    puff.material.opacity = 0.52 * (1 - k);
  }
  AR.lava.material.color.setHSL(0.055, 1, 0.5 + Math.sin(t * 3.2) * 0.07);
  if (AR.lighthouseBeam) {
    AR.lighthouseBeam.rotation.y = t * 0.55;
    AR.lighthouseBeam.material.opacity = state.lighthouseOn ? 0.34 : 0.1 + (1 - (AR.dayFactor || 1)) * 0.12;
  }
  for (const cloud of AR.clouds.children) {
    cloud.position.x += dt * 1.7;
    if (cloud.position.x > 340) cloud.position.x = -340;
  }
  // Fireworks over the festival stage.
  if (state.fireworksT > 0) {
    state.fireworksT -= dt;
    if (Math.random() < dt * 2.6) {
      const d = AR.landmark('desa');
      const x = d.x + AR.randRange(-26, 26), z = d.z + AR.randRange(-22, 22);
      const y = AR.terrainHeight(d.x, d.z) + AR.randRange(26, 42);
      particles.burst(x, y, z, [0xff5a4e, 0xffc456, 0x37d67a, 0x4ecdc4, 0xe84393][Math.floor(Math.random() * 5)], 70, 9, 3);
      AR.sfx('firework');
    }
  }
}

// ---------- Prompt / HUD ----------
function updatePrompt() {
  const el = AR.el('prompt');
  let text = '';
  if (!AR.dialogue.lines) {
    const lh = AR.landmark('mercusuar');
    if (state.quest === 3 && AR.dist2D(state.pos.x, state.pos.z, lh.x, lh.z) < 9)
      text = 'Tekan <b>E</b> — nyalakan Mercusuar 🗼';
    else {
      const npc = npcs.find((n) => AR.dist2D(state.pos.x, state.pos.z, n.person.position.x, n.person.position.z) < 5.2);
      if (npc) text = `Tekan <b>E</b> — bicara dengan ${npc.def.name}`;
      else if (state.mode === 'walk' && AR.dist2D(state.pos.x, state.pos.z, state.boatPos.x, state.boatPos.z) < 7)
        text = 'Tekan <b>E</b> — naik perahu ⛵';
      else if (state.mode === 'boat') text = '⛵ Berlayar — <b>E</b> turun di pantai · <b>F</b> dayung';
    }
  }
  if (text) { el.innerHTML = text; el.classList.remove('hidden'); }
  else el.classList.add('hidden');
}

// ---------- Camera ----------
function updateCamera(dt) {
  if (!state.started) {
    // Slow orbit over the floating market behind the title card.
    const t = performance.now() * 0.00006;
    const p = AR.landmark('pasar');
    camera.position.set(p.x + Math.sin(t) * 62, 27, p.z + Math.cos(t) * 62);
    camera.lookAt(p.x, 4, p.z);
    return;
  }
  const target = state.pos.clone(); target.y += 3.1;
  const cx = target.x - Math.sin(state.camYaw) * Math.cos(state.camPitch) * state.camDist;
  const cz = target.z - Math.cos(state.camYaw) * Math.cos(state.camPitch) * state.camDist;
  const cy = target.y + Math.sin(state.camPitch) * state.camDist;
  const floorY = Math.max(AR.terrainHeight(cx, cz) + 1.6, 1.4);
  camera.position.lerp(new THREE.Vector3(cx, Math.max(cy, floorY), cz), Math.min(1, dt * 7));
  camera.lookAt(target.x + Math.sin(state.camYaw) * 4, target.y, target.z + Math.cos(state.camYaw) * 4);
}

// ---------- Start / screenshot scenes ----------
function startGame() {
  if (state.started) return;
  state.started = true;
  AR.el('title').classList.add('hidden');
  AR.el('hud').classList.remove('hidden');
  if (!SHOT) AR.initAudio();
  AR.updateQuestPanel(state);
  AR.toast('🌊 Selamat datang di Arus Rimba! Temui Nenek Sari (❗).', 4600);
}
AR.el('start-btn').addEventListener('click', startGame);
AR.el('win-continue').addEventListener('click', () => AR.el('win').classList.add('hidden'));

// Deterministic staged scenes for the entry screenshots (?shot=1..4).
function stageShot(n) {
  startGame();
  const scenes = {
    1: () => { // Cover: sailing into the floating market, volcano behind.
      state.mode = 'boat'; state.quest = 2;
      state.pos.set(-46, 1.3, 104); state.boatPos.set(-46, 0, 104);
      state.heading = Math.atan2(-78 + 46, 58 - 104);
      state.camYaw = state.heading; state.camPitch = 0.26; state.camDist = 16;
      state.timeOfDay = 0.36;
    },
    2: () => { // Big map over the stilt village.
      state.quest = 5; state.lanterns = 7;
      AR.el('lantern-count').textContent = '🏮 7 / 12';
      state.pos.set(62, 0, -66); state.heading = 2.6;
      state.camYaw = 2.6; state.camPitch = 0.36; state.camDist = 18;
      state.timeOfDay = 0.44;
      AR.el('bigmap').classList.remove('hidden');
    },
    3: () => { // Lighthouse at dusk, beam on.
      state.mode = 'boat'; state.quest = 4; state.lighthouseOn = true;
      state.pos.set(74, 1.3, 130); state.boatPos.set(74, 0, 130);
      state.heading = Math.atan2(112 - 74, 96 - 130);
      state.camYaw = state.heading; state.camPitch = 0.3; state.camDist = 25;
      state.timeOfDay = 0.71;
    },
    4: () => { // Village festival with the volcano on the horizon.
      state.quest = 6; state.lanterns = 10; state.fireworksT = 20;
      AR.el('lantern-count').textContent = '🏮 10 / 12';
      state.pos.set(88, 0, -52);
      state.heading = Math.atan2(-18 - 88, -158 + 52);
      state.camYaw = state.heading; state.camPitch = 0.42; state.camDist = 32;
      state.timeOfDay = 0.68;
    },
  };
  (scenes[n] || scenes[1])();
  state.pos.y = state.mode === 'boat' ? 1.3 : Math.max(AR.terrainHeight(state.pos.x, state.pos.z), 0.6);
  playerMesh.position.copy(state.pos);
  playerMesh.rotation.y = state.heading;
  boatMesh.position.set(state.boatPos.x, 0.12, state.boatPos.z);
  boatMesh.rotation.y = state.heading;
  AR.updateQuestPanel(state);
  AR.el('toast').classList.add('hidden');
  AR.drawMap(AR.el('minimap'), mapBase, state, false);
  AR.updateCompass(state.camYaw);
  // Snap the camera into place for the first frame.
  const target = state.pos.clone(); target.y += 3.1;
  camera.position.set(
    target.x - Math.sin(state.camYaw) * Math.cos(state.camPitch) * state.camDist,
    target.y + Math.sin(state.camPitch) * state.camDist,
    target.z - Math.cos(state.camYaw) * Math.cos(state.camPitch) * state.camDist);
  camera.lookAt(target.x + Math.sin(state.camYaw) * 4, target.y, target.z + Math.cos(state.camYaw) * 4);
}
if (SHOT) stageShot(parseInt(SHOT, 10) || 1);

// ---------- Main loop ----------
let last = performance.now();
let mapT = 0;
function loop(now) {
  requestAnimationFrame(loop);
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  const t = now / 1000;
  if (state.started) {
    state.playSeconds += dt;
    state.timeOfDay = (state.timeOfDay + dt / 300) % 1; // 5-minute day
    state.hurtT = Math.max(0, state.hurtT - dt);
    state.hp = Math.min(100, state.hp + dt * 1.1);
    updateMovement(dt, t);
    updateActors(dt, t);
    updatePrompt();
    AR.updateMusic(dt, (AR.dayFactor || 1) < 0.35);
    // Weather cycle.
    state.weatherT -= dt;
    if (state.weatherT <= 0) {
      state.raining = !state.raining && Math.random() < 0.55;
      state.weatherT = state.raining ? AR.randRange(16, 30) : AR.randRange(45, 90);
      rain.visible = state.raining;
      if (state.raining) AR.toast('🌧️ Hujan turun di kepulauan…', 2600);
    }
    if (state.raining) {
      rain.position.set(state.pos.x, 0, state.pos.z);
      const p = rainGeo.attributes.position;
      for (let i = 0; i < 900; i++) {
        let y = p.getY(i) - dt * 34;
        if (y < 0) y = 55;
        p.setY(i, y);
      }
      p.needsUpdate = true;
    }
    // HUD refresh.
    AR.el('hp-fill').style.width = state.hp + '%';
    AR.el('st-fill').style.width = state.stamina + '%';
    AR.updateCompass(state.camYaw);
    mapT -= dt;
    if (mapT <= 0) {
      mapT = 0.12;
      AR.drawMap(AR.el('minimap'), mapBase, state, false);
      AR.updateQuestPanel(state);
      if (!AR.el('bigmap').classList.contains('hidden'))
        AR.drawMap(AR.el('bigmap-canvas'), mapBase, state, true);
    }
    // Quest marker.
    const target = AR.QUESTS[state.quest].target(state);
    const ty = Math.max(AR.terrainHeight(target.x, target.z), 0);
    markerBeam.position.set(target.x, ty + 15, target.z);
    markerStar.position.set(target.x, ty + 9 + Math.sin(t * 3) * 0.8, target.z);
    markerBeam.visible = markerStar.visible = state.quest < AR.QUESTS.length - 1;
  }
  const clockLabel = AR.updateSky(scene, state.timeOfDay, state.pos);
  if (state.started) AR.el('clock').textContent = clockLabel + (state.raining ? ' · 🌧️ Hujan' : '');
  AR.animateSea(t);
  particles.update(dt);
  updateCamera(dt);
  renderer.render(scene, camera);
}
requestAnimationFrame(loop);
