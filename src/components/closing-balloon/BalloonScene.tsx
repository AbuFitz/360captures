'use client';

import { Suspense, useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useLoader, useThree, type ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';

type Props = { active: boolean; reduced: boolean; onReady: () => void; onFailure: () => void };
const placements = [
  { name: 'three', x: -2.12, y: .30, z: -.12, tilt: -.15, turn: -.16 },
  { name: 'six', x: -.25, y: -.02, z: .18, tilt: -.10, turn: .13 },
  { name: 'zero', x: 1.65, y: -.08, z: -.05, tilt: .10, turn: -.15 },
  { name: 'degree', x: 2.78, y: 1.15, z: .16, tilt: .15, turn: -.12 },
];

function studio(renderer: THREE.WebGLRenderer) {
  const room = new THREE.Scene();
  const shell = new THREE.Mesh(new THREE.BoxGeometry(24, 24, 24), new THREE.MeshBasicMaterial({ color: '#948c83', side: THREE.BackSide }));
  room.add(shell);
  const panel = (x: number, y: number, z: number, w: number, h: number, power: number, color = '#ffffff') => {
    const card = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(power), side: THREE.DoubleSide }));
    card.position.set(x, y, z); card.lookAt(0, 0, 0); room.add(card);
  };
  panel(-3, 3, 4, 3, 5, 5);
  panel(4, 1, 3, 1.5, 6, 4);
  panel(0, 5, -1, 6, 3, 6);
  panel(0, -3, 4, 6, 1.2, 2.5, '#ffe9c9');
  panel(-.5, .5, 5, 1.0, 4, .035);
  panel(3, -2, -3, 3, 3, .12);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const texture = pmrem.fromScene(room, .012, .1, 40);
  room.traverse(object => { if (object instanceof THREE.Mesh) { object.geometry.dispose(); (object.material as THREE.Material).dispose(); } });
  pmrem.dispose();
  return texture;
}

function Balloon({ geometry, material, index, reduced }: { geometry: THREE.BufferGeometry; material: THREE.Material; index: number; reduced: boolean }) {
  const mesh = useRef<THREE.Mesh>(null);
  const motion = useRef({ x: 0, y: 0, vx: 0, vy: 0, tx: 0, ty: 0 });
  const p = placements[index];
  const { invalidate, gl } = useThree();
  useFrame(({ clock }, delta) => {
    if (!mesh.current) return;
    const m = motion.current;
    if (reduced) { mesh.current.position.set(p.x, p.y, p.z); mesh.current.rotation.set(.04, p.turn, p.tilt); return; }
    // Damped mass/spring, bounded dt + substeps prevents impulses after tab suspension.
    const dt = Math.min(delta, .05) / 4;
    for (let s = 0; s < 4; s++) {
      m.vx += ((m.tx - m.x) * 32 - m.vx * 5.8) * dt;
      m.vy += ((m.ty - m.y) * 32 - m.vy * 5.8) * dt;
      m.x += m.vx * dt; m.y += m.vy * dt;
    }
    const time = clock.elapsedTime;
    mesh.current.position.set(p.x + m.x, p.y + m.y + Math.sin(time * .65 + index * 1.7) * .055, p.z);
    mesh.current.rotation.set(.04 + m.y * .3 + Math.sin(time * .37 + index) * .025, p.turn + m.x * .45, p.tilt - m.x * .20 + Math.sin(time * .45 + index * 2) * .025);
  });
  const move = (e: ThreeEvent<PointerEvent>) => {
    if (reduced) return;
    e.stopPropagation();
    const m = motion.current;
    const local = e.object.parent!.worldToLocal(e.point.clone());
    m.tx = THREE.MathUtils.clamp((local.x - p.x) * .15, -.20, .20);
    m.ty = THREE.MathUtils.clamp((local.y - p.y) * .14, -.16, .16);
    invalidate();
  };
  const release = () => { motion.current.tx = 0; motion.current.ty = 0; gl.domElement.style.cursor = ''; };
  useEffect(() => {
    release();
    if (reduced) Object.assign(motion.current, { x: 0, y: 0, vx: 0, vy: 0 });
  }, [reduced]);
  return <mesh ref={mesh} name={p.name} geometry={geometry} material={material}
    position={[p.x, p.y, p.z]} rotation={[.04, p.turn, p.tilt]}
    onPointerOver={() => { if (!reduced) gl.domElement.style.cursor = 'grab'; }}
    onPointerMove={move} onPointerOut={release}
    onPointerDown={e => {
      if (reduced) return;
      e.stopPropagation();
      const local = e.object.parent!.worldToLocal(e.point.clone());
      motion.current.vx = THREE.MathUtils.clamp(motion.current.vx + (local.x - p.x) * .65, -1.2, 1.2);
      motion.current.vy = Math.min(motion.current.vy + .85, 1.6);
      invalidate();
    }}
  />;
}

