import type { AccentTheme, PublicFeedbackDto } from '@portfolio/shared-types';
import {
  GripHorizontal,
  MessageCircleHeart,
  Send,
  Star,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import {
  getSavedVisitorProfile,
  getVisitorSessionId,
  saveVisitorProfile,
  upsertVisitorSession,
} from '../../shared/api/analytics';
import { apiRequest } from '../../shared/api/http-client';
import { canUseWebGL, useReducedMotion } from '../../shared/hooks/use-environment';

export type BotEmotion = 'happy' | 'curious' | 'excited' | 'love' | 'shy';

const EMOTION_META: Record<BotEmotion, { label: string; badge: string }> = {
  happy: { label: 'Happy', badge: '😊 Happy' },
  curious: { label: 'Curious', badge: '🤔 Curious' },
  excited: { label: 'Excited', badge: '🤩 Excited' },
  love: { label: 'Grateful', badge: '💖 Grateful' },
  shy: { label: 'Shy', badge: '🥰 Shy' },
};

const ACCENT_HEX: Record<AccentTheme, number> = {
  cyan: 0x00f0ff,
  blue: 0x60a5fa,
  violet: 0xa78bfa,
  emerald: 0x34d399,
};

function playEmotionChime(emotion: BotEmotion, enabled: boolean) {
  if (!enabled || typeof window === 'undefined') return;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    const notes =
      emotion === 'excited'
        ? [587.33, 739.99, 880, 1174.66]
        : emotion === 'curious'
          ? [523.25, 659.25]
          : emotion === 'love'
            ? [659.25, 783.99, 987.77]
            : [523.25, 659.25, 783.99];

    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.07);
      gain.gain.setValueAtTime(0.0001, now + idx * 0.07);
      gain.gain.exponentialRampToValueAtTime(0.045, now + idx * 0.07 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.07 + 0.18);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.07);
      osc.stop(now + idx * 0.07 + 0.2);
    });
    window.setTimeout(() => void ctx.close(), 900);
  } catch {
    // Ignore audio context restrictions
  }
}

function speakKidVoice(text: string, emotion: BotEmotion, enabled: boolean) {
  if (!enabled || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  playEmotionChime(emotion, enabled);
  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    // Max child-like pitch (2.0) + lively kid cadence
    utterance.pitch = 2.0;
    utterance.rate = emotion === 'excited' ? 1.12 : emotion === 'shy' ? 0.98 : 1.06;
    utterance.volume = 0.92;

    const pickVoice = () => {
      const voices = window.speechSynthesis.getVoices();
      const childVoice = voices.find((v) =>
        /child|kid|junior|boy|girl|ivy|justin|kevin|aria|jenny/i.test(v.name),
      );
      const fallbackLight =
        voices.find((v) => /zira|samantha|google us english|natural/i.test(v.name)) ||
        voices.find((v) => v.lang.startsWith('en'));
      if (childVoice || fallbackLight) {
        utterance.voice = (childVoice ?? fallbackLight)!;
      }
    };

    pickVoice();
    if (window.speechSynthesis.getVoices().length === 0) {
      window.speechSynthesis.addEventListener('voiceschanged', pickVoice, { once: true });
    }
    window.speechSynthesis.speak(utterance);
  } catch {
    // Ignore browser autoplay restrictions
  }
}

