import React, { Component, ReactNode, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { HandMetal, Pause, Play, Sparkles, X } from 'lucide-react';
import { useAccessibility } from '@/contexts/AccessibilityContext';

type FingerPose = [number, number, number, number]; // [spread/abduct, baseCurl, midCurl, tipCurl]
type HandPose = {
  wrist: [number, number, number];
  thumb: FingerPose; // [abductZ, oppX, baseCurl, tipCurl]
  index: FingerPose;
  middle: FingerPose;
  ring: FingerPose;
  pinky: FingerPose;
};

const OPEN_FINGER: FingerPose = [0, 0.06, 0.05, 0.04];
const CURLED_FINGER: FingerPose = [0, 1.45, 1.55, 1.25];
const HALF_CURLED: FingerPose = [0, 0.85, 0.95, 0.75];

const ASL_POSES: Record<string, HandPose> = {
  REST: {
    wrist: [0, 0, 0],
    thumb: [0.35, 0.2, 0.2, 0.15],
    index: [0.08, 0.2, 0.18, 0.12],
    middle: [0.02, 0.22, 0.2, 0.14],
    ring: [-0.03, 0.25, 0.22, 0.16],
    pinky: [-0.09, 0.28, 0.25, 0.18],
  },
  A: {
    wrist: [0, 0, 0],
    thumb: [0.22, 0.15, 0.15, 0.1],
    index: [0, 1.5, 1.65, 1.3],
    middle: [0, 1.52, 1.65, 1.3],
    ring: [0, 1.52, 1.65, 1.3],
    pinky: [0, 1.52, 1.65, 1.3],
  },
  B: {
    wrist: [0, 0, 0],
    thumb: [-0.3, 0.85, 0.85, 0.6],
    index: [-0.02, 0.04, 0.04, 0.03],
    middle: [0, 0.04, 0.04, 0.03],
    ring: [0.02, 0.04, 0.04, 0.03],
    pinky: [0.04, 0.05, 0.05, 0.04],
  },
  C: {
    wrist: [0, -0.35, 0],
    thumb: [0.55, 0.35, 0.45, 0.45],
    index: [0.04, 0.65, 0.85, 0.7],
    middle: [0.01, 0.68, 0.88, 0.72],
    ring: [-0.01, 0.7, 0.88, 0.72],
    pinky: [-0.04, 0.72, 0.88, 0.72],
  },
  D: {
    wrist: [0, 0, 0],
    thumb: [0.1, 0.75, 0.65, 0.55],
    index: OPEN_FINGER,
    middle: [0, 1.15, 1.2, 0.9],
    ring: [0, 1.25, 1.3, 1.0],
    pinky: [0, 1.35, 1.35, 1.0],
  },
  E: {
    wrist: [0, 0, 0],
    thumb: [-0.25, 0.95, 0.95, 0.85],
    index: [0, 1.15, 1.4, 1.25],
    middle: [0, 1.18, 1.42, 1.25],
    ring: [0, 1.18, 1.42, 1.25],
    pinky: [0, 1.2, 1.42, 1.25],
  },
  F: {
    wrist: [0, 0, 0],
    thumb: [0.1, 0.65, 0.6, 0.5],
    index: [0.05, 1.05, 1.15, 0.85],
    middle: [0.06, 0.06, 0.05, 0.04],
    ring: [-0.02, 0.06, 0.05, 0.04],
    pinky: [-0.1, 0.08, 0.06, 0.05],
  },
  G: {
    wrist: [0, -0.7, 1.35],
    thumb: [0.45, 0.2, 0.15, 0.1],
    index: OPEN_FINGER,
    middle: CURLED_FINGER,
    ring: CURLED_FINGER,
    pinky: CURLED_FINGER,
  },
  H: {
    wrist: [0, -0.7, 1.35],
    thumb: [-0.15, 0.7, 0.7, 0.4],
    index: [0, 0.06, 0.05, 0.04],
    middle: [0, 0.06, 0.05, 0.04],
    ring: CURLED_FINGER,
    pinky: CURLED_FINGER,
  },
  I: {
    wrist: [0, 0, 0],
    thumb: [-0.1, 0.75, 0.7, 0.5],
    index: CURLED_FINGER,
    middle: CURLED_FINGER,
    ring: CURLED_FINGER,
    pinky: [-0.08, 0.05, 0.04, 0.03],
  },
  J: {
    wrist: [0.25, -0.35, -0.35],
    thumb: [-0.1, 0.75, 0.7, 0.5],
    index: CURLED_FINGER,
    middle: CURLED_FINGER,
    ring: CURLED_FINGER,
    pinky: [-0.08, 0.05, 0.04, 0.03],
  },
  K: {
    wrist: [0, 0, 0],
    thumb: [0.15, 0.45, 0.25, 0.15],
    index: [0.1, 0.06, 0.05, 0.04],
    middle: [-0.08, 0.35, 0.15, 0.1],
    ring: CURLED_FINGER,
    pinky: CURLED_FINGER,
  },
  L: {
    wrist: [0, 0, 0],
    thumb: [0.85, 0.05, 0.05, 0.04],
    index: OPEN_FINGER,
    middle: CURLED_FINGER,
    ring: CURLED_FINGER,
    pinky: CURLED_FINGER,
  },
  M: {
    wrist: [0.15, 0, 0],
    thumb: [-0.3, 0.9, 0.85, 0.65],
    index: [0, 1.35, 1.35, 1.0],
    middle: [0, 1.35, 1.35, 1.0],
    ring: [0, 1.35, 1.35, 1.0],
    pinky: CURLED_FINGER,
  },
  N: {
    wrist: [0.15, 0, 0],
    thumb: [-0.25, 0.85, 0.8, 0.6],
    index: [0, 1.35, 1.35, 1.0],
    middle: [0, 1.35, 1.35, 1.0],
    ring: CURLED_FINGER,
    pinky: CURLED_FINGER,
  },
  O: {
    wrist: [0, -0.25, 0],
    thumb: [0.2, 0.7, 0.65, 0.6],
    index: [0, 0.95, 1.1, 0.95],
    middle: [0, 0.98, 1.12, 0.95],
    ring: [0, 1.0, 1.12, 0.95],
    pinky: [0, 1.02, 1.12, 0.95],
  },
  P: {
    wrist: [0.85, 0, 0.25],
    thumb: [0.15, 0.45, 0.25, 0.15],
    index: [0.1, 0.06, 0.05, 0.04],
    middle: [-0.08, 0.4, 0.2, 0.1],
    ring: CURLED_FINGER,
    pinky: CURLED_FINGER,
  },
  Q: {
    wrist: [0.95, -0.2, 0.15],
    thumb: [0.45, 0.2, 0.15, 0.1],
    index: OPEN_FINGER,
    middle: CURLED_FINGER,
    ring: CURLED_FINGER,
    pinky: CURLED_FINGER,
  },
  R: {
    wrist: [0, 0, 0],
    thumb: [-0.15, 0.8, 0.75, 0.55],
    index: [-0.09, 0.08, 0.08, 0.05],
    middle: [0.12, 0.14, 0.12, 0.08],
    ring: CURLED_FINGER,
    pinky: CURLED_FINGER,
  },
  S: {
    wrist: [0, 0, 0],
    thumb: [-0.2, 0.95, 0.85, 0.7],
    index: CURLED_FINGER,
    middle: CURLED_FINGER,
    ring: CURLED_FINGER,
    pinky: CURLED_FINGER,
  },
  T: {
    wrist: [0, 0, 0],
    thumb: [0.05, 0.65, 0.55, 0.35],
    index: [0, 1.25, 1.25, 0.95],
    middle: CURLED_FINGER,
    ring: CURLED_FINGER,
    pinky: CURLED_FINGER,
  },
  U: {
    wrist: [0, 0, 0],
    thumb: [-0.15, 0.8, 0.75, 0.55],
    index: [-0.01, 0.05, 0.04, 0.03],
    middle: [0.01, 0.05, 0.04, 0.03],
    ring: CURLED_FINGER,
    pinky: CURLED_FINGER,
  },
  V: {
    wrist: [0, 0, 0],
    thumb: [-0.15, 0.8, 0.75, 0.55],
    index: [0.16, 0.05, 0.04, 0.03],
    middle: [-0.16, 0.05, 0.04, 0.03],
    ring: CURLED_FINGER,
    pinky: CURLED_FINGER,
  },
  W: {
    wrist: [0, 0, 0],
    thumb: [-0.15, 0.8, 0.75, 0.55],
    index: [0.18, 0.05, 0.04, 0.03],
    middle: [0, 0.05, 0.04, 0.03],
    ring: [-0.18, 0.05, 0.04, 0.03],
    pinky: CURLED_FINGER,
  },
  X: {
    wrist: [0, -0.2, 0],
    thumb: [-0.15, 0.8, 0.75, 0.55],
    index: HALF_CURLED,
    middle: CURLED_FINGER,
    ring: CURLED_FINGER,
    pinky: CURLED_FINGER,
  },
  Y: {
    wrist: [0, 0, 0],
    thumb: [0.85, 0.05, 0.05, 0.04],
    index: CURLED_FINGER,
    middle: CURLED_FINGER,
    ring: CURLED_FINGER,
    pinky: [-0.22, 0.05, 0.04, 0.03],
  },
  Z: {
    wrist: [0.15, 0.25, -0.15],
    thumb: [-0.15, 0.8, 0.75, 0.55],
    index: OPEN_FINGER,
    middle: CURLED_FINGER,
    ring: CURLED_FINGER,
    pinky: CURLED_FINGER,
  },
  '0': {
    wrist: [0, -0.25, 0],
    thumb: [0.2, 0.7, 0.65, 0.6],
    index: [0, 0.95, 1.1, 0.95],
    middle: [0, 0.98, 1.12, 0.95],
    ring: [0, 1.0, 1.12, 0.95],
    pinky: [0, 1.02, 1.12, 0.95],
  },
  '1': {
    wrist: [0, 0, 0],
    thumb: [-0.15, 0.8, 0.75, 0.55],
    index: OPEN_FINGER,
    middle: CURLED_FINGER,
    ring: CURLED_FINGER,
    pinky: CURLED_FINGER,
  },
  '2': {
    wrist: [0, 0, 0],
    thumb: [-0.15, 0.8, 0.75, 0.55],
    index: [0.16, 0.05, 0.04, 0.03],
    middle: [-0.16, 0.05, 0.04, 0.03],
    ring: CURLED_FINGER,
    pinky: CURLED_FINGER,
  },
  '3': {
    wrist: [0, 0, 0],
    thumb: [0.75, 0.08, 0.08, 0.05],
    index: [0.14, 0.05, 0.04, 0.03],
    middle: [-0.14, 0.05, 0.04, 0.03],
    ring: CURLED_FINGER,
    pinky: CURLED_FINGER,
  },
  '4': {
    wrist: [0, 0, 0],
    thumb: [-0.3, 0.85, 0.85, 0.6],
    index: [0.14, 0.04, 0.04, 0.03],
    middle: [0.04, 0.04, 0.04, 0.03],
    ring: [-0.04, 0.04, 0.04, 0.03],
    pinky: [-0.14, 0.04, 0.04, 0.03],
  },
  '5': {
    wrist: [0, 0, 0],
    thumb: [0.8, 0.05, 0.05, 0.04],
    index: [0.16, 0.04, 0.04, 0.03],
    middle: [0.05, 0.04, 0.04, 0.03],
    ring: [-0.05, 0.04, 0.04, 0.03],
    pinky: [-0.16, 0.04, 0.04, 0.03],
  },
};

function getPoseForChar(ch: string): HandPose {
  const key = ch.toUpperCase();
  if (ASL_POSES[key]) return ASL_POSES[key];
  if (key === '6') return ASL_POSES.W;
  if (key === '7') return ASL_POSES.REST;
  if (key === '8' || key === '9') return ASL_POSES.F;
  return ASL_POSES.REST;
}

const STOP_WORDS = new Set([
  'THE', 'AND', 'FOR', 'WITH', 'THIS', 'THAT', 'FROM', 'YOUR', 'INTO', 'ABOUT',
  'LEARN', 'COURSE', 'LESSON', 'MODULE', 'CHAPTER', 'VIDEO', 'YOUTUBE', 'USING',
  'HOW', 'WHAT', 'WHEN', 'WHERE', 'WHICH', 'WILL', 'HAVE', 'MORE', 'THAN', 'THEM',
  'THEY', 'BEING', 'ALSO', 'ONLY', 'VERY', 'MAKE', 'MOST', 'SUCH', 'EACH', 'PART',
]);

export function extractSignKeywords(title = '', transcript = '', notes = ''): string[] {
  const priorityTerms = [
    'WCAG', 'ARIA', 'HTML', 'CSS', 'REACT', 'PYTHON', 'SQL', 'NODE', 'EXPRESS',
    'GIT', 'GITHUB', 'FIGMA', 'EXCEL', 'API', 'DOM', 'UX', 'UI', 'SEO', 'AI',
    'NVDA', 'TTS', 'STT', 'JWT', 'AUTH', 'CLI', 'PASSKEY', 'CONTRAST', 'FOCUS',
    'ALT', 'TABLE', 'JOIN', 'HOOK', 'STATE', 'TYPE', 'SCHEMA', 'CLOUD', 'DEVOPS',
  ];
  const combined = `${title} ${notes} ${transcript}`;
  const upper = combined.toUpperCase();
  const found: string[] = [];

  for (const term of priorityTerms) {
    if (new RegExp(`\\b${term}\\b`).test(upper) && !found.includes(term)) {
      found.push(term);
    }
  }

  const words = combined
    .replace(/[^a-zA-Z0-9\s]/g, ' ')
    .split(/\s+/)
    .map((w) => w.trim().toUpperCase())
    .filter((w) => w.length >= 3 && w.length <= 12 && !STOP_WORDS.has(w) && !/^\d+$/.test(w));

  for (const w of words) {
    if (!found.includes(w)) found.push(w);
    if (found.length >= 10) break;
  }

  return found.length > 0 ? found.slice(0, 10) : ['LEARN', 'CODE', 'ACCESS'];
}

class AvatarErrorBoundary extends Component<
  { fallback: ReactNode; children: ReactNode },
  { hasError: boolean }
> {
  constructor(props: { fallback: ReactNode; children: ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    if (this.state.hasError) return this.props.fallback;
    return this.props.children;
  }
}

function ArticulatedFinger({
  x,
  y,
  length1,
  length2,
  length3,
  radius,
  poseRef,
  fingerKey,
  reduceMotion,
  skinColor,
  jointColor,
}: {
  x: number;
  y: number;
  length1: number;
  length2: number;
  length3: number;
  radius: number;
  poseRef: React.MutableRefObject<HandPose>;
  fingerKey: 'index' | 'middle' | 'ring' | 'pinky';
  reduceMotion: boolean;
  skinColor: string;
  jointColor: string;
}) {
  const baseRef = useRef<THREE.Group>(null);
  const midRef = useRef<THREE.Group>(null);
  const tipRef = useRef<THREE.Group>(null);

  useFrame((_, delta) => {
    const [spread, c1, c2, c3] = poseRef.current[fingerKey];
    const alpha = reduceMotion ? 1 : Math.min(1, delta * 11);
    if (baseRef.current) {
      baseRef.current.rotation.z = THREE.MathUtils.lerp(baseRef.current.rotation.z, spread, alpha);
      baseRef.current.rotation.x = THREE.MathUtils.lerp(baseRef.current.rotation.x, c1, alpha);
    }
    if (midRef.current) {
      midRef.current.rotation.x = THREE.MathUtils.lerp(midRef.current.rotation.x, c2, alpha);
    }
    if (tipRef.current) {
      tipRef.current.rotation.x = THREE.MathUtils.lerp(tipRef.current.rotation.x, c3, alpha);
    }
  });

  return (
    <group ref={baseRef} position={[x, y, 0]}>
      <mesh>
        <sphereGeometry args={[radius * 1.08, 12, 12]} />
        <meshStandardMaterial color={jointColor} roughness={0.4} />
      </mesh>
      <mesh position={[0, length1 / 2, 0]}>
        <capsuleGeometry args={[radius, length1 * 0.72, 8, 12]} />
        <meshStandardMaterial color={skinColor} roughness={0.45} />
      </mesh>
      <group ref={midRef} position={[0, length1, 0]}>
        <mesh>
          <sphereGeometry args={[radius * 0.96, 12, 12]} />
          <meshStandardMaterial color={jointColor} roughness={0.4} />
        </mesh>
        <mesh position={[0, length2 / 2, 0]}>
          <capsuleGeometry args={[radius * 0.9, length2 * 0.72, 8, 12]} />
          <meshStandardMaterial color={skinColor} roughness={0.45} />
        </mesh>
        <group ref={tipRef} position={[0, length2, 0]}>
          <mesh>
            <sphereGeometry args={[radius * 0.85, 12, 12]} />
            <meshStandardMaterial color={jointColor} roughness={0.4} />
          </mesh>
          <mesh position={[0, length3 / 2, 0]}>
            <capsuleGeometry args={[radius * 0.8, length3 * 0.7, 8, 12]} />
            <meshStandardMaterial color={skinColor} roughness={0.4} />
          </mesh>
        </group>
      </group>
    </group>
  );
}

function HandModel({
  activeChar,
  reduceMotion,
  highContrast,
}: {
  activeChar: string;
  reduceMotion: boolean;
  highContrast: boolean;
}) {
  const wristRef = useRef<THREE.Group>(null);
  const thumbBaseRef = useRef<THREE.Group>(null);
  const thumbTipRef = useRef<THREE.Group>(null);
  const poseRef = useRef<HandPose>(getPoseForChar(activeChar));

  useEffect(() => {
    poseRef.current = getPoseForChar(activeChar);
  }, [activeChar]);

  useFrame((state, delta) => {
    const target = poseRef.current;
    const alpha = reduceMotion ? 1 : Math.min(1, delta * 10);
    const sway = reduceMotion ? 0 : Math.sin(state.clock.elapsedTime * 1.6) * 0.04;

    if (wristRef.current) {
      wristRef.current.rotation.x = THREE.MathUtils.lerp(wristRef.current.rotation.x, target.wrist[0], alpha);
      wristRef.current.rotation.y = THREE.MathUtils.lerp(wristRef.current.rotation.y, target.wrist[1] + sway, alpha);
      wristRef.current.rotation.z = THREE.MathUtils.lerp(wristRef.current.rotation.z, target.wrist[2], alpha);
    }
    if (thumbBaseRef.current) {
      const [abduct, opp, c1] = target.thumb;
      thumbBaseRef.current.rotation.z = THREE.MathUtils.lerp(thumbBaseRef.current.rotation.z, abduct, alpha);
      thumbBaseRef.current.rotation.y = THREE.MathUtils.lerp(thumbBaseRef.current.rotation.y, opp, alpha);
      thumbBaseRef.current.rotation.x = THREE.MathUtils.lerp(thumbBaseRef.current.rotation.x, c1, alpha);
    }
    if (thumbTipRef.current) {
      thumbTipRef.current.rotation.x = THREE.MathUtils.lerp(thumbTipRef.current.rotation.x, target.thumb[3], alpha);
    }
  });

  const skinColor = highContrast ? '#fde047' : '#2dd4bf';
  const jointColor = highContrast ? '#ffffff' : '#14b8a6';
  const cuffColor = highContrast ? '#38bdf8' : '#0f172a';

  return (
    <group ref={wristRef} position={[0, -0.55, 0]}>
      {/* Wrist / Forearm Cuff */}
      <mesh position={[0, -0.45, 0]}>
        <cylinderGeometry args={[0.38, 0.42, 0.7, 20]} />
        <meshStandardMaterial color={cuffColor} roughness={0.5} metalness={0.15} />
      </mesh>
      <mesh position={[0, -0.1, 0]}>
        <torusGeometry args={[0.39, 0.045, 12, 24]} />
        <meshStandardMaterial color={jointColor} roughness={0.3} />
      </mesh>

      {/* Palm */}
      <mesh position={[0, 0.52, 0]} scale={[1.05, 1.05, 0.45]}>
        <boxGeometry args={[1.15, 1.15, 0.9]} />
        <meshStandardMaterial color={skinColor} roughness={0.45} />
      </mesh>
      <mesh position={[0, 0.52, 0]} scale={[1.1, 1.1, 0.52]}>
        <sphereGeometry args={[0.56, 20, 20]} />
        <meshStandardMaterial color={skinColor} roughness={0.45} />
      </mesh>

      {/* Thumb */}
      <group ref={thumbBaseRef} position={[-0.62, 0.25, 0.14]} rotation={[0, 0.3, 0.5]}>
        <mesh>
          <sphereGeometry args={[0.14, 12, 12]} />
          <meshStandardMaterial color={jointColor} roughness={0.4} />
        </mesh>
        <mesh position={[0, 0.25, 0]}>
          <capsuleGeometry args={[0.115, 0.34, 8, 12]} />
          <meshStandardMaterial color={skinColor} roughness={0.45} />
        </mesh>
        <group ref={thumbTipRef} position={[0, 0.48, 0]}>
          <mesh>
            <sphereGeometry args={[0.11, 12, 12]} />
            <meshStandardMaterial color={jointColor} roughness={0.4} />
          </mesh>
          <mesh position={[0, 0.2, 0]}>
            <capsuleGeometry args={[0.1, 0.26, 8, 12]} />
            <meshStandardMaterial color={skinColor} roughness={0.4} />
          </mesh>
        </group>
      </group>

      {/* Index, Middle, Ring, Pinky */}
      <ArticulatedFinger
        x={-0.38}
        y={1.12}
        length1={0.52}
        length2={0.38}
        length3={0.28}
        radius={0.105}
        poseRef={poseRef}
        fingerKey="index"
        reduceMotion={reduceMotion}
        skinColor={skinColor}
        jointColor={jointColor}
      />
      <ArticulatedFinger
        x={-0.12}
        y={1.16}
        length1={0.58}
        length2={0.42}
        length3={0.3}
        radius={0.108}
        poseRef={poseRef}
        fingerKey="middle"
        reduceMotion={reduceMotion}
        skinColor={skinColor}
        jointColor={jointColor}
      />
      <ArticulatedFinger
        x={0.15}
        y={1.13}
        length1={0.54}
        length2={0.39}
        length3={0.28}
        radius={0.102}
        poseRef={poseRef}
        fingerKey="ring"
        reduceMotion={reduceMotion}
        skinColor={skinColor}
        jointColor={jointColor}
      />
      <ArticulatedFinger
        x={0.42}
        y={1.06}
        length1={0.42}
        length2={0.31}
        length3={0.24}
        radius={0.09}
        poseRef={poseRef}
        fingerKey="pinky"
        reduceMotion={reduceMotion}
        skinColor={skinColor}
        jointColor={jointColor}
      />
    </group>
  );
}

interface SignLanguageAvatar3DProps {
  title: string;
  transcript?: string;
  lessonNotes?: string;
  currentTime?: number;
  durationSeconds?: number;
  isPlaying?: boolean;
  onClose?: () => void;
}

export function SignLanguageAvatar3D({
  title,
  transcript = '',
  lessonNotes = '',
  currentTime = 0,
  durationSeconds = 0,
  isPlaying = false,
  onClose,
}: SignLanguageAvatar3DProps) {
  const { settings } = useAccessibility();
  const keywords = useMemo(
    () => extractSignKeywords(title, transcript, lessonNotes),
    [title, transcript, lessonNotes]
  );

  const [manualWord, setManualWord] = useState<string | null>(null);
  const [customInput, setCustomInput] = useState('');
  const [charIndex, setCharIndex] = useState(0);
  const [spellingActive, setSpellingActive] = useState(true);
  const [speedMultiplier, setSpeedMultiplier] = useState<0.75 | 1 | 1.5>(1);

  // Sync keyword to current playback timestamp unless user manually selected a term
  const syncedKeyword = useMemo(() => {
    if (manualWord) return manualWord;
    if (keywords.length === 0) return 'LEARN';
    if (durationSeconds > 0 && currentTime > 0) {
      const slot = Math.floor((currentTime / Math.max(1, durationSeconds)) * keywords.length);
      return keywords[Math.min(keywords.length - 1, Math.max(0, slot))];
    }
    const timeSlot = Math.floor(currentTime / 12) % keywords.length;
    return keywords[timeSlot];
  }, [manualWord, keywords, currentTime, durationSeconds]);

  const letters = useMemo(() => {
    const cleaned = syncedKeyword.toUpperCase().replace(/[^A-Z0-9]/g, '');
    return cleaned ? cleaned.split('') : ['A'];
  }, [syncedKeyword]);

  useEffect(() => {
    setCharIndex(0);
  }, [syncedKeyword]);

  useEffect(() => {
    if (!spellingActive) return;
    const intervalMs = Math.round(950 / speedMultiplier);
    const id = window.setInterval(() => {
      setCharIndex((prev) => (prev + 1) % letters.length);
    }, intervalMs);
    return () => window.clearInterval(id);
  }, [spellingActive, letters.length, speedMultiplier]);

  const activeChar = letters[charIndex] || letters[0] || 'A';

  const handleFingerspellCustom = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = customInput.trim().toUpperCase().replace(/[^A-Z0-9\s]/g, '');
    if (!cleaned) return;
    setManualWord(cleaned.split(/\s+/)[0]);
    setSpellingActive(true);
    setCharIndex(0);
  };

  return (
    <div
      className="rounded-xl border-2 border-primary/60 bg-slate-950/95 text-white shadow-2xl overflow-hidden backdrop-blur-md"
      role="region"
      aria-label="3D Sign Language Fingerspelling Avatar"
    >
      {/* PiP Header */}
      <div className="flex items-center justify-between px-3 py-2 bg-slate-900/90 border-b border-white/10">
        <div className="flex items-center gap-2 min-w-0">
          <HandMetal className="w-4 h-4 text-teal-400 flex-shrink-0" />
          <span className="text-xs font-semibold truncate">3D ASL Sign Avatar</span>
          <span className="text-[10px] px-1.5 py-0.5 rounded bg-teal-500/20 text-teal-300 border border-teal-500/30">
            {isPlaying ? 'Synced' : 'Ready'}
          </span>
        </div>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setSpeedMultiplier((s) => (s === 1 ? 1.5 : s === 1.5 ? 0.75 : 1))}
            className="text-[11px] px-1.5 py-0.5 rounded bg-white/10 hover:bg-white/20"
            title="Change fingerspelling speed"
          >
            {speedMultiplier}x
          </button>
          <button
            type="button"
            onClick={() => setSpellingActive((p) => !p)}
            className="p-1 rounded hover:bg-white/10"
            aria-label={spellingActive ? 'Pause fingerspelling' : 'Resume fingerspelling'}
          >
            {spellingActive ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
          </button>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="p-1 rounded hover:bg-white/10"
              aria-label="Close 3D sign avatar"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* 3D Canvas */}
      <div className="relative h-44 w-full bg-gradient-to-b from-slate-900 to-slate-950">
        <AvatarErrorBoundary
          fallback={
            <div className="h-full flex flex-col items-center justify-center p-4 text-center">
              <div className="w-16 h-16 rounded-full bg-teal-500/20 border border-teal-400 flex items-center justify-center text-3xl font-bold text-teal-300 mb-2">
                {activeChar}
              </div>
              <p className="text-xs text-slate-300">ASL Sign: {syncedKeyword}</p>
            </div>
          }
        >
          <Canvas camera={{ position: [0, 0.55, 3.6], fov: 38 }}>
            <ambientLight intensity={0.75} />
            <directionalLight position={[3, 4, 4]} intensity={1.1} />
            <pointLight position={[-3, 1, 2]} intensity={0.5} color="#2dd4bf" />
            <HandModel
              activeChar={activeChar}
              reduceMotion={settings.reduceMotion}
              highContrast={settings.highContrast}
            />
          </Canvas>
        </AvatarErrorBoundary>

        {/* Active Letter Badge */}
        <div className="absolute top-2 left-2 px-2.5 py-1 rounded-lg bg-black/70 border border-teal-400/40 backdrop-blur-sm">
          <p className="text-[10px] uppercase tracking-wider text-slate-400">Signing</p>
          <p className="text-lg font-bold leading-tight text-teal-300">{activeChar}</p>
        </div>

        {/* Letter Strip */}
        <div className="absolute bottom-2 left-2 right-2 flex items-center justify-center gap-1 flex-wrap bg-black/65 rounded-md px-2 py-1">
          {letters.map((ch, idx) => (
            <button
              key={`${ch}-${idx}`}
              type="button"
              onClick={() => {
                setSpellingActive(false);
                setCharIndex(idx);
              }}
              className={`w-5 h-5 rounded text-xs font-bold transition-colors ${
                idx === charIndex
                  ? 'bg-teal-400 text-slate-950'
                  : 'bg-white/10 text-slate-300 hover:bg-white/20'
              }`}
            >
              {ch}
            </button>
          ))}
        </div>
      </div>

      {/* Keyword Chips + Custom Fingerspell Tester */}
      <div className="p-2.5 space-y-2 bg-slate-900/70 border-t border-white/10">
        <div className="flex items-center justify-between gap-2 text-[11px] text-slate-300">
          <span className="flex items-center gap-1 truncate">
            <Sparkles className="w-3 h-3 text-teal-400 flex-shrink-0" />
            Term: <strong className="text-white">{syncedKeyword}</strong>
          </span>
          {manualWord && (
            <button
              type="button"
              onClick={() => setManualWord(null)}
              className="text-teal-300 hover:underline flex-shrink-0"
            >
              Auto-sync
            </button>
          )}
        </div>

        <div className="flex flex-wrap gap-1">
          {keywords.slice(0, 6).map((kw) => (
            <button
              key={kw}
              type="button"
              onClick={() => {
                setManualWord(kw);
                setSpellingActive(true);
                setCharIndex(0);
              }}
              className={`px-2 py-0.5 rounded text-[11px] font-medium transition-colors ${
                syncedKeyword === kw
                  ? 'bg-teal-500 text-slate-950'
                  : 'bg-white/10 text-slate-200 hover:bg-white/20'
              }`}
            >
              {kw}
            </button>
          ))}
        </div>

        <form onSubmit={handleFingerspellCustom} className="flex gap-1.5">
          <Input
            value={customInput}
            onChange={(e) => setCustomInput(e.target.value)}
            placeholder="Fingerspell any word..."
            aria-label="Fingerspell a custom word"
            className="h-7 text-xs bg-slate-950 border-white/20 text-white placeholder:text-slate-400"
          />
          <Button type="submit" size="sm" className="h-7 px-2.5 text-xs bg-teal-500 hover:bg-teal-400 text-slate-950">
            Sign
          </Button>
        </form>
      </div>
    </div>
  );
}
