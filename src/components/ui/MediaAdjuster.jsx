import { useRef, useState } from 'react';
import { Move, ZoomIn, ZoomOut, RotateCcw, Maximize2, Minimize2 } from 'lucide-react';
import { resolveFileUrl } from '../../services/api';

export const DEFAULT_LOGO_ADJUST = { zoom: 1, x: 50, y: 50, fit: 'contain' };
export const DEFAULT_BANNER_ADJUST = { zoom: 1, x: 50, y: 50, fit: 'cover' };

export function getMediaStyle(adjust, defaultFit = 'cover') {
  const z = Number(adjust?.zoom);
  const zoom = Number.isFinite(z) ? Math.min(2.5, Math.max(0.5, z)) : 1;
  const x = Number.isFinite(Number(adjust?.x)) ? Math.min(100, Math.max(0, Number(adjust.x))) : 50;
  const y = Number.isFinite(Number(adjust?.y)) ? Math.min(100, Math.max(0, Number(adjust.y))) : 50;
  const fit = adjust?.fit === 'cover' || adjust?.fit === 'contain' ? adjust.fit : defaultFit;
  return {
    objectFit: fit,
    objectPosition: `${x}% ${y}%`,
    transform: `scale(${zoom})`,
    transformOrigin: `${x}% ${y}%`,
  };
}

