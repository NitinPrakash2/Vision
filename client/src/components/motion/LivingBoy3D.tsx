'use client';

import { motion } from 'motion/react';
import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { KTX2Loader } from 'three/examples/jsm/loaders/KTX2Loader.js';

type Expression =
  | 'rest'
  | 'closed'
  | 'half'
  | 'winkl'
  | 'winkr'
  | 'cross'
  | 'kiss'
  | 'angry'
  | 'ouch'
  | 'tongue'
  | 'puff'
  | 'laugh'
  | 'shock'
  | 'scared'
  | 'scrunch'
  | 'dizzy'
  | 'deadpan'
  | 'cry'
  | 'hearts'
  | 'grin'
  | 'stars'
  | 'shy'
  | 'smug'
  | 'wind'
  | 'sick'
  | 'yawn1'
  | 'yawn2'
  | 'yawn'
  | 'yawn4'
  | 'whistle1'
  | 'whistle2'
  | 'sneeze1'
  | 'sneeze2'
  | 'gum1'
  | 'gum2'
  | 'gum3'
  | 'gumpop'
  | 'snore'
  | 'fish'
  | 'raised';

type ActStepExtra = {
  jolt?: [number, number];
  lean?: [number, number];
  call?: (now: number) => void;
};
type ActStep = [string, number, ActStepExtra?];

const ROTATION = [
  'yawn',
  'shifty',
  'gum',
  'fly',
  'flirt',
  'roll',
  'sneeze',
  'tug',
  'cross',
  'whistle',
  'doze',
  'cheeky',
  'wow',
  'sad',
] as const;

function createHeartGeometry(): THREE.ExtrudeGeometry {
  const s = new THREE.Shape();
  s.moveTo(0, 0.04);
  s.bezierCurveTo(0, 0.075, -0.055, 0.08, -0.055, 0.035);
  s.bezierCurveTo(-0.055, 0.0, 0, -0.03, 0, -0.055);
  s.bezierCurveTo(0, -0.03, 0.055, 0.0, 0.055, 0.035);
  s.bezierCurveTo(0.055, 0.08, 0, 0.075, 0, 0.04);
  const geo = new THREE.ExtrudeGeometry(s, {
    depth: 0.02,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.006,
    bevelSegments: 2,
  });
  geo.center();
  return geo;
}

