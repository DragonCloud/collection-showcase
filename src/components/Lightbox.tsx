import { useEffect, useRef } from 'react';
import { asset } from '../lib/asset';

interface Props {
  photos: string[];
  index: number;
  name: string;
  onIndex: (i: number) => void;
  onClose: () => void;
}

/** 照片燈箱：Esc 關閉、← → 切換、Tab 焦點鎖在燈箱內，關閉後焦點回到原按鈕；手機可左右滑動 */
export default function Lightbox({ photos, index, name, onIndex, onClose }: Props) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const touchX = useRef<number | null>(null);
  const count = photos.length;
  const go = (d: number) => onIndex((index + d + count) % count);

  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    closeRef.current?.focus();
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = overflow;
      previous?.focus();
    };
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'ArrowRight' && count > 1) {
        e.preventDefault();
        onIndex((index + 1) % count);
      } else if (e.key === 'ArrowLeft' && count > 1) {
        e.preventDefault();
        onIndex((index - 1 + count) % count);
      } else if (e.key === 'Tab' && dialogRef.current) {
        const focusables = dialogRef.current.querySelectorAll<HTMLElement>('button');
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [index, count, onClose, onIndex]);

  return (
    <div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-label={`${name} 照片 ${index + 1}／${count}`}
      className="fixed inset-0 z-50 flex animate-fade-in flex-col bg-ink-950/97 backdrop-blur-sm"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      onTouchStart={(e) => (touchX.current = e.touches[0].clientX)}
      onTouchEnd={(e) => {
        if (touchX.current === null || count < 2) return;
        const dx = e.changedTouches[0].clientX - touchX.current;
        if (Math.abs(dx) > 50) go(dx < 0 ? 1 : -1);
        touchX.current = null;
      }}
    >
      <div className="flex items-center justify-between px-5 py-4 text-sm text-paper-dim">
        <span aria-live="polite">
          {index + 1} ／ {count}
        </span>
        <button
          ref={closeRef}
          type="button"
          onClick={onClose}
          className="rounded-sm px-3 py-1.5 text-paper hover:text-gold"
          aria-label="關閉燈箱（Esc）"
        >
          關閉 ✕
        </button>
      </div>
      <div
        className="relative flex min-h-0 flex-1 items-center justify-center px-4 pb-8 sm:px-16"
        onClick={(e) => {
          if (e.target === e.currentTarget) onClose();
        }}
      >
        <img
          key={photos[index]}
          src={asset(photos[index])}
          alt={`${name}，照片 ${index + 1}`}
          className="max-h-full max-w-full animate-fade-in object-contain"
        />
        {count > 1 && (
          <>
            <button
              type="button"
              onClick={() => go(-1)}
              className="absolute left-2 top-1/2 -translate-y-1/2 rounded-full bg-ink-800/80 px-3.5 py-2 text-xl text-paper hover:text-gold sm:left-4"
              aria-label="上一張（←）"
            >
              ‹
            </button>
            <button
              type="button"
              onClick={() => go(1)}
              className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full bg-ink-800/80 px-3.5 py-2 text-xl text-paper hover:text-gold sm:right-4"
              aria-label="下一張（→）"
            >
              ›
            </button>
          </>
        )}
      </div>
    </div>
  );
}
