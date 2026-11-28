import { useLayoutEffect, useRef, type ReactNode, type Ref } from 'react';
import type { Hit } from './contoh.js';
import './gedung.css';

export type KanvasRuanganProps = {
  /** Ukuran gambar ruangan (piksel kanvas); kotak ketuk dan popover memakai satuan yang sama. */
  lebar: number;
  tinggi: number;
  label: string;
  kanvasRef?: Ref<HTMLCanvasElement>;
  hit: Hit[];
  /** id kotak yang popovernya terbuka. */
  aktif?: string | null;
  onHit: (id: string) => void;
  /** Popover (PopoverLantai / PopoverOrang), diletakkan di lapisan atas. */
  children?: ReactNode;
};

const persen = (n: number, dari: number) => `${(n / dari) * 100}%`;

/** Gaya dinamis lewat CSSOM (CSP style-src self: tanpa atribut style). */
export function useLetak<T extends HTMLElement>(set: (s: CSSStyleDeclaration) => void, deps: unknown[]) {
  const ref = useRef<T>(null);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useLayoutEffect(() => { if (ref.current) set(ref.current.style); }, deps);
  return ref;
}

function KotakHit({ h, lebar, tinggi, aktif, onHit }: { h: Hit; lebar: number; tinggi: number; aktif: boolean; onHit: (id: string) => void }) {
  const ref = useLetak<HTMLButtonElement>((s) => {
    s.left = persen(h.x + h.w / 2, lebar); s.top = persen(h.y + h.h / 2, tinggi); s.width = persen(h.w, lebar); s.height = persen(h.h, tinggi);
  }, [h.x, h.y, h.w, h.h, lebar, tinggi]);
  return <button ref={ref} type="button" className="ruang__hit" aria-label={h.label} aria-expanded={aktif} onClick={() => onHit(h.id)} />;
}

/** Slot kanvas ruangan (digambar fe-render-ruangan) + lapisan tombol ketuk yang bisa difokus. */
export function KanvasRuangan({ lebar, tinggi, label, kanvasRef, hit, aktif = null, onHit, children }: KanvasRuanganProps) {
  const ref = useLetak<HTMLDivElement>((s) => { s.aspectRatio = `${lebar} / ${tinggi}`; s.maxWidth = `${lebar}px`; }, [lebar, tinggi]);
  return (
    <div ref={ref} className="ruang">
      <canvas ref={kanvasRef} className="ruang__kanvas" width={lebar} height={tinggi} role="img" aria-label={label} />
      <div className="ruang__lapis">
        {hit.map((h) => <KotakHit key={h.id} h={h} lebar={lebar} tinggi={tinggi} aktif={aktif === h.id} onHit={onHit} />)}
        {children}
      </div>
    </div>
  );
}

/** Letak popover dalam satuan gambar ruangan; dipakai PopoverLantai dan PopoverOrang. */
export function useLetakPopover(x: number, y: number, lebar: number, tinggi: number) {
  return useLetak<HTMLDivElement>((s) => { s.left = persen(x, lebar); s.top = persen(y, tinggi); }, [x, y, lebar, tinggi]);
}
