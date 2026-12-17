import { useCallback, useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { dotGrid } from '../../engines/visualization/numberEngine';
import { formatFull } from '../../engines/statistics/format';

const SIDE = 800; // internal canvas resolution
const CELLS_PER_SIDE = 100; // 100 x 100 = 10,000 cells
const BLOCK = 10; // cells per block side, so the grid reads as 100 blocks of 100
const GAP = 6;

function readColors() {
  const cs = getComputedStyle(document.documentElement);
  const ch = (v: string) => `rgb(${cs.getPropertyValue(v).trim().replace(/\s+/g, ' ')})`;
  return { on: ch('--c-accent'), off: `rgb(${cs.getPropertyValue('--c-line').trim()} / 0.14)`, warm: ch('--c-warm') };
}

/**
 * Draws any positive number as a fixed 100×100 dot grid. If the number is larger than
 * 10,000, every dot stands for the same share of it (shown in the caption).
 * Reusable: it only needs a number.
 */
export function NumberVisualizer({ n, noun = 'items' }: { n: number; noun?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const grid = dotGrid(n);
  const [hover, setHover] = useState<string | null>(null);

  const draw = useCallback(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const { on, off } = readColors();
    ctx.clearRect(0, 0, SIDE, SIDE);
    const blocks = CELLS_PER_SIDE / BLOCK;
    const pitch = (SIDE - (blocks - 1) * GAP) / CELLS_PER_SIDE;
    const r = Math.max(1.2, pitch * 0.36);
    let i = 0;
    for (let row = 0; row < CELLS_PER_SIDE; row++) {
      for (let col = 0; col < CELLS_PER_SIDE; col++, i++) {
        const x = col * pitch + Math.floor(col / BLOCK) * GAP + pitch / 2;
        const y = row * pitch + Math.floor(row / BLOCK) * GAP + pitch / 2;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fillStyle = i < grid.filled ? on : off;
        ctx.fill();
      }
    }
  }, [grid.filled]);

  useEffect(() => {
    draw();
    // Repaint when the theme changes so the dots keep their contrast.
    const mo = new MutationObserver(draw);
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    return () => mo.disconnect();
  }, [draw]);

  const onMove = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const fx = (e.clientX - rect.left) / rect.width;
    const fy = (e.clientY - rect.top) / rect.height;
    const blocks = CELLS_PER_SIDE / BLOCK;
    const bx = Math.min(blocks - 1, Math.max(0, Math.floor(fx * blocks)));
    const by = Math.min(blocks - 1, Math.max(0, Math.floor(fy * blocks)));
    const blockIndex = by * blocks + bx;
    const perBlock = BLOCK * BLOCK * grid.perCell;
    const from = blockIndex * perBlock;
    setHover(`Block ${blockIndex + 1} of 100 holds ${grid.perCell === 1 ? 'items' : 'about'} ${formatFull(from + 1)} to ${formatFull(Math.min(n, from + perBlock))}.`);
  };

  const caption =
    grid.perCell === 1
      ? `Each dot is one ${noun === 'items' ? 'item' : noun.replace(/s$/, '')}. ${formatFull(grid.filled)} of 10,000 dots are filled.`
      : `Each dot stands for about ${formatFull(grid.perCell, grid.perCell < 10 ? 2 : 0)} ${noun}. All 10,000 dots together make ${formatFull(n)}.`;

  return (
    <figure>
      <canvas
        ref={ref}
        width={SIDE}
        height={SIDE}
        role="img"
        aria-label={`A 100 by 100 grid of dots representing ${formatFull(n)} ${noun}. ${caption}`}
        className="aspect-square w-full max-w-[560px] touch-none rounded-xl border border-line/15 bg-elev/60"
        onPointerMove={onMove}
        onPointerLeave={() => setHover(null)}
      />
      <figcaption className="mt-3 max-w-[560px] text-sm text-muted" aria-live="polite">
        <span className="block">{caption}</span>
        <span className="block min-h-[1.25rem] text-xs">{hover ?? 'Hover or touch the grid to see what each block of 100 dots holds.'}</span>
      </figcaption>
    </figure>
  );
}
