// actors.js — Arus Rimba: the player, boat, NPC villagers, crocodiles and river pirates.
'use strict';

// A wooden river boat. With `market=true` it becomes a floating-market stall.
AR.makeBoatHull = function makeBoatHull(accent, market) {
  const g = new THREE.Group();
  const hullMat = AR.mat(0x8a5a33);
  const hull = new THREE.Mesh(new THREE.CylinderGeometry(1.7, 0.7, 7.6, 8), hullMat);
  hull.rotation.x = Math.PI / 2;
  hull.scale.set(1, 1, 0.62);
  hull.position.y = 0.55;
  g.add(hull);
  g.add(AR.box(2.7, 0.32, 6.6, 0xa4713f, 0, 1.12, 0));                 // deck
  g.add(AR.box(2.9, 0.5, 0.4, accent, 0, 1.35, 3.1));                 // painted bow board
  g.add(AR.box(2.9, 0.5, 0.4, accent, 0, 1.35, -3.1));
  const prow = AR.cone(0.5, 1.7, accent, 0, 1.7, 3.9, 6);
  prow.rotation.x = 0.7;
  g.add(prow);
  if (market) {
    for (const [px, pz] of [[-1.25, -2.5], [1.25, -2.5], [-1.25, 2.5], [1.25, 2.5]])
      g.add(AR.cyl(0.09, 0.09, 2.5, 0x6b4a2f, px, 2.4, pz, 6));
    for (let i = 0; i < 6; i++)
      g.add(AR.box(3.3, 0.16, 1.05, i % 2 ? 0xf7f3e8 : accent, 0, 3.72 - Math.abs(i - 2.5) * 0.1, -2.6 + i * 1.04));
    // Crates of fruit and cloth.
    const goods = [0xff8c42, 0xe84393, 0x37d67a, 0xffd166, 0x9b59b6];
    for (let i = 0; i < 6; i++) {
      const crate = AR.box(0.95, 0.6, 0.95, 0xb07a45, -0.85 + (i % 2) * 1.7, 1.6, -2 + Math.floor(i / 2) * 1.9);
      g.add(crate);
      for (let j = 0; j < 4; j++)
        g.add(AR.ball(0.27, goods[(i + j) % goods.length], crate.position.x - 0.25 + (j % 2) * 0.5, 2.05, crate.position.z - 0.25 + Math.floor(j / 2) * 0.5));
    }
    const lamp = AR.ball(0.36, 0xffc456, 0, 3.1, 3.2, { emissive: 0xff9d2e, emissiveIntensity: 1.5 });
    g.add(lamp);
  } else {
    g.add(AR.cyl(0.1, 0.13, 5.6, 0x6b4a2f, 0, 3.9, 0.4, 7));           // mast
    const sailShape = new THREE.Shape();
    sailShape.moveTo(0, 0); sailShape.lineTo(0, 4.6); sailShape.lineTo(3.1, 0.5); sailShape.closePath();
    const sail = new THREE.Mesh(new THREE.ShapeGeometry(sailShape),
      new THREE.MeshLambertMaterial({ color: 0xf7f3e8, side: THREE.DoubleSide }));
    sail.position.set(0.08, 1.7, 0.42);
    sail.rotation.y = Math.PI / 2 - 0.55;
    g.add(sail);
    const stripe = AR.box(0.06, 0.7, 2.2, accent, 0.1, 2.6, -0.6);
    g.add(stripe);
    g.add(AR.ball(0.34, 0xffc456, 0, 2.1, 3.3, { emissive: 0xff9d2e, emissiveIntensity: 1.5 }));
    g.add(AR.box(1, 0.7, 1, 0xb07a45, -0.7, 1.6, -2.2));
    g.add(AR.cyl(0.42, 0.5, 0.9, 0x935116, 0.75, 1.7, -2.3, 9));      // barrel
  }
  return g;
};

