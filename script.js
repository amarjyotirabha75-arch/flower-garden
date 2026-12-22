/* ==========================================================================
   Shikha (Mero Mutu) - a little garden made with a lot of love
   Scene, terrain, planting, wildlife, controls.  Needs flowers.js + species.js
   ========================================================================== */
(async function () {
  'use strict';
  const NS = window.Shikha;
  const $ = (id) => document.getElementById(id);
  const setLoad = (p, t) => { const b = $('loadBar'), l = $('loadText'); if (b) b.style.width = Math.round(p * 100) + '%'; if (l && t) l.textContent = t; };
  const tick = () => new Promise((r) => setTimeout(r, 0));

  let THREE, OrbitControls, mergeGeometries;
  try {
    THREE = await import('three');
    OrbitControls = (await import('three/addons/controls/OrbitControls.js')).OrbitControls;
    mergeGeometries = (await import('three/addons/utils/BufferGeometryUtils.js')).mergeGeometries;
  } catch (e) {
    console.error(e);
    setLoad(0, 'Could not load Three.js - please check your internet connection and serve the folder over http.');
    return;
  }
  const { rng, clamp, lerp, sstep } = NS.utils;
  const SP = NS.species;

  /* ------------------------------------------------------------- quality */
  const QUALITY = {
    low: { pr: 1, shadow: 1024, flower: 0.5, grass: 1.3, carpet: 0.45, trees: 0.6, fauna: 0.5, petals: 160, pollen: 120 },
    medium: { pr: 1.25, shadow: 2048, flower: 0.9, grass: 2.4, carpet: 1, trees: 1, fauna: 1, petals: 320, pollen: 260 },
    high: { pr: 1.75, shadow: 3072, flower: 1.25, grass: 3.8, carpet: 1.5, trees: 1.2, fauna: 1.4, petals: 520, pollen: 420 },
  };
  const params = new URLSearchParams(location.search);
  let qName = params.get('q') || (function () { try { return localStorage.getItem('shikha-q'); } catch (e) { return null; } })() || 'medium';
  if (!QUALITY[qName]) qName = 'medium';
  const Q = QUALITY[qName];

  /* --------------------------------------------------------------- noise */
  const hash2 = (x, y) => { const h = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return h - Math.floor(h); };
  const vnoise = (x, y) => {
    const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
    return lerp(lerp(hash2(xi, yi), hash2(xi + 1, yi), u), lerp(hash2(xi, yi + 1), hash2(xi + 1, yi + 1), u), v);
  };
  const fbm = (x, y) => (0.5 * vnoise(x, y) + 0.25 * vnoise(x * 2.03 + 7.1, y * 2.03 + 3.3) + 0.125 * vnoise(x * 4.1 + 1.7, y * 4.1 + 9.2) + 0.0625 * vnoise(x * 8.3 + 5.5, y * 8.3 + 2.2)) / 0.9375;

  /* ------------------------------------------------------------ renderer */
  const canvas = $('scene');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  let pixelRatio = Math.min(window.devicePixelRatio || 1, Q.pr);
  renderer.setPixelRatio(pixelRatio);
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  const FOG = new THREE.Color('#d6e8f5');
  scene.fog = new THREE.FogExp2(FOG, 0.0068);
  scene.background = FOG;

  const camera = new THREE.PerspectiveCamera(58, window.innerWidth / window.innerHeight, 0.1, 900);
  camera.position.set(0, 30, 96);
  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true; controls.dampingFactor = 0.06;
  controls.minDistance = 1.5; controls.maxDistance = 150;
  controls.maxPolarAngle = Math.PI * 0.495; controls.rotateSpeed = 0.55; controls.zoomSpeed = 0.9; controls.panSpeed = 0.9;
  controls.screenSpacePanning = false;
  controls.target.set(0, 2.5, 40);

  const SUN = new THREE.Vector3(0.55, 0.42, 0.72).normalize();
  const uTime = { value: 0 };

  /* --------------------------------------------------------------- lights */
  const hemi = new THREE.HemisphereLight(0xcfe4ff, 0x86a94a, 1.7);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xffd9a0, 3.0);
  sun.castShadow = true;
  sun.shadow.mapSize.set(Q.shadow, Q.shadow);
  const sc = sun.shadow.camera; sc.left = -55; sc.right = 55; sc.top = 55; sc.bottom = -55; sc.near = 10; sc.far = 260;
  sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.06; sun.shadow.radius = 3;
  scene.add(sun, sun.target);
  const sunTexel = (110 / Q.shadow);
  function updateSun() {
    const t = controls.target;
    const sx = Math.round(t.x / sunTexel * 4) * sunTexel / 4, sz = Math.round(t.z / sunTexel * 4) * sunTexel / 4;
    sun.target.position.set(sx, 0, sz);
    sun.position.set(sx + SUN.x * 130, SUN.y * 130, sz + SUN.z * 130);
    sun.target.updateMatrixWorld();
  }

  /* ------------------------------------------------------------------ sky */
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { uSun: { value: SUN }, uTime },
    vertexShader: 'varying vec3 vDir; void main(){ vDir=normalize(position); vec4 p=projectionMatrix*modelViewMatrix*vec4(position,1.0); gl_Position=p.xyww; }',
    fragmentShader: `
      uniform vec3 uSun; uniform float uTime; varying vec3 vDir;
      float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
      float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
      float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*n(p);p*=2.02;a*=.5;}return s;}
      void main(){
        vec3 d=normalize(vDir); float y=max(d.y,0.);
        vec3 zen=vec3(.13,.38,.84), mid=vec3(.42,.69,.95), hor=vec3(.84,.92,.97);
        vec3 col=mix(hor,mid,smoothstep(0.,.22,y)); col=mix(col,zen,smoothstep(.18,.85,y));
        float sd=max(dot(d,normalize(uSun)),0.);
        col+=vec3(1.,.72,.38)*pow(sd,5.)*.32+vec3(1.,.85,.6)*pow(sd,48.)*.55+vec3(1.,.96,.88)*smoothstep(.9993,.9997,sd)*4.;
        if(d.y>0.0){
          vec2 uv=d.xz/(d.y+.14)*1.5+vec2(uTime*.004,uTime*.0015);
          float c=smoothstep(.47,.86,fbm(uv)); float fade=smoothstep(0.,.22,d.y);
          vec3 cc=mix(vec3(1.),vec3(1.,.88,.74),pow(sd,3.)*.7); cc*=mix(.82,1.,smoothstep(.45,.9,fbm(uv+3.7)));
          col=mix(col,cc,c*.88*fade);
        }
        col=pow(col,vec3(2.2));
        gl_FragColor=vec4(col,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(500, 32, 16), skyMat);
  sky.frustumCulled = false; sky.renderOrder = -10;
  scene.add(sky);
  // environment for water reflections
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  envScene.add(new THREE.Mesh(new THREE.SphereGeometry(10, 24, 12), skyMat));
  scene.environment = pmrem.fromScene(envScene, 0.02, 0.1, 50).texture;
  scene.environmentIntensity = 0.0; // only the water uses it (set on its material)

  /* ----------------------------------------------------- world functions */
  const POND = { x: 0, z: -6 };
  const pondR = (a) => 9.2 + 1.5 * Math.sin(3 * a + 1) + 0.9 * Math.sin(5 * a + 2);
  const pondIn = (x, z) => { const dx = x - POND.x, dz = z - POND.z; return pondR(Math.atan2(dz, dx)) - Math.hypot(dx, dz); }; // >0 inside
  function groundH(x, z) {
    const r = Math.hypot(x, z);
    let h = (fbm(x * 0.025, z * 0.025) - 0.5) * (r < 62 ? 0.9 : 1.6);
    const hill = sstep(58, 92, r) * (1.4 + (fbm(x * 0.035 + 10, z * 0.035) - 0.5) * 2.4) * 5 * (1 - sstep(108, 140, r));
    h += Math.max(hill, 0);
    const pi = pondIn(x, z);
    if (pi > -4) h = lerp(h, -0.85, sstep(-4, 2.5, pi));
    return h;
  }
  const WATER_Y = -0.28;

  /* --------------------------------------------------------- path network */
  const P3 = (a) => a.map((p) => new THREE.Vector3(p[0], 0, p[1]));
  const PATHS = [
    { id: 'main', hw: 1.25, pts: [[0, 84], [1, 66], [2, 56], [-3, 46], [-1, 36], [2, 26], [0, 17], [-6, 9]] },
    { id: 'loopL', hw: 1.1, pts: [[-6, 9], [-13, 1], [-16, -9], [-12, -20], [-5, -27], [0, -31], [0, -36]] },
    { id: 'loopR', hw: 1.1, pts: [[0, 17], [8, 9], [14, 1], [16, -9], [12, -20], [5, -27], [0, -31]] },
    { id: 'rose', hw: 0.9, pts: [[-1, 36], [-9, 33], [-16, 29], [-23, 25]] },
    { id: 'tulip', hw: 0.9, pts: [[2, 26], [10, 30], [18, 30], [24, 27]] },
    { id: 'sun', hw: 0.95, pts: [[16, -9], [24, -7], [31, -9], [37, -11]] },
    { id: 'lav', hw: 0.95, pts: [[-16, -9], [-24, -7], [-31, -9], [-37, -10]] },
    { id: 'orch', hw: 0.9, pts: [[-12, -20], [-14, -27], [-17, -32], [-19, -36]] },
    { id: 'trop', hw: 0.9, pts: [[12, -20], [15, -27], [19, -32], [21, -36]] },
    { id: 'pink', hw: 0.9, pts: [[-23, 25], [-31, 22], [-38, 18], [-45, 14]] },
    { id: 'white', hw: 1.0, pts: [[0, -36], [0, -41], [0, -46]] },
  ];
  const curves = {};
  const pathSamples = []; // {x,z,hw,tx,tz,id}
  PATHS.forEach((p) => {
    const c = new THREE.CatmullRomCurve3(P3(p.pts), false, 'catmullrom', 0.5);
    curves[p.id] = c;
    const len = c.getLength(), n = Math.ceil(len / 0.5);
    for (let i = 0; i <= n; i++) {
      const u = i / n, pt = c.getPointAt(u), tg = c.getTangentAt(u);
      pathSamples.push({ x: pt.x, z: pt.z, hw: p.hw, tx: tg.x, tz: tg.z, id: p.id, u });
    }
  });
  const MG = { min: -125, cell: 0.5, n: 500 };
  const clearGrid = new Float32Array(MG.n * MG.n).fill(99);
  pathSamples.forEach((s) => {
    const R = Math.ceil((s.hw + 5) / MG.cell), cx = Math.floor((s.x - MG.min) / MG.cell), cz = Math.floor((s.z - MG.min) / MG.cell);
    for (let i = -R; i <= R; i++) for (let j = -R; j <= R; j++) {
      const gx = cx + i, gz = cz + j; if (gx < 0 || gz < 0 || gx >= MG.n || gz >= MG.n) continue;
      const px = MG.min + (gx + 0.5) * MG.cell, pz = MG.min + (gz + 0.5) * MG.cell;
      const d = Math.hypot(px - s.x, pz - s.z) - s.hw, k = gz * MG.n + gx;
      if (d < clearGrid[k]) clearGrid[k] = d;
    }
  });
  const clearance = (x, z) => {
    const gx = Math.floor((x - MG.min) / MG.cell), gz = Math.floor((z - MG.min) / MG.cell);
    if (gx < 0 || gz < 0 || gx >= MG.n || gz >= MG.n) return 99;
    return clearGrid[gz * MG.n + gx];
  };

  /* ---------------------------------------------------------------- zones */
  const ZONES = [
    { id: 'rose', x: -23, z: 24, r: 12, gap: 0.74, border: true },
    { id: 'tulip', x: 23, z: 26, r: 12, gap: 0.66, border: true },
    { id: 'sun', x: 37, z: -10, r: 13.5, gap: 0.95 },
    { id: 'lav', x: -37, z: -9, r: 13.5, gap: 0.5, bands: true },
    { id: 'orchid', x: -19, z: -36, r: 10.5, gap: 0.78 },
    { id: 'tropic', x: 21, z: -36, r: 12, gap: 0.9 },
    { id: 'white', x: 0, z: -44, r: 10, gap: 0.72, border: true },
    { id: 'pink', x: -46, z: 14, r: 11.5, gap: 0.76 },
    { id: 'wild', x: 49, z: 14, r: 11.5, gap: 0.62 },
    { id: 'wild', x: -52, z: -27, r: 12, gap: 0.62 },
    { id: 'wild', x: 53, z: -38, r: 10.5, gap: 0.62 },
    { id: 'wild', x: -11, z: 55, r: 13, gap: 0.55, open: true },
    { id: 'wild', x: 12, z: 55, r: 12.5, gap: 0.55, open: true },
    { id: 'wild', x: 0, z: 72, r: 10, gap: 0.6, open: true },
  ];
  ZONES.forEach((z, i) => { z.i = i; z.ph = [i * 1.7 + 0.3, i * 2.3 + 1.1, i * 0.9 + 2.2]; });
  const zoneR = (z, a) => z.r * (1 + 0.2 * Math.sin(2 * a + z.ph[0]) + 0.13 * Math.sin(3 * a + z.ph[1]) + 0.07 * Math.sin(5 * a + z.ph[2]));
  const zoneIn = (z, x, zz) => { const dx = x - z.x, dz = zz - z.z; return zoneR(z, Math.atan2(dz, dx)) - Math.hypot(dx, dz); };
  const inAnyBed = (x, z) => { for (let i = 0; i < ZONES.length; i++) if (zoneIn(ZONES[i], x, z) > -0.5) return true; return false; };

  /* ----------------------------------------------------------- materials */
  function windify(mat, strength, key) {
    mat.onBeforeCompile = (sh) => {
      sh.uniforms.uTime = uTime; sh.uniforms.uWind = { value: strength };
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', '#include <common>\nattribute float aBend;\nuniform float uTime;\nuniform float uWind;')
        .replace('#include <project_vertex>', `
          vec4 mvPosition = vec4( transformed, 1.0 );
          vec2 ip = vec2(0.0);
          #ifdef USE_INSTANCING
            mvPosition = instanceMatrix * mvPosition;
            ip = instanceMatrix[3].xz;
          #endif
          float wph = ip.x*0.31 + ip.y*0.23;
          float wg = sin(uTime*1.3 + ip.x*0.09 + ip.y*0.07)*0.6 + sin(uTime*2.7 + wph)*0.4;
          float gust = 0.5 + 0.5*sin(uTime*0.35 + ip.x*0.02 - ip.y*0.015);
          mvPosition.xz += vec2(0.10 + wg*0.10*(0.6+gust), 0.04 + wg*0.05) * aBend * uWind;
          mvPosition = modelViewMatrix * mvPosition;
          gl_Position = projectionMatrix * mvPosition;`);
    };
    mat.customProgramCacheKey = () => 'wind' + key;
    return mat;
  }
  const flowerMat = windify(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), 1.0, 'f');
  const bushMat = windify(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), 0.16, 'b');
  const grassMat = windify(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), 1.5, 'g');
  const carpetMat = windify(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), 1.0, 'c');

  /* --------------------------------------------------------------- terrain */
  setLoad(0.03, 'Laying the lawn…');
  await tick();
  function grassTexture() {
    const c = document.createElement('canvas'); c.width = c.height = 512;
    const g = c.getContext('2d'), R = rng(5);
    g.fillStyle = '#5a8f3a'; g.fillRect(0, 0, 512, 512);
    const cols = ['#4a8030', '#6aa044', '#7cb04c', '#3f7428', '#8abc54', '#5c9a3a'];
    for (let i = 0; i < 9000; i++) {
      g.strokeStyle = cols[Math.floor(R() * cols.length)]; g.globalAlpha = 0.35 + R() * 0.4; g.lineWidth = 1 + R() * 1.4;
      const x = R() * 512, y = R() * 512, a = -Math.PI / 2 + (R() - 0.5) * 1.2, l = 4 + R() * 9;
      for (const ox of [-512, 0, 512]) for (const oy of [-512, 0, 512]) { if (ox && (x + ox < -20 || x + ox > 532)) continue; g.beginPath(); g.moveTo(x + ox, y + oy); g.lineTo(x + ox + Math.cos(a) * l, y + oy + Math.sin(a) * l); g.stroke(); }
    }
    g.globalAlpha = 1;
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(64, 64); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    return t;
  }
  const TS = 300, TN = 190;
  const tg = new THREE.PlaneGeometry(TS, TS, TN, TN); tg.rotateX(-Math.PI / 2);
  {
    const p = tg.attributes.position, col = new Float32Array(p.count * 3), cA = new THREE.Color('#79ad48'), cB = new THREE.Color('#4f8a33'), cC = new THREE.Color('#9bbd54'), tmp = new THREE.Color();
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i), y = groundH(x, z); p.setY(i, y);
      const n = fbm(x * 0.05 + 3, z * 0.05), m = fbm(x * 0.13, z * 0.13 + 9);
      tmp.copy(cA).lerp(cB, clamp((n - 0.3) * 2.2, 0, 1)).lerp(cC, clamp((m - 0.55) * 2.5, 0, 0.7));
      const pi = pondIn(x, z); if (pi > -2.5) tmp.lerp(new THREE.Color('#5a6a3a'), sstep(-2.5, 1, pi) * 0.7);
      const cl = clearance(x, z); if (cl < 1.2) tmp.lerp(new THREE.Color('#b9a37a'), sstep(1.2, -0.2, cl) * 0.9);
      col[i * 3] = tmp.r; col[i * 3 + 1] = tmp.g; col[i * 3 + 2] = tmp.b;
    }
    tg.setAttribute('color', new THREE.BufferAttribute(col, 3)); tg.computeVertexNormals();
  }
  const terrain = new THREE.Mesh(tg, new THREE.MeshLambertMaterial({ vertexColors: true, map: grassTexture() }));
  terrain.receiveShadow = true; scene.add(terrain);
  const far = new THREE.Mesh(new THREE.PlaneGeometry(3000, 3000).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: '#6a9a48' }));
  far.position.y = -0.12; scene.add(far);

  /* ---------------------------------------------------------- path surface */
  {
    const verts = [], cols = [], idx = []; let base = 0;
    PATHS.forEach((p) => {
      const c = curves[p.id], n = Math.ceil(c.getLength() / 0.6);
      for (let i = 0; i <= n; i++) {
        const u = i / n, pt = c.getPointAt(u), tg2 = c.getTangentAt(u), nx = -tg2.z, nz = tg2.x, w = p.hw * 1.12;
        for (const s of [-1, 1]) { const x = pt.x + nx * w * s, z = pt.z + nz * w * s; verts.push(x, groundH(x, z) + 0.035, z); const k = 0.82 + fbm(x * 0.5, z * 0.5) * 0.2; cols.push(0.62 * k, 0.5 * k, 0.34 * k); }
        if (i < n) { const a = base + i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
      }
      base += (n + 1) * 2;
    });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3)); g.setIndex(idx); g.computeVertexNormals();
    const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); m.receiveShadow = true; scene.add(m);
    // flagstones
    const R = rng(77), stones = [];
    pathSamples.forEach((s, i) => { if (i % 2) return; for (let k = 0; k < 2; k++) { const off = (R() * 2 - 1) * s.hw * 0.85; stones.push([s.x - s.tz * off, s.z + s.tx * off, R() * 3.14, 0.3 + R() * 0.32]); } });
    const sg = new THREE.CylinderGeometry(1, 1.05, 0.1, 7); sg.translate(0, 0.05, 0);
    const im = new THREE.InstancedMesh(sg, new THREE.MeshLambertMaterial({ color: 0xffffff }), stones.length), d = new THREE.Object3D(), cc = new THREE.Color();
    stones.forEach((s, i) => { d.position.set(s[0], groundH(s[0], s[1]) + 0.03, s[1]); d.rotation.set(0, s[2], 0); d.scale.set(s[3] * (1 + R() * 0.3), 0.7 + R() * 0.6, s[3] * (1 + R() * 0.3)); d.updateMatrix(); im.setMatrixAt(i, d.matrix); const k = 0.62 + R() * 0.3; cc.setRGB(0.78 * k, 0.74 * k, 0.68 * k); im.setColorAt(i, cc); });
    im.receiveShadow = true; scene.add(im);
  }

  /* ----------------------------------------------------------- pond water */
  {
    const shape = new THREE.Shape(); const N = 72;
    for (let i = 0; i <= N; i++) { const a = (i / N) * Math.PI * 2, r = pondR(a) + 0.35; const x = POND.x + Math.cos(a) * r, y = POND.z + Math.sin(a) * r; if (i) shape.lineTo(x, y); else shape.moveTo(x, y); }
    const wg = new THREE.ShapeGeometry(shape, 1); wg.rotateX(Math.PI / 2); // shape y -> world z
    const pos = wg.attributes.position, uv = new Float32Array(pos.count * 2);
    for (let i = 0; i < pos.count; i++) { uv[i * 2] = pos.getX(i) * 0.12; uv[i * 2 + 1] = pos.getZ(i) * 0.12; }
    wg.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    const nc = document.createElement('canvas'); nc.width = nc.height = 256; const ng = nc.getContext('2d'), im = ng.createImageData(256, 256);
    const hgt = (x, y) => Math.sin(x * 0.19 + Math.sin(y * 0.11) * 2) * 0.5 + Math.sin(y * 0.23 + x * 0.07) * 0.5 + Math.sin((x + y) * 0.37) * 0.3;
    for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) {
      const k = Math.PI * 2 / 256 * 8; const dx = (hgt((x + 1) * k, y * k) - hgt((x - 1) * k, y * k)), dy = (hgt(x * k, (y + 1) * k) - hgt(x * k, (y - 1) * k));
      const l = Math.hypot(dx * 1.2, dy * 1.2, 1), i = (y * 256 + x) * 4; im.data[i] = (-dx * 1.2 / l * 0.5 + 0.5) * 255; im.data[i + 1] = (-dy * 1.2 / l * 0.5 + 0.5) * 255; im.data[i + 2] = (1 / l * 0.5 + 0.5) * 255; im.data[i + 3] = 255;
    }
    ng.putImageData(im, 0, 0);
    const nt = new THREE.CanvasTexture(nc); nt.wrapS = nt.wrapT = THREE.RepeatWrapping;
    const wm = new THREE.MeshStandardMaterial({ color: '#2f7f8f', roughness: 0.06, metalness: 0.0, transparent: true, opacity: 0.88, normalMap: nt, normalScale: new THREE.Vector2(0.45, 0.45), envMap: scene.environment, envMapIntensity: 1.3 });
    const water = new THREE.Mesh(wg, wm); water.position.y = WATER_Y; scene.add(water); water.userData.nt = nt; scene.userData.water = water;
  }

  /* ------------------------------------------------------- geometry cache */
  const geoCache = new Map();
  const getGeo = (sp, vi, lod) => {
    const k = sp.name + '|' + (vi == null ? '' : vi) + '|' + (lod ? 1 : 0);
    let g = geoCache.get(k);
    if (!g) { g = NS.build(THREE, sp, vi, 9100 + SP.indexOf(sp) * 31 + (vi || 0) * 7, lod); geoCache.set(k, g); }
    return g;
  };

  /* Level-of-detail + per-instance frustum culling.  Every plant variety is one
     LODGroup = two InstancedMeshes (detailed / simplified).  Each frame the visible
     instances are sorted into the right mesh, so the GPU only draws what you can see. */
  const lodGroups = [];
  class LODGroup {
    constructor(geoHi, geoLo, mat, mats, cols, scales, o) {
      this.n = scales.length; this.mats = mats; this.cols = cols; this.sc = scales; this.o = o;
      const bs = geoHi.boundingSphere; this.r = bs.radius; this.cy = bs.center.y;
      this.meshes = [geoHi, geoLo].map((g) => {
        const m = new THREE.InstancedMesh(g, mat, this.n);
        m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(this.n * 3), 3);
        m.frustumCulled = false; m.matrixAutoUpdate = false; m.castShadow = !!o.cast; m.receiveShadow = true; m.count = 0;
        m.userData.name = o.name; m.userData.kind = o.kind; scene.add(m); return m;
      });
      lodGroups.push(this);
    }
    update(cx, cy, cz, planes) {
      const n = this.n, M = this.mats, C = this.cols, S = this.sc, hiD2 = this.o.hiD * this.o.hiD, maxD2 = this.o.maxD * this.o.maxD, cull = this.o.cull;
      const H = this.meshes[0], L = this.meshes[1], hm = H.instanceMatrix.array, hc = H.instanceColor.array, lm = L.instanceMatrix.array, lc = L.instanceColor.array;
      let h = 0, l = 0;
      for (let i = 0; i < n; i++) {
        const o = i * 16, sc = S[i], x = M[o + 12], y = M[o + 13] + this.cy * sc, z = M[o + 14];
        const dx = x - cx, dy = y - cy, dz = z - cz, d2 = dx * dx + dy * dy + dz * dz;
        if (d2 > maxD2) continue;
        if (cull) { if (d2 > 4900) { if (i & 3) continue; } else if (d2 > 1900 && (i & 1)) continue; }
        if (cull) { const r = this.r * sc * 1.15; let out = false; for (let p = 0; p < 24; p += 4) if (planes[p] * x + planes[p + 1] * y + planes[p + 2] * z + planes[p + 3] < -r) { out = true; break; } if (out) continue; }
        if (d2 < hiD2) { hm.set(M.subarray(o, o + 16), h * 16); hc[h * 3] = C[i * 3]; hc[h * 3 + 1] = C[i * 3 + 1]; hc[h * 3 + 2] = C[i * 3 + 2]; h++; }
        else { lm.set(M.subarray(o, o + 16), l * 16); lc[l * 3] = C[i * 3]; lc[l * 3 + 1] = C[i * 3 + 1]; lc[l * 3 + 2] = C[i * 3 + 2]; l++; }
      }
      H.count = h; L.count = l;
      H.instanceMatrix.needsUpdate = H.instanceColor.needsUpdate = h > 0; L.instanceMatrix.needsUpdate = L.instanceColor.needsUpdate = l > 0;
    }
  }
  const _frustum = new THREE.Frustum(), _pm = new THREE.Matrix4(), _planes = new Float32Array(24);
  function updateLOD() {
    camera.updateMatrixWorld(); _pm.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); _frustum.setFromProjectionMatrix(_pm);
    for (let i = 0; i < 6; i++) { const p = _frustum.planes[i]; _planes[i * 4] = p.normal.x; _planes[i * 4 + 1] = p.normal.y; _planes[i * 4 + 2] = p.normal.z; _planes[i * 4 + 3] = p.constant; }
    const c = camera.position; for (const g of lodGroups) g.update(c.x, c.y, c.z, _planes);
  }
  const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3();
  function buildGroup(sp, vi, list, o) { // list: [x,y,z,scale,yaw,tx,tz,...]
    const n = list.length / 7, mats = new Float32Array(n * 16), cols = new Float32Array(n * 3), sc = new Float32Array(n), R = rng(n * 17 + SP.indexOf(sp));
    for (let i = 0; i < n; i++) {
      const k = i * 7; _p.set(list[k], list[k + 1], list[k + 2]); _e.set(list[k + 5], list[k + 4], list[k + 6], 'YXZ'); _q.setFromEuler(_e); _s.setScalar(list[k + 3]); _m.compose(_p, _q, _s); _m.toArray(mats, i * 16);
      sc[i] = list[k + 3]; cols[i * 3] = 0.9 + R() * 0.2; cols[i * 3 + 1] = 0.92 + R() * 0.16; cols[i * 3 + 2] = 0.9 + R() * 0.2;
    }
    return new LODGroup(getGeo(sp, vi, false), getGeo(sp, vi, true), o.mat, mats, cols, sc, Object.assign({ name: sp.name, kind: sp.kind }, o));
  }

  /* --------------------------------------------------------------- planting */
  const flowerMeshes = []; const visitTargets = []; const speciesPos = new Map();
  const dummy = new THREE.Object3D(), tmpC = new THREE.Color();
  const groups = new Map();
  const addInst = (sp, vi, zi, x, z, s, yaw, tx, tz, y) => {
    const k = sp.name + '|' + vi;
    let g = groups.get(k); if (!g) { g = { sp, vi, zi, a: [] }; groups.set(k, g); }
    g.a.push(x, y == null ? groundH(x, z) : y, z, s, yaw, tx, tz);
    if (sp.kind === 'herb' && visitTargets.length < 2600 && Math.random() < 0.22) visitTargets.push(new THREE.Vector3(x, groundH(x, z) + sp.h * s * 0.95, z));
    let sl = speciesPos.get(sp.name); if (!sl) speciesPos.set(sp.name, (sl = [])); if (sl.length < 60) sl.push([x, z]);
  };
  const pickVariant = (sp, zone, x, z, R) => {
    if (!sp.vars) return null;
    if (sp.vz && sp.vz[zone.id] != null) return sp.vz[zone.id];
    return Math.max(0, Math.min(sp.vars.length - 1, Math.floor((fbm(x * 0.17 + 40, z * 0.17 + zone.i) * 1.6 - 0.3 + (R() - 0.5) * 0.5) * sp.vars.length)));
  };

  async function plantZones() {
    const bigHash = new Map(); // positions of trees/shrubs/arches to keep apart
    const bigOK = (x, z, d) => { const cx = Math.floor(x / 6), cz = Math.floor(z / 6); for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const a = bigHash.get((cx + i) + ',' + (cz + j)); if (a) for (const b of a) if (Math.hypot(b[0] - x, b[1] - z) < Math.max(d, b[2])) return false; } return true; };
    const bigAdd = (x, z, d) => { const k = Math.floor(x / 6) + ',' + Math.floor(z / 6); (bigHash.get(k) || bigHash.set(k, []).get(k)).push([x, z, d]); };
    const sumR2 = {}; ZONES.forEach((z) => { sumR2[z.id] = (sumR2[z.id] || 0) + z.r * z.r; });
    for (let zi = 0; zi < ZONES.length; zi++) {
      const zone = ZONES[zi], R = rng(1000 + zi * 77), area = Math.PI * zone.r * zone.r * 0.85;
      setLoad(0.1 + 0.4 * (zi / ZONES.length), 'Planting the ' + (zone.id === 'wild' ? 'wildflower meadow' : zone.id + ' garden') + '…');
      await tick();
      /* herbs */
      const pool = SP.filter((s) => s.kind === 'herb' && s.zones[zone.id]);
      if (pool.length) {
        const order = pool.slice().sort(() => R() - 0.5), cum = []; let tot = 0; order.forEach((s) => { tot += s.zones[zone.id]; cum.push(tot); });
        const pickW = (u) => { const t = u * tot; for (let i = 0; i < cum.length; i++) if (t <= cum[i]) return order[i]; return order[order.length - 1]; };
        const target = Math.round(area / (zone.gap * zone.gap) * 0.95 * Q.flower), grid = new Map(), cs = zone.gap; let placed = 0, tries = 0;
        const band = zone.bands ? R() * 3 : 0;
        while (placed < target && tries < target * 14) {
          tries++;
          const a = R() * Math.PI * 2, rr = zoneR(zone, a) * Math.sqrt(R()), x = zone.x + Math.cos(a) * rr, z = zone.z + Math.sin(a) * rr;
          if (clearance(x, z) < 0.62 || pondIn(x, z) > -2.2) continue;
          if (zone.bands) { const w = 0.5 + 0.5 * Math.sin((x * Math.cos(band) + z * Math.sin(band)) * 0.42 + fbm(x * 0.06, z * 0.06) * 6); if (w < 0.32) continue; }
          const gx = Math.floor(x / cs), gz = Math.floor(z / cs); let ok = true;
          for (let i = -1; i <= 1 && ok; i++) for (let j = -1; j <= 1 && ok; j++) { const l = grid.get((gx + i) + ',' + (gz + j)); if (l) for (const q of l) if ((q[0] - x) ** 2 + (q[1] - z) ** 2 < cs * cs * 0.8) { ok = false; break; } }
          if (!ok) continue;
          const key = gx + ',' + gz; (grid.get(key) || grid.set(key, []).get(key)).push([x, z]);
          const inner = clamp(zoneIn(zone, x, z) / (zone.r * 0.6), 0, 1);
          let sp; if (R() < 0.74) { const f = clamp((fbm(x * 0.085 + zi * 13, z * 0.085) - 0.27) / 0.46, 0, 0.999); sp = pickW(f); } else sp = pickW(R());
          const vi = pickVariant(sp, zone, x, z, R), s = lerp(0.82, 1.22, R()) * lerp(0.7, 1.1, inner) * (sp.sc ? lerp(sp.sc[0], sp.sc[1], 0.5) : 1);
          addInst(sp, vi, zi, x, z, s, R() * 6.283, (R() - 0.5) * 0.12, (R() - 0.5) * 0.12);
          placed++;
        }
      }
      /* shrubs, trees, arches (counts per zone) */
      const big = SP.filter((s) => s.kind === 'shrub' || s.kind === 'tree');
      for (const sp of big) {
        let cnt = sp.zones[zone.id]; if (!cnt || zone.open) continue;
        cnt = cnt * (zone.r * zone.r / sumR2[zone.id]) * Q.trees; cnt = cnt >= 1 ? Math.round(cnt) : (R() < cnt ? 1 : 0); if (!cnt) continue;
        const gap = sp.kind === 'tree' ? 5.5 : 2.4, minClear = sp.kind === 'tree' ? 2.6 : 1.7;
        for (let k = 0, t = 0; k < cnt && t < 80; t++) {
          const a = R() * Math.PI * 2, rr = zoneR(zone, a) * (sp.kind === 'tree' ? 0.45 + R() * 0.7 : 0.15 + R() * 0.95), x = zone.x + Math.cos(a) * rr, z = zone.z + Math.sin(a) * rr;
          if (clearance(x, z) < minClear || pondIn(x, z) > -3.5 || !bigOK(x, z, gap)) continue;
          bigAdd(x, z, gap); addInst(sp, pickVariant(sp, zone, x, z, R), zi, x, z, lerp(0.85, 1.25, R()), R() * 6.283, 0, 0); k++;
        }
      }
    }
    /* arches over the main path */
    const arches = []; SP.filter((s) => s.kind === 'arch').forEach((sp) => Object.keys(sp.zones).forEach((zk) => { for (let i = 0; i < sp.zones[zk]; i++) arches.push(sp); }));
    const mains = pathSamples.filter((s) => s.id === 'main'), slots = [0.12, 0.26, 0.4, 0.52, 0.64, 0.74, 0.84, 0.92];
    arches.forEach((sp, i) => {
      const s = mains[Math.floor(slots[i % slots.length] * (mains.length - 1))];
      if (!s) return; if (i >= slots.length) return;
      addInst(sp, null, 0, s.x, s.z, 1, Math.atan2(-s.tx, -s.tz), 0, 0);
    });
    /* pond plants */
    const lotus = SP.find((s) => s.name === 'Lotus'), lily = SP.find((s) => s.name === 'Water Lily'), R2 = rng(4242);
    for (let i = 0, n = 0; n < 34 && i < 600; i++) {
      const a = R2() * 6.283, d = R2() * 8, x = POND.x + Math.cos(a) * d, z = POND.z + Math.sin(a) * d; if (pondIn(x, z) < 1.4) continue;
      addInst(lotus, R2() < 0.7 ? 0 : 1, 99, x, z, lerp(0.8, 1.25, R2()), R2() * 6.283, 0, 0, WATER_Y - 0.1); n++;
    }
    for (let i = 0, n = 0; n < 90 && i < 1200; i++) {
      const a = R2() * 6.283, d = R2() * 9.5, x = POND.x + Math.cos(a) * d, z = POND.z + Math.sin(a) * d; if (pondIn(x, z) < 0.6) continue;
      addInst(lily, Math.floor(R2() * 3), 98, x, z, lerp(0.7, 1.5, R2()), R2() * 6.283, 0, 0, WATER_Y + 0.0); n++;
    }
  }
  await plantZones();

  setLoad(0.55, 'Growing 100 varieties of flowers…');
  await tick();
  let built = 0; const gl = Array.from(groups.values());
  for (const g of gl) {
    const k = g.sp.kind, big = k === 'tree' || k === 'shrub' || k === 'arch';
    const o = { mat: k === 'herb' || k === 'water' ? flowerMat : bushMat, cast: big, cull: !big, hiD: k === 'tree' ? 32 : big ? 24 : k === 'water' ? 26 : 10.5, maxD: big ? 175 : 90 };
    const grp = buildGroup(g.sp, g.vi, g.a, o); grp.sp = g.sp;
    if (++built % 12 === 0) { setLoad(0.55 + 0.2 * (built / gl.length)); await tick(); }
  }

  /* ----------------------------------------------- grass, carpet, scenery */
  setLoad(0.78, 'Sowing the grass…');
  await tick();
  const grassGeo = NS.grassGeo(THREE), carpetGeo = NS.carpetGeo(THREE);
  const grassMeshes = [];
  const tileList = [];
  {
    const TILE = 20, R = rng(321), colG = new THREE.Color();
    const carpetPal = [[1, 1, 1], [1, 0.85, 0.35], [1, 0.62, 0.8], [0.78, 0.68, 1], [0.62, 0.78, 1], [1, 0.7, 0.45]];
    for (let tx = -110; tx < 110; tx += TILE) for (let tz = -110; tz < 110; tz += TILE) {
      const cx = tx + TILE / 2, cz = tz + TILE / 2, cr = Math.hypot(cx, cz); if (cr > 118) continue;
      const dens = Q.grass * lerp(1.0, 0.35, sstep(55, 105, cr)), want = Math.round(TILE * TILE * dens), gm = [], cm = [];
      for (let i = 0; i < want; i++) {
        const x = tx + R() * TILE, z = tz + R() * TILE; if (clearance(x, z) < 0.15 || pondIn(x, z) > 0.2) continue;
        const bed = inAnyBed(x, z), h = (bed ? 0.38 : 0.75) * (0.55 + R() * 0.8) * (1 + 0.3 * fbm(x * 0.1, z * 0.1));
        gm.push(x, z, h, R() * 6.283, 0.8 + R() * 0.8, fbm(x * 0.07, z * 0.07));
      }
      if (gm.length) {
        const n = gm.length / 6, im = new THREE.InstancedMesh(grassGeo, grassMat, n);
        for (let i = 0; i < n; i++) { const o = i * 6; dummy.position.set(gm[o], groundH(gm[o], gm[o + 1]) - 0.02, gm[o + 1]); dummy.rotation.set(0, gm[o + 3], 0); dummy.scale.set(gm[o + 4], gm[o + 2], 1); dummy.updateMatrix(); im.setMatrixAt(i, dummy.matrix);
          const dry = clamp((gm[o + 5] - 0.5) * 2, 0, 1), k = 0.8 + R() * 0.35; colG.setRGB(k * (1 + dry * 0.35), k * (1 + dry * 0.05), k * (0.9 - dry * 0.2)); im.setColorAt(i, colG); }
        im.matrixAutoUpdate = false; im.receiveShadow = true; scene.add(im); grassMeshes.push(im); tileList.push([im, cx, cz, 105]);
      }
      const cw = Math.round(TILE * TILE * 3.2 * Q.carpet * (cr < 100 ? 1 : 0.3));
      for (let i = 0; i < cw; i++) {
        const x = tx + R() * TILE, z = tz + R() * TILE; if (clearance(x, z) < 0.5 || pondIn(x, z) > -0.8) continue;
        const bed = inAnyBed(x, z), drift = fbm(x * 0.12 + 20, z * 0.12 - 5); if (R() > (bed ? 0.45 : 0.9) * clamp((drift - 0.38) * 3.2, 0.05, 1)) continue;
        cm.push(x, z, R() * 6.283, 0.8 + R() * 0.7, Math.floor(clamp(drift * 7.5 + (R() - 0.5) * 1.5, 0, 5.99)));
      }
      if (cm.length) {
        const n = cm.length / 5, im = new THREE.InstancedMesh(carpetGeo, carpetMat, n);
        for (let i = 0; i < n; i++) { const o = i * 5; dummy.position.set(cm[o], groundH(cm[o], cm[o + 1]), cm[o + 1]); dummy.rotation.set((R() - 0.5) * 0.2, cm[o + 2], (R() - 0.5) * 0.2); dummy.scale.setScalar(cm[o + 3] * 1.1); dummy.updateMatrix(); im.setMatrixAt(i, dummy.matrix); const p = carpetPal[cm[o + 4]]; const j = 0.9 + R() * 0.15; colG.setRGB(p[0] * j, p[1] * j, p[2] * j); im.setColorAt(i, colG); }
        im.matrixAutoUpdate = false; im.receiveShadow = true; scene.add(im); tileList.push([im, cx, cz, 70]);
      }
    }
    // reeds around the pond
    const reeds = []; for (let i = 0; i < 260; i++) { const a = R() * 6.283, pr = pondR(a) + (R() * 1.6 - 0.9), x = POND.x + Math.cos(a) * pr, z = POND.z + Math.sin(a) * pr; if (clearance(x, z) < 0.3) continue; reeds.push([x, z, R() * 6.283, 1.6 + R() * 1.8, 0.6 + R() * 0.6]); }
    const im = new THREE.InstancedMesh(grassGeo, grassMat, reeds.length), c2 = new THREE.Color();
    reeds.forEach((r, i) => { dummy.position.set(r[0], groundH(r[0], r[1]) - 0.05, r[1]); dummy.rotation.set(0, r[2], 0); dummy.scale.set(r[4] * 1.6, r[3], 1); dummy.updateMatrix(); im.setMatrixAt(i, dummy.matrix); c2.setRGB(0.9 + R() * 0.3, 0.9 + R() * 0.2, 0.7 + R() * 0.2); im.setColorAt(i, c2); });
    im.matrixAutoUpdate = false; im.frustumCulled = true; scene.add(im);
  }

  setLoad(0.86, 'Planting the trees…');
  await tick();
  const sceneryMat = bushMat;
  function scatter(kind, count, place, opts) {
    const R = rng(opts.seed * 7 + 1), pts = [], list = [];
    for (let t = 0; pts.length < count && t < count * 60; t++) { const p = place(R); if (!p) continue; if (opts.minD && !pts.every((q) => (q[0] - p[0]) ** 2 + (q[1] - p[1]) ** 2 > opts.minD * opts.minD)) continue; pts.push(p); }
    pts.forEach((p) => list.push(p[0], groundH(p[0], p[1]) - 0.05, p[1], opts.s[0] + R() * (opts.s[1] - opts.s[0]), R() * 6.283, 0, 0));
    if (!pts.length) return;
    const n = pts.length, mats = new Float32Array(n * 16), cols = new Float32Array(n * 3), sc = new Float32Array(n);
    for (let i = 0; i < n; i++) { const k = i * 7; _p.set(list[k], list[k + 1], list[k + 2]); _e.set(0, list[k + 4], 0, 'YXZ'); _q.setFromEuler(_e); _s.setScalar(list[k + 3]); _m.compose(_p, _q, _s); _m.toArray(mats, i * 16); sc[i] = list[k + 3]; const c = 0.85 + R() * 0.3; cols[i * 3] = c; cols[i * 3 + 1] = c * (0.95 + R() * 0.1); cols[i * 3 + 2] = c * 0.95; }
    new LODGroup(NS.buildScenery(THREE, kind, opts.seed, false), NS.buildScenery(THREE, kind, opts.seed, true), sceneryMat, mats, cols, sc, { name: kind, kind: 'scenery', cast: opts.shadow !== false, cull: false, hiD: opts.hiD || 40, maxD: 190 });
  }
  const ring = (r0, r1) => (R) => { const a = R() * 6.283, r = r0 + R() * (r1 - r0), x = Math.cos(a) * r, z = Math.sin(a) * r; return x * x + z * z > 0 ? [x, z] : null; };
  const nT = (n) => Math.round(n * Q.trees);
  const away = (r0, r1) => (R) => { const p = ring(r0, r1)(R); return p && !(Math.abs(p[0]) < 30 && p[1] > 36) && clearance(p[0], p[1]) > 5 ? p : null; };
  scatter('conifer', nT(80), away(74, 106), { seed: 11, s: [0.9, 1.7], minD: 4.5, hiD: 40 });
  scatter('conifer', nT(18), away(60, 74), { seed: 12, s: [0.6, 1.0], minD: 6, hiD: 60 });
  scatter('oak', nT(36), away(58, 98), { seed: 13, s: [0.8, 1.3], minD: 9 });
  scatter('birch', nT(22), away(50, 90), { seed: 14, s: [0.8, 1.2], minD: 7 });
  scatter('oak', nT(10), (R) => { const a = R() * 6.283, r = 12 + R() * 36, x = Math.cos(a) * r + (R() - 0.5) * 20, z = Math.sin(a) * r * 0.9 + 8; return clearance(x, z) > 5 && pondIn(x, z) < -8 && !inAnyBed(x, z) && !(Math.abs(x) < 26 && z > 36) ? [x, z] : null; }, { seed: 15, s: [0.6, 0.9], minD: 14 });
  scatter('bush', nT(150), (R) => { const a = R() * 6.283, r = 6 + R() * 85, x = Math.cos(a) * r, z = Math.sin(a) * r; return clearance(x, z) > 2.3 && pondIn(x, z) < -3 && !inAnyBed(x, z) && !(Math.abs(x) < 20 && z > 36) ? [x, z] : null; }, { seed: 16, s: [0.7, 1.5], minD: 3.2, hiD: 30 });

  // stone borders around the formal beds, and boulders by the pond
  {
    const g = new THREE.IcosahedronGeometry(0.3, 0); g.scale(1.25, 0.65, 1);
    const R = rng(909), list = [];
    ZONES.filter((z) => z.border).forEach((z) => { const steps = 260; for (let i = 0; i < steps; i++) { const a = (i / steps) * 6.283, r = zoneR(z, a) + 0.45, x = z.x + Math.cos(a) * r, zz = z.z + Math.sin(a) * r; if (clearance(x, zz) < 1.5 || pondIn(x, zz) > -2) continue; list.push([x, zz, R() * 3, 0.8 + R() * 0.5]); } });
    for (let i = 0; i < 70; i++) { const a = R() * 6.283, pr = pondR(a) + 0.1 + R() * 0.9, x = POND.x + Math.cos(a) * pr, z = POND.z + Math.sin(a) * pr; if (clearance(x, z) < 0.8) continue; list.push([x, z, R() * 3, 1.6 + R() * 1.6]); }
    const im = new THREE.InstancedMesh(g, new THREE.MeshLambertMaterial({ color: 0xffffff }), list.length), c = new THREE.Color();
    list.forEach((p, i) => { dummy.position.set(p[0], groundH(p[0], p[1]) + 0.04, p[1]); dummy.rotation.set((R() - 0.5) * 0.3, p[2], (R() - 0.5) * 0.3); dummy.scale.setScalar(p[3]); dummy.updateMatrix(); im.setMatrixAt(i, dummy.matrix); const k = 0.55 + R() * 0.3; c.setRGB(k * 0.95, k * 0.92, k * 0.85); im.setColorAt(i, c); });
    im.castShadow = true; im.receiveShadow = true; scene.add(im);
  }

  /* --------------------------------------------------------------- fauna */
  setLoad(0.93, 'Inviting butterflies, bees and birds…');
  await tick();
  uTime.value = 0;
  const flapMat = (freq, amp, key) => { const m = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, emissive: 0x161210 });
    m.onBeforeCompile = (sh) => { sh.uniforms.uTime = uTime; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aWing; attribute float aPh; uniform float uTime;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        float ph = aPh + instanceMatrix[3].x*0.7 + instanceMatrix[3].z*0.3;
        float fl = sin(uTime*${freq.toFixed(1)} + ph*6.283)*${amp.toFixed(2)};
        transformed.y += aWing*abs(transformed.x)*sin(fl)*1.3;
        transformed.x *= mix(1.0, cos(fl), aWing);`); };
    m.customProgramCacheKey = () => 'flap' + key; return m; };
  const colored = (g, rgb) => { const n = g.attributes.position.count, c = new Float32Array(n * 3); for (let i = 0; i < n; i++) { c[i * 3] = rgb[0]; c[i * 3 + 1] = rgb[1]; c[i * 3 + 2] = rgb[2]; } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g; };
  const withAttr = (g, wing) => { const n = g.attributes.position.count; g.setAttribute('aWing', new THREE.BufferAttribute(new Float32Array(n).fill(wing), 1)); g.setAttribute('aPh', new THREE.BufferAttribute(new Float32Array(n), 1)); return g; };
  const wingGeo = (mirror) => { // butterfly wing pair half
    const s = mirror ? -1 : 1, v = [], c = [], idx = [];
    const up = [[0.02, 0.05], [0.1, 0.32], [0.4, 0.3], [0.44, 0.04], [0.12, -0.02]], lo = [[0.02, 0.0], [0.12, -0.04], [0.38, -0.08], [0.32, -0.34], [0.1, -0.24]];
    [up, lo].forEach((poly, pi) => { const b = v.length / 3; poly.forEach((p, i) => { v.push(p[0] * s, 0, p[1]); const edge = i >= 2 ? 1 : 0.35; c.push(edge, edge, edge); }); for (let i = 1; i < poly.length - 1; i++) idx.push(b, b + i, b + i + 1); });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setIndex(idx); g.computeVertexNormals(); return g; };
  const bflyGeo = (() => { const a = withAttr(wingGeo(false), 1), b = withAttr(wingGeo(true), 1);
    const body = colored(new THREE.CylinderGeometry(0.018, 0.012, 0.38, 5).rotateX(Math.PI / 2), [0.1, 0.07, 0.06]); withAttr(body, 0);
    [a, b, body].forEach((g) => { g.deleteAttribute('uv'); if (g.index === null) { /* cylinder is indexed */ } });
    return mergeGeometries([a, b, body.toNonIndexed ? body : body].map((g) => g.index ? g : g)); })();
  const beeGeo = (() => { const body = new THREE.SphereGeometry(0.5, 8, 6); body.scale(0.62, 0.6, 1); const p = body.attributes.position, c = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) { const z = p.getZ(i), st = Math.sin(z * 14) > 0.1 ? 0.06 : 1; c[i * 3] = st; c[i * 3 + 1] = st * 0.78; c[i * 3 + 2] = st * 0.1; } body.setAttribute('color', new THREE.BufferAttribute(c, 3)); withAttr(body, 0); body.deleteAttribute('uv');
    const w = (s) => { const g = new THREE.PlaneGeometry(0.55, 0.28).rotateX(-Math.PI / 2).translate(s * 0.3, 0.25, 0.02); colored(g, [0.9, 0.95, 1]); withAttr(g, 1); g.deleteAttribute('uv'); return g; };
    return mergeGeometries([body, w(1), w(-1)]); })();
  const birdGeo = (() => { const v = [0, 0, 0.5, 0.18, 0, -0.35, -0.18, 0, -0.35, 0, 0.12, -0.1, 0.08, 0, 0.2, 1.1, 0, -0.15, 0.2, 0, -0.35, -0.08, 0, 0.2, -1.1, 0, -0.15, -0.2, 0, -0.35];
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setIndex([0, 1, 2, 4, 5, 6, 7, 9, 8]); colored(g, [0.12, 0.12, 0.14]); withAttr(g, 1);
    const a = g.attributes.aWing.array; a[0] = a[1] = a[2] = a[3] = 0; g.computeVertexNormals(); return g; })();
  const mkAgents = (geo, mat, n, scale) => { const im = new THREE.InstancedMesh(geo, mat, n); im.frustumCulled = false; const c = new THREE.Color(); for (let i = 0; i < n; i++) { dummy.position.set(0, -50, 0); dummy.updateMatrix(); im.setMatrixAt(i, dummy.matrix); } scene.add(im); return im; };
  const nB = Math.round(34 * Q.fauna), nBee = Math.round(30 * Q.fauna), nBird = Math.round(16 * Q.fauna);
  const bflies = mkAgents(bflyGeo, flapMat(22, 0.7, 'b'), nB), bees = mkAgents(beeGeo, flapMat(120, 0.6, 'e'), nBee), birds = mkAgents(birdGeo, flapMat(5.5, 0.55, 'd'), nBird);
  const bfPal = [[1, 0.55, 0.12], [1, 0.9, 0.2], [0.3, 0.55, 1], [1, 0.4, 0.7], [0.95, 0.95, 1], [0.7, 0.4, 1], [1, 0.3, 0.2]];
  { const c = new THREE.Color(); for (let i = 0; i < nB; i++) { const p = bfPal[i % bfPal.length]; c.setRGB(p[0], p[1], p[2]); bflies.setColorAt(i, c); } for (let i = 0; i < nBee; i++) { c.setRGB(1, 1, 1); bees.setColorAt(i, c); } for (let i = 0; i < nBird; i++) { const k = 0.6 + Math.random() * 0.5; c.setRGB(k, k, k); birds.setColorAt(i, c); } }
  const mkAgent = (speed, spread) => { const t = visitTargets[Math.floor(Math.random() * visitTargets.length)] || new THREE.Vector3(0, 1, 40); return { p: t.clone().add(new THREE.Vector3((Math.random() - 0.5) * 8, 2 + Math.random() * 2, (Math.random() - 0.5) * 8)), v: new THREE.Vector3(), tgt: t.clone(), hover: 0, speed: speed * (0.8 + Math.random() * 0.4), ph: Math.random() * 100, spread, yaw: Math.random() * 6.28 }; };
  const bAg = Array.from({ length: nB }, () => mkAgent(2.0, 0.5)), beeAg = Array.from({ length: nBee }, () => mkAgent(3.2, 1.0));
  const nearTarget = (p) => { let best = null, bd = 1e9; for (let k = 0; k < 7; k++) { const t = visitTargets[Math.floor(Math.random() * visitTargets.length)]; if (!t) continue; const d = t.distanceToSquared(p) + Math.random() * 120; if (d < bd) { bd = d; best = t; } } return best; };
  const tv = new THREE.Vector3(), q = new THREE.Quaternion(), eul = new THREE.Euler(), one = new THREE.Vector3(1, 1, 1), sv = new THREE.Vector3(), m4 = new THREE.Matrix4();
  function stepAgent(a, dt, t, size, bob) {
    if (!a.tgt) return;
    tv.copy(a.tgt); tv.y += 0.25;
    if (a.hover > 0) { a.hover -= dt; tv.x += Math.sin(t * 2 + a.ph) * 0.25 * a.spread; tv.z += Math.cos(t * 2.3 + a.ph) * 0.25 * a.spread; tv.y += Math.sin(t * 3 + a.ph) * 0.1; }
    tv.sub(a.p); const d = tv.length();
    if (a.hover <= 0 && d < 0.5) { a.hover = 1.8 + Math.random() * 3.5; }
    if (a.hover <= 0 && d < 0.5 + 1e-6) { /* arrived */ }
    if (a.hover > 0 && a.hover - dt <= 0) { const n = nearTarget(a.p); if (n) a.tgt = n; }
    const sp = Math.min(a.speed * (a.hover > 0 ? 0.6 : 1), d / Math.max(dt, 1e-3) * 0.9);
    if (d > 0.01) tv.multiplyScalar(1 / d);
    a.v.lerp(tv.multiplyScalar(sp), Math.min(1, dt * 3));
    a.v.x += Math.sin(t * 1.7 + a.ph) * 0.5 * a.spread * dt * 4; a.v.z += Math.cos(t * 1.3 + a.ph * 1.7) * 0.5 * a.spread * dt * 4;
    a.p.addScaledVector(a.v, dt);
    const gy = groundH(a.p.x, a.p.z) + 0.4; if (a.p.y < gy) a.p.y = gy;
    const sy = a.p.y + Math.sin(t * bob + a.ph) * 0.12;
    const hy = Math.atan2(a.v.x, a.v.z); a.yaw += ((((hy - a.yaw) % 6.283) + 9.425) % 6.283 - 3.1415) * Math.min(1, dt * 4);
    eul.set(0.15 + Math.sin(t * 2 + a.ph) * 0.1, a.yaw, Math.sin(t * 1.5 + a.ph) * 0.25, 'YXZ'); q.setFromEuler(eul);
    sv.set(size, size, size); m4.compose(tv.set(a.p.x, sy, a.p.z), q, sv); return m4;
  }
  const birdAg = Array.from({ length: nBird }, (_, i) => ({ r: 45 + Math.random() * 55, a: Math.random() * 6.283, w: (0.03 + Math.random() * 0.03) * (i % 2 ? 1 : -1), h: 28 + Math.random() * 38, ph: Math.random() * 6 }));

  /* --------------------------------------------------- petals and pollen */
  const petalGeo = NS.petalGeo(THREE); petalGeo.deleteAttribute('aBend');
  const petalMat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, emissive: 0x201014 });
  const uCenter = { value: new THREE.Vector3() };
  petalMat.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = uTime; sh.uniforms.uCenter = uCenter;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aSeed; uniform float uTime; uniform vec3 uCenter;')
      .replace('#include <project_vertex>', `
        vec4 mvPosition = instanceMatrix * vec4(transformed, 1.0);
        float tt = uTime*(0.6+aSeed.w*0.8) + aSeed.x*30.0;
        float a1 = tt*1.7, a2 = tt*1.3;
        mvPosition.xz = mat2(cos(a1),-sin(a1),sin(a1),cos(a1))*mvPosition.xz;
        mvPosition.xy = mat2(cos(a2),-sin(a2),sin(a2),cos(a2))*mvPosition.xy;
        vec3 box = vec3(64.0, 15.0, 64.0);
        vec3 p0 = aSeed.xyz*box;
        p0.y = mod(p0.y - uTime*(0.45+aSeed.w*0.55), box.y);
        p0.x += sin(uTime*0.7 + aSeed.z*20.0 + p0.y*0.4)*1.6 + uTime*0.8;
        p0.z += cos(uTime*0.6 + aSeed.x*20.0 + p0.y*0.3)*1.3 + uTime*0.35;
        p0.xz = mod(p0.xz - uCenter.xz + box.xz*0.5, box.xz) - box.xz*0.5 + uCenter.xz;
        mvPosition.xyz += p0;
        mvPosition = modelViewMatrix * mvPosition;
        gl_Position = projectionMatrix * mvPosition;`);
  };
  petalMat.customProgramCacheKey = () => 'petal';
  const petals = new THREE.InstancedMesh(petalGeo, petalMat, Q.petals); petals.frustumCulled = false;
  { const seed = new Float32Array(Q.petals * 4), pal = [[1, 0.72, 0.82], [1, 0.9, 0.93], [1, 0.55, 0.7], [1, 0.97, 0.9], [0.95, 0.6, 0.8], [1, 0.85, 0.5]], c = new THREE.Color();
    for (let i = 0; i < Q.petals; i++) { for (let j = 0; j < 4; j++) seed[i * 4 + j] = Math.random(); dummy.position.set(0, 0, 0); dummy.scale.setScalar(0.9 + Math.random() * 1.1); dummy.updateMatrix(); petals.setMatrixAt(i, dummy.matrix); const p = pal[Math.floor(Math.random() * pal.length)]; c.setRGB(p[0], p[1], p[2]); petals.setColorAt(i, c); }
    petalGeo.setAttribute('aSeed', new THREE.InstancedBufferAttribute(seed, 4)); }
  scene.add(petals);
  const pollen = (() => {
    const n = Q.pollen, g = new THREE.BufferGeometry(), s = new Float32Array(n * 4); for (let i = 0; i < s.length; i++) s[i] = Math.random();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('aSeed', new THREE.BufferAttribute(s, 4));
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, uniforms: { uTime, uCenter, uPx: { value: renderer.getPixelRatio() } },
      vertexShader: `attribute vec4 aSeed; uniform float uTime; uniform vec3 uCenter; uniform float uPx; varying float vA;
        void main(){ vec3 box=vec3(50.,9.,50.); vec3 p=aSeed.xyz*box; p.y=mod(p.y+sin(uTime*.3+aSeed.w*30.)*1.5+uTime*.12*(aSeed.w-.4),box.y)+.4;
          p.x+=sin(uTime*.4+aSeed.w*50.)*1.5; p.z+=cos(uTime*.35+aSeed.z*50.)*1.5; p.xz=mod(p.xz-uCenter.xz+box.xz*.5,box.xz)-box.xz*.5+uCenter.xz;
          vec4 mv=viewMatrix*vec4(p,1.); gl_Position=projectionMatrix*mv; vA=.5+.5*sin(uTime*(1.+aSeed.w*2.)+aSeed.x*30.); gl_PointSize=uPx*(60.*(.4+aSeed.w*.8))/max(-mv.z,1.); }`,
      fragmentShader: 'varying float vA; void main(){ float d=length(gl_PointCoord-.5); float a=smoothstep(.5,0.,d); gl_FragColor=vec4(vec3(1.,.82,.45)*a*(.35+vA*.65),a*.6); }' });
    const pts = new THREE.Points(g, m); pts.frustumCulled = false; scene.add(pts); return pts; })();

  /* ---------------------------------------------------------- UI + loop */
  setLoad(0.98, 'Almost there…');
  await tick();
  // guide
  const guide = $('guideList');
  if (guide) {
    SP.slice().sort((a, b) => a.name.localeCompare(b.name)).forEach((s) => {
      const b = document.createElement('button'); b.className = 'chip'; b.textContent = s.name; b.addEventListener('click', () => flyTo(s.name)); guide.appendChild(b);
    });
    $('guideCount').textContent = SP.length;
  }
  function flyTo(name) {
    const l = speciesPos.get(name); if (!l || !l.length) return;
    const p = l[Math.floor(Math.random() * l.length)], gy = groundH(p[0], p[1]); stroll.on = false; intro.on = false; controls.enabled = true;
    const sp = SP.find((s) => s.name === name), big = sp.kind === 'tree' ? 9 : sp.kind === 'arch' ? 6 : sp.kind === 'shrub' ? 5 : 3;
    controls.target.set(p[0], gy + (sp.kind === 'tree' ? 3 : 0.8), p[1]); camera.position.set(p[0] + big * 0.7, gy + Math.max(1.6, big * 0.5), p[1] + big);
    toast(name); $('guide').classList.remove('open');
  }
  let toastT = 0; function toast(t) { const el = $('toast'); el.textContent = '✿ ' + t; el.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('show'), 2400); }

  // click a flower to learn its name
  const ray = new THREE.Raycaster(), mouse = new THREE.Vector2(); let down = null;
  canvas.addEventListener('pointerdown', (e) => { down = [e.clientX, e.clientY, performance.now()]; if (stroll.on) stopStroll(); intro.on = false; });
  canvas.addEventListener('pointerup', (e) => {
    if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 5 || performance.now() - down[2] > 350) return;
    mouse.set((e.clientX / window.innerWidth) * 2 - 1, -(e.clientY / window.innerHeight) * 2 + 1); ray.setFromCamera(mouse, camera); ray.far = 90;
    const o = ray.ray.origin, d = ray.ray.direction; let best = 1e9, name = null;
    for (const g of lodGroups) { if (!g.sp) continue; const M = g.mats;
      for (let i = 0; i < g.n; i++) { const k = i * 16, s = g.sc[i], rr = g.r * s * 0.55, vx = M[k + 12] - o.x, vy = M[k + 13] + g.cy * s - o.y, vz = M[k + 14] - o.z, t = vx * d.x + vy * d.y + vz * d.z; if (t < 0 || t > 90 || t > best) continue; if (vx * vx + vy * vy + vz * vz - t * t < rr * rr) { best = t; name = g.sp.name; } } }
    if (name) toast(name);
  });

  // intro, stroll
  const intro = { on: true, t: 0 }, stroll = { on: false, u: 0, dir: 1 };
  const ease = (t) => t * t * (3 - 2 * t);
  const A0 = new THREE.Vector3(0, 30, 98), A1 = new THREE.Vector3(0, 3.3, 70), T0 = new THREE.Vector3(0, 6, 40), T1 = new THREE.Vector3(0, 2.4, 40);
  function stopStroll() { stroll.on = false; $('btnStroll').classList.remove('on'); controls.enabled = true; controls.target.copy(camera.position).add(camera.getWorldDirection(tv).multiplyScalar(6)); controls.target.y = Math.max(groundH(controls.target.x, controls.target.z) + 1, 1.2); }
  $('btnStroll').addEventListener('click', () => { if (stroll.on) return stopStroll(); stroll.on = true; intro.on = false; controls.enabled = false; $('btnStroll').classList.add('on'); toast('Strolling the garden — touch the screen to stop'); });
  $('btnGuide').addEventListener('click', () => $('guide').classList.toggle('open'));
  $('guideClose').addEventListener('click', () => $('guide').classList.remove('open'));
  $('btnHide').addEventListener('click', () => document.body.classList.toggle('ui-hidden'));
  $('btnQ').textContent = 'Quality: ' + qName;
  $('btnQ').addEventListener('click', () => { const keys = Object.keys(QUALITY), n = keys[(keys.indexOf(qName) + 1) % keys.length]; try { localStorage.setItem('shikha-q', n); } catch (e) { } location.search = '?q=' + n; });
  $('btnFull').addEventListener('click', () => { if (!document.fullscreenElement) document.documentElement.requestFullscreen && document.documentElement.requestFullscreen(); else document.exitFullscreen(); });

  window.addEventListener('resize', () => { camera.aspect = window.innerWidth / window.innerHeight; camera.updateProjectionMatrix(); renderer.setSize(window.innerWidth, window.innerHeight); });

  // adaptive resolution
  const gov = { acc: 0, frames: 0, cool: 60 };
  function governor(dt) {
    gov.acc += dt; gov.frames++;
    if (gov.cool > 0) { gov.cool--; gov.acc = 0; gov.frames = 0; return; }
    if (gov.frames >= 45) {
      const fps = gov.frames / gov.acc, cap = Math.min(window.devicePixelRatio || 1, Q.pr);
      if (fps < 26 && pixelRatio > 0.65) { pixelRatio = Math.max(0.65, pixelRatio - 0.2); renderer.setPixelRatio(pixelRatio); renderer.setSize(window.innerWidth, window.innerHeight); gov.cool = 40; }
      else if (fps > 56 && pixelRatio < cap - 0.01) { pixelRatio = Math.min(cap, pixelRatio + 0.15); renderer.setPixelRatio(pixelRatio); renderer.setSize(window.innerWidth, window.innerHeight); gov.cool = 120; }
      gov.acc = 0; gov.frames = 0;
    }
  }

  const clock = new THREE.Clock(); let started = false, frameN = 0; const look = new THREE.Vector3(), tmp = new THREE.Vector3();
  const mainC = curves.main; const mainLen = mainC.getLength();
  function frame() {
    requestAnimationFrame(frame);
    const dt = Math.min(clock.getDelta(), 0.05); uTime.value += dt; const t = uTime.value;
    if (intro.on) {
      intro.t += dt / 9; const k = ease(clamp(intro.t, 0, 1)); camera.position.lerpVectors(A0, A1, k); controls.target.lerpVectors(T0, T1, k); if (intro.t >= 1) intro.on = false;
      camera.lookAt(controls.target);
    } else if (stroll.on) {
      stroll.u += (stroll.dir * 2.4 * dt) / mainLen; if (stroll.u > 0.985) { stroll.dir = -1; } if (stroll.u < 0.01) { stroll.dir = 1; }
      const u = clamp(stroll.u, 0, 1), p = mainC.getPointAt(u), ahead = mainC.getPointAt(clamp(u + 0.025 * stroll.dir, 0, 1));
      camera.position.set(p.x + Math.sin(t * 1.6) * 0.04, groundH(p.x, p.z) + 1.75 + Math.sin(t * 3.2) * 0.03, p.z);
      look.set(ahead.x + Math.sin(t * 0.3) * 4, groundH(ahead.x, ahead.z) + 1.5 + Math.sin(t * 0.23) * 0.5, ahead.z + Math.cos(t * 0.27) * 2); camera.lookAt(look);
      controls.target.copy(look);
    } else {
      controls.update();
      const gy = groundH(camera.position.x, camera.position.z) + 0.9; if (camera.position.y < gy) camera.position.y = gy;
      const r = Math.hypot(controls.target.x, controls.target.z); if (r > 105) { controls.target.x *= 105 / r; controls.target.z *= 105 / r; }
    }
    uCenter.value.copy(controls.enabled || intro.on ? controls.target : camera.position);
    updateLOD();
    if ((frameN++ & 7) === 0) for (const tl of tileList) tl[0].visible = Math.hypot(tl[1] - camera.position.x, tl[2] - camera.position.z) < tl[3] + 14;
    updateSun();
    const w = scene.userData.water; if (w) { w.userData.nt.offset.x = t * 0.006; w.userData.nt.offset.y = t * 0.004; }
    // fauna
    for (let i = 0; i < nB; i++) { const m = stepAgent(bAg[i], dt, t, 0.75, 3.0); if (m) bflies.setMatrixAt(i, m); }
    for (let i = 0; i < nBee; i++) { const m = stepAgent(beeAg[i], dt, t, 0.32, 6.0); if (m) bees.setMatrixAt(i, m); }
    bflies.instanceMatrix.needsUpdate = true; bees.instanceMatrix.needsUpdate = true;
    for (let i = 0; i < nBird; i++) { const b = birdAg[i]; b.a += b.w * dt; const x = Math.cos(b.a) * b.r, z = Math.sin(b.a) * b.r, y = b.h + Math.sin(t * 0.4 + b.ph) * 2.5; eul.set(0, -b.a + (b.w > 0 ? 0 : Math.PI) + Math.PI, Math.sin(t * 0.5 + b.ph) * 0.3, 'YXZ'); q.setFromEuler(eul); const sc = 1.8; m4.compose(tv.set(x, y, z), q, sv.set(sc, sc, sc)); birds.setMatrixAt(i, m4); }
    birds.instanceMatrix.needsUpdate = true;
    renderer.render(scene, camera);
    if (!started) { started = true; $('loader').classList.add('done'); document.body.classList.add('ready'); setTimeout(() => document.body.classList.add('settled'), 10000); setTimeout(() => $('loader').remove(), 1400); }
    governor(dt);
  }
  setLoad(1, 'Welcome to the garden');
  window.__shikha = { renderer, scene, camera, controls, intro, stroll, species: SP, stats: () => ({ calls: renderer.info.render.calls, tris: renderer.info.render.triangles, groups: lodGroups.length, pr: pixelRatio, q: qName }) };
  frame();
})();
