import { OrbitalSphereBackground } from '@designcodeio/threeui/components/OrbitalSphereBackground';
import type { AccentTheme } from '@portfolio/shared-types';

const THEME_HUE: Record<AccentTheme, number> = {
  cyan: 199,
  blue: 217,
  violet: 258,
  emerald: 160,
};

export default function ThreeUiHeroScene({
  accentTheme,
  overlay = false,
}: {
  accentTheme: AccentTheme;
  overlay?: boolean;
}) {
  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 overflow-hidden ${
        overlay ? 'opacity-65 mix-blend-screen' : 'opacity-80'
      }`}
    >
      <OrbitalSphereBackground
        className="h-full w-full"
        hue={THEME_HUE[accentTheme] ?? 199}
        speed={0.52}
        particleOpacity={overlay ? 0.72 : 0.68}
        orbitOpacity={0.32}
        haloOpacity={0.26}
        scale={1.1}
      />
      <div className="absolute inset-0 bg-gradient-to-t from-canvas via-canvas/25 to-canvas/55" />
    </div>
  );
}
