import { Suspense, lazy, useCallback, useEffect, useState } from 'react';

// Dynamic import: Three.js is only downloaded on pages that mount this component.
const InteractiveGlobe = lazy(() => import('./InteractiveGlobe'));

/** Static fallback used while loading, when WebGL is unavailable, or on error. */
export function GlobeFallback() {
  return (
    <svg viewBox="-110 -110 220 220" className="h-full w-full" role="img" aria-label="Decorative globe illustration">
      <defs>
        <radialGradient id="gf-glow" cx="50%" cy="50%" r="50%">
          <stop offset="70%" stopColor="rgb(var(--c-accent))" stopOpacity="0" />
          <stop offset="100%" stopColor="rgb(var(--c-accent))" stopOpacity="0.35" />
        </radialGradient>
      </defs>
      <circle r="104" fill="url(#gf-glow)" />
      <circle r="88" fill="rgb(var(--c-elev))" stroke="rgb(var(--c-accent) / 0.6)" strokeWidth="1.2" />
      {[-60, -30, 0, 30, 60].map((lat) => {
        const y = Math.sin((lat * Math.PI) / 180) * 88;
        const rx = Math.cos((lat * Math.PI) / 180) * 88;
        return <ellipse key={lat} cx="0" cy={y} rx={rx} ry={rx * 0.12} fill="none" stroke="rgb(var(--c-accent) / 0.25)" />;
      })}
      {[0, 30, 60, 90, 120, 150].map((a) => (
        <ellipse key={a} rx={88 * Math.abs(Math.cos((a * Math.PI) / 180))} ry="88" fill="none" stroke="rgb(var(--c-accent) / 0.25)" />
      ))}
    </svg>
  );
}

/** Renders the 3D globe when WebGL works, otherwise a static illustration. */
export function GlobeStage() {
  const [failed, setFailed] = useState(false);
  const [canGL, setCanGL] = useState(true);

  useEffect(() => {
    try {
      const c = document.createElement('canvas');
      setCanGL(!!(c.getContext('webgl2') || c.getContext('webgl')));
    } catch {
      setCanGL(false);
    }
  }, []);

  const onUnsupported = useCallback(() => setFailed(true), []);

  if (!canGL || failed) return <GlobeFallback />;
  return (
    <Suspense fallback={<GlobeFallback />}>
      <InteractiveGlobe onUnsupported={onUnsupported} />
    </Suspense>
  );
}
