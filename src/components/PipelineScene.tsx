import { useEffect, useMemo, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";

// Warm ink reports on black; the relevant ones burn signal red.
const INK = new THREE.Color("#F2EEE7");
const ACCENT = new THREE.Color("#FF3A26");

// Stage centres along the x axis and how wide the stream is at each one.
// The stream narrows as reports are deduplicated, fused and analyzed.
export const STAGE_X = [-6, -3, 0, 3, 6];
const STAGE_SPREAD = [2.6, 1.75, 1.1, 0.6, 0.12];
const DUPLICATE_SHARE = 0.38; // share of reports dropped at ingest
const RELEVANT_SHARE = 0.12; // share drawn in the accent colour

function spreadAt(t: number) {
  const f = t * (STAGE_X.length - 1);
  const i = Math.min(Math.floor(f), STAGE_X.length - 2);
  const k = f - i;
  return STAGE_SPREAD[i] * (1 - k) + STAGE_SPREAD[i + 1] * k;
}

const vertexShader = /* glsl */ `
  attribute float aAlpha;
  attribute float aSize;
  attribute vec3 aColor;
  varying float vAlpha;
  varying vec3 vColor;
  uniform float uScale;
  void main() {
    vAlpha = aAlpha;
    vColor = aColor;
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    gl_PointSize = aSize * uScale / -mv.z;
    gl_Position = projectionMatrix * mv;
  }
`;

const fragmentShader = /* glsl */ `
  varying float vAlpha;
  varying vec3 vColor;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    float edge = 1.0 - smoothstep(0.38, 0.5, d);
    if (edge * vAlpha < 0.01) discard;
    gl_FragColor = vec4(vColor, edge * vAlpha);
  }
`;

function makePointMaterial(scale: number) {
  return new THREE.ShaderMaterial({
    vertexShader,
    fragmentShader,
    transparent: true,
    depthWrite: false,
    uniforms: { uScale: { value: scale } },
  });
}

type FlowProps = { count: number; animate: boolean };

/** Reports flowing from collection to decision. Positions are updated on the CPU each frame. */
function ReportFlow({ count, animate }: FlowProps) {
  const { size } = useThree();
  const seeds = useMemo(() => {
    const rand = mulberry32(7);
    return Array.from({ length: count }, () => ({
      phase: rand(),
      speed: 0.028 + rand() * 0.03,
      angle: rand() * Math.PI * 2,
      radius: Math.sqrt(rand()),
      twist: 0.6 + rand() * 1.4,
      duplicate: rand() < DUPLICATE_SHARE,
      relevant: rand() < RELEVANT_SHARE,
    }));
  }, [count]);

  const geometry = useMemo(() => {
    const g = new THREE.BufferGeometry();
    const color = new Float32Array(count * 3);
    const sizes = new Float32Array(count);
    seeds.forEach((s, i) => {
      (s.relevant ? ACCENT : INK).toArray(color, i * 3);
      sizes[i] = s.relevant ? 0.085 : 0.05; // world units
    });
    g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(count * 3), 3));
    g.setAttribute("aAlpha", new THREE.BufferAttribute(new Float32Array(count), 1));
    g.setAttribute("aColor", new THREE.BufferAttribute(color, 3));
    g.setAttribute("aSize", new THREE.BufferAttribute(sizes, 1));
    return g;
  }, [count, seeds]);

  const material = useMemo(() => makePointMaterial(size.height / 2), [size.height]);
  const clock = useRef(0);

  useFrame((_, delta) => {
    if (animate) clock.current += Math.min(delta, 0.05);
    const pos = geometry.attributes.position.array as Float32Array;
    const alpha = geometry.attributes.aAlpha.array as Float32Array;
    seeds.forEach((s, i) => {
      const t = (s.phase + clock.current * s.speed) % 1;
      const r = spreadAt(t) * s.radius;
      const a = s.angle + t * s.twist * Math.PI;
      pos[i * 3] = STAGE_X[0] + t * (STAGE_X[4] - STAGE_X[0]);
      pos[i * 3 + 1] = Math.cos(a) * r;
      pos[i * 3 + 2] = Math.sin(a) * r;
      // Fade in at collection, drop duplicates just after ingest, fade into the decision point.
      let o = Math.min(t / 0.05, 1) * Math.min((1 - t) / 0.06, 1);
      if (s.duplicate) o *= 1 - smooth(0.24, 0.3, t);
      alpha[i] = o * (s.relevant ? 0.95 : 0.55);
    });
    geometry.attributes.position.needsUpdate = true;
    geometry.attributes.aAlpha.needsUpdate = true;
  });

  return <points geometry={geometry} material={material} />;
}

/** The cloud of sources around the collection stage. */
function SourceCloud() {
  const { size } = useThree();
  const geometry = useMemo(() => {
    const n = 420;
    const rand = mulberry32(21);
    const pos = new Float32Array(n * 3);
    const color = new Float32Array(n * 3);
    const alpha = new Float32Array(n);
    const sizes = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const u = rand() * 2 - 1;
      const th = rand() * Math.PI * 2;
      const rr = 2.9 + rand() * 0.5;
      const s = Math.sqrt(1 - u * u);
      pos.set([STAGE_X[0] - 0.8 + u * rr * 0.55, s * Math.cos(th) * rr, s * Math.sin(th) * rr], i * 3);
      INK.toArray(color, i * 3);
      alpha[i] = 0.12 + rand() * 0.18;
      sizes[i] = 0.04;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    g.setAttribute("aColor", new THREE.BufferAttribute(color, 3));
    g.setAttribute("aAlpha", new THREE.BufferAttribute(alpha, 1));
    g.setAttribute("aSize", new THREE.BufferAttribute(sizes, 1));
    return g;
  }, []);
  const material = useMemo(() => makePointMaterial(size.height / 2), [size.height]);
  return <points geometry={geometry} material={material} />;
}