function GlossyCuteRobot3D({
  accentTheme,
  emotion,
  size = 104,
}: {
  accentTheme: AccentTheme;
  emotion: BotEmotion;
  size?: number;
}) {
  const mountRef = useRef<HTMLDivElement>(null);
  const accentRef = useRef(accentTheme);
  const emotionRef = useRef<BotEmotion>(emotion);

  useEffect(() => {
    accentRef.current = accentTheme;
  }, [accentTheme]);

  useEffect(() => {
    emotionRef.current = emotion;
  }, [emotion]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container || !canUseWebGL()) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    } catch {
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(size, size);
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 20);
    camera.position.set(0, 0.1, 4.7);

    scene.add(new THREE.AmbientLight(0xffffff, 1.05));
    const key = new THREE.DirectionalLight(0xffffff, 1.6);
    key.position.set(2.5, 4, 4);
    scene.add(key);
    const rim = new THREE.DirectionalLight(0x38bdf8, 0.9);
    rim.position.set(-3, 1, -2);
    scene.add(rim);

    const robot = new THREE.Group();
    scene.add(robot);

    const whiteGloss = new THREE.MeshPhysicalMaterial({
      color: 0xf8fafc,
      roughness: 0.14,
      metalness: 0.08,
      clearcoat: 1.0,
      clearcoatRoughness: 0.08,
    });
    const blueMetal = new THREE.MeshPhysicalMaterial({
      color: 0x2563eb,
      roughness: 0.2,
      metalness: 0.55,
      clearcoat: 0.9,
    });
    const blackVisor = new THREE.MeshPhysicalMaterial({
      color: 0x050811,
      roughness: 0.08,
      metalness: 0.4,
      clearcoat: 1.0,
    });
    const glowMat = new THREE.MeshBasicMaterial({
      color: ACCENT_HEX[accentRef.current] ?? 0x00f0ff,
    });
    const blushMat = new THREE.MeshBasicMaterial({
      color: 0xff6b9d,
      transparent: true,
      opacity: 0,
    });

    const headGroup = new THREE.Group();
    headGroup.position.set(0, 0.48, 0);
    robot.add(headGroup);

    const headSphere = new THREE.Mesh(new THREE.SphereGeometry(0.76, 32, 32), whiteGloss);
    headSphere.scale.set(1.16, 0.92, 0.96);
    headGroup.add(headSphere);

    const visor = new THREE.Mesh(new THREE.SphereGeometry(0.68, 32, 32), blackVisor);
    visor.scale.set(1.04, 0.78, 0.5);
    visor.position.set(0, -0.02, 0.44);
    headGroup.add(visor);

    const eyeGeo = new THREE.SphereGeometry(0.11, 20, 20);
    const leftEye = new THREE.Mesh(eyeGeo, glowMat);
    leftEye.scale.set(1, 1.08, 0.5);
    leftEye.position.set(-0.24, 0.08, 0.77);

    const rightEye = new THREE.Mesh(eyeGeo, glowMat);
    rightEye.scale.set(1, 1.08, 0.5);
    rightEye.position.set(0.24, 0.08, 0.77);
    headGroup.add(leftEye, rightEye);

    // Cute glowing cheek blushes (visible in love / shy / excited!)
    const blushGeo = new THREE.SphereGeometry(0.085, 16, 16);
    const leftBlush = new THREE.Mesh(blushGeo, blushMat);
    leftBlush.scale.set(1.3, 0.65, 0.25);
    leftBlush.position.set(-0.39, -0.06, 0.73);
    const rightBlush = new THREE.Mesh(blushGeo, blushMat);
    rightBlush.scale.set(1.3, 0.65, 0.25);
    rightBlush.position.set(0.39, -0.06, 0.73);
    headGroup.add(leftBlush, rightBlush);

    const smileGeo = new THREE.TorusGeometry(0.12, 0.028, 12, 24, Math.PI);
    const smile = new THREE.Mesh(smileGeo, glowMat);
    smile.rotation.z = Math.PI;
    smile.position.set(0, -0.1, 0.77);
    headGroup.add(smile);

    const earGeo = new THREE.CylinderGeometry(0.22, 0.22, 0.14, 24);
    const earRingGeo = new THREE.TorusGeometry(0.23, 0.025, 10, 24);
    const antGeo = new THREE.ConeGeometry(0.06, 0.42, 16);

    const leftEar = new THREE.Mesh(earGeo, blueMetal);
    leftEar.rotation.z = Math.PI / 2;
    leftEar.position.set(-0.88, 0, 0);
    const leftEarRing = new THREE.Mesh(earRingGeo, glowMat);
    leftEarRing.rotation.y = Math.PI / 2;
    leftEarRing.position.set(-0.92, 0, 0);
    const leftAnt = new THREE.Mesh(antGeo, blueMetal);
    leftAnt.position.set(-0.86, 0.36, -0.05);
    leftAnt.rotation.z = 0.38;

    const rightEar = new THREE.Mesh(earGeo, blueMetal);
    rightEar.rotation.z = Math.PI / 2;
    rightEar.position.set(0.88, 0, 0);
    const rightEarRing = new THREE.Mesh(earRingGeo, glowMat);
    rightEarRing.rotation.y = Math.PI / 2;
    rightEarRing.position.set(0.92, 0, 0);
    const rightAnt = new THREE.Mesh(antGeo, blueMetal);
    rightAnt.position.set(0.86, 0.36, -0.05);
    rightAnt.rotation.z = -0.38;

    headGroup.add(leftEar, leftEarRing, leftAnt, rightEar, rightEarRing, rightAnt);

    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.07, 14, 28), blueMetal);
    collar.rotation.x = Math.PI / 2;
    collar.position.set(0, -0.22, 0);
    robot.add(collar);

    const body = new THREE.Mesh(new THREE.SphereGeometry(0.64, 32, 32), whiteGloss);
    body.scale.set(0.98, 0.9, 0.9);
    body.position.set(0, -0.72, 0);
    robot.add(body);

    const bellyBezel = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.04, 12, 24), blueMetal);
    bellyBezel.position.set(0, -0.76, 0.54);
    const bellyGlow = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.03, 12, 24), glowMat);
    bellyGlow.position.set(0, -0.76, 0.56);
    const bellyDot = new THREE.Mesh(new THREE.SphereGeometry(0.055, 16, 16), glowMat);
    bellyDot.position.set(0, -0.76, 0.57);
    robot.add(bellyBezel, bellyGlow, bellyDot);

    const armGeo = new THREE.CapsuleGeometry(0.12, 0.28, 10, 16);
    const cuffGeo = new THREE.TorusGeometry(0.13, 0.035, 10, 20);

    const leftArmGroup = new THREE.Group();
    leftArmGroup.position.set(-0.62, -0.52, 0.05);
    const leftArm = new THREE.Mesh(armGeo, whiteGloss);
    leftArm.position.set(-0.14, 0.12, 0);
    leftArm.rotation.z = 0.72;
    const leftCuff = new THREE.Mesh(cuffGeo, blueMetal);
    leftCuff.rotation.y = Math.PI / 2;
    leftCuff.rotation.z = 0.72;
    leftCuff.position.set(-0.04, 0.04, 0);
    leftArmGroup.add(leftArm, leftCuff);

    const rightArmGroup = new THREE.Group();
    rightArmGroup.position.set(0.62, -0.62, 0.05);
    const rightArm = new THREE.Mesh(armGeo, whiteGloss);
    rightArm.position.set(0.12, -0.06, 0);
    rightArm.rotation.z = -0.85;
    const rightCuff = new THREE.Mesh(cuffGeo, blueMetal);
    rightCuff.rotation.y = Math.PI / 2;
    rightCuff.rotation.z = -0.85;
    rightCuff.position.set(0.04, -0.02, 0);
    rightArmGroup.add(rightArm, rightCuff);

    robot.add(leftArmGroup, rightArmGroup);

    let lookX = 0;
    let lookY = 0;
    const onMove = (e: PointerEvent) => {
      lookX = (e.clientX / Math.max(1, window.innerWidth) - 0.5) * 0.55;
      lookY = (e.clientY / Math.max(1, window.innerHeight) - 0.5) * 0.3;
    };
    window.addEventListener('pointermove', onMove, { passive: true });

    const clock = new THREE.Clock();
    const targetCol = new THREE.Color();
    let rafId = 0;

    const animate = () => {
      rafId = window.requestAnimationFrame(animate);
      const t = clock.getElapsedTime();
      const emo = emotionRef.current;

      targetCol.setHex(
        emo === 'love' ? 0xff5e99 : (ACCENT_HEX[accentRef.current] ?? 0x00f0ff),
      );
      glowMat.color.lerp(targetCol, 0.12);

      // Emotion-driven body bounce & head tilt
      const bounceSpeed = emo === 'excited' ? 6.8 : 2.8;
      const bounceAmp = emo === 'excited' ? 0.15 : 0.09;
      robot.position.y = Math.sin(t * bounceSpeed) * bounceAmp;

      const targetHeadTilt =
        emo === 'curious' ? 0.22 : emo === 'shy' ? -0.14 : Math.sin(t * 1.4) * 0.05;
      headGroup.rotation.z += (targetHeadTilt - headGroup.rotation.z) * 0.1;
      headGroup.rotation.y += (lookX - headGroup.rotation.y) * 0.1;
      headGroup.rotation.x += (lookY - headGroup.rotation.x) * 0.1;

      // Emotion-driven arms
      if (emo === 'excited') {
        leftArmGroup.rotation.z = 0.35 + Math.sin(t * 8.5) * 0.45;
        rightArmGroup.rotation.z = -0.35 - Math.sin(t * 8.5) * 0.45;
      } else {
        leftArmGroup.rotation.z = Math.sin(t * 5.2) * 0.32;
        rightArmGroup.rotation.z = Math.cos(t * 3.1) * 0.16;
      }

      // Emotion-driven eyes & cheek blushes
      const blink = Math.sin(t * 1.9) > 0.96;
      if (blink) {
        leftEye.scale.y = 0.12;
        rightEye.scale.y = 0.12;
      } else if (emo === 'curious') {
        leftEye.scale.y = 1.25;
        rightEye.scale.y = 0.82;
      } else if (emo === 'love') {
        leftEye.scale.y = 0.55;
        rightEye.scale.y = 0.55;
      } else if (emo === 'excited') {
        leftEye.scale.y = 1.28;
        rightEye.scale.y = 1.28;
      } else {
        leftEye.scale.y = 1.08;
        rightEye.scale.y = 1.08;
      }

      const targetBlush = emo === 'love' || emo === 'shy' || emo === 'excited' ? 0.65 : 0;
      blushMat.opacity += (targetBlush - blushMat.opacity) * 0.12;
      smile.scale.setScalar(emo === 'excited' || emo === 'love' ? 1.22 : 1);

      renderer.render(scene, camera);
    };
    animate();

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', onMove);
      whiteGloss.dispose();
      blueMetal.dispose();
      blackVisor.dispose();
      glowMat.dispose();
      blushMat.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [size]);

  return <div ref={mountRef} style={{ width: size, height: size }} className="shrink-0" />;
}

