/**
 * Decorative, interactive 3D globe. Loaded lazily so Three.js never ships in the entry bundle.
 *
 * What it draws: a graticule, a procedural dot field and glowing markers at the
 * centre of each country in DataAtlas. It does NOT draw country borders yet; those need the
 * Natural Earth dataset (planned for World Pulse). It is decorative, not a navigation map.
 */
import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { countries } from '../../engines/comparison/metrics';
import { formatCompact } from '../../engines/statistics/format';
import { useReducedMotion } from '../../hooks/useReducedMotion';

interface Props {
  onUnsupported?: () => void;
}

function latLngToVec3(lat: number, lng: number, r: number): THREE.Vector3 {
  const phi = ((90 - lat) * Math.PI) / 180;
  const theta = ((lng + 180) * Math.PI) / 180;
  return new THREE.Vector3(-r * Math.sin(phi) * Math.cos(theta), r * Math.cos(phi), r * Math.sin(phi) * Math.sin(theta));
}

function readColor(name: string, fallback: string): THREE.Color {
  const raw = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  const parts = raw.split(/\s+/).map(Number);
  if (parts.length === 3 && parts.every((n) => Number.isFinite(n))) return new THREE.Color(parts[0] / 255, parts[1] / 255, parts[2] / 255);
  return new THREE.Color(fallback);
}