/** A thin ring at each stage; the active one turns accent blue. */
function StageRing({ index, active }: { index: number; active: boolean }) {
  const ref = useRef<THREE.Mesh>(null);
  const mat = useRef<THREE.MeshBasicMaterial>(null);
  const radius = STAGE_SPREAD[index] + 0.3;
  useFrame((_, delta) => {
    if (!ref.current || !mat.current) return;
    const k = 1 - Math.exp(-delta * 6);
    const target = active ? 1.08 : 1;
    ref.current.scale.setScalar(THREE.MathUtils.lerp(ref.current.scale.x, target, k));
    mat.current.color.lerp(active ? ACCENT : INK, k);
    mat.current.opacity = THREE.MathUtils.lerp(mat.current.opacity, active ? 0.95 : 0.28, k);
  });
  return (
    <mesh ref={ref} position={[STAGE_X[index], 0, 0]} rotation={[0, Math.PI / 2, 0]}>
      <torusGeometry args={[radius, active ? 0.018 : 0.012, 8, 128]} />
      <meshBasicMaterial ref={mat} color={INK} transparent opacity={0.28} />
    </mesh>
  );
}

function Spine() {
  const geometry = useMemo(
    () =>
      new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(STAGE_X[0] - 3.5, 0, 0),
        new THREE.Vector3(STAGE_X[4] + 1.5, 0, 0),
      ]),
    [],
  );
  return (
    <lineSegments geometry={geometry}>
      <lineBasicMaterial color={INK} transparent opacity={0.18} />
    </lineSegments>
  );
}

type RigProps = { active: number; animate: boolean };

/** Moves the camera between an overview and a close view of the active stage. */
function CameraRig({ active, animate }: RigProps) {
  const { camera, size, invalidate } = useThree();
  const pointer = useRef({ x: 0, y: 0 });
  const look = useRef(new THREE.Vector3(0, 0, 0));

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      pointer.current.x = e.clientX / window.innerWidth - 0.5;
      pointer.current.y = e.clientY / window.innerHeight - 0.5;
    };
    window.addEventListener("pointermove", onMove);
    return () => window.removeEventListener("pointermove", onMove);
  }, []);

  useEffect(() => invalidate(), [active, invalidate]);

  useFrame((_, delta) => {
    const narrow = size.width / size.height < 0.9;
    let pos: THREE.Vector3;
    let target: THREE.Vector3;
    if (active < 0) {
      // Overview: the whole pipeline, seen slightly from above and to the right.
      // On wide screens the target sits left of the pipeline so it draws beside the headline.
      pos = narrow ? new THREE.Vector3(3.2, 2.4, 21) : new THREE.Vector3(-1.5, 2.2, 15);
      target = narrow ? new THREE.Vector3(0, -1.2, 0) : new THREE.Vector3(-5.6, -0.3, 0);
    } else {
      const x = STAGE_X[active];
      pos = new THREE.Vector3(x - 3.4, 1.3, narrow ? 9.5 : 6.4);
      target = new THREE.Vector3(x + 0.6, narrow ? -0.6 : 0, 0);
    }
    if (animate) {
      pos.x += pointer.current.x * 0.8;
      pos.y -= pointer.current.y * 0.5;
    }
    const k = animate ? 1 - Math.exp(-delta * 2.2) : 1;
    camera.position.lerp(pos, k);
    look.current.lerp(target, k);
    camera.lookAt(look.current);
  });
  return null;
}

type SceneProps = { active: number; reducedMotion: boolean; visible: boolean };

export default function PipelineScene({ active, reducedMotion, visible }: SceneProps) {
  const narrow = typeof window !== "undefined" && window.innerWidth < 700;
  const animate = !reducedMotion;
  return (
    <Canvas
      aria-hidden="true"
      dpr={[1, 2]}
      frameloop={!visible ? "never" : animate ? "always" : "demand"}
      camera={{ fov: 38, position: [3.2, 2.4, 13.5], near: 0.1, far: 100 }}
      gl={{ antialias: true, alpha: true }}
    >
      <CameraRig active={active} animate={animate} />
      <Spine />
      <SourceCloud />
      {STAGE_X.map((_, i) => (
        <StageRing key={i} index={i} active={i === active} />
      ))}
      <mesh position={[STAGE_X[4], 0, 0]}>
        <sphereGeometry args={[0.16, 32, 32]} />
        <meshBasicMaterial color={ACCENT} />
      </mesh>
      <ReportFlow count={narrow ? 650 : 1200} animate={animate} />
    </Canvas>
  );
}

function smooth(a: number, b: number, x: number) {
  const t = Math.min(Math.max((x - a) / (b - a), 0), 1);
  return t * t * (3 - 2 * t);
}

// Small seeded random so the scene looks the same on every visit.
function mulberry32(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
