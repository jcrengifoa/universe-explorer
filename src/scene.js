import * as THREE from 'three';
import { BODY_DATA, PLANET_ORDER, BELT, KUIPER, OORT, GALAXY, COSMIC } from './data.js';

function radialTexture(stops) {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
  for (const [o, col] of stops) g.addColorStop(o, col);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
  return new THREE.CanvasTexture(c);
}

function makeSprite(stops, size, opacity = 1) {
  const mat = new THREE.SpriteMaterial({
    map: radialTexture(stops),
    transparent: true,
    opacity,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const s = new THREE.Sprite(mat);
  s.scale.setScalar(size);
  return s;
}

function bandTexture(colors) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 128;
  const ctx = c.getContext('2d');
  const bands = 26;
  for (let i = 0; i < bands; i++) {
    const col = colors[i % colors.length];
    const y = (i / bands) * 128;
    const h = 128 / bands * (0.7 + Math.random() * 0.6);
    ctx.fillStyle = col;
    ctx.fillRect(0, y, 512, h);
  }
  const shade = ctx.createLinearGradient(0, 0, 0, 128);
  shade.addColorStop(0, 'rgba(0,0,0,0.25)');
  shade.addColorStop(0.5, 'rgba(0,0,0,0)');
  shade.addColorStop(1, 'rgba(0,0,0,0.3)');
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, 512, 128);
  return new THREE.CanvasTexture(c);
}

function earthTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#2e5f9e';
  ctx.fillRect(0, 0, 512, 256);
  const land = ['#3f7d44', '#4f8a4a', '#6b7d3a', '#7a8a5a', '#3a6e3f'];
  for (let i = 0; i < 42; i++) {
    const x = Math.random() * 512;
    const y = 24 + Math.random() * 208;
    const rx = 14 + Math.random() * 58;
    const ry = 8 + Math.random() * 26;
    ctx.globalAlpha = 0.55 + Math.random() * 0.4;
    ctx.fillStyle = land[Math.floor(Math.random() * land.length)];
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  const ice = ctx.createLinearGradient(0, 0, 0, 256);
  ice.addColorStop(0, 'rgba(255,255,255,0.9)');
  ice.addColorStop(0.08, 'rgba(255,255,255,0.2)');
  ice.addColorStop(0.42, 'rgba(255,255,255,0)');
  ice.addColorStop(0.58, 'rgba(255,255,255,0)');
  ice.addColorStop(0.92, 'rgba(255,255,255,0.2)');
  ice.addColorStop(1, 'rgba(255,255,255,0.9)');
  ctx.fillStyle = ice;
  ctx.fillRect(0, 0, 512, 256);
  return new THREE.CanvasTexture(c);
}

function ringTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 4;
  const ctx = c.getContext('2d');
  const colors = ['rgba(210,195,165,1)', 'rgba(120,105,80,1)', 'rgba(240,230,205,1)', 'rgba(160,140,110,1)', 'rgba(90,80,65,1)'];
  const img = ctx.createImageData(256, 4);
  for (let x = 0; x < 256; x++) {
    const band = Math.floor((x / 256) * 15);
    let rgba = [0, 0, 0, 0];
    if (band % 3 !== 2) {
      rgba = [0, 0, 0, 0];
      const col = colors[band % colors.length];
      rgba = col.match(/\d+/g).map(Number);
      if (x > 215) rgba[3] = Math.max(0, 1 - (x - 215) / 41);
    }
    for (let y = 0; y < 4; y++) {
      const i = (y * 256 + x) * 4;
      img.data[i] = rgba[0];
      img.data[i + 1] = rgba[1];
      img.data[i + 2] = rgba[2];
      img.data[i + 3] = rgba[3] * 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return new THREE.CanvasTexture(c);
}

function makeRing(inner, outer, mesh) {
  const geo = new THREE.RingGeometry(inner, outer, 128, 1);
  const pos = geo.attributes.position;
  const uvs = [];
  for (let i = 0; i < pos.count; i++) {
    const r = Math.hypot(pos.getX(i), pos.getY(i));
    uvs.push((r - inner) / (outer - inner), 0.5);
  }
  geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(uvs), 2));
  const mat = new THREE.MeshBasicMaterial({
    map: ringTexture(),
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.9,
    depthWrite: false,
  });
  const ring = new THREE.Mesh(geo, mat);
  ring.rotation.x = Math.PI / 2;
  mesh.add(ring);
}

