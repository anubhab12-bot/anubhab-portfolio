import { ConstellationField } from '@designcodeio/threeui/components/ConstellationField';
import { NebulaBackground } from '@designcodeio/threeui/components/NebulaBackground';
import { OrbitalSphereBackground } from '@designcodeio/threeui/components/OrbitalSphereBackground';
import { WarpFieldBackground } from '@designcodeio/threeui/components/WarpFieldBackground';
import type { AccentTheme } from '@portfolio/shared-types';
import type { MotionTheme } from './CinematicEffects';

const THEME_HUE: Record<AccentTheme, number> = {
  cyan: 199,
  blue: 217,
  violet: 258,
  emerald: 160,
};

export default function ThreeUiHeroScene({
  accentTheme,
  motionTheme = 'orbital',
  overlay = false,
}: {
  accentTheme: AccentTheme;
  motionTheme?: MotionTheme;
  overlay?: boolean;
}) {
  const hue = THEME_HUE[accentTheme] ?? 199;

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 overflow-hidden ${
        overlay ? 'opacity-65 mix-blend-screen' : 'opacity-80'
      }`}
    >
      {motionTheme === 'constellation' ? (
        <ConstellationField className="h-full w-full" variant="constellation-field" />
      ) : motionTheme === 'warp' ? (
        <WarpFieldBackground className="h-full w-full" />
      ) : motionTheme === 'nebula' ? (
        <NebulaBackground className="h-full w-full" mode="dark" hue={hue} />
      ) : (
        <OrbitalSphereBackground
          className="h-full w-full"
          hue={hue}
          speed={0.52}
          particleOpacity={overlay ? 0.72 : 0.68}
          orbitOpacity={0.32}
          haloOpacity={0.26}
          scale={1.1}
        />
      )}
      <div className="absolute inset-0 bg-gradient-to-t from-canvas via-canvas/25 to-canvas/55" />
    </div>
  );
}
