import { useState } from 'react';
import { Info, X } from 'lucide-react';

/**
 * Small info icon that reveals an explanatory bubble for a dashboard metric.
 *
 * variant="inline" (default): popup anchored to the icon (hover on desktop, tap to
 * toggle on touch). Only safe inside containers WITHOUT `overflow: hidden` — the
 * popup escapes vertically and gets clipped otherwise.
 *
 * variant="modal": tap opens a small dialog centered in the viewport with a backdrop.
 * Use this inside clipped/overflow-hidden containers (e.g. `.stat-card`, which hides
 * overflow for its hover gradient-bar effect) where an anchored popup would be cut off.
 */
export default function MetricTooltip({ text, className = '', position = 'top', variant = 'inline' }) {
  const [open, setOpen] = useState(false);

  if (variant === 'modal') {
    return (
      <>
        <button
          type="button"
          onClick={(e) => { e.stopPropagation(); setOpen(true); }}
          className={`text-slate-300 hover:text-slate-500 transition-colors cursor-help ${className}`}
          aria-label="Penjelasan"
        >
          <Info className="w-3 h-3" />
        </button>
        {open && (
          <div
            className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-950/50"
            onClick={(e) => { e.stopPropagation(); setOpen(false); }}
          >
            <div
              className="w-full max-w-xs rounded-2xl bg-slate-800 text-white text-[12px] leading-relaxed p-4 shadow-2xl relative"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="absolute top-2.5 right-2.5 text-slate-400 hover:text-white"
                aria-label="Tutup"
              >
                <X className="w-3.5 h-3.5" />
              </button>
              <p className="pr-4">{text}</p>
            </div>
          </div>
        )}
      </>
    );
  }

  const positionClass = position === 'bottom' ? 'top-full mt-2' : 'bottom-full mb-2';

  return (
    <span className={`relative inline-flex group ${className}`}>
      <button
        type="button"
        onClick={(e) => { e.stopPropagation(); setOpen((v) => !v); }}
        onBlur={() => setOpen(false)}
        className="text-slate-300 hover:text-slate-500 transition-colors cursor-help"
        aria-label="Penjelasan"
      >
        <Info className="w-3 h-3" />
      </button>
      <span
        className={`absolute z-20 ${positionClass} left-1/2 -translate-x-1/2 w-56 rounded-xl bg-slate-800 text-white text-[11px] leading-relaxed py-2.5 px-3 shadow-xl transition-opacity pointer-events-none normal-case font-normal tracking-normal ${
          open ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
        }`}
      >
        {text}
      </span>
    </span>
  );
}