export default function MediaAdjuster({
  src,
  variant = 'banner', // 'logo' | 'banner'
  value,
  onChange,
  label,
}) {
  const defaults = variant === 'logo' ? DEFAULT_LOGO_ADJUST : DEFAULT_BANNER_ADJUST;
  const current = {
    zoom: Number.isFinite(Number(value?.zoom)) ? Number(value.zoom) : defaults.zoom,
    x: Number.isFinite(Number(value?.x)) ? Number(value.x) : defaults.x,
    y: Number.isFinite(Number(value?.y)) ? Number(value.y) : defaults.y,
    fit: value?.fit === 'cover' || value?.fit === 'contain' ? value.fit : defaults.fit,
  };

  const dragRef = useRef(null);
  const [dragging, setDragging] = useState(false);

  if (!src) return null;

  const resolved = resolveFileUrl(src);
  const update = (patch) => onChange?.({ ...current, ...patch });

  const handlePointerDown = (e) => {
    e.preventDefault();
    const rect = e.currentTarget.getBoundingClientRect();
    dragRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      origX: current.x,
      origY: current.y,
      width: rect.width || 1,
      height: rect.height || 1,
    };
    setDragging(true);
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };

  const handlePointerMove = (e) => {
    if (!dragRef.current) return;
    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;
    const sensitivity = 100 / Math.max(0.75, current.zoom);
    const nextX = Math.min(100, Math.max(0, dragRef.current.origX - (dx / dragRef.current.width) * sensitivity));
    const nextY = Math.min(100, Math.max(0, dragRef.current.origY - (dy / dragRef.current.height) * sensitivity));
    update({ x: Number(nextX.toFixed(1)), y: Number(nextY.toFixed(1)) });
  };

  const handlePointerUp = () => {
    dragRef.current = null;
    setDragging(false);
  };

  return (
    <div className="p-3.5 rounded-2xl border border-[var(--border)] bg-[var(--card)] space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-[12px] font-bold text-[var(--text-primary)]">
          <Move className="w-3.5 h-3.5 text-[#6C63FF]" />
          <span>{label || (variant === 'logo' ? 'Adjust Logo Position & Zoom' : 'Adjust Banner Position & Zoom')}</span>
        </div>
        <button
          type="button"
          onClick={() => update(defaults)}
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-[var(--border)] bg-[var(--surface)] text-[11px] font-semibold hover:border-[#6C63FF]/50 cursor-pointer"
        >
          <RotateCcw className="w-3 h-3" /> Reset
        </button>
      </div>

      {/* Interactive Drag Preview */}
      <div className="flex justify-center">
        <div
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          className={`relative overflow-hidden select-none touch-none border-2 border-[var(--border)] bg-white dark:bg-zinc-900 shadow-inner ${
            variant === 'logo'
              ? 'w-32 h-32 rounded-[26px] p-1.5'
              : 'w-full h-40 sm:h-44 rounded-xl'
          } ${dragging ? 'cursor-grabbing border-[#6C63FF]' : 'cursor-grab'}`}
          title="Drag to reposition"
        >
          <img
            src={resolved}
            alt={variant === 'logo' ? 'Logo preview' : 'Banner preview'}
            draggable={false}
            style={getMediaStyle(current, defaults.fit)}
            className="w-full h-full pointer-events-none select-none transition-none"
          />
          <span className="absolute bottom-1.5 right-1.5 px-2 py-0.5 rounded-full bg-black/60 text-white text-[9.5px] font-bold backdrop-blur-xs pointer-events-none">
            Drag
          </span>
        </div>
      </div>

      {/* Controls: Fit/Fill + Zoom Slider + X/Y Fine Sliders */}
      <div className="space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex p-0.5 rounded-xl bg-[var(--surface)] border border-[var(--border)] text-[11px] font-bold">
            <button
              type="button"
              onClick={() => update({ fit: 'contain' })}
              className={`px-2.5 py-1 rounded-lg inline-flex items-center gap-1 cursor-pointer transition ${
                current.fit === 'contain'
                  ? 'bg-[#6C63FF] text-white'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              <Minimize2 className="w-3 h-3" /> Fit Full
            </button>
            <button
              type="button"
              onClick={() => update({ fit: 'cover' })}
              className={`px-2.5 py-1 rounded-lg inline-flex items-center gap-1 cursor-pointer transition ${
                current.fit === 'cover'
                  ? 'bg-[#6C63FF] text-white'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              <Maximize2 className="w-3 h-3" /> Fill Frame
            </button>
          </div>

          <span className="text-[11px] font-semibold text-[var(--text-secondary)]">
            Zoom: <strong className="text-[var(--text-primary)]">{Math.round(current.zoom * 100)}%</strong>
          </span>
        </div>

        {/* Zoom Control */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => update({ zoom: Math.max(0.5, Number((current.zoom - 0.1).toFixed(2))) })}
            className="w-7 h-7 rounded-lg border border-[var(--border)] bg-[var(--surface)] flex items-center justify-center hover:border-[#6C63FF]/50 cursor-pointer shrink-0"
            title="Zoom out"
          >
            <ZoomOut className="w-3.5 h-3.5" />
          </button>
          <input
            type="range"
            min="0.5"
            max="2.5"
            step="0.05"
            value={current.zoom}
            onChange={(e) => update({ zoom: Number(e.target.value) })}
            className="flex-1 accent-[#6C63FF] cursor-pointer"
          />
          <button
            type="button"
            onClick={() => update({ zoom: Math.min(2.5, Number((current.zoom + 0.1).toFixed(2))) })}
            className="w-7 h-7 rounded-lg border border-[var(--border)] bg-[var(--surface)] flex items-center justify-center hover:border-[#6C63FF]/50 cursor-pointer shrink-0"
            title="Zoom in"
          >
            <ZoomIn className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* X / Y Position Sliders */}
        <div className="grid grid-cols-2 gap-3 text-[10.5px] text-[var(--text-secondary)]">
          <label className="space-y-1">
            <div className="flex justify-between">
              <span>Horizontal (Left / Right)</span>
              <span className="font-bold text-[var(--text-primary)]">{Math.round(current.x)}%</span>
            </div>
            <input
              type="range"
              min="0"
              max="100"
              step="1"
              value={current.x}
              onChange={(e) => update({ x: Number(e.target.value) })}
              className="w-full accent-[#6C63FF] cursor-pointer"
            />
          </label>
          <label className="space-y-1">
            <div className="flex justify-between">
              <span>Vertical (Up / Down)</span>
              <span className="font-bold text-[var(--text-primary)]">{Math.round(current.y)}%</span>
            </div>
            <input
              type="range"
              min="0"
              max="100"
              step="1"
              value={current.y}
              onChange={(e) => update({ y: Number(e.target.value) })}
              className="w-full accent-[#6C63FF] cursor-pointer"
            />
          </label>
        </div>
      </div>
    </div>
  );
}