const ROLE_OPTIONS = ['Recruiter', 'Developer', 'Client', 'Explorer'] as const;
const PURPOSE_OPTIONS = [
  'Exploring Projects',
  'Hiring / Collaboration',
  'Checking Resume / CV',
  'Just Saying Hi',
] as const;

type IntroStep = 'name' | 'role' | 'purpose' | 'feedback' | 'done';

export function RobotCompanion({
  ownerName,
  accentTheme,
}: {
  ownerName: string;
  accentTheme: AccentTheme;
}) {
  const reducedMotion = useReducedMotion();
  const saved = getSavedVisitorProfile();
  const [appeared, setAppeared] = useState(false);
  const [open, setOpen] = useState(false);
  const [voiceOn, setVoiceOn] = useState(true);
  const [emotion, setEmotion] = useState<BotEmotion>('happy');
  const [step, setStep] = useState<IntroStep>(() =>
    saved.introCompleted ? 'done' : saved.visitorName ? 'role' : 'name',
  );
  const [nameInput, setNameInput] = useState(saved.visitorName ?? '');
  const [roleInput, setRoleInput] = useState(saved.visitorRole ?? '');
  const [companyInput, setCompanyInput] = useState(saved.visitorCompany ?? '');
  const [rating, setRating] = useState(5);
  const [feedbackComment, setFeedbackComment] = useState('');
  const [submittingFeedback, setSubmittingFeedback] = useState(false);

  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
  const dragRef = useRef<{
    dragging: boolean;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
    moved: boolean;
  }>({ dragging: false, startX: 0, startY: 0, origX: 0, origY: 0, moved: false });

  useEffect(() => {
    const timer = window.setTimeout(
      () => {
        setAppeared(true);
        if (!saved.introCompleted) {
          setOpen(true);
          setEmotion('happy');
          speakKidVoice(
            `Hi there! I'm Nova, ${ownerName}'s little robot friend! May I know your sweet name?`,
            'happy',
            voiceOn,
          );
        }
      },
      reducedMotion ? 800 : 2500,
    );
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const onOpenFeedback = () => {
      setAppeared(true);
      setOpen(true);
      const currentName = getSavedVisitorProfile().visitorName;
      if (currentName) {
        setStep('feedback');
        setEmotion('love');
        speakKidVoice(
          `Yay ${currentName}! How many stars would you give ${ownerName}'s portfolio, and what is your sweet comment?`,
          'love',
          voiceOn,
        );
      } else {
        setStep('name');
        setEmotion('curious');
        speakKidVoice(
          `Hi! Tell me your name first so I can save your feedback!`,
          'curious',
          voiceOn,
        );
      }
    };
    window.addEventListener('open-nova-feedback', onOpenFeedback);
    return () => window.removeEventListener('open-nova-feedback', onOpenFeedback);
  }, [ownerName, voiceOn]);

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      if (!dragRef.current.dragging) return;
      const dx = e.clientX - dragRef.current.startX;
      const dy = e.clientY - dragRef.current.startY;
      if (Math.abs(dx) > 4 || Math.abs(dy) > 4) {
        dragRef.current.moved = true;
      }
      setDragOffset({
        x: dragRef.current.origX + dx,
        y: dragRef.current.origY + dy,
      });
    };
    const onUp = () => {
      dragRef.current.dragging = false;
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerup', onUp, { passive: true });
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
  }, []);

  if (!appeared) return null;

  const startDrag = (e: React.PointerEvent) => {
    dragRef.current = {
      dragging: true,
      startX: e.clientX,
      startY: e.clientY,
      origX: dragOffset.x,
      origY: dragOffset.y,
      moved: false,
    };
  };

  const toggleVoice = () => {
    const next = !voiceOn;
    setVoiceOn(next);
    if (!next) {
      setEmotion('shy');
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    } else {
      setEmotion('happy');
    }
  };

  const handleNameSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = nameInput.trim();
    if (!clean) return;
    saveVisitorProfile({ visitorName: clean });
    void upsertVisitorSession({ visitorName: clean });
    setStep('role');
    setEmotion('curious');
    speakKidVoice(
      `So nice to meet you, ${clean}! Are you visiting as a Recruiter, Developer, Client, or Explorer?`,
      'curious',
      voiceOn,
    );
  };

  const handleRoleSelect = (role: string) => {
    setRoleInput(role);
    const company = companyInput.trim();
    saveVisitorProfile({ visitorRole: role, ...(company ? { visitorCompany: company } : {}) });
    void upsertVisitorSession({ visitorRole: role, ...(company ? { visitorCompany: company } : {}) });
    setStep('purpose');
    setEmotion('excited');
    speakKidVoice(`Ooh awesome! What brings you to ${ownerName}'s portfolio today?`, 'excited', voiceOn);
  };

  const handlePurposeSelect = (purpose: string) => {
    saveVisitorProfile({ visitPurpose: purpose, introCompleted: true });
    void upsertVisitorSession({ visitPurpose: purpose, introCompleted: true });
    setStep('feedback');
    setEmotion('love');
    speakKidVoice(
      `Thank you ${nameInput || 'friend'}! Would you like to give a quick star rating or comment for ${ownerName}?`,
      'love',
      voiceOn,
    );
  };

  const handleFeedbackSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (feedbackComment.trim().length < 4) return;
    setSubmittingFeedback(true);
    try {
      const res = await apiRequest<{ data: PublicFeedbackDto }>('/feedback', {
        method: 'POST',
        body: {
          sessionId: getVisitorSessionId(),
          visitorName: nameInput.trim() || 'Friendly Visitor',
          visitorRole: roleInput.trim() || undefined,
          rating,
          comment: feedbackComment.trim(),
        },
      });
      window.dispatchEvent(new CustomEvent('portfolio-feedback-added', { detail: res.data }));
      setFeedbackComment('');
      setStep('done');
      setEmotion('excited');
      speakKidVoice(
        `Yay! Thank you so much ${nameInput || 'friend'}! Your review is now live!`,
        'excited',
        voiceOn,
      );
    } catch {
      // Keep open if failed
    } finally {
      setSubmittingFeedback(false);
    }
  };

  const cycleEmotion = () => {
    const order: BotEmotion[] = ['happy', 'curious', 'excited', 'love', 'shy'];
    const next = order[(order.indexOf(emotion) + 1) % order.length];
    setEmotion(next);
    playEmotionChime(next, voiceOn);
  };

  return (
    <div
      className="fixed bottom-4 left-4 z-40 sm:bottom-5 sm:left-5"
      style={{ transform: `translate3d(${dragOffset.x}px, ${dragOffset.y}px, 0)` }}
    >
      {!open ? (
        <button
          type="button"
          onPointerDown={startDrag}
          onClick={() => {
            if (dragRef.current.moved) return;
            setOpen(true);
            setEmotion('happy');
            speakKidVoice(
              step === 'done'
                ? `Welcome back ${nameInput || 'friend'}! Want to leave a comment or chat?`
                : `Hi! I'm Nova! Let's chat!`,
              'happy',
              voiceOn,
            );
          }}
          aria-label="Open Nova 3D assistant"
          className="glass-panel group flex cursor-grab items-center gap-2 rounded-full border border-accent/40 pr-4 pl-1.5 py-1 text-xs font-medium text-white shadow-2xl transition hover:border-accent active:cursor-grabbing"
        >
          <GlossyCuteRobot3D accentTheme={accentTheme} emotion={emotion} size={46} />
          <span className="font-bank text-[10px] uppercase tracking-[0.16em] text-accent">
            Nova 3D
          </span>
        </button>
      ) : (
        <div
          role="dialog"
          aria-label="Nova 3D Introductory Assistant"
          className="glass-panel w-[calc(100vw-2rem)] max-w-sm rounded-2xl border border-accent/35 p-4 shadow-2xl"
        >
          <div
            onPointerDown={startDrag}
            className="flex cursor-grab items-start justify-between gap-2 active:cursor-grabbing"
          >
            <div className="flex items-center gap-2">
              <GlossyCuteRobot3D accentTheme={accentTheme} emotion={emotion} size={96} />
              <div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <GripHorizontal className="h-3 w-3 text-slate-500" />
                  <span className="font-bank text-[10px] uppercase tracking-[0.2em] text-accent">
                    Nova // Kid AI
                  </span>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      cycleEmotion();
                    }}
                    title="Tap to change Nova's mood"
                    className="rounded-full border border-white/10 bg-white/5 px-2 py-0.5 text-[10px] text-slate-200 transition hover:border-accent/50"
                  >
                    {EMOTION_META[emotion].badge}
                  </button>
                </div>
                <p className="mt-1 text-xs font-medium text-white">
                  {step === 'name' && `Hi! I'm Nova, ${ownerName}'s little buddy!`}
                  {step === 'role' && `Lovely to meet you, ${nameInput}!`}
                  {step === 'purpose' && `Ooh exciting, ${nameInput}!`}
                  {step === 'feedback' && `Quick review, ${nameInput || 'friend'}?`}
                  {step === 'done' && `Yay! Thanks for chatting, ${nameInput || 'friend'}!`}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={toggleVoice}
                aria-label={voiceOn ? 'Mute Nova voice' : 'Unmute Nova voice'}
                title={voiceOn ? 'Mute kid voice' : 'Unmute kid voice'}
                className="rounded-lg p-1.5 text-slate-300 transition hover:bg-white/10 hover:text-white"
              >
                {voiceOn ? (
                  <Volume2 className="h-3.5 w-3.5 text-accent" />
                ) : (
                  <VolumeX className="h-3.5 w-3.5" />
                )}
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Minimize Nova assistant"
                className="rounded-lg p-1.5 text-slate-300 transition hover:bg-white/10 hover:text-white"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          <div className="mt-2 rounded-xl border border-white/8 bg-canvas/75 p-3 text-xs leading-relaxed text-slate-200">
            {step === 'name' && (
              <form onSubmit={handleNameSubmit} className="space-y-2.5">
                <p>May I know your sweet name so I can introduce you?</p>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={nameInput}
                    onChange={(e) => setNameInput(e.target.value)}
                    placeholder="Your name..."
                    maxLength={80}
                    className="min-w-0 flex-1 rounded-lg border border-white/15 bg-surface px-2.5 py-1.5 text-xs text-white placeholder:text-slate-500 focus:border-accent focus:outline-none"
                  />
                  <button
                    type="submit"
                    aria-label="Send name"
                    className="inline-flex items-center gap-1 rounded-lg bg-accent px-3 py-1.5 text-xs font-semibold text-slate-950 transition hover:opacity-90"
                  >
                    <Send className="h-3 w-3" />
                  </button>
                </div>
              </form>
            )}

            {step === 'role' && (
              <div className="space-y-2.5">
                <p>Are you visiting as a Recruiter, Developer, Client, or Explorer?</p>
                <input
                  type="text"
                  value={companyInput}
                  onChange={(e) => setCompanyInput(e.target.value)}
                  placeholder="Company / Organization (optional)"
                  maxLength={120}
                  className="w-full rounded-lg border border-white/15 bg-surface px-2.5 py-1.5 text-xs text-white placeholder:text-slate-500 focus:border-accent focus:outline-none"
                />
                <div className="flex flex-wrap gap-1.5">
                  {ROLE_OPTIONS.map((r) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => handleRoleSelect(r)}
                      className="rounded-lg border border-accent/35 bg-accent-soft px-2.5 py-1 text-[11px] font-medium text-accent transition hover:bg-accent hover:text-slate-950"
                    >
                      {r}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {step === 'purpose' && (
              <div className="space-y-2.5">
                <p>What brings you here today?</p>
                <div className="flex flex-wrap gap-1.5">
                  {PURPOSE_OPTIONS.map((p) => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => handlePurposeSelect(p)}
                      className="rounded-lg border border-accent/35 bg-accent-soft px-2.5 py-1 text-[11px] font-medium text-accent transition hover:bg-accent hover:text-slate-950"
                    >
                      {p}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {step === 'feedback' && (
              <form onSubmit={(e) => void handleFeedbackSubmit(e)} className="space-y-2.5">
                <p>How would you rate {ownerName}&apos;s portfolio &amp; leave a quick comment?</p>
                <div className="flex items-center gap-1">
                  {[1, 2, 3, 4, 5].map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => {
                        setRating(s);
                        setEmotion(s >= 4 ? 'love' : 'curious');
                      }}
                      aria-label={`Rate ${s} stars`}
                      className="p-0.5 transition hover:scale-110"
                    >
                      <Star
                        className={`h-4 w-4 ${
                          s <= rating ? 'fill-amber-400 text-amber-400' : 'text-slate-600'
                        }`}
                      />
                    </button>
                  ))}
                </div>
                <textarea
                  rows={2}
                  value={feedbackComment}
                  onChange={(e) => setFeedbackComment(e.target.value)}
                  placeholder="Write a sweet comment..."
                  maxLength={1000}
                  className="w-full rounded-lg border border-white/15 bg-surface px-2.5 py-1.5 text-xs text-white placeholder:text-slate-500 focus:border-accent focus:outline-none"
                />
                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setStep('done');
                      setEmotion('happy');
                    }}
                    className="text-[11px] text-slate-400 hover:text-white"
                  >
                    Maybe later
                  </button>
                  <button
                    type="submit"
                    disabled={submittingFeedback || feedbackComment.trim().length < 4}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-accent px-3 py-1.5 text-[11px] font-semibold text-slate-950 transition hover:opacity-90 disabled:opacity-50"
                  >
                    {submittingFeedback ? 'Sending...' : 'Post Feedback'}
                  </button>
                </div>
              </form>
            )}

            {step === 'done' && (
              <div className="space-y-2">
                <p className="text-slate-300">
                  Have a wonderful time exploring! Drag me anywhere on screen or tap my mood badge!
                </p>
                <div className="flex items-center justify-between pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      setStep('feedback');
                      setEmotion('love');
                      speakKidVoice(
                        `Sure! Tell me your rating and comment!`,
                        'love',
                        voiceOn,
                      );
                    }}
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-accent hover:underline"
                  >
                    <MessageCircleHeart className="h-3.5 w-3.5" /> Give Feedback
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setStep('name');
                      setEmotion('curious');
                    }}
                    className="text-[11px] text-slate-400 hover:text-white"
                  >
                    Edit Intro ({roleInput || 'Visitor'})
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
