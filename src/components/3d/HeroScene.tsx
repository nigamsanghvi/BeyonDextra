import React, { useRef, useMemo, Component, ReactNode } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Float, MeshDistortMaterial, Stars } from '@react-three/drei';
import * as THREE from 'three';
import { useAccessibility } from '@/contexts/AccessibilityContext';

interface ErrorBoundaryProps {
  fallback: ReactNode;
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

class ThreeErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error: any) {
    console.warn('HeroScene 3D WebGL fallback activated:', error?.message);
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback;
    }
    return this.props.children;
  }
}

function FloatingOrb({ position, color, size, speed }: { 
  position: [number, number, number]; 
  color: string; 
  size: number;
  speed: number;
}) {
  const meshRef = useRef<THREE.Mesh>(null);
  
  useFrame((state) => {
    if (meshRef.current) {
      meshRef.current.position.y = position[1] + Math.sin(state.clock.elapsedTime * speed) * 0.3;
    }
  });

  return (
    <Float speed={speed} rotationIntensity={0.5} floatIntensity={0.5}>
      <mesh ref={meshRef} position={position}>
        <sphereGeometry args={[size, 32, 32]} />
        <MeshDistortMaterial
          color={color}
          transparent
          opacity={0.8}
          distort={0.3}
          speed={2}
          roughness={0}
        />
      </mesh>
    </Float>
  );
}

function ParticleField() {
  const points = useMemo(() => {
    const p: [number, number, number][] = [];
    for (let i = 0; i < 100; i++) {
      const x = (Math.random() - 0.5) * 20;
      const y = (Math.random() - 0.5) * 20;
      const z = (Math.random() - 0.5) * 20;
      p.push([x, y, z]);
    }
    return p;
  }, []);

  const particlesRef = useRef<THREE.Points>(null);

  useFrame((state) => {
    if (particlesRef.current) {
      particlesRef.current.rotation.y = state.clock.elapsedTime * 0.02;
    }
  });

  return (
    <points ref={particlesRef}>
      <bufferGeometry>
        <bufferAttribute
          attach="attributes-position"
          args={[new Float32Array(points.flat()), 3]}
        />
      </bufferGeometry>
      <pointsMaterial
        size={0.05}
        color="#2dd4bf"
        transparent
        opacity={0.6}
        sizeAttenuation
      />
    </points>
  );
}

function Scene() {
  return (
    <>
      <ambientLight intensity={0.4} />
      <directionalLight position={[10, 10, 5]} intensity={0.5} />
      <pointLight position={[-10, -10, -5]} intensity={0.3} color="#2dd4bf" />
      
      <Stars radius={100} depth={50} count={1000} factor={4} saturation={0} fade speed={0.5} />
      
      <FloatingOrb position={[-3, 0, -2]} color="#2dd4bf" size={0.8} speed={1.2} />
      <FloatingOrb position={[2.5, 1, -3]} color="#fbbf24" size={0.6} speed={1.5} />
      <FloatingOrb position={[0, -1, -1]} color="#f97316" size={0.5} speed={1} />
      <FloatingOrb position={[-1.5, 2, -4]} color="#3b82f6" size={0.4} speed={0.8} />
      <FloatingOrb position={[3, -1.5, -2]} color="#8b5cf6" size={0.45} speed={1.3} />
      
      <ParticleField />
    </>
  );
}

const FallbackBackdrop = () => (
  <div 
    className="absolute inset-0 overflow-hidden pointer-events-none"
    aria-hidden="true"
  >
    <div className="absolute inset-0 bg-gradient-to-br from-primary/10 via-secondary/10 to-accent/10" />
    <div className="absolute top-1/4 left-1/4 w-72 h-72 rounded-full bg-primary/15 blur-3xl" />
    <div className="absolute bottom-1/4 right-1/4 w-60 h-60 rounded-full bg-secondary/15 blur-3xl" />
    <div className="absolute top-1/2 right-1/3 w-48 h-48 rounded-full bg-accent/15 blur-3xl" />
  </div>
);

export function HeroScene() {
  const { settings } = useAccessibility();

  if (settings.reduceMotion) {
    return <FallbackBackdrop />;
  }

  return (
    <ThreeErrorBoundary fallback={<FallbackBackdrop />}>
      <div 
        className="absolute inset-0 overflow-hidden"
        aria-hidden="true"
        role="presentation"
      >
        <Canvas
          camera={{ position: [0, 0, 6], fov: 60 }}
          gl={{ antialias: true, alpha: true, failIfMajorPerformanceCaveat: false }}
          style={{ background: 'transparent' }}
        >
          <Scene />
        </Canvas>
      </div>
    </ThreeErrorBoundary>
  );
}
