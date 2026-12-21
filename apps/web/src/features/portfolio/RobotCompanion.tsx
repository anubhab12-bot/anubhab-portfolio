import type { AccentTheme } from '@portfolio/shared-types';
import { MessageCircleHeart, Send, Sparkles, Volume2, VolumeX, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import {
  getSavedVisitorProfile,
  saveVisitorProfile,
  upsertVisitorSession,
} from '../../shared/api/analytics';
import { canUseWebGL, useReducedMotion } from '../../shared/hooks/use-environment';

const ACCENT_HEX: Record<AccentTheme, number> = {
  cyan: 0x38bdf8,
  blue: 0x60a5fa,
  violet: 0xa78bfa,
  emerald: 0x34d399,
};

function speakChildVoice(text: string, enabled: boolean) {
  if (!enabled || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.pitch = 1.58;
    utterance.rate = 1.02;
    utterance.volume = 0.85;
    const voices = window.speechSynthesis.getVoices();
    const friendly =
      voices.find((v) => /zira|samantha|google us english|natural|female/i.test(v.name)) ||
      voices.find((v) => v.lang.startsWith('en'));
    if (friendly) utterance.voice = friendly;
    window.speechSynthesis.speak(utterance);
  } catch {
    // Ignore autoplay/synthesis errors
  }
}

function SweetRobot3DCanvas({ accentTheme }: { accentTheme: AccentTheme }) {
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

    const size = 96;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(size, size);
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 20);
    camera.position.set(0, 0.2, 4.1);

    const ambient = new THREE.AmbientLight(0xffffff, 0.9);
    scene.add(ambient);
    const keyLight = new THREE.DirectionalLight(0xffffff, 1.3);
    keyLight.position.set(2, 3, 4);
    scene.add(keyLight);

    const robot = new THREE.Group();
    scene.add(robot);

    const bodyMat = new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      roughness: 0.28,
      metalness: 0.35,
    });
    const visorMat = new THREE.MeshStandardMaterial({
      color: 0x0b1120,
      roughness: 0.15,
      metalness: 0.8,
    });
    const glowMat = new THREE.MeshBasicMaterial({
      color: ACCENT_HEX[accentRef.current] ?? 0x38bdf8,
    });

    // Cute rounded head
    const head = new THREE.Mesh(new THREE.BoxGeometry(1.35, 1.05, 1.05), bodyMat);
    head.position.y = 0.35;
    robot.add(head);

    // Visor screen
    const visor = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.62, 0.12), visorMat);
    visor.position.set(0, 0.35, 0.51);
    robot.add(visor);

    // Expressive glowing eyes
    const leftEye = new THREE.Mesh(new THREE.SphereGeometry(0.12, 16, 16), glowMat);
    leftEye.position.set(-0.26, 0.38, 0.57);
    const rightEye = new THREE.Mesh(new THREE.SphereGeometry(0.12, 16, 16), glowMat);
    rightEye.position.set(0.26, 0.38, 0.57);
    robot.add(leftEye, rightEye);

    // Cute little body
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.38, 0.72, 20), bodyMat);
    torso.position.y = -0.58;
    robot.add(torso);

    // Glowing heart core on chest
    const heart = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), glowMat);
    heart.position.set(0, -0.54, 0.42);
    robot.add(heart);

    // Waving arms
    const armGeo = new THREE.CapsuleGeometry(0.11, 0.36, 8, 12);
    const leftArm = new THREE.Mesh(armGeo, bodyMat);
    leftArm.position.set(-0.68, -0.48, 0);
    leftArm.rotation.z = 0.45;
    const rightArm = new THREE.Mesh(armGeo, bodyMat);
    rightArm.position.set(0.68, -0.35, 0);
    rightArm.rotation.z = -0.85;
    robot.add(leftArm, rightArm);

    // Antenna + glowing bulb
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.32, 8), bodyMat);
    stem.position.set(0, 1.02, 0);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.11, 14, 14), glowMat);
    bulb.position.set(0, 1.2, 0);
    robot.add(stem, bulb);

    let lookX = 0;
    let lookY = 0;
    const onMove = (e: PointerEvent) => {
      lookX = (e.clientX / Math.max(1, window.innerWidth) - 0.5) * 0.45;
      lookY = (e.clientY / Math.max(1, window.innerHeight) - 0.5) * 0.25;
    };
    window.addEventListener('pointermove', onMove, { passive: true });

    const clock = new THREE.Clock();
    const targetCol = new THREE.Color();
    let rafId = 0;

    const animate = () => {
      rafId = window.requestAnimationFrame(animate);
      const t = clock.getElapsedTime();
      targetCol.setHex(ACCENT_HEX[accentRef.current] ?? 0x38bdf8);
      glowMat.color.lerp(targetCol, 0.1);

      // Gentle float & cursor look
      robot.position.y = Math.sin(t * 2.6) * 0.08;
      robot.rotation.y += (lookX - robot.rotation.y) * 0.08;
      robot.rotation.x += (lookY - robot.rotation.x) * 0.08;

      // Cheerful wave & blink
      rightArm.rotation.z = -0.85 + Math.sin(t * 5.2) * 0.28;
      heart.rotation.y = t * 1.8;
      const blink = Math.sin(t * 1.7) > 0.96 ? 0.15 : 1;
      leftEye.scale.y = blink;
      rightEye.scale.y = blink;

      renderer.render(scene, camera);
    };
    animate();

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', onMove);
      bodyMat.dispose();
      visorMat.dispose();
      glowMat.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return <div ref={mountRef} className="h-24 w-24 shrink-0" />;
}