function createStarGeometry(): THREE.ExtrudeGeometry {
  const s = new THREE.Shape();
  const spikes = 5;
  const outer = 0.062;
  const inner = 0.026;
  for (let i = 0; i < spikes * 2; i++) {
    const r = i % 2 === 0 ? outer : inner;
    const a = (i * Math.PI) / spikes - Math.PI / 2;
    if (i === 0) s.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    else s.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  s.closePath();
  const geo = new THREE.ExtrudeGeometry(s, {
    depth: 0.018,
    bevelEnabled: true,
    bevelThickness: 0.005,
    bevelSize: 0.004,
    bevelSegments: 2,
  });
  geo.center();
  return geo;
}

export function LivingBoy3D() {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const flyRef = useRef<SVGSVGElement>(null);
  const handRef = useRef<SVGSVGElement>(null);

  useEffect(() => {
    const wrap = wrapRef.current;
    const canvas = canvasRef.current;
    const fly = flyRef.current;
    const hand = handRef.current;
    if (!wrap || !canvas || !fly || !hand) return;

    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

    // --- THREE.JS SCENE SETUP ---
    const renderer = new THREE.WebGLRenderer({
      canvas,
      alpha: true,
      antialias: true,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;

    const scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

    const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 20);
    camera.position.set(0, 0.02, 2.75);

    const keyLight = new THREE.DirectionalLight(0xfff5eb, 1.4);
    keyLight.position.set(1.5, 2.0, 2.5);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xa855f7, 1.1);
    rimLight.position.set(-1.5, 1.2, -2.0);
    scene.add(rimLight);

    const characterRoot = new THREE.Group();
    scene.add(characterRoot);

    const stretchGroup = new THREE.Group();
    characterRoot.add(stretchGroup);

    // Overlay props (Hearts, Stars, Gum Bubble, Tears, Dizzy Ring)
    const heartMat = new THREE.MeshStandardMaterial({
      color: 0xff2e7e,
      emissive: 0xd91b64,
      emissiveIntensity: 0.85,
      roughness: 0.25,
    });
    const starMat = new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      emissive: 0xeab308,
      emissiveIntensity: 0.85,
      roughness: 0.25,
    });
    const gumMat = new THREE.MeshPhysicalMaterial({
      color: 0xff7eb6,
      roughness: 0.12,
      transmission: 0.3,
      transparent: true,
      opacity: 0.9,
    });
    const tearMat = new THREE.MeshStandardMaterial({
      color: 0x7dd3fc,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.4,
      roughness: 0.1,
      transparent: true,
      opacity: 0.92,
    });

    const heartGeo = createHeartGeometry();
    const heartL = new THREE.Mesh(heartGeo, heartMat);
    heartL.position.set(-0.22, 0.14, 0.56);
    heartL.scale.setScalar(1.35);
    heartL.visible = false;
    const heartR = heartL.clone();
    heartR.position.x = 0.22;
    stretchGroup.add(heartL, heartR);

    const starGeo = createStarGeometry();
    const starL = new THREE.Mesh(starGeo, starMat);
    starL.position.set(-0.22, 0.14, 0.56);
    starL.scale.setScalar(1.3);
    starL.visible = false;
    const starR = starL.clone();
    starR.position.x = 0.22;
    stretchGroup.add(starL, starR);

    const gumMesh = new THREE.Mesh(new THREE.SphereGeometry(0.14, 24, 20), gumMat);
    gumMesh.position.set(0, -0.26, 0.65);
    gumMesh.visible = false;
    stretchGroup.add(gumMesh);

    const tearGeo = new THREE.SphereGeometry(0.024, 12, 12);
    const tearL = new THREE.Mesh(tearGeo, tearMat);
    tearL.scale.set(0.8, 1.4, 0.8);
    tearL.visible = false;
    const tearR = tearL.clone();
    stretchGroup.add(tearL, tearR);

    const dizzyGroup = new THREE.Group();
    dizzyGroup.position.set(0, 0.78, 0);
    dizzyGroup.visible = false;
    for (let i = 0; i < 3; i++) {
      const ds = new THREE.Mesh(starGeo, starMat);
      const ang = (i * Math.PI * 2) / 3;
      ds.position.set(Math.cos(ang) * 0.34, 0, Math.sin(ang) * 0.34);
      ds.scale.setScalar(0.85);
      dizzyGroup.add(ds);
    }
    stretchGroup.add(dizzyGroup);

    // Load sculpted 3D GLB model with 52 ARKit morph targets
    let headMorphMesh: THREE.Mesh | null = null;
    let morphDict: Record<string, number> = {};
    const currentMorphs: Record<string, number> = {};
    const targetMorphs: Record<string, number> = {};
    const tintedMaterials: Array<{
      mat: THREE.MeshStandardMaterial;
      base: THREE.Color;
    }> = [];
    const sickTint = new THREE.Color(0x98c97b);

    const ktx2Loader = new KTX2Loader();
    ktx2Loader.setTranscoderPath('/basis/');
    ktx2Loader.detectSupport(renderer);

    const loader = new GLTFLoader();
    loader.setKTX2Loader(ktx2Loader);
    loader.setMeshoptDecoder(MeshoptDecoder);
    let disposed = false;

    loader.load('/models/boy.glb', (gltf) => {
      if (disposed) return;
      const model = gltf.scene;

      // Center & normalize scale
      const box = new THREE.Box3().setFromObject(model);
      const size = new THREE.Vector3();
      const center = new THREE.Vector3();
      box.getSize(size);
      box.getCenter(center);
      const maxDim = Math.max(size.x, size.y, size.z) || 1;
      const scale = 1.45 / maxDim;
      model.scale.setScalar(scale);
      model.position.sub(center.multiplyScalar(scale));
      model.position.y -= 0.04;

      model.traverse((child) => {
        if ((child as THREE.Mesh).isMesh) {
          const mesh = child as THREE.Mesh;
          if (mesh.morphTargetDictionary && mesh.morphTargetInfluences) {
            headMorphMesh = mesh;
            morphDict = mesh.morphTargetDictionary;
          }
          if (
            mesh.material instanceof THREE.MeshStandardMaterial &&
            !tintedMaterials.some((t) => t.mat === mesh.material)
          ) {
            tintedMaterials.push({
              mat: mesh.material,
              base: mesh.material.color.clone(),
            });
          }
        }
      });

      stretchGroup.add(model);
    });

    // --- STATE & PHYSICS ---
    let awake = false;
    let lastInput = -1e9;
    let nextIdle = 30000;
    const tStart = performance.now();
    let last = performance.now();

    let pu = 0.5;
    let pv = 0.5;
    let lastX = 0;
    let lastY = 0;
    let hasPointer = false;
    let speed = 0;
    let shake = 0;
    let onHead = false;
    let zone: string | null = null;
    let zoneSince = 0;
    let pressed = false;
    let downAt = 0;
    let downZone = 'cheek';
    let pullVec: [number, number] = [0, 0];
    let pulls: number[] = [];
    let moodFace: Expression | null = null;
    let moodUntil = 0;
    let scrollUntil = 0;
    let lastScroll = window.scrollY;

    let nextBlink = performance.now() + 1800;
    let blinkProgress = -1;

    let sx = 0;
    let sy = 0;
    let svx = 0;
    let svy = 0;
    let joltX = 0;
    let joltY = 0;
    let jvx = 0;
    let jvy = 0;
    let simLeft = 0;

    let leanX = 0;
    let leanY = 0;
    let wantLean: [number, number] = [0, 0];

    let act: ActStep[] | null = null;
    let actI = 0;
    let actT = 0;
    let rotation: string[] = [];
    let lookAt: (() => [number, number]) | null = null;
    let wantEyes: string | null = null;

    let flyFrom: [number, number] = [1.4, 0];
    let flyTo: [number, number] = [1.4, 0];
    let flyPos: [number, number] = [1.4, 0];
    let handFrom: [number, number] = [1.4, 0.9];
    let handTo: [number, number] = [1.4, 0.9];
    let moveT = 0;
    let moveMs = 1;
    let handGrip: boolean | 'on' | 'pull' | 'off' = false;
    let handHeld = false;

    const placeProp = (el: SVGSVGElement, u: number, v: number) => {
      el.style.left = `${(u - 0.5) * 100 + 50}%`;
      el.style.top = `${(v - 0.5) * 100 + 50}%`;
    };
    const moveHand = (u: number, v: number, ms: number) => (now: number) => {
      handFrom = handTo;
      handTo = [u, v];
      moveT = now;
      moveMs = ms;
    };
    const moveFly = (u: number, v: number, ms: number) => (now: number) => {
      flyFrom = flyTo;
      flyTo = [u, v];
      moveT = now;
      moveMs = ms;
    };

    const SPOT = {
      nose: [0.5, 0.52] as [number, number],
      cheekR: [0.64, 0.56] as [number, number],
    };

    const ACTS: Record<string, ActStep[] | 'fly' | 'tug'> = {
      yawn: [
        ['yawn1', 240],
        ['yawn2', 200],
        ['yawn', 900],
        ['yawn2', 130],
        ['yawn4', 700],
      ],
      whistle: [
        ['whistle1', 700],
        ['whistle2', 700],
        ['whistle1', 620],
        ['whistle2', 620],
      ],
      shifty: [
        ['eye:w', 520],
        ['eye:e', 600],
        ['eye:w', 400],
        ['eye:rest', 260],
      ],
      roll: [
        ['eye:w', 200],
        ['eye:nw', 80],
        ['eye:n', 160],
        ['eye:ne', 80],
        ['eye:e', 240],
        ['eye:rest', 200],
        ['deadpan', 700],
      ],
      sneeze: [
        ['sneeze1', 380],
        ['half', 120],
        ['sneeze1', 540],
        ['sneeze2', 300, { jolt: [0, -0.18], lean: [0, -0.06] }],
        ['dizzy', 620],
        ['shy', 650],
      ],
      gum: [
        ['gum1', 750],
        ['gum2', 460],
        ['gum3', 760],
        ['gumpop', 1200, { jolt: [0, 0.14] }],
        ['deadpan', 700],
        ['laugh', 700],
      ],
      doze: [
        ['half', 700, { lean: [0.02, -0.02] }],
        ['closed', 500, { lean: [0.04, -0.04] }],
        ['half', 340],
        ['closed', 1100, { lean: [0.06, -0.06] }],
        ['snore', 3200, { lean: [0.08, -0.08] }],
        ['shock', 650, { jolt: [0, 0.15] }],
      ],
      flirt: [
        ['smug', 520],
        ['winkr', 420],
        ['kiss', 560],
        ['hearts', 900],
        ['shy', 620],
      ],
      cheeky: [
        ['winkl', 340],
        ['tongue', 900],
        ['grin', 620],
      ],
      cross: [
        ['cross', 800],
        ['fish', 800],
        ['puff', 700, { jolt: [0, 0.06] }],
        ['laugh', 800],
      ],
      sad: [
        ['raised', 500],
        ['cry', 1500],
        ['shy', 520],
      ],
      wow: [
        ['stars', 1000],
        ['grin', 640],
      ],
      fly: 'fly',
      tug: 'tug',
    };

    function flyAct(): ActStep[] {
      flyTo = [1.35, 0.02];
      fly!.style.opacity = '1';
      lookAt = () => flyPos;
      const hop = (u: number, v: number, ms: number): ActStep => [
        'rest',
        ms,
        { call: moveFly(u, v, ms * 0.9) },
      ];
      return [
        hop(0.92, 0.2, 620),
        hop(0.1, 0.32, 680),
        hop(0.9, 0.66, 640),
        hop(0.16, 0.62, 600),
        hop(...SPOT.nose, 520),
        ['cross', 950, { jolt: [0, -0.05] }],
        ['whistle1', 340, { call: moveFly(0.5, 0.3, 280) }],
        ['deadpan', 480, { call: moveFly(...SPOT.nose, 320) }],
        ['cross', 560, { jolt: [0, -0.05] }],
        ['whistle2', 620, { call: moveFly(1.5, -0.35, 600) }],
        ['smug', 600],
      ];
    }

    function tugAct(): ActStep[] {
      handTo = [1.3, 0.86];
      hand!.style.opacity = '1';
      hand!.classList.remove('shut');
      const g = (
        u: number,
        v: number,
        ms: number,
        face: string,
        grip: boolean | 'on' | 'pull' | 'off',
      ): ActStep => [
        face,
        ms,
        {
          call: (now: number) => {
            moveHand(u, v, ms * 0.8)(now);
            handGrip = grip;
          },
        },
      ];
      return [
        g(...SPOT.cheekR, 760, 'eye:se', false),
        g(...SPOT.cheekR, 240, 'shock', 'on'),
        g(0.92, 0.5, 620, 'ouch', 'pull'),
        g(0.84, 0.56, 240, 'ouch', 'pull'),
        g(0.96, 0.48, 240, 'ouch', 'pull'),
        g(0.88, 0.52, 260, 'ouch', 'pull'),
        g(1.4, 0.22, 1000, 'dizzy', 'off'),
        ['angry', 620],
      ];
    }

    function endAct() {
      act = null;
      fly!.style.opacity = '0';
      hand!.style.opacity = '0';
      lookAt = null;
      wantEyes = null;
      handHeld = false;
      handGrip = false;
      pullVec = [0, 0];
    }

    function advance(now: number) {
      actI++;
      if (!act || actI >= act.length) {
        endAct();
        return;
      }
      const [showName, , x] = act[actI];
      actT = now;
      if (showName.startsWith('eye:')) {
        wantEyes = showName.slice(4);
        moodFace = 'rest';
      } else {
        wantEyes = null;
        moodFace = showName as Expression;
      }
      moodUntil = now + 10000;
      if (x) {
        if (x.jolt) {
          jvx += x.jolt[0] * 12;
          jvy += x.jolt[1] * 12;
        }
        wantLean = x.lean || [0, 0];
        if (x.call) x.call(now);
      } else {
        wantLean = [0, 0];
      }
    }

    function startAct(name: string, now: number) {
      endAct();
      const a = ACTS[name];
      if (a === 'fly') act = flyAct();
      else if (a === 'tug') act = tugAct();
      else if (Array.isArray(a)) act = a;
      actI = -1;
      actT = now;
      advance(now);
    }

    const raycaster = new THREE.Raycaster();
    const ndc = new THREE.Vector2();

    const toUv = (x: number, y: number): [number, number] => {
      const r = canvas.getBoundingClientRect();
      return [(x - r.left) / r.width, (y - r.top) / r.height];
    };

    const hitHead = (clientX: number, clientY: number): boolean => {
      const r = canvas.getBoundingClientRect();
      if (
        clientX < r.left ||
        clientX > r.right ||
        clientY < r.top ||
        clientY > r.bottom
      ) {
        return false;
      }
      ndc.x = ((clientX - r.left) / r.width) * 2 - 1;
      ndc.y = -((clientY - r.top) / r.height) * 2 + 1;
      raycaster.setFromCamera(ndc, camera);
      return raycaster.intersectObject(stretchGroup, true).length > 0;
    };

    const zoneAt = (u: number, v: number): string => {
      if (v < 0.38) return 'brow';
      if (Math.abs(v - 0.45) < 0.055 && u > 0.34 && u < 0.47) return 'eyeL';
      if (Math.abs(v - 0.45) < 0.055 && u > 0.53 && u < 0.66) return 'eyeR';
      if (Math.abs(u - 0.5) < 0.06 && v < 0.57) return 'nose';
      if (v > 0.57 && v < 0.68 && Math.abs(u - 0.5) < 0.11) return 'mouth';
      return v > 0.68 ? 'chin' : 'cheek';
    };

    const HOVER_MAP: Record<string, Expression> = {
      eyeL: 'winkl',
      eyeR: 'winkr',
      nose: 'cross',
      mouth: 'kiss',
    };
    const TAP_MAP: Record<string, Expression | 'act:sneeze'> = {
      brow: 'angry',
      eyeL: 'ouch',
      eyeR: 'ouch',
      nose: 'act:sneeze',
      mouth: 'tongue',
      cheek: 'puff',
      chin: 'laugh',
    };

    function wake(now: number) {
      lastInput = now;
      if (!awake) {
        awake = true;
        nextBlink = now + 1600;
      }
      nextIdle = 30000 + Math.random() * 15000;
    }

    const onPointerMove = (e: PointerEvent) => {
      const now = performance.now();
      if (!hasPointer) {
        hasPointer = true;
        lastX = e.clientX;
        lastY = e.clientY;
      }
      const dx = Math.max(-28, Math.min(28, e.clientX - lastX));
      const dy = Math.max(-28, Math.min(28, e.clientY - lastY));
      lastX = e.clientX;
      lastY = e.clientY;
      [pu, pv] = toUv(e.clientX, e.clientY);
      speed += Math.hypot(dx, dy) * 0.004;
      wake(now);

      if (act && !pressed && act !== ACTS.doze) {
        endAct();
        moodFace = null;
      }

      onHead = hitHead(e.clientX, e.clientY);
      const z = onHead ? zoneAt(pu, pv) : null;
      if (z !== zone) {
        zone = z;
        zoneSince = now;
      }
      wrap.style.cursor = pressed ? 'grabbing' : onHead ? 'grab' : '';

      if (onHead && !pressed) {
        svx += dx * 0.008;
        svy -= dy * 0.008;
      }

      if (pressed) {
        const px = Math.max(-0.35, Math.min(0.35, (pu - 0.5) * 1.4));
        const py = Math.max(-0.35, Math.min(0.35, (0.5 - pv) * 1.4));
        pullVec = [px, py];
      }
    };

    const onPointerDown = (e: PointerEvent) => {
      if (!hitHead(e.clientX, e.clientY)) return;
      const now = performance.now();
      const [u, v] = toUv(e.clientX, e.clientY);
      wake(now);
      endAct();
      pressed = true;
      downAt = now;
      downZone = zoneAt(u, v);
      pullVec = [0, 0];
      moodFace = null;
      wrap.setPointerCapture(e.pointerId);
      e.preventDefault();
    };

    const release = () => {
      if (!pressed) return;
      const now = performance.now();
      const L = Math.hypot(pullVec[0], pullVec[1]);
      const held = now - downAt;
      pressed = false;
      pullVec = [0, 0];
      wrap.style.cursor = onHead ? 'grab' : '';

      pulls = pulls.filter((t) => now - t < 14000);
      if (L < 0.08 && held < 380) {
        const r = TAP_MAP[downZone];
        if (r === 'act:sneeze') {
          startAct('sneeze', now);
        } else if (r) {
          moodFace = r;
          moodUntil = now + 1100;
          jvy -= 1.2;
        }
        return;
      }

      pulls.push(now);
      const n = pulls.length;
      moodFace =
        n >= 8
          ? 'cry'
          : n >= 5
            ? 'angry'
            : L > 0.25
              ? 'dizzy'
              : L > 0.14
                ? 'scrunch'
                : 'deadpan';
      moodUntil = now + (n >= 5 ? 2600 : 800 + L * 2400);
    };

    const onPointerLeave = () => {
      zone = null;
    };

    const onScroll = () => {
      const n = performance.now();
      if (Math.abs(window.scrollY - lastScroll) > 2) {
        scrollUntil = n + 500;
        lastScroll = window.scrollY;
      }
      wake(n);
    };

    window.addEventListener('pointermove', onPointerMove);
    wrap.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointerup', release);
    window.addEventListener('pointercancel', release);
    window.addEventListener('pointerleave', onPointerLeave);
    window.addEventListener('scroll', onScroll, { passive: true });

    const contactBtns = Array.from(document.querySelectorAll('.contact-btn'));
    const onBtnEnter = () => {
      moodFace = 'hearts';
      moodUntil = performance.now() + 1e7;
    };
    const onBtnLeave = () => {
      moodFace = 'grin';
      moodUntil = performance.now() + 700;
    };
    contactBtns.forEach((b) => {
      b.addEventListener('pointerenter', onBtnEnter);
      b.addEventListener('pointerleave', onBtnLeave);
    });

    let visible = true;
    const io = new IntersectionObserver(
      (es) => {
        visible = es[0].isIntersecting;
      },
      { threshold: 0 },
    );
    io.observe(canvas);

    const ro = new ResizeObserver(() => {
      const b = canvas.getBoundingClientRect();
      if (b.width === 0 || b.height === 0) return;
      renderer.setSize(b.width, b.height, false);
      camera.aspect = b.width / b.height;
      camera.updateProjectionMatrix();
    });
    ro.observe(canvas);

    let gumScale = 0;
    let sickAmt = 0;
    let tearY = 0;

    let rafId = 0;
    function frame(now: number) {
      rafId = requestAnimationFrame(frame);
      const dt = Math.min(0.04, (now - last) / 1000);
      last = now;
      if (!visible) return;
      const lerpAmt = 1 - Math.exp(-dt * 14);

      speed *= Math.exp(-dt * 6);
      shake += ((speed > 1.5 ? 1 : 0) - shake) * (1 - Math.exp(-dt * 2));

      if (act) {
        if (now - actT > act[actI][1]) advance(now);
      } else if (
        !reduced &&
        !pressed &&
        now - Math.max(lastInput, tStart) > nextIdle
      ) {
        if (!rotation.length) rotation = [...ROTATION];
        startAct(rotation.shift()!, now);
        lastInput = now;
        nextIdle = 30000 + Math.random() * 15000;
        if (!awake) wake(now);
      }

      const mk = Math.min(1, (now - moveT) / moveMs);
      const me = mk * mk * (3 - 2 * mk);
      flyPos = [
        flyFrom[0] +
          (flyTo[0] - flyFrom[0]) * me +
          Math.sin(now * 0.02) * 0.012,
        flyFrom[1] +
          (flyTo[1] - flyFrom[1]) * me +
          Math.cos(now * 0.027) * 0.012,
      ];
      placeProp(fly!, flyPos[0], flyPos[1]);

      const hp: [number, number] = [
        handFrom[0] + (handTo[0] - handFrom[0]) * me,
        handFrom[1] + (handTo[1] - handFrom[1]) * me,
      ];
      placeProp(hand!, hp[0], hp[1]);
      if (handGrip === 'on' && !handHeld) {
        handHeld = true;
        hand!.classList.add('shut');
        handGrip = 'pull';
      }
      if (handHeld) {
        pullVec = [(hp[0] - 0.5) * 0.65, (0.5 - hp[1]) * 0.65];
      }
      if (handGrip === 'off' && handHeld) {
        handHeld = false;
        hand!.classList.remove('shut');
        handGrip = false;
        pullVec = [0, 0];
      }

      let expr: Expression = 'rest';
      const pullMag = Math.hypot(pullVec[0], pullVec[1]);
      if (act && moodFace) expr = moodFace;
      else if (pressed) {
        expr =
          pullMag > 0.25
            ? 'scared'
            : pullMag > 0.14
              ? 'ouch'
              : pullMag > 0.05
                ? 'shock'
                : 'rest';
      } else if (moodFace && now < moodUntil) expr = moodFace;
      else if (shake > 0.55) expr = shake > 0.92 ? 'sick' : 'wind';
      else if (zone && now - zoneSince > 80 && HOVER_MAP[zone]) {
        expr = HOVER_MAP[zone];
      }

      // Gaze
      let gx = (pu - 0.5) * 2;
      let gy = (0.5 - pv) * 2;
      if (lookAt) {
        const p = lookAt();
        gx = (p[0] - 0.5) * 2.5;
        gy = (0.5 - p[1]) * 2.5;
      } else if (now < scrollUntil) {
        gx = 0;
        gy = -1;
      } else if (wantEyes === 'w') {
        gx = -1;
        gy = 0;
      } else if (wantEyes === 'e') {
        gx = 1;
        gy = 0;
      } else if (wantEyes === 'nw') {
        gx = -0.7;
        gy = 0.7;
      } else if (wantEyes === 'n') {
        gx = 0;
        gy = 1;
      } else if (wantEyes === 'ne') {
        gx = 0.7;
        gy = 0.7;
      } else if (wantEyes === 'se') {
        gx = 0.7;
        gy = -0.7;
      } else if (wantEyes === 'rest') {
        gx = 0;
        gy = 0;
      }
      gx = Math.max(-1, Math.min(1, gx));
      gy = Math.max(-1, Math.min(1, gy));

      // Blink
      let blinkVal = 0;
      if (!awake) {
        blinkVal = 1;
      } else if (blinkProgress >= 0) {
        blinkProgress += dt * 7;
        if (blinkProgress < 0.5) blinkVal = blinkProgress * 2;
        else if (blinkProgress < 1) blinkVal = 1 - (blinkProgress - 0.5) * 2;
        else blinkProgress = -1;
      } else if (now > nextBlink) {
        blinkProgress = 0;
        nextBlink = now + 2200 + Math.random() * 3400;
      }

      // Reset all target morphs
      for (const k of Object.keys(morphDict)) targetMorphs[k] = 0;

      // Apply gaze morphs
      if (gx > 0) {
        targetMorphs.eyeLookOut_L = gx * 0.75;
        targetMorphs.eyeLookIn_R = gx * 0.75;
      } else if (gx < 0) {
        targetMorphs.eyeLookIn_L = -gx * 0.75;
        targetMorphs.eyeLookOut_R = -gx * 0.75;
      }
      if (gy > 0) {
        targetMorphs.eyeLookUp_L = gy * 0.75;
        targetMorphs.eyeLookUp_R = gy * 0.75;
      } else if (gy < 0) {
        targetMorphs.eyeLookDown_L = -gy * 0.75;
        targetMorphs.eyeLookDown_R = -gy * 0.75;
      }

      targetMorphs.eyeBlink_L = blinkVal;
      targetMorphs.eyeBlink_R = blinkVal;

      let showHearts = false;
      let showStars = false;
      let showTears = false;
      let showDizzy = false;
      let tGum = 0;
      let tSick = 0;

      switch (expr) {
        case 'closed':
        case 'snore':
          targetMorphs.eyeBlink_L = 1;
          targetMorphs.eyeBlink_R = 1;
          if (expr === 'snore') {
            targetMorphs.jawOpen = 0.28 + Math.sin(now * 0.005) * 0.1;
            targetMorphs.mouthFunnel = 0.35;
          }
          break;
        case 'half':
          targetMorphs.eyeBlink_L = 0.55;
          targetMorphs.eyeBlink_R = 0.55;
          break;
        case 'winkl':
          targetMorphs.eyeBlink_L = 1;
          targetMorphs.eyeBlink_R = 0;
          targetMorphs.cheekSquint_L = 0.5;
          targetMorphs.mouthSmile_L = 0.55;
          targetMorphs.mouthSmile_R = 0.35;
          break;
        case 'winkr':
          targetMorphs.eyeBlink_L = 0;
          targetMorphs.eyeBlink_R = 1;
          targetMorphs.cheekSquint_R = 0.5;
          targetMorphs.mouthSmile_R = 0.55;
          targetMorphs.mouthSmile_L = 0.35;
          break;
        case 'cross':
          targetMorphs.eyeLookIn_L = 1;
          targetMorphs.eyeLookIn_R = 1;
          targetMorphs.eyeLookOut_L = 0;
          targetMorphs.eyeLookOut_R = 0;
          targetMorphs.mouthPucker = 0.4;
          break;
        case 'kiss':
          targetMorphs.eyeBlink_L = 0.4;
          targetMorphs.eyeBlink_R = 0.4;
          targetMorphs.mouthPucker = 0.95;
          targetMorphs.mouthFunnel = 0.2;
          break;
        case 'angry':
          targetMorphs.browDown_L = 1;
          targetMorphs.browDown_R = 1;
          targetMorphs.noseSneer_L = 0.6;
          targetMorphs.noseSneer_R = 0.6;
          targetMorphs.mouthFrown_L = 0.7;
          targetMorphs.mouthFrown_R = 0.7;
          targetMorphs.eyeSquint_L = 0.5;
          targetMorphs.eyeSquint_R = 0.5;
          break;
        case 'ouch':
        case 'scrunch':
          targetMorphs.eyeBlink_L = 0.9;
          targetMorphs.eyeBlink_R = 0.9;
          targetMorphs.browDown_L = 0.8;
          targetMorphs.browDown_R = 0.8;
          targetMorphs.noseSneer_L = 0.7;
          targetMorphs.noseSneer_R = 0.7;
          targetMorphs.jawOpen = 0.25;
          targetMorphs.mouthStretch_L = 0.6;
          targetMorphs.mouthStretch_R = 0.6;
          break;
        case 'tongue':
          targetMorphs.tongueOut = 1;
          targetMorphs.jawOpen = 0.45;
          targetMorphs.mouthSmile_L = 0.4;
          targetMorphs.mouthSmile_R = 0.4;
          break;
        case 'puff':
        case 'fish':
          targetMorphs.cheekPuff = 1;
          targetMorphs.mouthPucker = 0.6;
          if (expr === 'fish') {
            targetMorphs.eyeLookIn_L = 0.9;
            targetMorphs.eyeLookIn_R = 0.9;
          }
          break;
        case 'laugh':
        case 'grin':
          targetMorphs.mouthSmile_L = 0.95;
          targetMorphs.mouthSmile_R = 0.95;
          targetMorphs.cheekSquint_L = 0.7;
          targetMorphs.cheekSquint_R = 0.7;
          targetMorphs.jawOpen = expr === 'laugh' ? 0.5 : 0.22;
          break;
        case 'shock':
        case 'scared':
          targetMorphs.eyeWide_L = 1;
          targetMorphs.eyeWide_R = 1;
          targetMorphs.browInnerUp = 0.9;
          targetMorphs.browOuterUp_L = 0.9;
          targetMorphs.browOuterUp_R = 0.9;
          targetMorphs.jawOpen = expr === 'scared' ? 0.85 : 0.55;
          targetMorphs.mouthFunnel = 0.45;
          break;
        case 'dizzy':
          showDizzy = true;
          targetMorphs.eyeBlink_L = 0.35;
          targetMorphs.eyeBlink_R = 0.65;
          targetMorphs.mouthLeft = 0.5;
          break;
        case 'deadpan':
          targetMorphs.eyeBlink_L = 0.45;
          targetMorphs.eyeBlink_R = 0.45;
          targetMorphs.mouthPress_L = 0.6;
          targetMorphs.mouthPress_R = 0.6;
          break;
        case 'cry':
          showTears = true;
          targetMorphs.eyeBlink_L = 0.6;
          targetMorphs.eyeBlink_R = 0.6;
          targetMorphs.browInnerUp = 1;
          targetMorphs.mouthFrown_L = 0.85;
          targetMorphs.mouthFrown_R = 0.85;
          targetMorphs.jawOpen = 0.2;
          break;
        case 'hearts':
          showHearts = true;
          targetMorphs.mouthSmile_L = 0.9;
          targetMorphs.mouthSmile_R = 0.9;
          targetMorphs.jawOpen = 0.25;
          break;
        case 'stars':
          showStars = true;
          targetMorphs.browInnerUp = 0.8;
          targetMorphs.mouthSmile_L = 0.85;
          targetMorphs.mouthSmile_R = 0.85;
          targetMorphs.jawOpen = 0.35;
          break;
        case 'shy':
          targetMorphs.browInnerUp = 0.5;
          targetMorphs.mouthSmile_L = 0.45;
          targetMorphs.mouthSmile_R = 0.45;
          break;
        case 'smug':
          targetMorphs.browOuterUp_R = 0.7;
          targetMorphs.eyeSquint_L = 0.4;
          targetMorphs.mouthSmile_R = 0.75;
          break;
        case 'raised':
          targetMorphs.browOuterUp_L = 0.9;
          targetMorphs.browInnerUp = 0.4;
          break;
        case 'sick':
          tSick = 1;
          targetMorphs.eyeBlink_L = 0.55;
          targetMorphs.eyeBlink_R = 0.55;
          targetMorphs.mouthFrown_L = 0.6;
          targetMorphs.mouthFrown_R = 0.6;
          targetMorphs.cheekPuff = 0.4;
          break;
        case 'wind':
          targetMorphs.eyeSquint_L = 0.6;
          targetMorphs.eyeSquint_R = 0.6;
          targetMorphs.mouthFunnel = 0.35;
          break;
        case 'yawn1':
        case 'yawn2':
        case 'yawn':
        case 'yawn4':
          targetMorphs.eyeBlink_L = 0.65;
          targetMorphs.eyeBlink_R = 0.65;
          targetMorphs.jawOpen = expr === 'yawn' ? 0.95 : 0.45;
          targetMorphs.mouthFunnel = 0.5;
          break;
        case 'whistle1':
        case 'whistle2':
          targetMorphs.mouthPucker = 0.85;
          targetMorphs.mouthFunnel = 0.45;
          break;
        case 'sneeze1':
          targetMorphs.eyeBlink_L = 0.7;
          targetMorphs.eyeBlink_R = 0.7;
          targetMorphs.browInnerUp = 0.6;
          targetMorphs.noseSneer_L = 0.5;
          targetMorphs.noseSneer_R = 0.5;
          targetMorphs.jawOpen = 0.3;
          break;
        case 'sneeze2':
          targetMorphs.eyeBlink_L = 1;
          targetMorphs.eyeBlink_R = 1;
          targetMorphs.jawOpen = 0.6;
          targetMorphs.mouthStretch_L = 0.6;
          targetMorphs.mouthStretch_R = 0.6;
          break;
        case 'gum1':
          targetMorphs.mouthPucker = 0.7;
          tGum = 0.35;
          break;
        case 'gum2':
          targetMorphs.mouthPucker = 0.7;
          tGum = 0.75;
          break;
        case 'gum3':
          targetMorphs.mouthPucker = 0.7;
          tGum = 1.2;
          break;
        case 'gumpop':
          targetMorphs.eyeBlink_L = 0.9;
          targetMorphs.eyeBlink_R = 0.9;
          tGum = 0;
          break;
      }

      // Smoothly apply morph targets to GLB mesh
      if (headMorphMesh && headMorphMesh.morphTargetInfluences) {
        const influences = headMorphMesh.morphTargetInfluences;
        for (const [name, idx] of Object.entries(morphDict)) {
          const cur = currentMorphs[name] ?? 0;
          const tgt = targetMorphs[name] ?? 0;
          const next = cur + (tgt - cur) * lerpAmt;
          currentMorphs[name] = next;
          influences[idx] = next;
        }
      }

      // Overlay props
      heartL.visible = showHearts;
      heartR.visible = showHearts;
      if (showHearts) {
        const pulse = 1.35 + Math.sin(now * 0.01) * 0.14;
        heartL.scale.setScalar(pulse);
        heartR.scale.setScalar(pulse);
      }

      starL.visible = showStars;
      starR.visible = showStars;
      if (showStars) {
        starL.rotation.z = now * 0.004;
        starR.rotation.z = -now * 0.004;
      }

      gumScale += (tGum - gumScale) * lerpAmt;
      if (gumScale > 0.02) {
        gumMesh.visible = true;
        gumMesh.scale.setScalar(gumScale);
      } else {
        gumMesh.visible = false;
      }

      tearL.visible = showTears;
      tearR.visible = showTears;
      if (showTears) {
        tearY = (tearY + dt * 0.45) % 0.25;
        tearL.position.set(-0.22, -0.02 - tearY, 0.56);
        tearR.position.set(0.22, -0.02 - ((tearY + 0.12) % 0.25), 0.56);
      }

      dizzyGroup.visible = showDizzy;
      if (showDizzy) dizzyGroup.rotation.y = now * 0.006;

      sickAmt += (tSick - sickAmt) * lerpAmt;
      for (const item of tintedMaterials) {
        item.mat.color.copy(item.base).lerp(sickTint, sickAmt * 0.45);
      }

      // Fixed 1/120s spring physics for grab/pull & jolt
      simLeft += dt;
      const H = 1 / 120;
      const K = 180;
      const D = 14;
      while (simLeft >= H) {
        svx += ((pullVec[0] - sx) * K - svx * D) * H;
        svy += ((pullVec[1] - sy) * K - svy * D) * H;
        sx += svx * H;
        sy += svy * H;

        jvx += (-joltX * 140 - jvx * 12) * H;
        jvy += (-joltY * 140 - jvy * 12) * H;
        joltX += jvx * H;
        joltY += jvy * H;
        simLeft -= H;
      }

      const stretchMag = Math.hypot(sx, sy);
      stretchGroup.position.set(sx * 0.3 + joltX * 0.14, sy * 0.3 + joltY * 0.14, 0);
      stretchGroup.scale.set(
        1 + Math.abs(sx) * 0.26 - Math.abs(sy) * 0.1,
        1 + Math.abs(sy) * 0.26 - Math.abs(sx) * 0.1,
        1 - stretchMag * 0.14,
      );

      const targetLeanX =
        (awake ? (pu - 0.5) * 0.38 : 0) +
        wantLean[0] +
        sx * 0.75 +
        (sickAmt > 0.2 ? Math.sin(now * 0.008) * 0.1 : 0);
      const targetLeanY =
        (awake ? (0.5 - pv) * 0.24 : -0.1) +
        wantLean[1] +
        sy * 0.75 +
        Math.sin(now * 0.0014) * 0.02;

      leanX += (targetLeanX - leanX) * (1 - Math.exp(-dt * 8));
      leanY += (targetLeanY - leanY) * (1 - Math.exp(-dt * 8));

      characterRoot.rotation.y = leanX;
      characterRoot.rotation.x = -leanY;
      characterRoot.position.y = Math.sin(now * 0.0018) * 0.02;

      renderer.render(scene, camera);
    }

    rafId = requestAnimationFrame(frame);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      io.disconnect();
      ro.disconnect();
      window.removeEventListener('pointermove', onPointerMove);
      wrap.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointerup', release);
      window.removeEventListener('pointercancel', release);
      window.removeEventListener('pointerleave', onPointerLeave);
      window.removeEventListener('scroll', onScroll);
      contactBtns.forEach((b) => {
        b.removeEventListener('pointerenter', onBtnEnter);
        b.removeEventListener('pointerleave', onBtnLeave);
      });
      ktx2Loader.dispose();
      pmrem.dispose();
      renderer.dispose();
    };
  }, []);

  return (
    <div ref={wrapRef} className="hero-portrait-wrap" id="magnetWrap">
      <motion.div
        className="hero-portrait-inner"
        id="magnetInner"
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.7, delay: 0.6, ease: [0.25, 0.1, 0.25, 1] }}
      >
        <div className="relative w-full aspect-square">
          <canvas
            ref={canvasRef}
            className="w-full h-full block"
            aria-label="Interactive 3D Character"
          />
          <div id="faceProps" aria-hidden="true">
            <svg ref={flyRef} id="faceFly" viewBox="0 0 32 32">
              <path
                className="wing"
                d="M15 15C12 9.500 4.500 8.500 2 13c2.500 4.500 10 4.500 13 2z"
              />
              <path
                className="wing r"
                d="M17 15c3-5.500 10.500-6.500 13-2-2.500 4.500-10 4.500-13 2z"
              />
              <ellipse cx="16" cy="19.500" rx="4" ry="6.500" />
              <circle cx="16" cy="11.500" r="3.300" />
            </svg>
            <svg ref={handRef} id="faceHand" viewBox="0 0 32 32">
              <path
                className="open"
                d="M10.500 16.500V8.200a1.800 1.800 0 0 1 3.600 0V14v-8a1.800 1.800 0 0 1 3.600 0V14 7a1.800 1.800 0 0 1 3.600 0v8-5a1.800 1.800 0 0 1 3.600 0v10.500c0 5-3.400 8.500-8.400 8.500-3.600 0-5.700-1.600-7.600-4.600l-3.500-5.600c-.6-1 .1-2.200 1.200-2.400 1-.2 1.900.2 2.600 1z"
              />
              <path
                className="grab"
                d="M10.500 17v-3.300a1.800 1.800 0 0 1 3.600 0V14v-1.800a1.800 1.800 0 0 1 3.600 0V14v-1.300a1.800 1.800 0 0 1 3.600 0V14v-.3a1.800 1.800 0 0 1 3.600 0v6.800c0 5-3.400 8.500-8.400 8.500-3.600 0-5.700-1.600-7.600-4.600l-2.300-3.700c-.6-1 .1-2.200 1.200-2.400 1-.2 1.900.2 2.700 1z"
              />
            </svg>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
