import { useEffect, useId, useRef, type KeyboardEvent, type ReactNode } from 'react';
import '../styles/parts.css';

export type ModalProps = { terbuka: boolean; judul: string; onTutup: () => void; children: ReactNode; aksi?: ReactNode };
const FOKUS = 'button:not(:disabled), [href], input:not(:disabled), select, textarea, [tabindex]:not([tabindex="-1"])';

/** Jebakan fokus + Esc menutup; fokus kembali ke pemicu. */
export function Modal({ terbuka, judul, onTutup, children, aksi }: ModalProps) {
  const ref = useRef<HTMLDivElement>(null);
  const id = useId();
  useEffect(() => {
    if (!terbuka) return;
    const pemicu = document.activeElement as HTMLElement | null;
    (ref.current?.querySelector<HTMLElement>(FOKUS) ?? ref.current)?.focus();
    return () => pemicu?.focus();
  }, [terbuka]);
  if (!terbuka) return null;
  const tekan = (e: KeyboardEvent) => {
    if (e.key === 'Escape') { e.stopPropagation(); onTutup(); return; }
    if (e.key !== 'Tab') return;
    const f = [...(ref.current?.querySelectorAll<HTMLElement>(FOKUS) ?? [])];
    if (!f.length) { e.preventDefault(); return; }
    const a = document.activeElement;
    if (e.shiftKey && (a === f[0] || a === ref.current)) { e.preventDefault(); f[f.length - 1].focus(); }
    else if (!e.shiftKey && a === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
  };
  return (
    <div className="modal-latar" onKeyDown={tekan}>
      <div ref={ref} className="modal" role="dialog" aria-modal="true" aria-labelledby={id} tabIndex={-1}>
        <h2 id={id} className="modal__judul">{judul}</h2>
        <div>{children}</div>
        {aksi && <div className="modal__aksi">{aksi}</div>}
      </div>
    </div>
  );
}
