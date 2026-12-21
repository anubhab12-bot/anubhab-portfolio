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

const ACCENT_HEX: Record<AccentTheme, number> = {
  cyan: 0x00f0ff,
  blue: 0x60a5fa,
  violet: 0xa78bfa,
  emerald: 0x34d399,
};

function speakKidVoice(text: string, enabled: boolean) {
  if (!enabled || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.pitch = 1.78;
    utterance.rate = 1.04;
    utterance.volume = 0.9;
    const voices = window.speechSynthesis.getVoices();
    const kidFriendly =
      voices.find((v) => /zira|samantha|aria|google us english|natural|female/i.test(v.name)) ||
      voices.find((v) => v.lang.startsWith('en'));
    if (kidFriendly) utterance.voice = kidFriendly;
    window.speechSynthesis.speak(utterance);
  } catch {
    // Ignore browser autoplay restrictions
  }
}

function GlossyCuteRobot3D({
  accentTheme,
  size = 104,
}: {
  accentTheme: AccentTheme;
  size?: number;
}) {
  const mountRef = useRef<HTMLDivElement>(null);
  const accentRef = useRef(accentTheme);

  useEffect(() => {
    accentRef.current = accentTheme;
  }, [accentTheme]);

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

    // Studio lighting for glossy white/blue finish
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

    // Head group (tilts independently)
    const headGroup = new THREE.Group();
    headGroup.position.set(0, 0.48, 0);
    robot.add(headGroup);

    const headSphere = new THREE.Mesh(new THREE.SphereGeometry(0.76, 32, 32), whiteGloss);
    headSphere.scale.set(1.16, 0.92, 0.96);
    headGroup.add(headSphere);

    // Rounded black visor
    const visor = new THREE.Mesh(new THREE.SphereGeometry(0.68, 32, 32), blackVisor);
    visor.scale.set(1.04, 0.78, 0.5);
    visor.position.set(0, -0.02, 0.44);
    headGroup.add(visor);

    // Glowing cyan circular eyes
    const eyeGeo = new THREE.SphereGeometry(0.11, 20, 20);
    const leftEye = new THREE.Mesh(eyeGeo, glowMat);
    leftEye.scale.set(1, 1.08, 0.5);
    leftEye.position.set(-0.24, 0.08, 0.77);

    const rightEye = new THREE.Mesh(eyeGeo, glowMat);
    rightEye.scale.set(1, 1.08, 0.5);
    rightEye.position.set(0.24, 0.08, 0.77);
    headGroup.add(leftEye, rightEye);

    // Glowing curved smile
    const smileGeo = new THREE.TorusGeometry(0.12, 0.028, 12, 24, Math.PI);
    const smile = new THREE.Mesh(smileGeo, glowMat);
    smile.rotation.z = Math.PI;
    smile.position.set(0, -0.1, 0.77);
    headGroup.add(smile);

    // Blue headphones + glowing cyan ear rings + angled antennas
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

    // Neck collar
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.07, 14, 28), blueMetal);
    collar.rotation.x = Math.PI / 2;
    collar.position.set(0, -0.22, 0);
    robot.add(collar);

    // Chubby floating white body
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.64, 32, 32), whiteGloss);
    body.scale.set(0.98, 0.9, 0.9);
    body.position.set(0, -0.72, 0);
    robot.add(body);

    // Belly glowing cyan ring + blue bezel
    const bellyBezel = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.04, 12, 24), blueMetal);
    bellyBezel.position.set(0, -0.76, 0.54);
    const bellyGlow = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.03, 12, 24), glowMat);
    bellyGlow.position.set(0, -0.76, 0.56);
    const bellyDot = new THREE.Mesh(new THREE.SphereGeometry(0.055, 16, 16), glowMat);
    bellyDot.position.set(0, -0.76, 0.57);
    robot.add(bellyBezel, bellyGlow, bellyDot);

    // Stubby waving arms + blue cuffs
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
      targetCol.setHex(ACCENT_HEX[accentRef.current] ?? 0x00f0ff);
      glowMat.color.lerp(targetCol, 0.1);

      robot.position.y = Math.sin(t * 2.8) * 0.09;
      robot.rotation.z = Math.sin(t * 1.4) * 0.05;
      headGroup.rotation.y += (lookX - headGroup.rotation.y) * 0.1;
      headGroup.rotation.x += (lookY - headGroup.rotation.x) * 0.1;

      leftArmGroup.rotation.z = Math.sin(t * 5.2) * 0.32;
      rightArmGroup.rotation.z = Math.cos(t * 3.1) * 0.16;

      const blink = Math.sin(t * 1.9) > 0.96 ? 0.12 : 1.08;
      leftEye.scale.y = blink;
      rightEye.scale.y = blink;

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
  const [step, setStep] = useState<IntroStep>(() =>
    saved.introCompleted ? 'done' : saved.visitorName ? 'role' : 'name',
  );
  const [nameInput, setNameInput] = useState(saved.visitorName ?? '');
  const [roleInput, setRoleInput] = useState(saved.visitorRole ?? '');
  const [companyInput, setCompanyInput] = useState(saved.visitorCompany ?? '');
  const [rating, setRating] = useState(5);
  const [feedbackComment, setFeedbackComment] = useState('');
  const [submittingFeedback, setSubmittingFeedback] = useState(false);

  // Draggable position offset (movable anywhere on screen!)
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
          speakKidVoice(
            `Hi there! I'm Nova, ${ownerName}'s little robot friend! May I know your sweet name?`,
            voiceOn,
          );
        }
      },
      reducedMotion ? 800 : 2500,
    );
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Allow FeedbackSection CTA to open Nova directly at feedback step
  useEffect(() => {
    const onOpenFeedback = () => {
      setAppeared(true);
      setOpen(true);
      const currentName = getSavedVisitorProfile().visitorName;
      if (currentName) {
        setStep('feedback');
        speakKidVoice(
          `Hey ${currentName}! How many stars would you give ${ownerName}'s portfolio, and what's your comment?`,
          voiceOn,
        );
      } else {
        setStep('name');
        speakKidVoice(`Hi! Tell me your name first so I can save your feedback!`, voiceOn);
      }
    };
    window.addEventListener('open-nova-feedback', onOpenFeedback);
    return () => window.removeEventListener('open-nova-feedback', onOpenFeedback);
  }, [ownerName, voiceOn]);

  // Global drag listeners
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
    if (!next && typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  };

  const handleNameSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = nameInput.trim();
    if (!clean) return;
    saveVisitorProfile({ visitorName: clean });
    void upsertVisitorSession({ visitorName: clean });
    setStep('role');
    speakKidVoice(
      `So nice to meet you, ${clean}! Are you visiting as a Recruiter, Developer, Client, or Explorer?`,
      voiceOn,
    );
  };

  const handleRoleSelect = (role: string) => {
    setRoleInput(role);
    const company = companyInput.trim();
    saveVisitorProfile({ visitorRole: role, ...(company ? { visitorCompany: company } : {}) });
    void upsertVisitorSession({ visitorRole: role, ...(company ? { visitorCompany: company } : {}) });
    setStep('purpose');
    speakKidVoice(`Awesome! What brings you to ${ownerName}'s portfolio today?`, voiceOn);
  };

  const handlePurposeSelect = (purpose: string) => {
    saveVisitorProfile({ visitPurpose: purpose, introCompleted: true });
    void upsertVisitorSession({ visitPurpose: purpose, introCompleted: true });
    setStep('feedback');
    speakKidVoice(
      `Thank you ${nameInput || 'friend'}! Before you explore, would you like to give a quick star rating or comment for ${ownerName}?`,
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
      speakKidVoice(
        `Yay! Thank you so much ${nameInput || 'friend'}! Your feedback is now live!`,
        voiceOn,
      );
    } catch {
      // Keep open if failed
    } finally {
      setSubmittingFeedback(false);
    }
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
            speakKidVoice(
              step === 'done'
                ? `Welcome back ${nameInput || 'friend'}! Want to leave another comment or update your intro?`
                : `Hi! I'm Nova! Let's chat!`,
              voiceOn,
            );
          }}
          aria-label="Open Nova 3D assistant"
          className="glass-panel group flex cursor-grab items-center gap-2 rounded-full border border-accent/40 pr-4 pl-1.5 py-1 text-xs font-medium text-white shadow-2xl transition hover:border-accent active:cursor-grabbing"
        >
          <GlossyCuteRobot3D accentTheme={accentTheme} size={46} />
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
              <GlossyCuteRobot3D accentTheme={accentTheme} size={96} />
              <div>
                <div className="flex items-center gap-1.5">
                  <GripHorizontal className="h-3 w-3 text-slate-500" />
                  <span className="font-bank text-[10px] uppercase tracking-[0.2em] text-accent">
                    Nova // 3D AI
                  </span>
                  <span className="h-2 w-2 rounded-full bg-emerald-400" />
                </div>
                <p className="mt-1 text-xs font-medium text-white">
                  {step === 'name' && `Hi! I'm Nova, ${ownerName}'s little buddy!`}
                  {step === 'role' && `Lovely to meet you, ${nameInput}!`}
                  {step === 'purpose' && `Almost done, ${nameInput}!`}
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
                title={voiceOn ? 'Mute voice' : 'Unmute voice'}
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
                      onClick={() => setRating(s)}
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
                    onClick={() => setStep('done')}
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
                  Have a wonderful time exploring! You can drag me anywhere on screen or leave
                  feedback anytime.
                </p>
                <div className="flex items-center justify-between pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      setStep('feedback');
                      speakKidVoice(`Sure! Tell me your rating and comment!`, voiceOn);
                    }}
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-accent hover:underline"
                  >
                    <MessageCircleHeart className="h-3.5 w-3.5" /> Give Feedback
                  </button>
                  <button
                    type="button"
                    onClick={() => setStep('name')}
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
