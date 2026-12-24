import { useEffect, useRef } from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";

const LIGHT_COLORS = [0xffd27a, 0xff6b6b, 0x7ae0c4, 0xff9ad5, 0x9db8ff, 0xfff0c2];
const GIFT_SIZE = [
  { w: 0.86, h: 0.72 },
  { w: 0.7, h: 0.94 },
  { w: 0.96, h: 0.68 },
  { w: 0.74, h: 0.88 },
  { w: 0.9, h: 0.72 },
  { w: 0.78, h: 0.92 },
];
const ORNAMENT_COLORS = [
  { c: 0xf2c14e, m: 0.95, r: 0.15 },
  { c: 0xb3262e, m: 0.55, r: 0.22 },
  { c: 0xe8edf5, m: 0.9, r: 0.13 },
  { c: 0x2f7f8f, m: 0.6, r: 0.24 },
  { c: 0xd96a8f, m: 0.55, r: 0.24 },
  { c: 0xf6e3b4, m: 0.85, r: 0.18 },
];
const WHITE = new THREE.Color(0xffffff);

function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function smoothstep(a, b, x) {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
}

function css(c) {
  return `rgb(${Math.round(c.r * 255)},${Math.round(c.g * 255)},${Math.round(c.b * 255)})`;
}

function makeGlowTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const ctx = c.getContext("2d");
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, "rgba(255,255,255,1)");
  g.addColorStop(0.28, "rgba(255,255,255,0.62)");
  g.addColorStop(0.6, "rgba(255,255,255,0.16)");
  g.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeFlareTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const ctx = c.getContext("2d");
  const img = ctx.createImageData(256, 256);
  const cx = 128;
  const cy = 128;
  for (let y = 0; y < 256; y++) {
    for (let x = 0; x < 256; x++) {
      const dx = x - cx;
      const dy = y - cy;
      const r = Math.hypot(dx, dy);
      const core = Math.exp(-Math.pow(r / 34, 2));
      const rayH = Math.exp(-Math.abs(dy) / 5) * Math.exp(-Math.abs(dx) / 56) * 0.9;
      const rayV = Math.exp(-Math.abs(dx) / 5) * Math.exp(-Math.abs(dy) / 56) * 0.9;
      const d1 = Math.abs(dx + dy) * 0.7071;
      const d2 = Math.abs(dx - dy) * 0.7071;
      const rayD =
        0.5 *
        (Math.exp(-d1 / 4.5) * Math.exp(-r / 26) +
          Math.exp(-d2 / 4.5) * Math.exp(-r / 26));
      const v = Math.min(1, core + rayH + rayV + rayD);
      const i = (y * 256 + x) * 4;
      img.data[i] = 255;
      img.data[i + 1] = 255;
      img.data[i + 2] = 255;
      img.data[i + 3] = Math.round(v * 255);
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeWrapTexture(baseHex, ribbonHex, style, seed) {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const ctx = c.getContext("2d");
  const base = new THREE.Color(baseHex);
  const light = base.clone().lerp(new THREE.Color(0xffffff), 0.3);
  const dark = base.clone().multiplyScalar(0.72);
  const gold = new THREE.Color(ribbonHex).lerp(new THREE.Color(0xffffff), 0.25);
  ctx.fillStyle = css(base);
  ctx.fillRect(0, 0, 256, 256);
  const rand = rng(seed);

  if (style === 0) {
    ctx.save();
    ctx.translate(128, 128);
    ctx.rotate(Math.PI / 4);
    ctx.fillStyle = css(light);
    for (let i = -260; i < 260; i += 46) ctx.fillRect(i, -260, 16, 520);
    ctx.globalAlpha = 0.5;
    ctx.fillStyle = css(gold);
    for (let i = -260; i < 260; i += 46) ctx.fillRect(i + 26, -260, 4, 520);
    ctx.restore();
  } else if (style === 1) {
    ctx.fillStyle = css(light);
    for (let y = 16; y < 256; y += 36) {
      for (let x = 16; x < 256; x += 36) {
        ctx.beginPath();
        ctx.arc(x + ((y / 36) % 2) * 18, y, 8, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.fillStyle = css(gold);
    for (let y = 16; y < 256; y += 36) {
      for (let x = 16; x < 256; x += 36) {
        ctx.beginPath();
        ctx.arc(x + ((y / 36) % 2) * 18, y, 3, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else if (style === 2) {
    ctx.fillStyle = css(light);
    ctx.globalAlpha = 0.35;
    for (let i = 0; i < 256; i += 44) {
      ctx.fillRect(i, 0, 12, 256);
      ctx.fillRect(0, i, 256, 12);
    }
    ctx.fillStyle = css(gold);
    ctx.globalAlpha = 0.65;
    for (let i = 22; i < 256; i += 44) {
      ctx.fillRect(i, 0, 3, 256);
      ctx.fillRect(0, i, 256, 3);
    }
    ctx.globalAlpha = 1;
  } else if (style === 3) {
    for (let i = 0; i < 26; i++) {
      const x = rand() * 256;
      const y = rand() * 256;
      const s = 5 + rand() * 9;
      ctx.strokeStyle = i % 3 === 0 ? css(gold) : css(light);
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(x - s, y);
      ctx.lineTo(x + s, y);
      ctx.moveTo(x, y - s);
      ctx.lineTo(x, y + s);
      ctx.stroke();
    }
  } else if (style === 4) {
    ctx.strokeStyle = css(light);
    ctx.lineWidth = 7;
    ctx.globalAlpha = 0.7;
    for (let y = -10; y < 270; y += 30) {
      ctx.beginPath();
      for (let x = -10; x <= 266; x += 26) {
        const yy = y + ((x / 26) % 2 === 0 ? 0 : 12);
        if (x === -10) ctx.moveTo(x, yy);
        else ctx.lineTo(x, yy);
      }
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  } else {
    ctx.fillStyle = css(light);
    ctx.globalAlpha = 0.55;
    for (let x = 0; x < 256; x += 40) ctx.fillRect(x, 0, 16, 256);
    ctx.fillStyle = css(dark);
    ctx.globalAlpha = 0.5;
    for (let x = 20; x < 256; x += 40) ctx.fillRect(x, 0, 2, 256);
    ctx.fillStyle = css(gold);
    ctx.globalAlpha = 0.85;
    for (let y = 0; y < 256; y += 84) ctx.fillRect(0, y + 30, 256, 3);
    ctx.globalAlpha = 1;
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function makeStarShape(outer, inner) {
  const shape = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const rad = i % 2 === 0 ? outer : inner;
    const a = (i / 10) * Math.PI * 2 + Math.PI / 2;
    const x = Math.cos(a) * rad;
    const y = Math.sin(a) * rad;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();
  return shape;
}

const groundHeight = (x, z) => {
  const d = Math.hypot(x, z);
  const f = smoothstep(7.5, 36, d);
  if (f <= 0) return 0;
  const hills =
    Math.sin(x * 0.16 + 0.5) * Math.cos(z * 0.13) * 1.5 +
    Math.sin(x * 0.06 + 2.1) * Math.cos(z * 0.08 + 1.1) * 3.4;
  return f * (hills + 0.3 * Math.sin(x * 0.9) * Math.cos(z * 0.8));
};

export default function Scene({ gifts, opened, finale, onGiftTap, talking, onSnowmanPoint, onSnowmanTap }) {
  const containerRef = useRef(null);
  const apiRef = useRef(null);
  const cbRef = useRef(onGiftTap);
  cbRef.current = onGiftTap;
  const talkRef = useRef(false);
  talkRef.current = !!talking;
  const pointRef = useRef(onSnowmanPoint);
  pointRef.current = onSnowmanPoint;
  const snowTapRef = useRef(onSnowmanTap);
  snowTapRef.current = onSnowmanTap;

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: "high-performance",
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setClearColor(0x000000, 0);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    container.appendChild(renderer.domElement);

    const canvas = renderer.domElement;
    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x0b1c36, 0.013);

    const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 200);
    camera.position.set(0, 3.4, 12);
    camera.lookAt(0, 2.8, 0);

    let dist = 13;
    const computeCameraDist = () => {
      const a = camera.aspect;
      dist = Math.max(12.0, 2.6 + 7.15 / Math.max(a, 0.3));
    };

    const resize = () => {
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      computeCameraDist();
    };
    computeCameraDist();
    resize();

    // Environment reflections for satin, metal and glass look
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envRT.texture;
    scene.environmentIntensity = 0.42;

    const glowTex = makeGlowTexture();
    const flareTex = makeFlareTexture();

    // ---------- Sky dome ----------
    const srgb = (hex) => new THREE.Color(hex).convertLinearToSRGB();
    const skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      uniforms: {
        cTop: { value: srgb(0x040a18) },
        cMid: { value: srgb(0x0f2750) },
        cHorizon: { value: srgb(0x2a4c80) },
        cGlow: { value: srgb(0x7a4a8c) },
      },
      vertexShader: `
        varying vec3 vDir;
        void main() {
          vDir = position;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform vec3 cTop;
        uniform vec3 cMid;
        uniform vec3 cHorizon;
        uniform vec3 cGlow;
        varying vec3 vDir;
        void main() {
          vec3 d = normalize(vDir);
          float h = clamp(d.y, -0.2, 1.0);
          vec3 col = mix(cHorizon, cMid, smoothstep(0.0, 0.30, h));
          col = mix(col, cTop, smoothstep(0.24, 0.85, h));
          float back = smoothstep(0.1, 0.95, -d.z);
          float band = exp(-pow((h - 0.12) / 0.17, 2.0));
          col += cGlow * band * (0.16 + 0.5 * back);
          float az = atan(d.x, d.z);
          float a = sin(az * 2.3 + h * 8.0) * sin(az * 0.9 - h * 5.0);
          float aur = smoothstep(0.55, 0.95, a) * smoothstep(0.1, 0.34, h) * smoothstep(0.8, 0.38, h);
          col += vec3(0.10, 0.34, 0.30) * aur * 0.55 * back;
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });
    scene.add(new THREE.Mesh(new THREE.SphereGeometry(95, 32, 20), skyMat));

    // ---------- Lights ----------
    scene.add(new THREE.HemisphereLight(0xa8c8ff, 0x263a5c, 0.8));

    const moon = new THREE.DirectionalLight(0xd4e4ff, 1.9);
    moon.position.set(6, 11, 7);
    moon.castShadow = true;
    moon.shadow.mapSize.set(1024, 1024);
    moon.shadow.camera.left = -5.5;
    moon.shadow.camera.right = 5.5;
    moon.shadow.camera.top = 8.5;
    moon.shadow.camera.bottom = -2.5;
    moon.shadow.camera.near = 1;
    moon.shadow.camera.far = 32;
    moon.shadow.bias = -0.0005;
    scene.add(moon);

    const warm = new THREE.PointLight(0xffb066, 22, 0, 2);
    warm.position.set(0, 2.7, 1.5);
    scene.add(warm);

    // Soft fill light on the back side, so the gifts behind the tree stay visible
    const warmBack = new THREE.PointLight(0xffb066, 16, 0, 2);
    warmBack.position.set(0, 2.7, -1.6);
    scene.add(warmBack);

    // ---------- Moon in the sky ----------
    {
      const moonDisc = new THREE.Mesh(
        new THREE.SphereGeometry(1.7, 24, 18),
        new THREE.MeshBasicMaterial({ color: 0xe6efff, fog: false }),
      );
      moonDisc.position.set(-17, 23, -40);
      scene.add(moonDisc);
      const halo = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: glowTex,
          color: 0xbcd4ff,
          transparent: true,
          opacity: 0.55,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          fog: false,
          toneMapped: false,
        }),
      );
      halo.position.copy(moonDisc.position);
      halo.scale.setScalar(11);
      scene.add(halo);
    }

    // ---------- Ground & hills ----------
    const groundMat = new THREE.MeshStandardMaterial({
      color: 0xe4edf9,
      roughness: 0.92,
      metalness: 0,
    });
    const groundGeo = new THREE.PlaneGeometry(150, 150, 72, 72);
    groundGeo.rotateX(-Math.PI / 2);
    {
      const pos = groundGeo.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        pos.setY(i, groundHeight(pos.getX(i), pos.getZ(i)));
      }
      groundGeo.computeVertexNormals();
    }
    const ground = new THREE.Mesh(groundGeo, groundMat);
    ground.receiveShadow = true;
    scene.add(ground);

    const driftMat = new THREE.MeshStandardMaterial({ color: 0xf2f7ff, roughness: 1 });
    const driftGeo = new THREE.SphereGeometry(1, 22, 14);
    const drifts = [
      [-3.6, -0.14, -0.6, 1.7, 0.34, 1.2],
      [3.7, -0.12, -0.8, 1.6, 0.3, 1.1],
      [0, -0.2, -3.1, 2.8, 0.4, 1.4],
      [-3.0, -0.16, 2.2, 1.5, 0.28, 0.85],
      [3.1, -0.16, 2.1, 1.6, 0.28, 0.85],
      [-5.6, -0.2, 2.8, 2.2, 0.34, 1.2],
      [5.8, -0.2, 2.6, 2.2, 0.34, 1.2],
      [-1.9, -0.1, 4.8, 1.7, 0.26, 1.0],
      [2.0, -0.1, 5.0, 1.6, 0.24, 1.0],
    ];
    for (const [x, y, z, sx, sy, sz] of drifts) {
      const d = new THREE.Mesh(driftGeo, driftMat);
      d.position.set(x, y, z);
      d.scale.set(sx, sy, sz);
      d.receiveShadow = true;
      scene.add(d);
    }

    // ---------- Snowman ----------
    let snowman = null;
    let snowArmR = null;
    let snowArmL = null;
    {
      const sm = new THREE.Group();
      sm.position.set(-3.45, 0, 1.3);
      sm.rotation.y = 0.42;
      const snowBody = new THREE.MeshStandardMaterial({ color: 0xf4f8ff, roughness: 0.85 });
      const ball = (r, y) => {
        const m = new THREE.Mesh(new THREE.SphereGeometry(r, 22, 16), snowBody);
        m.position.y = y;
        m.castShadow = true;
        m.receiveShadow = true;
        sm.add(m);
      };
      ball(0.42, 0.38);
      ball(0.3, 0.9);
      ball(0.21, 1.3);
      const coal = new THREE.MeshStandardMaterial({ color: 0x14161c, roughness: 0.5 });
      const eyeGeo = new THREE.SphereGeometry(0.032, 10, 8);
      for (const ex of [-0.075, 0.075]) {
        const eye = new THREE.Mesh(eyeGeo, coal);
        eye.position.set(ex, 1.36, 0.185);
        sm.add(eye);
      }
      const nose = new THREE.Mesh(
        new THREE.ConeGeometry(0.045, 0.22, 10),
        new THREE.MeshStandardMaterial({ color: 0xe8782a, roughness: 0.55 }),
      );
      nose.position.set(0, 1.29, 0.3);
      nose.rotation.x = Math.PI / 2;
      sm.add(nose);
      const scarf = new THREE.Mesh(
        new THREE.TorusGeometry(0.2, 0.065, 10, 26),
        new THREE.MeshStandardMaterial({ color: 0xb3262e, roughness: 0.7 }),
      );
      scarf.rotation.x = Math.PI / 2;
      scarf.position.y = 1.13;
      sm.add(scarf);
      const hat = new THREE.Mesh(
        new THREE.CylinderGeometry(0.15, 0.17, 0.26, 18),
        new THREE.MeshStandardMaterial({ color: 0x171b26, roughness: 0.6 }),
      );
      hat.position.y = 1.58;
      hat.castShadow = true;
      sm.add(hat);
      const brim = new THREE.Mesh(
        new THREE.CylinderGeometry(0.27, 0.27, 0.035, 22),
        new THREE.MeshStandardMaterial({ color: 0x171b26, roughness: 0.6 }),
      );
      brim.position.y = 1.46;
      sm.add(brim);
      const woodMat = new THREE.MeshStandardMaterial({ color: 0x4a3020, roughness: 0.9 });
      const mittenMat = new THREE.MeshStandardMaterial({ color: 0xb3262e, roughness: 0.7 });
      const armGeo = new THREE.CylinderGeometry(0.018, 0.025, 0.55, 6);
      const mittenGeo = new THREE.SphereGeometry(0.05, 10, 8);
      const makeArm = (sx) => {
        const pivot = new THREE.Group();
        pivot.position.set(sx * 0.27, 1.0, 0);
        const stick = new THREE.Mesh(armGeo, woodMat);
        stick.position.y = 0.27;
        stick.castShadow = true;
        pivot.add(stick);
        const mitten = new THREE.Mesh(mittenGeo, mittenMat);
        mitten.position.y = 0.55;
        pivot.add(mitten);
        sm.add(pivot);
        return pivot;
      };
      snowArmR = makeArm(1);
      snowArmR.rotation.z = -0.95;
      snowArmL = makeArm(-1);
      snowArmL.rotation.z = 0.95;
      snowman = sm;
      scene.add(sm);
    }

    // ---------- Santa's sleigh: flies across the sky every 30 seconds ----------
    let santa = null;
    let santaYaw = 0;
    let santaHaloMat = null;
    const santaMats = [];
    const santaDeer = [];
    {
      const g = new THREE.Group();
      const coat = new THREE.MeshStandardMaterial({
        color: 0xc0282f,
        roughness: 0.5,
        emissive: 0x4a0c10,
        emissiveIntensity: 0.8,
      });
      const trimGold = new THREE.MeshStandardMaterial({
        color: 0xf6c76a,
        roughness: 0.32,
        metalness: 0.75,
        emissive: 0x4a3610,
        emissiveIntensity: 0.6,
      });
      const white = new THREE.MeshStandardMaterial({
        color: 0xf6f9ff,
        roughness: 0.7,
        emissive: 0x2c3446,
        emissiveIntensity: 0.5,
      });
      const skin = new THREE.MeshStandardMaterial({
        color: 0xf1c9a5,
        roughness: 0.75,
        emissive: 0x3a2a20,
        emissiveIntensity: 0.5,
      });
      const coal = new THREE.MeshStandardMaterial({ color: 0x181b22, roughness: 0.55 });
      const fur = new THREE.MeshStandardMaterial({
        color: 0x7a4d2b,
        roughness: 0.85,
        emissive: 0x241708,
        emissiveIntensity: 0.7,
      });
      const antler = new THREE.MeshStandardMaterial({
        color: 0xd9c6a4,
        roughness: 0.8,
        emissive: 0x2e2718,
        emissiveIntensity: 0.5,
      });
      santaMats.push(coat, trimGold, white, skin, coal, fur, antler);

      const sleigh = new THREE.Group();
      const body = new THREE.Mesh(new RoundedBoxGeometry(1.6, 0.56, 0.82, 3, 0.16), coat);
      body.position.set(0, 0.14, 0);
      sleigh.add(body);
      const backRest = new THREE.Mesh(new RoundedBoxGeometry(0.3, 0.66, 0.8, 3, 0.13), coat);
      backRest.position.set(-0.66, 0.5, 0);
      backRest.rotation.z = 0.2;
      sleigh.add(backRest);
      const rim = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.07, 0.87), trimGold);
      rim.position.set(0, 0.36, 0);
      sleigh.add(rim);
      for (const s of [-1, 1]) {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.06, 0.07), trimGold);
        rail.position.set(0.12, -0.36, s * 0.37);
        sleigh.add(rail);
        for (const px of [-0.36, 0.52]) {
          const post = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.4, 6), trimGold);
          post.position.set(px, -0.18, s * 0.35);
          sleigh.add(post);
        }
        const curl = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.032, 6, 14, Math.PI), trimGold);
        curl.position.set(1.06, -0.3, s * 0.37);
        curl.rotation.set(0, Math.PI / 2, -0.5);
        sleigh.add(curl);
      }

      // Santa
      const belly = new THREE.Mesh(new THREE.SphereGeometry(0.27, 16, 12), coat);
      belly.position.set(-0.02, 0.48, 0);
      sleigh.add(belly);
      const belt = new THREE.Mesh(new THREE.TorusGeometry(0.235, 0.05, 8, 20), coal);
      belt.rotation.x = Math.PI / 2;
      belt.position.set(-0.02, 0.44, 0);
      sleigh.add(belt);
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.15, 16, 12), skin);
      head.position.set(0.02, 0.83, 0);
      sleigh.add(head);
      const beard = new THREE.Mesh(new THREE.SphereGeometry(0.135, 14, 10), white);
      beard.scale.set(1, 1.15, 0.95);
      beard.position.set(0.09, 0.76, 0);
      sleigh.add(beard);
      const hatBrim = new THREE.Mesh(new THREE.TorusGeometry(0.145, 0.045, 8, 20), white);
      hatBrim.rotation.x = Math.PI / 2;
      hatBrim.position.set(0.02, 0.93, 0);
      sleigh.add(hatBrim);
      const hat = new THREE.Mesh(new THREE.ConeGeometry(0.135, 0.34, 14), coat);
      hat.position.set(-0.05, 1.04, 0);
      hat.rotation.z = 0.5;
      sleigh.add(hat);
      const pom = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), white);
      pom.position.set(-0.2, 1.12, 0);
      sleigh.add(pom);
      const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.05, 0.46, 8), coat);
      arm.position.set(0.24, 0.6, 0.12);
      arm.rotation.set(0.2, 0, -1.15);
      sleigh.add(arm);
      const lantern = new THREE.Mesh(
        new THREE.SphereGeometry(0.055, 10, 8),
        new THREE.MeshBasicMaterial({ color: 0xffd59a }),
      );
      lantern.position.set(-0.72, 0.92, 0.26);
      sleigh.add(lantern);
      const reins = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.018, 0.018), coal);
      reins.position.set(1.55, 0.56, 0.13);
      reins.rotation.z = 0.06;
      sleigh.add(reins);
      g.add(sleigh);

      const makeDeer = (x, baseY, lead) => {
        const d = new THREE.Group();
        d.position.set(x, baseY, 0);
        d.userData.baseY = baseY;
        const torso = new THREE.Mesh(new THREE.SphereGeometry(0.32, 14, 10), fur);
        torso.scale.set(1.5, 0.9, 0.82);
        d.add(torso);
        const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.16, 0.52, 8), fur);
        neck.position.set(0.4, 0.24, 0);
        neck.rotation.z = -0.55;
        d.add(neck);
        const deerHead = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 10), fur);
        deerHead.scale.set(1.25, 0.95, 0.85);
        deerHead.position.set(0.6, 0.44, 0);
        d.add(deerHead);
        for (const s of [-1, 1]) {
          const a1 = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.024, 0.3, 5), antler);
          a1.position.set(0.58, 0.64, s * 0.07);
          a1.rotation.set(s * 0.4, 0, 0.15);
          d.add(a1);
          const a2 = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.019, 0.2, 5), antler);
          a2.position.set(0.53, 0.76, s * 0.13);
          a2.rotation.set(s * 0.75, 0, 0.45);
          d.add(a2);
        }
        for (const lx of [-0.24, 0.26]) {
          for (const lz of [-0.15, 0.15]) {
            const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.028, 0.44, 6), fur);
            leg.position.set(lx, -0.35, lz);
            d.add(leg);
          }
        }
        const tail = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), white);
        tail.position.set(-0.46, 0.12, 0);
        d.add(tail);
        if (lead) {
          const nose = new THREE.Mesh(
            new THREE.SphereGeometry(0.062, 10, 8),
            new THREE.MeshBasicMaterial({ color: 0xff5a4a }),
          );
          nose.position.set(0.75, 0.42, 0);
          d.add(nose);
        }
        santaDeer.push(d);
        return d;
      };
      g.add(makeDeer(1.75, 0, false));
      g.add(makeDeer(3.0, 0.1, false));
      g.add(makeDeer(4.25, -0.04, true));

      const halo = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: glowTex,
          color: 0xffc98a,
          transparent: true,
          opacity: 0.5,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          fog: false,
          toneMapped: false,
        }),
      );
      halo.position.set(-0.4, 0.72, 0.2);
      halo.scale.setScalar(3.4);
      g.add(halo);
      santaHaloMat = halo.material;

      for (const m of santaMats) m.transparent = true;
      g.scale.setScalar(1.25);
      g.visible = false;
      santa = g;
      scene.add(g);
    }

    // ---------- Distant mountains ----------
    {
      const mrand = rng(21);
      const mMats = [
        new THREE.MeshStandardMaterial({ color: 0x1a3050, roughness: 1, flatShading: true }),
        new THREE.MeshStandardMaterial({ color: 0x21395e, roughness: 1, flatShading: true }),
        new THREE.MeshStandardMaterial({ color: 0xc6d8ef, roughness: 0.95, flatShading: true }),
      ];
      for (let i = 0; i < 12; i++) {
        const a = -Math.PI * 0.95 + (i / 11) * Math.PI * 1.9 + (mrand() - 0.5) * 0.12;
        const r = 44 + mrand() * 12;
        const h = 10 + mrand() * 12;
        const rad = 9 + mrand() * 8;
        const rock = new THREE.Mesh(new THREE.ConeGeometry(rad, h, 6, 1), mMats[i % 2]);
        rock.position.set(Math.sin(a) * r, h / 2 - 1.2, -Math.abs(Math.cos(a)) * r - 6);
        rock.rotation.y = mrand() * Math.PI;
        scene.add(rock);
        const cap = new THREE.Mesh(new THREE.ConeGeometry(rad * 0.42, h * 0.42, 6, 1), mMats[2]);
        cap.position.set(rock.position.x, h - 1.2 - h * 0.21 + 0.05, rock.position.z);
        cap.rotation.y = rock.rotation.y;
        scene.add(cap);
      }
    }

    // ---------- Pine trees ----------
    const pineFoliage = [
      new THREE.MeshStandardMaterial({ color: 0x0e3a2a, roughness: 0.9, flatShading: true }),
      new THREE.MeshStandardMaterial({ color: 0x134a35, roughness: 0.9, flatShading: true }),
    ];
    const pineSnow = new THREE.MeshStandardMaterial({ color: 0xeef5ff, roughness: 0.95, flatShading: true });
    const pineTrunk = new THREE.MeshStandardMaterial({ color: 0x40291a, roughness: 0.95 });
    const addPine = (x, z, height, rot) => {
      const g = new THREE.Group();
      const baseY = groundHeight(x, z) - 0.08;
      g.position.set(x, baseY, z);
      g.rotation.y = rot;
      const trunk = new THREE.Mesh(
        new THREE.CylinderGeometry(0.1 + height * 0.022, 0.14 + height * 0.03, height * 0.3, 8),
        pineTrunk,
      );
      trunk.position.y = height * 0.15;
      g.add(trunk);
      const layers = 4;
      for (let i = 0; i < layers; i++) {
        const f = i / (layers - 1);
        const rad = (height * 0.36) * (1 - f * 0.58);
        const h = (height * 0.46) * (1 - f * 0.25);
        const base = height * 0.2 + f * height * 0.55;
        const cone = new THREE.Mesh(new THREE.ConeGeometry(rad, h, 9, 1), pineFoliage[i % 2]);
        cone.position.y = base + h / 2;
        cone.rotation.y = i * 0.6;
        g.add(cone);
        const cap = new THREE.Mesh(new THREE.ConeGeometry(rad * 0.46, h * 0.46, 9, 1), pineSnow);
        cap.position.y = base + h - h * 0.23 + 0.03;
        cap.rotation.y = i * 0.6;
        g.add(cap);
      }
      scene.add(g);
    };
    {
      // Pines stand well outside the camera path, so the view stays clear
      // from every angle as the visitor turns around the tree.
      const prand = rng(9);
      const count = 24;
      for (let i = 0; i < count; i++) {
        const a = (i / count) * Math.PI * 2 + prand() * 0.18;
        const r = 25 + prand() * 9;
        addPine(
          Math.sin(a) * r,
          Math.cos(a) * r,
          8 + prand() * 4,
          prand() * Math.PI * 2,
        );
      }
    }

    // ---------- Lanterns ----------
    const lanternGlowMat = new THREE.SpriteMaterial({
      map: glowTex,
      color: 0xffb765,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    });
    const lanternPositions = [
      [-4.1, 2.4],
      [4.1, 2.4],
      [-5.0, -1.4],
      [5.0, -1.4],
    ];
    lanternPositions.forEach(([x, z], i) => {
      const g = new THREE.Group();
      g.position.set(x, 0, z);
      const post = new THREE.Mesh(
        new THREE.CylinderGeometry(0.045, 0.07, 1.0, 8),
        new THREE.MeshStandardMaterial({ color: 0x1a2436, roughness: 0.6, metalness: 0.5 }),
      );
      post.position.y = 0.5;
      post.castShadow = true;
      const lamp = new THREE.Mesh(
        new THREE.SphereGeometry(0.11, 14, 12),
        new THREE.MeshBasicMaterial({ color: 0xffd79a, toneMapped: false }),
      );
      lamp.position.y = 1.08;
      const capTop = new THREE.Mesh(
        new THREE.ConeGeometry(0.15, 0.12, 8),
        new THREE.MeshStandardMaterial({ color: 0x1a2436, roughness: 0.6, metalness: 0.5 }),
      );
      capTop.position.y = 1.24;
      const glow = new THREE.Sprite(lanternGlowMat);
      glow.position.y = 1.08;
      glow.scale.setScalar(1.5);
      g.add(post, lamp, capTop, glow);
      scene.add(g);
      if (i < 2) {
        const pl = new THREE.PointLight(0xffa95c, 5, 7, 2);
        pl.position.set(x, 1.1, z);
        scene.add(pl);
      }
    });

    // ---------- World (tree + gifts) ----------
    const world = new THREE.Group();
    scene.add(world);

    // ---------- Tree ----------
    const tree = new THREE.Group();
    world.add(tree);

    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.28, 0.4, 1.3, 16),
      new THREE.MeshStandardMaterial({ color: 0x53341f, roughness: 0.88 }),
    );
    trunk.position.y = 0.65;
    trunk.castShadow = true;
    tree.add(trunk);

    // Tree skirt
    const skirt = new THREE.Mesh(
      new THREE.CylinderGeometry(1.95, 2.35, 0.16, 40),
      new THREE.MeshStandardMaterial({ color: 0x8c1f26, roughness: 0.8 }),
    );
    skirt.position.y = 0.08;
    skirt.receiveShadow = true;
    tree.add(skirt);
    const skirtTrim = new THREE.Mesh(
      new THREE.TorusGeometry(2.33, 0.05, 10, 64),
      new THREE.MeshStandardMaterial({ color: 0xf0c363, roughness: 0.28, metalness: 0.9 }),
    );
    skirtTrim.rotation.x = Math.PI / 2;
    skirtTrim.position.y = 0.1;
    tree.add(skirtTrim);

    const tiers = [
      { base: 0.95, h: 2.0, r: 2.05, color: 0x1c6b47 },
      { base: 2.05, h: 1.8, r: 1.7, color: 0x207a52 },
      { base: 3.05, h: 1.65, r: 1.32, color: 0x24855a },
      { base: 3.95, h: 1.5, r: 0.95, color: 0x2a9062 },
    ];
    for (const t of tiers) {
      const cone = new THREE.Mesh(
        new THREE.ConeGeometry(t.r, t.h, 14),
        new THREE.MeshStandardMaterial({
          color: t.color,
          roughness: 0.85,
          flatShading: true,
        }),
      );
      cone.position.y = t.base + t.h / 2;
      cone.castShadow = true;
      cone.receiveShadow = true;
      tree.add(cone);
    }

    const radiusAt = (y) => {
      let r = 0;
      for (const t of tiers) {
        if (y >= t.base && y <= t.base + t.h) {
          r = Math.max(r, t.r * (1 - (y - t.base) / t.h));
        }
      }
      return r;
    };

    // ---------- Gold bead garlands ----------
    {
      const garlandMats = [
        new THREE.MeshStandardMaterial({ color: 0xffd072, roughness: 0.26, metalness: 0.95 }),
        new THREE.MeshStandardMaterial({ color: 0xf3c9c0, roughness: 0.3, metalness: 0.85 }),
      ];
      const strandCount = 2;
      for (let s = 0; s < strandCount; s++) {
        const pts = [];
        const steps = 240;
        for (let i = 0; i <= steps; i++) {
          const t = i / steps;
          const y = 1.05 + t * 3.7;
          const ang =
            s * Math.PI +
            t * Math.PI * 2 * (3.4 + s * 0.35) +
            0.5;
          const r = radiusAt(y) * 1.015 + 0.03;
          pts.push(new THREE.Vector3(Math.cos(ang) * r, y, Math.sin(ang) * r));
        }
        const curve = new THREE.CatmullRomCurve3(pts);
        const tube = new THREE.Mesh(
          new THREE.TubeGeometry(curve, 460, 0.033, 6, false),
          garlandMats[s],
        );
        tube.castShadow = true;
        tree.add(tube);
      }
    }

    // ---------- Tree ornaments ----------
    {
      const orand = rng(7);
      const ballGeo = new THREE.SphereGeometry(1, 20, 16);
      const capGeo = new THREE.CylinderGeometry(0.34, 0.34, 0.26, 10);
      const capMat = new THREE.MeshStandardMaterial({
        color: 0xf3c96a,
        roughness: 0.3,
        metalness: 0.95,
      });
      const mats = ORNAMENT_COLORS.map(
        (o) =>
          new THREE.MeshStandardMaterial({
            color: o.c,
            roughness: o.r,
            metalness: o.m,
          }),
      );
      const COUNT = 46;
      for (let i = 0; i < COUNT; i++) {
        const t = i / (COUNT - 1);
        const y = 1.05 + t * 3.55 + (orand() - 0.5) * 0.2;
        const ang = t * Math.PI * 2 * 6.5 + orand() * 0.9 + 1.0;
        const rad = radiusAt(y) * (0.9 + orand() * 0.06);
        const size = 0.09 + orand() * 0.055;
        const mi = i % ORNAMENT_COLORS.length;
        const ball = new THREE.Mesh(ballGeo, mats[mi]);
        ball.position.set(Math.cos(ang) * rad, y, Math.sin(ang) * rad);
        ball.scale.setScalar(size);
        ball.castShadow = true;
        tree.add(ball);
        const cap = new THREE.Mesh(capGeo, capMat);
        cap.position.set(
          ball.position.x,
          y + size * 1.0,
          ball.position.z,
        );
        cap.scale.setScalar(size);
        tree.add(cap);
      }
    }

    // ---------- Tree lights (bulbs + soft halos) ----------
    const treeLights = [];
    const BULB_COUNT = 88;
    const bulbGeo = new THREE.SphereGeometry(0.045, 8, 8);
    const haloPos = new Float32Array(BULB_COUNT * 3);
    const haloCol = new Float32Array(BULB_COUNT * 3);
    for (let i = 0; i < BULB_COUNT; i++) {
      const t = i / (BULB_COUNT - 1);
      const y = 0.98 + t * 3.7;
      const angle = t * Math.PI * 2 * 10 + 0.7;
      const r = radiusAt(y) * 0.99 + 0.05;
      const x = Math.cos(angle) * r;
      const z = Math.sin(angle) * r;
      const hex = LIGHT_COLORS[i % LIGHT_COLORS.length];
      const mat = new THREE.MeshBasicMaterial({ color: hex, toneMapped: false });
      const mesh = new THREE.Mesh(bulbGeo, mat);
      mesh.position.set(x, y, z);
      tree.add(mesh);
      haloPos[i * 3] = x;
      haloPos[i * 3 + 1] = y;
      haloPos[i * 3 + 2] = z;
      treeLights.push({
        mat,
        base: new THREE.Color(hex),
        phase: i * 1.7,
        speed: 1.6 + (i % 5) * 0.35,
        hi: i * 3,
      });
    }
    const haloGeo = new THREE.BufferGeometry();
    haloGeo.setAttribute("position", new THREE.BufferAttribute(haloPos, 3));
    haloGeo.setAttribute("color", new THREE.BufferAttribute(haloCol, 3));
    const haloMat = new THREE.PointsMaterial({
      map: glowTex,
      size: 0.52,
      vertexColors: true,
      transparent: true,
      opacity: 0.88,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      sizeAttenuation: true,
      toneMapped: false,
    });
    tree.add(new THREE.Points(haloGeo, haloMat));

    // ---------- Star ----------
    const STAR_Y = 5.9;
    const starGroup = new THREE.Group();
    starGroup.position.set(0, STAR_Y, 0);
    tree.add(starGroup);

    const starGeo = new THREE.ExtrudeGeometry(makeStarShape(0.56, 0.24), {
      depth: 0.17,
      bevelEnabled: true,
      bevelSize: 0.04,
      bevelThickness: 0.04,
      bevelSegments: 3,
    });
    starGeo.center();
    const starMat = new THREE.MeshStandardMaterial({
      color: 0xffd75e,
      emissive: 0xffc83d,
      emissiveIntensity: 1.3,
      metalness: 0.35,
      roughness: 0.24,
    });
    const star = new THREE.Mesh(starGeo, starMat);
    star.castShadow = true;
    starGroup.add(star);

    const starGlowMat = new THREE.SpriteMaterial({
      map: glowTex,
      color: 0xffd98a,
      blending: THREE.AdditiveBlending,
      transparent: true,
      depthWrite: false,
      opacity: 0.95,
      toneMapped: false,
    });
    const starGlow = new THREE.Sprite(starGlowMat);
    starGlow.scale.setScalar(1.7);
    starGroup.add(starGlow);

    const starFlareMat = new THREE.SpriteMaterial({
      map: flareTex,
      color: 0xffe6a8,
      blending: THREE.AdditiveBlending,
      transparent: true,
      depthWrite: false,
      opacity: 0.85,
      toneMapped: false,
    });
    const starFlare = new THREE.Sprite(starFlareMat);
    starFlare.scale.setScalar(2.8);
    starGroup.add(starFlare);

    const starLight = new THREE.PointLight(0xffcf6e, 10, 0, 2);
    starLight.position.set(0, STAR_Y, 0.4);
    tree.add(starLight);

    // ---------- Sky stars ----------
    {
      const count = 220;
      const pos = new Float32Array(count * 3);
      const col = new Float32Array(count * 3);
      const srand = rng(3);
      for (let i = 0; i < count; i++) {
        const theta = srand() * Math.PI * 2;
        const phi = srand() * Math.PI * 0.46;
        const rad = 58;
        pos[i * 3] = Math.sin(phi) * Math.cos(theta) * rad;
        pos[i * 3 + 1] = Math.cos(phi) * rad * 0.9 + 4;
        pos[i * 3 + 2] = Math.sin(phi) * Math.sin(theta) * rad - 10;
        const tint = srand();
        col[i * 3] = 0.75 + tint * 0.25;
        col[i * 3 + 1] = 0.82 + tint * 0.16;
        col[i * 3 + 2] = 1.0;
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
      geo.setAttribute("color", new THREE.BufferAttribute(col, 3));
      const mat = new THREE.PointsMaterial({
        map: glowTex,
        size: 0.7,
        vertexColors: true,
        transparent: true,
        opacity: 0.9,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        fog: false,
        toneMapped: false,
      });
      scene.add(new THREE.Points(geo, mat));
    }

    // ---------- Snowfall ----------
    const SNOW_COUNT = 520;
    const snowPos = new Float32Array(SNOW_COUNT * 3);
    const snowData = [];
    {
      const srand = rng(11);
      for (let i = 0; i < SNOW_COUNT; i++) {
        snowPos[i * 3] = (srand() - 0.5) * 26;
        snowPos[i * 3 + 1] = srand() * 14;
        snowPos[i * 3 + 2] = (srand() - 0.5) * 18 + 1;
        snowData.push({
          vy: 0.32 + srand() * 0.5,
          drift: 0.12 + srand() * 0.24,
          phase: srand() * Math.PI * 2,
        });
      }
    }
    const snowGeo = new THREE.BufferGeometry();
    snowGeo.setAttribute("position", new THREE.BufferAttribute(snowPos, 3));
    const snowMat = new THREE.PointsMaterial({
      map: glowTex,
      color: 0xffffff,
      size: 0.12,
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
    });
    const snow = new THREE.Points(snowGeo, snowMat);
    scene.add(snow);

    // ---------- Gifts ----------
    const giftObjs = [];
    const auras = [];
    const n = gifts.length;
    const GIFT_RADIUS = 3.0;

    gifts.forEach((def, i) => {
      const angle = (i / n) * Math.PI * 2 + 0.55;
      const size = GIFT_SIZE[i % GIFT_SIZE.length];
      const { w, h } = size;

      const group = new THREE.Group();
      group.position.set(
        Math.sin(angle) * GIFT_RADIUS,
        0,
        Math.cos(angle) * GIFT_RADIUS,
      );
      group.rotation.y = angle + ((i % 3) - 1) * 0.12;

      const wrapTex = makeWrapTexture(def.wrap, def.ribbon, i % 6, 101 + i * 17);
      const wrapMat = new THREE.MeshPhysicalMaterial({
        map: wrapTex,
        roughness: 0.42,
        metalness: 0,
        clearcoat: 0.45,
        clearcoatRoughness: 0.35,
        sheen: 0.5,
        sheenColor: new THREE.Color(def.ribbon).lerp(WHITE, 0.4),
        sheenRoughness: 0.5,
      });
      const ribbonMat = new THREE.MeshPhysicalMaterial({
        color: new THREE.Color(def.ribbon),
        roughness: 0.26,
        metalness: 0.35,
        clearcoat: 0.8,
        clearcoatRoughness: 0.2,
        sheen: 0.5,
        sheenColor: new THREE.Color(def.ribbon).lerp(WHITE, 0.5),
      });

      const body = new THREE.Mesh(
        new RoundedBoxGeometry(w, h, w, 4, 0.06),
        wrapMat,
      );
      body.position.y = h / 2;
      body.castShadow = true;
      body.receiveShadow = true;
      group.add(body);

      const rt = Math.max(0.095, w * 0.15);
      const bandA = new THREE.Mesh(
        new RoundedBoxGeometry(rt, h + 0.03, w + 0.03, 2, 0.02),
        ribbonMat,
      );
      bandA.position.y = h / 2;
      const bandB = new THREE.Mesh(
        new RoundedBoxGeometry(w + 0.03, h + 0.03, rt, 2, 0.02),
        ribbonMat,
      );
      bandB.position.y = h / 2;
      bandA.castShadow = true;
      bandB.castShadow = true;
      group.add(bandA, bandB);

      const lidGroup = new THREE.Group();
      lidGroup.position.y = h;
      const lidH = Math.max(0.14, h * 0.22);
      const lidW = w * 1.1;

      const lid = new THREE.Mesh(
        new RoundedBoxGeometry(lidW, lidH, lidW, 4, 0.05),
        wrapMat,
      );
      lid.position.y = lidH / 2;
      lid.castShadow = true;
      lid.receiveShadow = true;
      lidGroup.add(lid);

      const lidBandA = new THREE.Mesh(
        new RoundedBoxGeometry(rt, lidH + 0.025, lidW + 0.03, 2, 0.02),
        ribbonMat,
      );
      lidBandA.position.y = lidH / 2;
      const lidBandB = new THREE.Mesh(
        new RoundedBoxGeometry(lidW + 0.03, lidH + 0.025, rt, 2, 0.02),
        ribbonMat,
      );
      lidBandB.position.y = lidH / 2;
      lidGroup.add(lidBandA, lidBandB);

      // Bow
      const bowR = Math.max(0.085, w * 0.125);
      const bowT = 0.04;
      const loopGeo = new THREE.TorusGeometry(bowR, bowT, 10, 22);
      const loopL = new THREE.Mesh(loopGeo, ribbonMat);
      loopL.position.set(-bowR * 0.85, lidH + bowR * 0.95, 0);
      loopL.rotation.set(0, 0.32, 0.55);
      loopL.scale.set(1.2, 0.82, 1);
      loopL.castShadow = true;
      const loopR = new THREE.Mesh(loopGeo, ribbonMat);
      loopR.position.set(bowR * 0.85, lidH + bowR * 0.95, 0);
      loopR.rotation.set(0, -0.32, -0.55);
      loopR.scale.set(1.2, 0.82, 1);
      loopR.castShadow = true;
      const knot = new THREE.Mesh(
        new THREE.SphereGeometry(bowR * 0.5, 14, 12),
        ribbonMat,
      );
      knot.position.set(0, lidH + bowR * 0.52, 0);
      const tailGeo = new RoundedBoxGeometry(bowT * 1.8, bowR * 1.9, bowT * 0.6, 2, 0.015);
      const tailL = new THREE.Mesh(tailGeo, ribbonMat);
      tailL.position.set(-bowR * 0.5, lidH + bowR * 0.14, bowT * 0.7);
      tailL.rotation.set(-0.28, 0, 0.5);
      const tailR = new THREE.Mesh(tailGeo, ribbonMat);
      tailR.position.set(bowR * 0.5, lidH + bowR * 0.14, bowT * 0.7);
      tailR.rotation.set(-0.28, 0, -0.5);
      lidGroup.add(loopL, loopR, knot, tailL, tailR);
      group.add(lidGroup);

      group.userData.giftIndex = i;
      world.add(group);

      const auraMat = new THREE.MeshBasicMaterial({
        map: glowTex,
        color: new THREE.Color(def.ribbon),
        transparent: true,
        opacity: 0.5,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        toneMapped: false,
      });
      const aura = new THREE.Mesh(
        new THREE.PlaneGeometry(w * 2.5, w * 2.5),
        auraMat,
      );
      aura.rotation.x = -Math.PI / 2;
      aura.position.set(group.position.x, 0.04, group.position.z);
      world.add(aura);
      auras.push({ mesh: aura, mat: auraMat, phase: i * 1.1, index: i });

      giftObjs.push({
        group,
        lidGroup,
        baseLidY: h,
        topY: h + 0.15,
        wrap: def.wrap,
        ribbon: def.ribbon,
        jitter: ((i * 37) % 7) / 7 - 0.5,
        openK: 0,
        targetK: 0,
        bob: i * 1.37,
        baseY: 0,
      });
    });

    const applyLid = (g) => {
      const e = 1 - Math.pow(1 - g.openK, 3);
      g.lidGroup.position.y = g.baseLidY + e * (1.05 + g.jitter * 0.25);
      g.lidGroup.position.x = e * g.jitter * 0.55;
      g.lidGroup.rotation.z = e * 0.42;
      g.lidGroup.rotation.y = e * 0.9;
    };

    // ---------- Confetti ----------
    const bursts = [];
    const CONF_COLORS = [
      0xfff4d6,
      0xffd27a,
      0xff6b6b,
      0x7ae0c4,
      0xff9ad5,
      0x9db8ff,
    ];

    const spawnBurst = (origin, palette, count, power) => {
      const pos = new Float32Array(count * 3);
      const col = new Float32Array(count * 3);
      const vel = new Float32Array(count * 3);
      for (let i = 0; i < count; i++) {
        pos[i * 3] = origin.x + (Math.random() - 0.5) * 0.3;
        pos[i * 3 + 1] = origin.y + Math.random() * 0.2;
        pos[i * 3 + 2] = origin.z + (Math.random() - 0.5) * 0.3;
        vel[i * 3] = (Math.random() - 0.5) * 3.4 * power;
        vel[i * 3 + 1] = (2.3 + Math.random() * 2.7) * power;
        vel[i * 3 + 2] = (Math.random() - 0.5) * 2.4 * power;
        const c = palette[i % palette.length];
        col[i * 3] = c.r;
        col[i * 3 + 1] = c.g;
        col[i * 3 + 2] = c.b;
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
      geo.setAttribute("color", new THREE.BufferAttribute(col, 3));
      const mat = new THREE.PointsMaterial({
        size: 0.1,
        vertexColors: true,
        transparent: true,
        opacity: 1,
        depthWrite: false,
        fog: false,
        toneMapped: false,
      });
      const points = new THREE.Points(geo, mat);
      scene.add(points);
      bursts.push({
        points,
        geo,
        mat,
        pos,
        vel,
        life: 0,
        maxLife: 1.6,
      });
    };

    const spawnConfetti = (g) => {
      const palette = [
        new THREE.Color(g.wrap),
        new THREE.Color(g.ribbon),
        ...CONF_COLORS.map((c) => new THREE.Color(c)),
      ];
      spawnBurst(
        {
          x: g.group.position.x,
          y: g.topY,
          z: g.group.position.z,
        },
        palette,
        48,
        1,
      );
    };

    const treeSparkPalette = [
      new THREE.Color(0xffe9a8),
      new THREE.Color(0xfff6dd),
      new THREE.Color(0xf6c76a),
      new THREE.Color(0xbfe8ff),
    ];
    const snowSparkPalette = [
      new THREE.Color(0xffffff),
      new THREE.Color(0xbfe8ff),
      new THREE.Color(0xffd9e2),
    ];

    // ---------- State sync ----------
    const openedSet = new Set();
    let firstSync = true;
    let finaleTarget = 0;
    let finaleK = 0;
    let treeTapK = 0;
    let hopT = 0;

    const setOpened = (indices) => {
      const next = new Set(indices);
      giftObjs.forEach((g, idx) => {
        const isOpen = next.has(idx);
        if (isOpen && !openedSet.has(idx)) {
          openedSet.add(idx);
          g.targetK = 1;
          if (firstSync) {
            g.openK = 1;
            applyLid(g);
          } else {
            spawnConfetti(g);
          }
        } else if (!isOpen && openedSet.has(idx)) {
          openedSet.delete(idx);
          g.targetK = 0;
        }
      });
      firstSync = false;
    };

    apiRef.current = {
      setOpened,
      setFinale: (v) => {
        finaleTarget = v ? 1 : 0;
      },
      snowmanScreen: () => {
        if (!snowman) return null;
        const p = new THREE.Vector3(-3.45, 1.9, 1.3).project(camera);
        if (p.z > 1) return null;
        const w = container.clientWidth || window.innerWidth;
        const h = container.clientHeight || window.innerHeight;
        const sx = (p.x * 0.5 + 0.5) * w;
        const sy = (-p.y * 0.5 + 0.5) * h;
        // No bubble while the snowman is out of view
        if (sx < -40 || sx > w + 40 || sy < -40 || sy > h + 40) return null;
        // No bubble while the tree hides him
        const aim = new THREE.Vector3(-3.45, 1.3, 1.3).sub(camera.position);
        const reach = aim.length();
        raycaster.camera = camera;
        raycaster.set(camera.position, aim.normalize());
        const block = raycaster
          .intersectObject(tree, true)
          .find((h) => !h.object.isSprite);
        if (block && block.distance < reach - 0.6) return null;
        return {
          x: Math.min(Math.max(sx, 122), w - 122),
          y: Math.min(Math.max(sy, 128), h - 150),
        };
      },
    };

    // ---------- Pointer input ----------
    const raycaster = new THREE.Raycaster();
    const ndc = new THREE.Vector2();
    let down = null;
    let drag = null;
    let yaw = 0;
    let yawTarget = 0;
    let yawVel = 0;
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const onDown = (e) => {
      down = { x: e.clientX, y: e.clientY, t: performance.now() };
      drag = { x: e.clientX, moved: 0 };
      yawVel = 0;
    };
    const onMove = (e) => {
      if (!drag) return;
      const dx = e.clientX - drag.x;
      drag.x = e.clientX;
      drag.moved += Math.abs(dx);
      const turn = -dx * 0.0072;
      yawTarget += turn;
      yawVel = yawVel * 0.6 + turn * 9;
    };
    const onCancel = () => {
      drag = null;
      down = null;
    };
    const onUp = (e) => {
      drag = null;
      if (!down) return;
      const dx = e.clientX - down.x;
      const dy = e.clientY - down.y;
      const dt = performance.now() - down.t;
      down = null;
      if (Math.hypot(dx, dy) > 14 || dt > 900) return;
      if (introT < 0.92) return;
      const rect = canvas.getBoundingClientRect();
      ndc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      ndc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(ndc, camera);
      const hits = raycaster.intersectObjects(world.children, true);
      const snowHit = snowman ? raycaster.intersectObject(snowman, true)[0] : null;
      const first = hits[0] || null;
      if (snowHit && (!first || snowHit.distance <= first.distance)) {
        // Tap on the snowman: he hops, sparkles and says a line
        hopT = 1;
        spawnBurst({ x: -3.45, y: 1.35, z: 1.45 }, snowSparkPalette, 20, 0.7);
        snowTapRef.current?.();
        return;
      }
      if (!first) return;
      let obj = first.object;
      while (obj && obj.userData.giftIndex === undefined) obj = obj.parent;
      if (obj) {
        cbRef.current?.(obj.userData.giftIndex);
        return;
      }
      // Tap on the tree (or its star): it wobbles, lights flash, sparkles fly
      treeTapK = 1;
      spawnBurst(first.point, treeSparkPalette, 28, 0.85);
    };

    canvas.addEventListener("pointerdown", onDown);
    canvas.addEventListener("pointermove", onMove);
    canvas.addEventListener("pointerup", onUp);
    canvas.addEventListener("pointercancel", onCancel);
    canvas.addEventListener("pointerleave", onCancel);
    window.addEventListener("resize", resize);

    // ---------- Animation loop ----------
    const clock = new THREE.Clock();
    let raf = 0;
    let introT = reduceMotion ? 1 : 0;
    let talkK = 0;
    let projT = 0;
    let lastProj = null;
    let projHidden = false;

    const tick = () => {
      raf = requestAnimationFrame(tick);
      const dt = Math.min(clock.getDelta(), 0.05);
      const time = clock.elapsedTime;

      // Entry animation: the camera comes down from high above, swirls
      // around the tree and settles on the front view.
      if (introT < 1) introT = Math.min(1, introT + dt / 3.6);
      const fall = 1 - Math.pow(1 - introT, 3);
      const swirl = 1 - Math.pow(1 - introT, 2.2);
      const startle = 1 - fall;
      finaleK += (finaleTarget - finaleK) * Math.min(1, dt * 2.2);
      // Drag turns the view around the tree. After a flick it keeps gliding a little.
      if (!drag) {
        yawTarget += yawVel * dt;
        yawVel *= Math.pow(0.02, dt);
      }
      yaw += (yawTarget - yaw) * Math.min(1, dt * 9);
      const orbit = -(1 - swirl) * Math.PI * 2.35 + yaw;
      const orbitR = (4.2 + (dist - 4.2) * swirl) * (1 - 0.09 * finaleK);
      camera.position.set(
        Math.sin(orbit) * orbitR,
        3.0 + 19.5 * startle,
        Math.cos(orbit) * orbitR,
      );
      camera.lookAt(0, 2.8 + 1.0 * startle, 0);

      // Tap reactions
      treeTapK = Math.max(0, treeTapK - dt * 1.35);
      hopT = Math.max(0, hopT - dt * 1.8);
      tree.rotation.z = Math.sin(time * 16) * 0.032 * treeTapK;
      tree.rotation.x = Math.sin(time * 13 + 0.7) * 0.018 * treeTapK;

      // Star
      star.rotation.y = time * 0.7;
      const starScale =
        (1.7 + finaleK * (5.2 + 0.35 * Math.sin(time * 5))) *
        (1 + 0.05 * Math.sin(time * 2.2));
      starGlow.scale.setScalar(starScale);
      starGlowMat.opacity = 0.85 + finaleK * 0.12;
      starFlare.scale.setScalar(
        (2.8 +
          finaleK * (8.5 + 0.7 * Math.sin(time * 5)) +
          treeTapK * 1.6) *
          (1 + 0.06 * Math.sin(time * 3.1)),
      );
      starFlareMat.rotation = time * 0.15;
      starFlareMat.opacity = 0.62 + finaleK * 0.33;
      starMat.emissiveIntensity =
        1.3 + finaleK * (3.8 + 0.6 * Math.sin(time * 5)) + treeTapK * 1.4;
      starLight.intensity =
        (10 + finaleK * (52 + 6 * Math.sin(time * 5)) + treeTapK * 18) *
        (0.55 + 0.45 * fall);

      // Tree lights
      const boost = 1 + finaleK * 0.8 + treeTapK * 1.1;
      for (const l of treeLights) {
        const tw = 0.5 + 0.5 * Math.sin(time * l.speed + l.phase);
        l.mat.color.copy(l.base).lerp(WHITE, 0.18 + 0.55 * tw);
        l.mat.color.multiplyScalar(boost);
        const hk = (0.45 + 0.8 * tw) * boost;
        haloCol[l.hi] = l.base.r * hk;
        haloCol[l.hi + 1] = l.base.g * hk;
        haloCol[l.hi + 2] = l.base.b * hk;
      }
      haloGeo.attributes.color.needsUpdate = true;

      // Snowfall
      for (let i = 0; i < SNOW_COUNT; i++) {
        const s = snowData[i];
        snowPos[i * 3 + 1] -= s.vy * dt;
        snowPos[i * 3] += Math.sin(time * 0.6 + s.phase) * s.drift * dt;
        if (snowPos[i * 3 + 1] < 0) snowPos[i * 3 + 1] += 14;
      }
      snowGeo.attributes.position.needsUpdate = true;

      // Gifts: lid open animation
      for (const g of giftObjs) {
        if (Math.abs(g.targetK - g.openK) > 0.0005) {
          g.openK += (g.targetK - g.openK) * Math.min(1, dt * 7);
          applyLid(g);
        }
        if (g.openK < 0.02) {
          g.group.position.y = g.baseY + Math.sin(time * 1.4 + g.bob) * 0.015;
        } else {
          g.group.position.y = g.baseY;
        }
      }

      // Aura glows
      for (const a of auras) {
        const g = giftObjs[a.index];
        const k = g ? g.openK : 0;
        a.mesh.visible = k < 0.98;
        if (a.mesh.visible) {
          a.mat.opacity =
            (1 - k) * (0.36 + 0.18 * Math.sin(time * 2.4 + a.phase));
          const sc = 1 + 0.07 * Math.sin(time * 2.4 + a.phase);
          a.mesh.scale.set(sc, sc, 1);
        }
      }

      // Confetti
      for (let bi = bursts.length - 1; bi >= 0; bi--) {
        const b = bursts[bi];
        b.life += dt;
        const { pos, vel } = b;
        const count = pos.length / 3;
        for (let i = 0; i < count; i++) {
          vel[i * 3 + 1] -= 6.5 * dt;
          pos[i * 3] += vel[i * 3] * dt;
          pos[i * 3 + 1] += vel[i * 3 + 1] * dt;
          pos[i * 3 + 2] += vel[i * 3 + 2] * dt;
        }
        b.geo.attributes.position.needsUpdate = true;
        const remain = b.maxLife - b.life;
        b.mat.opacity = Math.max(0, Math.min(1, remain / 0.45));
        if (b.life >= b.maxLife) {
          scene.remove(b.points);
          b.geo.dispose();
          b.mat.dispose();
          bursts.splice(bi, 1);
        }
      }

      // Santa: crosses the sky every 30 seconds
      if (santa) {
        const cycle = 30;
        const flight = 13;
        const phase = (((time - 6) % cycle) + cycle) % cycle;
        const p = phase < flight ? phase / flight : -1;
        if (p < 0 || reduceMotion) {
          santa.visible = false;
          santaYaw = yaw;
        } else {
          santa.visible = true;
          // Fly across the part of the sky the visitor is looking at
          const along = -20 + 40 * p;
          const back = -15.5 + Math.sin(p * Math.PI * 1.3) * 1.1;
          santa.position.set(
            along * Math.cos(santaYaw) + back * Math.sin(santaYaw),
            7.9 + Math.sin(p * Math.PI) * 0.7 + Math.sin(time * 1.8) * 0.16,
            -along * Math.sin(santaYaw) + back * Math.cos(santaYaw),
          );
          santa.rotation.z = Math.sin(time * 1.6) * 0.05 - 0.06;
          santa.rotation.y = santaYaw - 0.1 + Math.cos(time * 0.9) * 0.05;
          const fade = Math.min(1, Math.min(p / 0.1, (1 - p) / 0.1));
          for (const m of santaMats) m.opacity = fade;
          if (santaHaloMat) santaHaloMat.opacity = 0.5 * fade;
          for (let i = 0; i < santaDeer.length; i++) {
            const d = santaDeer[i];
            d.position.y = d.userData.baseY + Math.sin(time * 7 + i * 1.4) * 0.06;
            d.rotation.z = Math.sin(time * 7 + i * 1.4) * 0.07;
          }
        }
      }

      // Snowman waves and rocks a little while he talks
      talkK += ((talkRef.current ? 1 : 0) - talkK) * Math.min(1, dt * 7);
      if (snowman) {
        const w = reduceMotion ? 0 : talkK;
        snowArmR.rotation.z =
          -0.95 + w * (0.38 + Math.sin(time * 7.5) * 0.48);
        snowArmL.rotation.z =
          0.95 - w * (0.22 + Math.sin(time * 7.5 + 1.1) * 0.1);
        snowman.rotation.z = Math.sin(time * 7.5) * 0.04 * w;
        snowman.position.y =
          Math.abs(Math.sin(time * 3.75)) * 0.02 * w +
          Math.sin(hopT * Math.PI) * 0.16;
      }

      // Keep the snowman's bubble on him while the view turns
      projT += dt;
      if (snowman && pointRef.current && projT > 0.1) {
        projT = 0;
        const sp = apiRef.current?.snowmanScreen?.();
        if (!sp) {
          if (!projHidden) {
            projHidden = true;
            lastProj = null;
            pointRef.current(null);
          }
        } else if (
          projHidden ||
          !lastProj ||
          Math.abs(sp.x - lastProj.x) > 6 ||
          Math.abs(sp.y - lastProj.y) > 6
        ) {
          projHidden = false;
          lastProj = sp;
          pointRef.current(sp);
        }
      }

      renderer.render(scene, camera);
    };
    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
      canvas.removeEventListener("pointerdown", onDown);
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerup", onUp);
      canvas.removeEventListener("pointercancel", onCancel);
      canvas.removeEventListener("pointerleave", onCancel);
      apiRef.current = null;
      scene.traverse((obj) => {
        if (obj.geometry) obj.geometry.dispose();
        const mats = obj.material
          ? Array.isArray(obj.material)
            ? obj.material
            : [obj.material]
          : [];
        for (const m of mats) {
          if (m.map) m.map.dispose();
          m.dispose();
        }
      });
      envRT.dispose();
      pmrem.dispose();
      glowTex.dispose();
      flareTex.dispose();
      renderer.dispose();
      if (canvas.parentNode === container) container.removeChild(canvas);
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    apiRef.current?.setOpened(opened);
  }, [opened]);

  useEffect(() => {
    apiRef.current?.setFinale(finale);
  }, [finale]);

  useEffect(() => {
    const report = () => {
      const p = apiRef.current?.snowmanScreen?.();
      if (p) pointRef.current?.(p);
    };
    report();
    window.addEventListener("resize", report);
    return () => window.removeEventListener("resize", report);
  }, [talking]);

  return <div className="scene" ref={containerRef} />;
}