function Artwork({ active, reduced, onReady }: Omit<Props, 'onFailure'>) {
  const { scene, gl, invalidate, viewport } = useThree();
  const model = useLoader(GLTFLoader, '/media/balloons/360-foil.glb', loader => loader.setMeshoptDecoder(MeshoptDecoder));
  const material = useMemo(() => new THREE.MeshPhysicalMaterial({
    color: '#ebc48e', metalness: 1, roughness: .155, clearcoat: .32, clearcoatRoughness: .17, envMapIntensity: 1.05,
  }), []);
  const meshes = useMemo(() => {
    model.scene.updateMatrixWorld(true);
    return placements.map(p => {
      const mesh = model.scene.getObjectByName(p.name) as THREE.Mesh;
      if (!mesh?.isMesh) throw new Error(`Missing foil mesh: ${p.name}`);
      // Expand normalized integer positions before baking quantization's node matrix.
      // Writing transformed world coordinates back into Int16 would wrap at +/-1.
      const geometry = mesh.geometry.clone();
      const position = geometry.getAttribute('position');
      const floats = new Float32Array(position.count * 3);
      for (let i = 0; i < position.count; i++) {
        floats[i * 3] = position.getX(i); floats[i * 3 + 1] = position.getY(i); floats[i * 3 + 2] = position.getZ(i);
      }
      geometry.setAttribute('position', new THREE.BufferAttribute(floats, 3));
      return geometry.applyMatrix4(mesh.matrixWorld);
    });
  }, [model]);
  useEffect(() => () => meshes.forEach(geometry => geometry.dispose()), [meshes]);
  useEffect(() => {
    const env = studio(gl); scene.environment = env.texture; invalidate();
    return () => { scene.environment = null; env.dispose(); };
  }, [scene, gl, invalidate]);
  useEffect(() => () => material.dispose(), [material]);
  useEffect(() => {
    invalidate();
    if (!active || reduced) return;
    const tick = window.setInterval(invalidate, 1000 / 30);
    return () => clearInterval(tick);
  }, [active, reduced, invalidate]);
  const reported = useRef(false);
  useFrame(() => {
    if (!reported.current) { reported.current = true; requestAnimationFrame(onReady); }
  });
  // Camera always frames the same sculpture; CSS sets separate phone / desktop artboards.
  const scale = Math.min(viewport.width / 7.5, viewport.height / 4.3);
  return <group scale={scale} position={[0, -.02, 0]}>
    {meshes.map((geometry, i) => <Balloon key={placements[i].name} geometry={geometry} material={material} index={i} reduced={reduced} />)}
  </group>;
}

export default function BalloonScene(props: Props) {
  return <Canvas orthographic camera={{ position: [0, 0, 10], zoom: 100, near: .1, far: 50 }}
    frameloop="demand" dpr={[1, 1.5]} gl={{ alpha: true, antialias: true, powerPreference: 'low-power' }}
    style={{ touchAction: 'pan-y' }} fallback={null}
    onCreated={({ gl }) => {
      gl.setClearColor(0x000000, 0); gl.toneMapping = THREE.ACESFilmicToneMapping; gl.toneMappingExposure = 1.05;
      gl.domElement.addEventListener('webglcontextlost', props.onFailure, { once: true });
    }}>
    <Suspense fallback={null}><Artwork {...props} /></Suspense>
  </Canvas>;
}
