"use client";

import { useRef, useMemo } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import * as THREE from 'three';

function Particles() {
  const mesh = useRef<THREE.Points>(null);
  
  const count = 5000;
  const positions = useMemo(() => {
    const p = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      p[i * 3] = (Math.random() - 0.5) * 20;
      p[i * 3 + 1] = (Math.random() - 0.5) * 20;
      p[i * 3 + 2] = (Math.random() - 0.5) * 20;
    }
    return p;
  }, []);

  useFrame((state) => {
    if (mesh.current) {
      mesh.current.rotation.y = state.clock.elapsedTime * 0.05;
      mesh.current.rotation.x = state.clock.elapsedTime * 0.02;
    }
  });

  return (
    <points ref={mesh}>
      <bufferGeometry>
        {/* @ts-ignore */}
        <bufferAttribute
          attach="attributes-position"
          count={positions.length / 3}
          array={positions}
          itemSize={3}
        />
      </bufferGeometry>
      {/* Blatantly bright red to ensure it is seen against the black */}
      <pointsMaterial size={0.08} color="#ff0000" sizeAttenuation transparent opacity={0.9} />
    </points>
  );
}

function GiantMonolith() {
  const mesh = useRef<THREE.Mesh>(null);

  useFrame((state) => {
    if (mesh.current) {
      const time = state.clock.elapsedTime;
      mesh.current.rotation.x = time * 0.1;
      mesh.current.rotation.y = time * 0.15;
      mesh.current.position.y = Math.sin(time * 0.5) * 0.5;
    }
  });

  return (
    <mesh ref={mesh} position={[0, 0, -4]}>
      {/* A massive icosahedron floating menacingly */}
      <icosahedronGeometry args={[3, 0]} />
      <meshBasicMaterial color="#821e1e" wireframe={true} transparent opacity={0.6} />
    </mesh>
  );
}

export default function HorrorBackground() {
  return (
    <div style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', zIndex: 0, pointerEvents: 'none' }}>
      <Canvas camera={{ position: [0, 0, 5] }}>
        <fog attach="fog" args={['#000000', 2, 15]} />
        <Particles />
        <GiantMonolith />
      </Canvas>
    </div>
  );
}