const ROLE_OPTIONS = ['Recruiter', 'Developer', 'Client', 'Explorer'] as const;
const PURPOSE_OPTIONS = [
  'Exploring Projects',
  'Hiring / Collaboration',
  'Checking Resume / CV',
  'Just Saying Hi',
] as const;

type IntroStep = 'name' | 'role' | 'purpose' | 'done';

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

  useEffect(() => {
    const timer = window.setTimeout(
      () => {
        setAppeared(true);
        if (!saved.introCompleted) {
          setOpen(true);
          speakChildVoice(
            `Hi there! I'm Nova, ${ownerName}'s little assistant! May I know your sweet name?`,
            voiceOn,
          );
        }
      },
      reducedMotion ? 800 : 2500,
    );
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!appeared) return null;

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
    speakChildVoice(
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
    speakChildVoice(
      `Awesome! What brings you to ${ownerName}'s portfolio today?`,
      voiceOn,
    );
  };

  const handlePurposeSelect = (purpose: string) => {
    saveVisitorProfile({ visitPurpose: purpose, introCompleted: true });
    void upsertVisitorSession({ visitPurpose: purpose, introCompleted: true });
    setStep('done');
    speakChildVoice(
      `Thank you ${nameInput || 'friend'}! Have a wonderful time exploring ${ownerName}'s work, and feel free to leave a comment below!`,
      voiceOn,
    );
  };

  return (
    <div className="fixed bottom-4 left-4 z-40 sm:bottom-5 sm:left-5">
      {!open ? (
        <button
          type="button"
          onClick={() => {
            setOpen(true);
            speakChildVoice(
              step === 'done'
                ? `Welcome back ${nameInput || 'friend'}! Need anything while exploring?`
                : `Hi! I'm Nova! Let's say hello!`,
              voiceOn,
            );
          }}
          aria-label="Open Nova 3D assistant"
          className="cinematic-btn glass-panel group flex items-center gap-2 rounded-full px-3.5 py-2 text-xs font-medium text-white shadow-2xl transition hover:border-accent/60"
        >
          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-accent/20 text-accent">
            <Sparkles className="h-3.5 w-3.5" />
          </span>
          <span className="font-bank text-[10px] uppercase tracking-[0.16em]">
            Nova 3D
          </span>
        </button>
      ) : (
        <div
          role="dialog"
          aria-label="Nova 3D Introductory Assistant"
          className="glass-panel w-[calc(100vw-2rem)] max-w-sm rounded-2xl border border-accent/30 p-4 shadow-2xl"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <SweetRobot3DCanvas accentTheme={accentTheme} />
              <div>
                <div className="flex items-center gap-1.5">
                  <span className="font-bank text-[10px] uppercase tracking-[0.2em] text-accent">
                    Nova // AI Buddy
                  </span>
                  <span className="h-2 w-2 rounded-full bg-emerald-400" />
                </div>
                <p className="mt-1 text-xs font-medium text-white">
                  {step === 'name' && `Hi! I'm Nova, ${ownerName}'s little buddy!`}
                  {step === 'role' && `Lovely to meet you, ${nameInput}!`}
                  {step === 'purpose' && `Almost done, ${nameInput}!`}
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
                {voiceOn ? <Volume2 className="h-3.5 w-3.5 text-accent" /> : <VolumeX className="h-3.5 w-3.5" />}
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

          <div className="mt-3 rounded-xl border border-white/8 bg-canvas/70 p-3 text-xs leading-relaxed text-slate-200">
            {step === 'name' && (
              <form onSubmit={handleNameSubmit} className="space-y-2.5">
                <p>May I know your sweet name so I can introduce you properly?</p>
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
                <p>What brings you here today? Pick one or type your own:</p>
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

            {step === 'done' && (
              <div className="space-y-2">
                <p className="text-slate-300">
                  Have a great time exploring! Don&apos;t forget to check out the projects or leave
                  your feedback below.
                </p>
                <div className="flex items-center justify-between pt-1">
                  <a
                    href="#feedback"
                    onClick={() => setOpen(false)}
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-accent hover:underline"
                  >
                    <MessageCircleHeart className="h-3.5 w-3.5" /> Leave Feedback
                  </a>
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
