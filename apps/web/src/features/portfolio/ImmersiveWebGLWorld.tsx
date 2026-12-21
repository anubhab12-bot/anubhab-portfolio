import type { AccentTheme } from '@portfolio/shared-types';
import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import type { MotionTheme } from './CinematicEffects';

const ACCENT_HEX: Record<AccentTheme, number> = {
  cyan: 0x38bdf8,
  blue: 0x60a5fa,
  violet: 0xa78bfa,
  emerald: 0x34d399,
};

export default function ImmersiveWebGLWorld({
  accentTheme,
  motionTheme,
}: {
  accentTheme: AccentTheme;
  motionTheme: MotionTheme;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const accentRef = useRef<AccentTheme>(accentTheme);
  const modeRef = useRef<MotionTheme>(motionTheme);
  const pulseRef = useRef(0);

  useEffect(() => {
    accentRef.current = accentTheme;
  }, [accentTheme]);

  useEffect(() => {
    modeRef.current = motionTheme;
  }, [motionTheme]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x080a0e, 0.032);

    const camera = new THREE.PerspectiveCamera(
      58,
      window.innerWidth / Math.max(1, window.innerHeight),
      0.1,
      140,
    );
    camera.position.set(0, 0, 14);

    // Core 3D group (right-offset on wide screens, centered-top on mobile)
    const coreGroup = new THREE.Group();
    scene.add(coreGroup);

    const initialColor = new THREE.Color(ACCENT_HEX[accentRef.current] ?? 0x38bdf8);

    // Outer wireframe icosahedron
    const icoGeo = new THREE.IcosahedronGeometry(3.1, 1);
    const icoMat = new THREE.MeshBasicMaterial({
      color: initialColor,
      wireframe: true,
      transparent: true,
      opacity: 0.28,
    });
    const icoMesh = new THREE.Mesh(icoGeo, icoMat);
    coreGroup.add(icoMesh);

    // Inner glowing octahedron
    const innerGeo = new THREE.OctahedronGeometry(1.45, 0);
    const innerMat = new THREE.MeshBasicMaterial({
      color: initialColor,
      wireframe: true,
      transparent: true,
      opacity: 0.55,
    });
    const innerMesh = new THREE.Mesh(innerGeo, innerMat);
    coreGroup.add(innerMesh);

    // Orbital torus rings
    const ringGeo1 = new THREE.TorusGeometry(4.2, 0.025, 12, 96);
    const ringMat1 = new THREE.MeshBasicMaterial({
      color: initialColor,
      transparent: true,
      opacity: 0.42,
    });
    const ring1 = new THREE.Mesh(ringGeo1, ringMat1);
    ring1.rotation.x = Math.PI * 0.36;
    coreGroup.add(ring1);

    const ringGeo2 = new THREE.TorusGeometry(5.1, 0.018, 12, 96);
    const ringMat2 = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.16,
    });
    const ring2 = new THREE.Mesh(ringGeo2, ringMat2);
    ring2.rotation.y = Math.PI * 0.28;
    ring2.rotation.x = -Math.PI * 0.22;
    coreGroup.add(ring2);

    // 3D Starfield / Particle Cloud across full Z-depth
    const particleCount = 1600;
    const positions = new Float32Array(particleCount * 3);
    const basePositions = new Float32Array(particleCount * 3);

    for (let i = 0; i < particleCount; i++) {
      const idx = i * 3;
      const x = (Math.random() - 0.5) * 44;
      const y = (Math.random() - 0.5) * 36;
      const z = (Math.random() - 0.5) * 65 - 10;
      positions[idx] = x;
      positions[idx + 1] = y;
      positions[idx + 2] = z;
      basePositions[idx] = x;
      basePositions[idx + 1] = y;
      basePositions[idx + 2] = z;
    }

    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const starMat = new THREE.PointsMaterial({
      color: initialColor,
      size: 0.11,
      transparent: true,
      opacity: 0.72,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const stars = new THREE.Points(starGeo, starMat);
    scene.add(stars);

    // Secondary white micro-dust
    const dustCount = 600;
    const dustPos = new Float32Array(dustCount * 3);
    for (let i = 0; i < dustCount * 3; i += 3) {
      dustPos[i] = (Math.random() - 0.5) * 48;
      dustPos[i + 1] = (Math.random() - 0.5) * 38;
      dustPos[i + 2] = (Math.random() - 0.5) * 65 - 10;
    }
    const dustGeo = new THREE.BufferGeometry();
    dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
    const dustMat = new THREE.PointsMaterial({
      color: 0xe2e8f0,
      size: 0.06,
      transparent: true,
      opacity: 0.4,
      depthWrite: false,
    });
    const dust = new THREE.Points(dustGeo, dustMat);
    scene.add(dust);

    // Interaction state
    let pointerX = 0;
    let pointerY = 0;
    let smoothX = 0;
    let smoothY = 0;
    let scrollProgress = 0;
    let smoothScroll = 0;

    const updateScroll = () => {
      const maxScroll = Math.max(
        1,
        document.documentElement.scrollHeight - window.innerHeight,
      );
      scrollProgress = Math.min(1, Math.max(0, (window.scrollY || 0) / maxScroll));
    };
    updateScroll();

    const onPointerMove = (e: PointerEvent) => {
      pointerX = (e.clientX / Math.max(1, window.innerWidth) - 0.5) * 2;
      pointerY = (e.clientY / Math.max(1, window.innerHeight) - 0.5) * 2;
    };

    const onPointerDown = () => {
      pulseRef.current = 1;
    };

    const onResize = () => {
      const w = window.innerWidth;
      const h = Math.max(1, window.innerHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(w, h);
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerdown', onPointerDown, { passive: true });
    window.addEventListener('scroll', updateScroll, { passive: true });
    window.addEventListener('resize', onResize, { passive: true });

    const clock = new THREE.Clock();
    const targetColor = new THREE.Color();
    let rafId = 0;

    const animate = () => {
      rafId = window.requestAnimationFrame(animate);
      const dt = Math.min(clock.getDelta(), 0.05);
      const elapsed = clock.getElapsedTime();

      // Smoothly interpolate accent color
      targetColor.setHex(ACCENT_HEX[accentRef.current] ?? 0x38bdf8);
      icoMat.color.lerp(targetColor, 0.08);
      innerMat.color.lerp(targetColor, 0.08);
      ringMat1.color.lerp(targetColor, 0.08);
      starMat.color.lerp(targetColor, 0.08);

      // Decay click pulse
      pulseRef.current *= 0.92;
      const pulse = pulseRef.current;

      // Damped pointer & scroll
      smoothX += (pointerX - smoothX) * 0.05;
      smoothY += (pointerY - smoothY) * 0.05;
      smoothScroll += (scrollProgress - smoothScroll) * 0.06;

      const isMobile = window.innerWidth < 768;
      const baseOffsetX = isMobile ? 0 : 3.2;

      // Scroll-driven 3D camera fly-through
      camera.position.x = smoothX * 2.2;
      camera.position.y = -smoothY * 1.6 - smoothScroll * 2.4;
      camera.position.z = 14 - smoothScroll * 20;
      camera.lookAt(smoothX * 0.6, -smoothScroll * 1.8, -6 - smoothScroll * 16);

      // Core artifact positioning & mode-specific 3D motion
      const mode = modeRef.current;
      coreGroup.position.x = baseOffsetX - smoothScroll * (isMobile ? 0 : 4.5);
      coreGroup.position.y = (isMobile ? 1.2 : 0) - smoothScroll * 2.2;
      coreGroup.position.z = -smoothScroll * 10;

      const scaleBoost = 1 + pulse * 0.16;
      coreGroup.scale.setScalar(scaleBoost);

      const spinBoost = 1 + pulse * 3.5;
      icoMesh.rotation.y += dt * 0.28 * spinBoost;
      icoMesh.rotation.x += dt * 0.16 * spinBoost;
      innerMesh.rotation.y -= dt * 0.55 * spinBoost;
      innerMesh.rotation.z += dt * 0.32 * spinBoost;
      ring1.rotation.z += dt * 0.35 * spinBoost;
      ring2.rotation.z -= dt * 0.24 * spinBoost;

      if (mode === 'warp') {
        icoMat.opacity = 0.14;
        ringMat1.opacity = 0.22;
        const posAttr = starGeo.getAttribute('position') as THREE.BufferAttribute;
        const arr = posAttr.array as Float32Array;
        for (let i = 0; i < particleCount; i++) {
          const idx = i * 3;
          arr[idx + 2] += dt * (14 + pulse * 24);
          if (arr[idx + 2] > 20) arr[idx + 2] = -45;
        }
        posAttr.needsUpdate = true;
      } else if (mode === 'nebula') {
        icoMat.opacity = 0.2;
        ringMat1.opacity = 0.34;
        stars.rotation.z = elapsed * 0.06;
        stars.rotation.y = Math.sin(elapsed * 0.18) * 0.25 + smoothX * 0.18;
      } else if (mode === 'constellation') {
        icoMat.opacity = 0.42;
        ringMat1.opacity = 0.18;
        stars.rotation.y = elapsed * 0.03 + smoothX * 0.22;
        stars.rotation.x = smoothY * 0.14;
      } else {
        icoMat.opacity = 0.28;
        ringMat1.opacity = 0.42;
        stars.rotation.y = elapsed * 0.025 + smoothX * 0.15;
        stars.rotation.x = smoothY * 0.1;
      }

      dust.rotation.y = -elapsed * 0.015;
      renderer.render(scene, camera);
    };

    animate();

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('scroll', updateScroll);
      window.removeEventListener('resize', onResize);
      icoGeo.dispose();
      icoMat.dispose();
      innerGeo.dispose();
      innerMat.dispose();
      ringGeo1.dispose();
      ringMat1.dispose();
      ringGeo2.dispose();
      ringMat2.dispose();
      starGeo.dispose();
      starMat.dispose();
      dustGeo.dispose();
      dustMat.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[1] overflow-hidden"
    />
  );
}
