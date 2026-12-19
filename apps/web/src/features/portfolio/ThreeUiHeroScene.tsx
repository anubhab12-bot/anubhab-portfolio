import { OrbitalSphereBackground } from '@designcodeio/threeui/components/OrbitalSphereBackground';
import type { AccentTheme } from '@portfolio/shared-types';

const THEME_HUE: Record<AccentTheme, number> = {
  cyan: 199,
  blue: 217,
  violet: 258,
  emerald: 160,
};

export default function ThreeUiHeroScene({ accentTheme }: { accentTheme: AccentTheme }) {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden opacity-75"
    >
      <OrbitalSphereBackground
        className="h-full w-full"
        hue={THEME_HUE[accentTheme] ?? 199}
        speed={0.45}
        particleOpacity={0.65}
        orbitOpacity={0.28}
        haloOpacity={0.22}
        scale={1.08}
      />
      <div className="absolute inset-0 bg-gradient-to-t from-canvas via-canvas/30 to-canvas/60" />
    </div>
  );
}
