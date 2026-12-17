import { useId } from 'react';
import { RotateCcw } from 'lucide-react';

interface Props {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  defaultValue: number;
  onChange: (v: number) => void;
  format?: (v: number) => string;
  hint?: string;
}

/** Native range input (keyboard and touch friendly) with a live value and a reset button. */
export function SimulationSlider({ label, value, min, max, step, defaultValue, onChange, format = String, hint }: Props) {
  const id = useId();
  return (
    <div className="glass-flat p-4">
      <div className="flex items-center justify-between gap-3">
        <label htmlFor={id} className="text-sm font-semibold">
          {label}
        </label>
        <output htmlFor={id} className="rounded-md bg-accent/15 px-2.5 py-1 font-mono text-sm font-bold text-accent">
          {format(value)}
        </output>
      </div>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        aria-valuetext={format(value)}
        onChange={(e) => onChange(Number(e.target.value))}
        className="mt-2"
      />
      <div className="flex items-center justify-between text-xs text-muted">
        <span>{format(min)}</span>
        {hint && <span className="mx-2 text-center">{hint}</span>}
        <span>{format(max)}</span>
      </div>
      <button type="button" className="mt-2 inline-flex items-center gap-1 text-xs text-muted hover:text-accent" onClick={() => onChange(defaultValue)} disabled={value === defaultValue}>
        <RotateCcw size={12} aria-hidden="true" /> Reset to {format(defaultValue)}
      </button>
    </div>
  );
}