// A stylised villager with swinging arms/legs; used for player and NPCs.
AR.makePerson = function makePerson(shirt, pants, hatColor, skin) {
  const g = new THREE.Group();
  const skinMat = skin || 0xc68863;
  const torso = AR.cyl(0.42, 0.52, 1.15, shirt, 0, 1.55, 0, 10);
  g.add(torso);
  g.add(AR.cyl(0.54, 0.54, 0.24, 0xf2c14e, 0, 1.06, 0, 10));          // sash
  const head = AR.ball(0.42, skinMat, 0, 2.48, 0);
  g.add(head);
  const hat = AR.cone(0.78, 0.5, hatColor, 0, 2.86, 0, 12);           // caping hat
  g.add(hat);
  g.add(AR.ball(0.09, 0x222222, -0.16, 2.52, 0.38));                 // eyes
  g.add(AR.ball(0.09, 0x222222, 0.16, 2.52, 0.38));
  const armL = new THREE.Group(), armR = new THREE.Group();
  armL.position.set(-0.55, 2.02, 0); armR.position.set(0.55, 2.02, 0);
  armL.add(AR.cyl(0.15, 0.13, 1.05, shirt, 0, -0.5, 0, 7));
  armR.add(AR.cyl(0.15, 0.13, 1.05, shirt, 0, -0.5, 0, 7));
  armL.add(AR.ball(0.16, skinMat, 0, -1.05, 0));
  armR.add(AR.ball(0.16, skinMat, 0, -1.05, 0));
  g.add(armL, armR);
  const legL = new THREE.Group(), legR = new THREE.Group();
  legL.position.set(-0.24, 1.02, 0); legR.position.set(0.24, 1.02, 0);
  legL.add(AR.cyl(0.19, 0.15, 1.0, pants, 0, -0.5, 0, 7));
  legR.add(AR.cyl(0.19, 0.15, 1.0, pants, 0, -0.5, 0, 7));
  g.add(legL, legR);
  g.userData = { armL, armR, legL, legR, head };
  return g;
};

// Walk-cycle animation shared by player and wandering NPCs.
AR.animatePerson = function animatePerson(person, speed, t) {
  const u = person.userData;
  const swing = Math.min(1, speed / 6) * 0.85;
  const ph = t * (4 + speed * 1.15);
  u.armL.rotation.x = Math.sin(ph) * swing;
  u.armR.rotation.x = -Math.sin(ph) * swing;
  u.legL.rotation.x = -Math.sin(ph) * swing;
  u.legR.rotation.x = Math.sin(ph) * swing;
  person.position.y += Math.abs(Math.sin(ph)) * 0.07 * Math.min(1, speed / 5);
};

AR.buildPlayer = function buildPlayer(scene) {
  const person = AR.makePerson(0x1287a8, 0x5d4037, 0xf2c14e);
  const pack = AR.box(0.72, 0.95, 0.42, 0xe67e22, 0, 1.62, -0.58);   // backpack
  person.add(pack);
  const paddle = new THREE.Group();                                    // dayung in right hand
  paddle.add(AR.cyl(0.06, 0.06, 2.1, 0x8a5a33, 0, -0.7, 0, 6));
  paddle.add(AR.box(0.34, 0.85, 0.09, 0xa4713f, 0, -1.95, 0));
  paddle.position.set(0, -1.02, 0.12);
  paddle.rotation.x = 0.5;
  person.userData.armR.add(paddle);
  person.userData.paddle = paddle;
  scene.add(person);

  const boat = AR.makeBoatHull(0xe84393, false);
  scene.add(boat);
  return { person, boat };
};

AR.buildNPCs = function buildNPCs(scene) {
  return AR.NPCS.map((def) => {
    const person = AR.makePerson(def.color, 0x4a3b31, def.hat);
    const y = Math.max(AR.terrainHeight(def.x, def.z), 0.4);
    person.position.set(def.x, y, def.z);
    person.rotation.y = AR.rand() * 6.28;
    const marker = AR.makeSprite('❗', 1.5);
    marker.position.y = 3.9;
    marker.visible = false;
    person.add(marker);
    scene.add(person);
    return { def, person, marker, home: new THREE.Vector3(def.x, y, def.z), wanderT: AR.rand() * 10, heading: AR.rand() * 6.28 };
  });
};