function orbitCircle(radius) {
  const pts = [];
  for (let i = 0; i <= 128; i++) {
    const a = (i / 128) * Math.PI * 2;
    pts.push(Math.cos(a) * radius, 0, Math.sin(a) * radius);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pts), 3));
  return new THREE.Line(g, new THREE.LineBasicMaterial({
    color: 0x2a4a6a,
    transparent: true,
    opacity: 0.35,
  }));
}

function particleRing(inner, outer, count, size, color, opts = {}) {
  const { ySpread = 0.6, opacity = 0.9, sphere = false } = opts;
  const pos = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    const r = sphere
      ? inner + Math.random() * (outer - inner)
      : inner + Math.random() * (outer - inner);
    pos[i * 3] = Math.cos(a) * r;
    pos[i * 3 + 1] = (Math.random() - 0.5) * ySpread;
    pos[i * 3 + 2] = Math.sin(a) * r;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const m = new THREE.PointsMaterial({
    color,
    size,
    transparent: true,
    opacity,
    sizeAttenuation: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  return new THREE.Points(g, m);
}

function buildGalaxy() {
  const R = GALAXY.radius;
  const N = 14000;
  const pos = new Float32Array(N * 3);
  const col = new Float32Array(N * 3);
  const cA = new THREE.Color(1.0, 0.85, 0.6);
  const cB = new THREE.Color(0.92, 0.96, 1.0);
  const cC = new THREE.Color(0.55, 0.72, 1.0);
  for (let i = 0; i < N; i++) {
    const r = 3 + Math.pow(Math.random(), 0.55) * (R - 3);
    const arm = i % 2;
    const base = arm * Math.PI + (r / R) * 4.2;
    const scatter = (Math.random() - 0.5) * 0.75 * (r / R);
    const t = base + scatter;
    pos[i * 3] = Math.cos(t) * r;
    pos[i * 3 + 1] = (Math.random() - 0.5) * Math.max(0.5, 3.2 * (1 - r / R));
    pos[i * 3 + 2] = Math.sin(t) * r;
    const tt = r / R;
    const c = tt < 0.35 ? cA.clone().lerp(cB, tt / 0.35) : cB.clone().lerp(cC, (tt - 0.35) / 0.65);
    col[i * 3] = c.r;
    col[i * 3 + 1] = c.g;
    col[i * 3 + 2] = c.b;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const m = new THREE.PointsMaterial({
    size: 0.5,
    vertexColors: true,
    transparent: true,
    opacity: 0.95,
    sizeAttenuation: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const pts = new THREE.Points(g, m);

  const bn = 1400;
  const bp = new Float32Array(bn * 3);
  const bc = new Float32Array(bn * 3);
  for (let i = 0; i < bn; i++) {
    const a = Math.random() * Math.PI * 2;
    const r = 12 * Math.pow(Math.random(), 2);
    bp[i * 3] = Math.cos(a) * r;
    bp[i * 3 + 1] = (Math.random() - 0.5) * 1.2;
    bp[i * 3 + 2] = Math.sin(a) * r;
    bc[i * 3] = 1;
    bc[i * 3 + 1] = 0.9;
    bc[i * 3 + 2] = 0.7;
  }
  const bg = new THREE.BufferGeometry();
  bg.setAttribute('position', new THREE.BufferAttribute(bp, 3));
  bg.setAttribute('color', new THREE.BufferAttribute(bc, 3));
  const bm = new THREE.PointsMaterial({
    size: 0.7,
    vertexColors: true,
    transparent: true,
    opacity: 0.9,
    sizeAttenuation: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });

  const grp = new THREE.Group();
  grp.add(pts);
  grp.add(new THREE.Points(bg, bm));
  const core = makeSprite([
    [0, 'rgba(255,235,200,1)'],
    [0.2, 'rgba(255,200,140,0.8)'],
    [0.5, 'rgba(200,140,90,0.3)'],
    [1, 'rgba(200,140,90,0)'],
  ], 44, 0.7);
  grp.add(core);
  grp.position.set(...GALAXY.pos);
  grp.rotation.x = GALAXY.tilt;
  return grp;
}

function buildNebulae() {
  const grp = new THREE.Group();
  const specs = [
    { p: [-90, 45, -60], size: 220, c: '255,120,180' },
    { p: [80, -30, -30], size: 190, c: '100,160,255' },
    { p: [-30, 60, 40], size: 160, c: '160,120,255' },
    { p: [60, 40, -90], size: 210, c: '120,190,255' },
    { p: [-60, -50, 70], size: 200, c: '255,140,210' },
  ];
  for (const s of specs) {
    const gx = GALAXY.pos[0] + s.p[0];
    const gy = GALAXY.pos[1] + s.p[1];
    const gz = GALAXY.pos[2] + s.p[2];
    const sp = makeSprite([
      [0, `rgba(${s.c},0.35)`],
      [0.4, `rgba(${s.c},0.12)`],
      [1, `rgba(${s.c},0)`],
    ], s.size, 0.9);
    sp.position.set(gx, gy, gz);
    grp.add(sp);
  }
  return grp;
}

function starSphere(radius, count, size, color, opacity) {
  const pos = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const u = Math.random() * 2 - 1;
    const t = Math.random() * Math.PI * 2;
    const w = Math.sqrt(1 - u * u);
    const r = radius * (0.92 + Math.random() * 0.08);
    pos[i * 3] = r * w * Math.cos(t);
    pos[i * 3 + 1] = r * u;
    pos[i * 3 + 2] = r * w * Math.sin(t);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const m = new THREE.PointsMaterial({
    color,
    size,
    transparent: true,
    opacity,
    sizeAttenuation: false,
    depthWrite: false,
  });
  return new THREE.Points(g, m);
}

function buildCosmic() {
  const R = COSMIC.radius;
  const N = 2400;
  const pos = new Float32Array(N * 3);
  const col = new Float32Array(N * 3);
  const warm = new THREE.Color(1.0, 0.8, 0.6);
  const cool = new THREE.Color(0.6, 0.75, 1.0);
  for (let i = 0; i < N; i++) {
    const u = Math.random() * 2 - 1;
    const t = Math.random() * Math.PI * 2;
    const w = Math.sqrt(1 - u * u);
    const r = R * (0.75 + Math.random() * 0.25);
    pos[i * 3] = r * w * Math.cos(t);
    pos[i * 3 + 1] = r * u;
    pos[i * 3 + 2] = r * w * Math.sin(t);
    const c = Math.random() < 0.5 ? warm : cool;
    col[i * 3] = c.r;
    col[i * 3 + 1] = c.g;
    col[i * 3 + 2] = c.b;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const m = new THREE.PointsMaterial({
    size: 3,
    vertexColors: true,
    transparent: true,
    opacity: 0.5,
    sizeAttenuation: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  return new THREE.Points(g, m);
}

export function buildUniverse(scene) {
  const result = {
    scene,
    interactive: [],
    planets: new Map(),
    anchors: new Map(),
    orbitLines: [],
    starfield: null,
    galaxyGroup: null,
    nebulaGroup: null,
    beltGroup: null,
    kuiperGroup: null,
    oortGroup: null,
    cosmicGroup: null,
    sunMesh: null,
    update() {},
  };
  const time = { t: 0 };

  scene.add(new THREE.AmbientLight(0x44557a, 0.6));

  const sun = new THREE.Mesh(
    new THREE.SphereGeometry(BODY_DATA.sun.radius, 48, 32),
    new THREE.MeshBasicMaterial({ color: 0xffcf6e })
  );
  sun.userData = { bodyKey: 'sun' };
  scene.add(sun);
  result.sunMesh = sun;
  result.interactive.push(sun);

  const sunLight = new THREE.PointLight(0xffd9a0, 3.2, 0, 1.6);
  scene.add(sunLight);

  const sunGlow = makeSprite([
    [0, 'rgba(255,240,200,1)'],
    [0.15, 'rgba(255,190,90,0.85)'],
    [0.4, 'rgba(255,130,40,0.35)'],
    [0.7, 'rgba(255,100,20,0.10)'],
    [1, 'rgba(255,100,20,0)'],
  ], 26, 0.95);
  scene.add(sunGlow);

  const sunCorona = makeSprite([
    [0, 'rgba(255,180,90,0.6)'],
    [0.3, 'rgba(255,120,40,0.25)'],
    [0.6, 'rgba(120,60,30,0.08)'],
    [1, 'rgba(120,60,30,0)'],
  ], 70, 0.4);
  scene.add(sunCorona);

  const textures = {
    earth: earthTexture(),
    jupiter: bandTexture(BODY_DATA.jupiter.texture.bands),
    saturn: bandTexture(BODY_DATA.saturn.texture.bands),
  };

  for (const key of PLANET_ORDER) {
    const d = BODY_DATA[key];
    const pivot = new THREE.Group();
    const mat = new THREE.MeshStandardMaterial({
      color: d.color,
      roughness: 0.85,
      metalness: 0.05,
      emissive: d.emissive,
      emissiveIntensity: 0.35,
    });
    if (d.texture) {
      if (d.texture.earth) mat.map = textures.earth;
      else mat.map = textures[key];
    }
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(d.radius, 32, 24), mat);
    mesh.position.set(d.distance, 0, 0);
    mesh.rotation.z = d.tilt ?? 0.03;
    mesh.userData = { bodyKey: key, baseEmissiveIntensity: 0.35 };
    pivot.add(mesh);
    if (d.ring) makeRing(d.radius * 1.3, d.radius * 2.7, mesh);
    let moonPivot = null;
    if (key === 'earth') {
      moonPivot = new THREE.Group();
      moonPivot.position.set(d.distance, 0, 0);
      const moon = new THREE.Mesh(
        new THREE.SphereGeometry(0.24, 16, 12),
        new THREE.MeshStandardMaterial({ color: 0x8a8a8a, roughness: 1, emissive: 0x111111, emissiveIntensity: 0.5 })
      );
      moon.position.set(1.4, 0, 0);
      moonPivot.add(moon);
      pivot.add(moonPivot);
    }
    scene.add(pivot);
    result.orbitLines.push(orbitCircle(d.distance));
    scene.add(result.orbitLines[result.orbitLines.length - 1]);
    result.planets.set(key, { pivot, mesh, data: d, angle: Math.random() * Math.PI * 2, moonPivot });
    result.interactive.push(mesh);
  }

  result.beltGroup = new THREE.Group();
  result.beltGroup.add(particleRing(BELT.inner, BELT.outer, 3500, 0.16, 0x9a8f82, { ySpread: 1.2, opacity: 0.85 }));
  scene.add(result.beltGroup);

  result.kuiperGroup = new THREE.Group();
  result.kuiperGroup.add(particleRing(KUIPER.inner, KUIPER.outer, 6000, 0.14, 0x9fb8d8, { ySpread: 3, opacity: 0.7 }));
  scene.add(result.kuiperGroup);

  result.oortGroup = new THREE.Group();
  result.oortGroup.add(particleRing(OORT.inner, OORT.outer, 9000, 0.1, 0x8aa0c0, { ySpread: 30, opacity: 0.35, sphere: true }));
  scene.add(result.oortGroup);

  result.galaxyGroup = buildGalaxy();
  scene.add(result.galaxyGroup);

  result.nebulaGroup = buildNebulae();
  scene.add(result.nebulaGroup);

  const starfield = new THREE.Group();
  starfield.add(starSphere(2600, 6000, 1.6, 0xdde6ff, 0.9));
  starfield.add(starSphere(2600, 3000, 0.9, 0xb8c4ff, 0.75));
  starfield.add(starSphere(2600, 400, 2.6, 0xfff2d9, 1));
  scene.add(starfield);
  result.starfield = starfield;

  result.cosmicGroup = buildCosmic();
  scene.add(result.cosmicGroup);

  const kuiperAnchor = new THREE.Object3D();
  const oortAnchor = new THREE.Object3D();
  const cosmicAnchor = new THREE.Object3D();
  scene.add(kuiperAnchor, oortAnchor, cosmicAnchor);
  result.anchors.set('kuiper', kuiperAnchor);
  result.anchors.set('oort', oortAnchor);
  result.anchors.set('galaxy', result.galaxyGroup);
  result.anchors.set('cosmic', cosmicAnchor);

  result.update = (dt, speed) => {
    time.t += dt;
    const sp = speed;
    for (const [, p] of result.planets) {
      p.angle += (Math.PI * 2 / p.data.period) * sp * dt;
      p.pivot.rotation.y = p.angle;
      p.mesh.rotation.y += dt * sp * 0.3;
      if (p.moonPivot) p.moonPivot.rotation.y += dt * sp * 1.2;
    }
    result.beltGroup.rotation.y += dt * sp * 0.02;
    result.kuiperGroup.rotation.y += dt * sp * 0.008;
    result.oortGroup.rotation.y += dt * sp * 0.004;
    result.galaxyGroup.rotation.y += dt * sp * 0.02;
    result.cosmicGroup.rotation.y += dt * 0.004;
    starfield.rotation.y += dt * 0.0025;
    const pulse = 1 + Math.sin(time.t * 1.6) * 0.04;
    sunGlow.scale.setScalar(26 * pulse);
    sunCorona.scale.setScalar(70 * (1 + Math.sin(time.t * 0.7) * 0.05));
  };

  return result;
}
