import { useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Environment, Lightformer } from '@react-three/drei';
import { ExtrudeGeometry, Shape, MathUtils } from 'three';
import { useOnScreen } from '../motion.jsx';

function hexHead(r, depth) {
  const s = new Shape();
  for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2 + Math.PI / 6; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); }
  s.closePath();
  const g = new ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelThickness: 0.13, bevelSize: 0.13, bevelSegments: 5 });
  g.center(); g.rotateY(Math.PI / 2);
  return g;
}
function Model({ progress }) {
  const ref = useRef(null);
  const head = useMemo(() => hexHead(0.92, 0.78), []);
  useFrame(({ clock, viewport }, dt) => {
    const p = progress.current, g = ref.current, t = clock.elapsedTime;
    g.rotation.y = MathUtils.damp(g.rotation.y, -0.7 + p * Math.PI * 3, 5, dt);
    g.rotation.x = MathUtils.damp(g.rotation.x, 0.35 + Math.sin(p * Math.PI * 2) * 0.55, 5, dt);
    g.rotation.z = MathUtils.damp(g.rotation.z, -0.42 + p * 0.95, 5, dt);
    // Swing to the side opposite each caption so the number stays readable
    g.position.x = MathUtils.damp(g.position.x, Math.sin(((p - 0.16) / 0.39) * Math.PI * 2) * 1.7 * MathUtils.smoothstep(p, 0.08, 0.22), 5, dt);
    g.position.y = -0.35 + Math.sin(t * 0.9) * 0.07;
    g.scale.setScalar(Math.min(1, viewport.width / 7) * (0.62 + Math.sin(p * Math.PI) * 0.1));
  });
  return (
    <group ref={ref}>
      <mesh rotation-z={Math.PI / 2}><cylinderGeometry args={[0.17, 0.17, 2.6, 40]} /><meshStandardMaterial color="#cfc8c2" metalness={1} roughness={0.24} /></mesh>
      {Array.from({ length: 13 }, (_, i) => <mesh key={i} position-x={(i - 6) * 0.1} rotation-y={Math.PI / 2}><torusGeometry args={[0.172, 0.012, 8, 40]} /><meshStandardMaterial color="#8d8782" metalness={1} roughness={0.45} /></mesh>)}
      {[-1, 1].map((s) => (
        <group key={s} position-x={s * 1.4}>
          <mesh geometry={head}><meshStandardMaterial color="#1b1715" metalness={0.25} roughness={0.42} /></mesh>
          <mesh position-x={s * 0.525} rotation-y={Math.PI / 2}><torusGeometry args={[0.56, 0.035, 16, 72]} /><meshStandardMaterial color="#ff4a1c" emissive="#ff4a1c" emissiveIntensity={0.7} roughness={0.4} /></mesh>
          <mesh position-x={s * 0.5} rotation-z={Math.PI / 2}><cylinderGeometry args={[0.25, 0.25, 0.08, 40]} /><meshStandardMaterial color="#cfc8c2" metalness={1} roughness={0.28} /></mesh>
          <mesh position-x={s * -0.55} rotation-z={Math.PI / 2}><cylinderGeometry args={[0.28, 0.34, 0.14, 40]} /><meshStandardMaterial color="#cfc8c2" metalness={1} roughness={0.3} /></mesh>
        </group>
      ))}
    </group>
  );
}
export default function Dumbbell({ progress }) {
  const [on, setOn] = useState(false);
  const box = useOnScreen(setOn);
  return (
    <div ref={box} className="absolute inset-0">
      <Canvas dpr={[1, 1.5]} camera={{ position: [0, 0, 6.2], fov: 40 }} frameloop={on ? 'always' : 'never'} gl={{ alpha: true }}>
        <directionalLight position={[4, 5, 6]} intensity={2.4} color="#ffe9da" />
        <directionalLight position={[-5, -2, 2]} intensity={3} color="#ff5a24" />
        <Environment resolution={128} frames={1}>
          <Lightformer intensity={5} position={[0, 4, 3]} scale={[8, 1.6, 1]} />
          <Lightformer intensity={5} color="#ff5a24" position={[-5, 0, 2]} scale={[1.5, 7, 1]} rotation-y={Math.PI / 2} />
          <Lightformer intensity={2.5} position={[5, 1, 1]} scale={[1.5, 5, 1]} rotation-y={-Math.PI / 2} />
        </Environment>
        <Model progress={progress} />
      </Canvas>
    </div>
  );
}