export default function InteractiveGlobe({ onUnsupported }: Props) {
  const mountRef = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const [tip, setTip] = useState<{ name: string; detail: string; x: number; y: number } | null>(null);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' });
    } catch {
      onUnsupported?.();
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    mount.appendChild(renderer.domElement);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.touchAction = 'pan-y'; // let the page scroll vertically on touch devices

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 50);
    camera.position.set(0, 0, 3.6);

    const accent = readColor('--c-accent', '#22d3ee');
    const warm = readColor('--c-warm', '#ff9f2e');

    const globe = new THREE.Group();
    globe.rotation.set(0.35, 1.0, 0);
    scene.add(globe);

    const disposables: { dispose: () => void }[] = [];
    const track = <T extends { dispose: () => void }>(x: T): T => {
      disposables.push(x);
      return x;
    };

    // Dark core
    const core = new THREE.Mesh(track(new THREE.SphereGeometry(0.985, 64, 64)), track(new THREE.MeshBasicMaterial({ color: 0x061226 })));
    globe.add(core);

    // Graticule every 20 degrees
    const gratPts: number[] = [];
    const seg = 64;
    for (let lat = -80; lat <= 80; lat += 20) {
      for (let i = 0; i < seg; i++) {
        const a = latLngToVec3(lat, (i / seg) * 360 - 180, 1);
        const b = latLngToVec3(lat, ((i + 1) / seg) * 360 - 180, 1);
        gratPts.push(a.x, a.y, a.z, b.x, b.y, b.z);
      }
    }
    for (let lng = -180; lng < 180; lng += 20) {
      for (let i = 0; i < seg; i++) {
        const a = latLngToVec3(-90 + (i / seg) * 180, lng, 1);
        const b = latLngToVec3(-90 + ((i + 1) / seg) * 180, lng, 1);
        gratPts.push(a.x, a.y, a.z, b.x, b.y, b.z);
      }
    }
    const gratGeo = track(new THREE.BufferGeometry());
    gratGeo.setAttribute('position', new THREE.Float32BufferAttribute(gratPts, 3));
    globe.add(new THREE.LineSegments(gratGeo, track(new THREE.LineBasicMaterial({ color: accent, transparent: true, opacity: 0.22 }))));

    // Procedural dot field (Fibonacci sphere): decorative texture, not land data.
    const N = 2600;
    const dots = new Float32Array(N * 3);
    const golden = Math.PI * (3 - Math.sqrt(5));
    for (let i = 0; i < N; i++) {
      const y = 1 - (i / (N - 1)) * 2;
      const r = Math.sqrt(1 - y * y);
      const t = golden * i;
      dots[i * 3] = Math.cos(t) * r * 1.003;
      dots[i * 3 + 1] = y * 1.003;
      dots[i * 3 + 2] = Math.sin(t) * r * 1.003;
    }
    const dotGeo = track(new THREE.BufferGeometry());
    dotGeo.setAttribute('position', new THREE.BufferAttribute(dots, 3));
    globe.add(new THREE.Points(dotGeo, track(new THREE.PointsMaterial({ color: accent, size: 0.011, transparent: true, opacity: 0.55, sizeAttenuation: true }))));

    // Country markers
    const markerVecs = countries.map((c) => latLngToVec3(c.lat, c.lng, 1.012));
    const mPos = new Float32Array(markerVecs.length * 3);
    markerVecs.forEach((v, i) => v.toArray(mPos, i * 3));
    const mGeo = track(new THREE.BufferGeometry());
    mGeo.setAttribute('position', new THREE.BufferAttribute(mPos, 3));
    globe.add(new THREE.Points(mGeo, track(new THREE.PointsMaterial({ color: warm, size: 0.034, transparent: true, opacity: 0.95, sizeAttenuation: true }))));

    // Atmosphere glow (fresnel)
    const atmosphere = new THREE.Mesh(
      track(new THREE.SphereGeometry(1.14, 64, 64)),
      track(
        new THREE.ShaderMaterial({
          transparent: true,
          side: THREE.BackSide,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          uniforms: { glow: { value: new THREE.Vector3(accent.r, accent.g, accent.b) } },
          vertexShader: 'varying vec3 vN; void main(){ vN = normalize(normalMatrix * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
          fragmentShader: 'uniform vec3 glow; varying vec3 vN; void main(){ float i = pow(max(0.0, 0.72 - dot(vN, vec3(0.0,0.0,1.0))), 3.0); gl_FragColor = vec4(glow, 1.0) * i * 1.4; }',
        }),
      ),
    );
    scene.add(atmosphere);

    // Ambient particles
    const P = 380;
    const pp = new Float32Array(P * 3);
    for (let i = 0; i < P; i++) {
      const rr = 1.5 + Math.random() * 1.6;
      const u = Math.random() * 2 - 1;
      const th = Math.random() * Math.PI * 2;
      const s = Math.sqrt(1 - u * u);
      pp[i * 3] = rr * s * Math.cos(th);
      pp[i * 3 + 1] = rr * u;
      pp[i * 3 + 2] = rr * s * Math.sin(th);
    }
    const pGeo = track(new THREE.BufferGeometry());
    pGeo.setAttribute('position', new THREE.BufferAttribute(pp, 3));
    const particles = new THREE.Points(pGeo, track(new THREE.PointsMaterial({ color: 0xffffff, size: 0.012, transparent: true, opacity: 0.45, sizeAttenuation: true })));
    scene.add(particles);

    // Sizing
    const resize = () => {
      const w = mount.clientWidth || 1;
      const h = mount.clientHeight || 1;
      renderer.setSize(w, h, false);
      renderer.domElement.style.width = '100%';
      renderer.domElement.style.height = '100%';
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderOnce();
    };

    // Rendering: a continuous loop, or on-demand when reduced motion is requested.
    let raf = 0;
    let visible = true;
    let dragging = false;
    const renderOnce = () => renderer.render(scene, camera);
    const loop = () => {
      raf = requestAnimationFrame(loop);
      if (!visible || document.hidden) return;
      if (!dragging) globe.rotation.y += 0.0016;
      particles.rotation.y -= 0.0004;
      renderOnce();
    };
    if (!reduced) loop();

    const ro = new ResizeObserver(resize);
    ro.observe(mount);
    const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting), { threshold: 0 });
    io.observe(mount);
    resize();

    // Pointer interaction: drag to rotate, hover/tap a marker to read it.
    let lastX = 0;
    let lastY = 0;
    const el = renderer.domElement;
    const tmp = new THREE.Vector3();

    const pick = (clientX: number, clientY: number) => {
      const rect = el.getBoundingClientRect();
      let best = -1;
      let bestD = 20;
      globe.updateMatrixWorld();
      markerVecs.forEach((v, i) => {
        tmp.copy(v).applyMatrix4(globe.matrixWorld);
        if (tmp.z < 0.25) return; // on the far side
        tmp.project(camera);
        const px = ((tmp.x + 1) / 2) * rect.width + rect.left;
        const py = ((1 - tmp.y) / 2) * rect.height + rect.top;
        const d = Math.hypot(px - clientX, py - clientY);
        if (d < bestD) {
          bestD = d;
          best = i;
        }
      });
      if (best < 0) return setTip(null);
      const c = countries[best];
      setTip({
        name: c.name,
        detail: c.population != null ? `${formatCompact(c.population)} people` : 'No population data',
        x: clientX - rect.left,
        y: clientY - rect.top,
      });
    };

    const onDown = (e: PointerEvent) => {
      dragging = true;
      lastX = e.clientX;
      lastY = e.clientY;
      el.setPointerCapture(e.pointerId);
      pick(e.clientX, e.clientY);
    };
    const onMove = (e: PointerEvent) => {
      if (dragging) {
        globe.rotation.y += (e.clientX - lastX) * 0.006;
        globe.rotation.x = Math.max(-1.2, Math.min(1.2, globe.rotation.x + (e.clientY - lastY) * 0.006));
        lastX = e.clientX;
        lastY = e.clientY;
        setTip(null);
        if (reduced) renderOnce();
      } else {
        pick(e.clientX, e.clientY);
      }
    };
    const onUp = (e: PointerEvent) => {
      dragging = false;
      if (el.hasPointerCapture(e.pointerId)) el.releasePointerCapture(e.pointerId);
    };
    const onLeave = () => setTip(null);
    el.addEventListener('pointerdown', onDown);
    el.addEventListener('pointermove', onMove);
    el.addEventListener('pointerup', onUp);
    el.addEventListener('pointercancel', onUp);
    el.addEventListener('pointerleave', onLeave);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      el.removeEventListener('pointerdown', onDown);
      el.removeEventListener('pointermove', onMove);
      el.removeEventListener('pointerup', onUp);
      el.removeEventListener('pointercancel', onUp);
      el.removeEventListener('pointerleave', onLeave);
      disposables.forEach((d) => d.dispose());
      renderer.dispose();
      if (el.parentNode === mount) mount.removeChild(el);
    };
  }, [reduced, onUnsupported]);

  return (
    <div ref={mountRef} className="relative h-full w-full cursor-grab active:cursor-grabbing" role="img" aria-label="Decorative interactive 3D globe. Drag to rotate; orange markers show the countries in DataAtlas.">
      {tip && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-[130%] whitespace-nowrap rounded-lg border border-accent/40 bg-elev/95 px-3 py-1.5 text-xs shadow-lg"
          style={{ left: tip.x, top: tip.y }}
        >
          <strong className="text-ink">{tip.name}</strong> <span className="text-muted">· {tip.detail}</span>
        </div>
      )}
    </div>
  );
}
