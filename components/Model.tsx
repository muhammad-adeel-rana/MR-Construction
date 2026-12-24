"use client";
import { Canvas, useFrame } from "@react-three/fiber";
import { Edges, OrbitControls } from "@react-three/drei";
import { useRef, useEffect, useState } from "react";
import type { Group } from "three";
function Floor({ level }: { level: number }) {
  const group = useRef<Group>(null);
  useFrame(({ clock }) => {
    if (group.current)
      group.current.scale.y = matchMedia("(prefers-reduced-motion: reduce)")
        .matches
        ? 1
        : Math.min(1, Math.max(0.001, clock.elapsedTime - level * 0.8));
  });
  return (
    <group ref={group} position={[0, level * 2, 0]}>
      {[
        [0, 0, 0, 8, 0.24, 5],
        ...[-3, 0, 3].flatMap((x) =>
          [-2, 2].map((z) => [x, 1, z, 0.2, 2, 0.2]),
        ),
        [0, 1, 0, 5.9, 1.85, 3.9],
        ...[1, 1.3, 1.6, 1.9, 2.2].map((x) => [x, 1, 2.15, 0.1, 2, 0.22]),
        [0, 2, 0, 8, 0.2, 5],
      ].map(([x, y, z, w, h, d], i) => (
        <mesh key={i} position={[x, y, z]}>
          <boxGeometry args={[w, h, d]} />
          <meshStandardMaterial
            transparent
            opacity={i === 7 ? 0.45 : 1}
            color={i === 7 ? "#374e59" : w === 0.1 ? "#ac7948" : "#dfd7c8"}
          />
          <Edges color="#fff3d9" />
        </mesh>
      ))}
    </group>
  );
}
export default function Model() {
  const ref = useRef<HTMLDivElement>(null);
  const [show, set] = useState(false);
  useEffect(() => {
    if (!document.createElement("canvas").getContext("webgl2")) return;
    const observer = new IntersectionObserver(([e]) => set(e.isIntersecting));
    observer.observe(ref.current!);
    return () => observer.disconnect();
  }, []);
  return (
    <div ref={ref} className="model">
      {show && (
        <Canvas dpr={[1, 1.5]} camera={{ position: [8, 5, 12], fov: 44 }}>
          <ambientLight intensity={1.1} />
          <directionalLight position={[4, 8, 6]} intensity={2} />
          <group position={[0, -2, 0]}>
            <Floor level={0} />
            <Floor level={1} />
            <gridHelper args={[40, 40, "#ae915f", "#475150"]} />
          </group>
          <OrbitControls enableZoom={false} enablePan={false} />
        </Canvas>
      )}
    </div>
  );
}