// A river crocodile: long body, snout, tail, eyes and teeth.
AR.makeCrocodile = function makeCrocodile() {
  const g = new THREE.Group();
  const skin = 0x3e7a3a, belly = 0x9db380;
  const body = AR.box(1.15, 0.62, 3.6, skin, 0, 0.1, 0);
  body.scale.set(1, 1, 1);
  g.add(body);
  g.add(AR.box(0.95, 0.3, 3.3, belly, 0, -0.18, 0));
  const snout = AR.box(0.82, 0.42, 1.5, skin, 0, 0.16, 2.35);
  g.add(snout);
  g.add(AR.box(0.7, 0.2, 1.35, belly, 0, -0.08, 2.4));
  for (let i = 0; i < 6; i++)
    g.add(AR.cone(0.09, 0.3, 0xffffff, (i % 2 ? 0.36 : -0.36), -0.12, 1.95 + Math.floor(i / 2) * 0.5, 5)).children;
  for (const sx of [-0.34, 0.34]) {
    g.add(AR.ball(0.17, 0xf7dc6f, sx, 0.52, 1.72));
    g.add(AR.ball(0.08, 0x111111, sx, 0.58, 1.84));
  }
  for (let i = 0; i < 7; i++)
    g.add(AR.cone(0.2, 0.42, 0x2d5a27, 0, 0.55, 1.3 - i * 0.52, 5));   // back ridges
  const tail = new THREE.Group();
  tail.position.set(0, 0.05, -1.8);
  const tailMesh = AR.cone(0.52, 2.6, skin, 0, 0, -1.3, 7);
  tailMesh.rotation.x = -Math.PI / 2;
  tailMesh.scale.y = 1;
  tail.add(tailMesh);
  g.add(tail);
  for (const [lx, lz] of [[-0.72, 1.25], [0.72, 1.25], [-0.72, -1.25], [0.72, -1.25]])
    g.add(AR.box(0.55, 0.28, 0.8, skin, lx, -0.22, lz));
  g.userData = { tail, hp: 3, biteCd: 0, heading: AR.rand() * 6.28, home: null };
  return g;
};

AR.buildEnemies = function buildEnemies(scene) {
  const crocSpots = [[-88, -44], [-126, -92], [-40, 30], [36, 66], [88, 40], [-16, -96]];
  const crocs = crocSpots.map(([x, z]) => {
    const croc = AR.makeCrocodile();
    croc.position.set(x, 0.05, z);
    croc.userData.home = new THREE.Vector3(x, 0, z);
    scene.add(croc);
    return croc;
  });
  // River pirate boat patrolling the mangrove lane.
  const pirate = AR.makeBoatHull(0x2e4053, false);
  const crew1 = AR.makePerson(0x2e4053, 0x1b2631, 0xc0392b);
  crew1.position.set(0, 1.25, -1.6);
  const crew2 = AR.makePerson(0x6c3483, 0x1b2631, 0x2e4053);
  crew2.position.set(0.5, 1.25, 1.4);
  pirate.add(crew1, crew2);
  const flag = AR.box(0.08, 1.1, 1.7, 0x1b2631, 0.1, 6.4, -0.5);
  pirate.add(flag);
  pirate.position.set(-84, 0.1, -30);
  pirate.userData = { heading: 0, hp: 5, ramCd: 0 };
  scene.add(pirate);
  return { crocs, pirate };
};

// Splash / sparkle particle burst pool.
AR.makeParticles = function makeParticles(scene) {
  const N = 420;
  const geo = new THREE.BufferGeometry();
  const pos = new Float32Array(N * 3), col = new Float32Array(N * 3);
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const points = new THREE.Points(geo, new THREE.PointsMaterial({ size: 0.55, vertexColors: true, transparent: true, opacity: 0.95 }));
  points.frustumCulled = false;
  scene.add(points);
  const parts = Array.from({ length: N }, () => ({ life: 0, vx: 0, vy: 0, vz: 0 }));
  let cursor = 0;
  const cTmp = new THREE.Color();
  return {
    burst(x, y, z, color, count, speed, up) {
      cTmp.set(color);
      for (let n = 0; n < count; n++) {
        const i = cursor; cursor = (cursor + 1) % N;
        const p = parts[i];
        p.life = AR.randRange(0.5, 1.15);
        const a = AR.rand() * Math.PI * 2, r = AR.rand() * (speed || 4);
        p.vx = Math.cos(a) * r; p.vz = Math.sin(a) * r;
        p.vy = AR.randRange(1.5, up || 6);
        pos[i * 3] = x; pos[i * 3 + 1] = y; pos[i * 3 + 2] = z;
        col[i * 3] = cTmp.r; col[i * 3 + 1] = cTmp.g; col[i * 3 + 2] = cTmp.b;
      }
      geo.attributes.color.needsUpdate = true;
    },
    update(dt) {
      for (let i = 0; i < N; i++) {
        const p = parts[i];
        if (p.life <= 0) { pos[i * 3 + 1] = -60; continue; }
        p.life -= dt;
        p.vy -= 11 * dt;
        pos[i * 3] += p.vx * dt; pos[i * 3 + 1] += p.vy * dt; pos[i * 3 + 2] += p.vz * dt;
      }
      geo.attributes.position.needsUpdate = true;
    },
  };
};
