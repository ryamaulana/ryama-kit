import { useEffect, useRef } from 'react';
import { EvidenceMedia, kindLabelOf, type ReviewItem } from './EvidenceCard.js';
import './review.css';

export interface LightboxProps {
  /** Hanya item yang bisa dibuka, berurutan. */
  items: ReviewItem[];
  /** Posisi item yang tampil; null = tertutup. */
  index: number | null;
  onIndexChange: (index: number) => void;
  onClose: () => void;
}

/** Lihat penuh: dialog asli (fokus terkurung, Esc menutup), Sebelumnya/Berikutnya berputar, panah kiri/kanan. */
export function Lightbox({ items, index, onIndexChange, onClose }: LightboxProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const item = index === null ? null : items[index];
  const N = items.length;

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (item && !d.open) d.showModal();
    if (!item && d.open) d.close();
  }, [item]);

  const go = (dir: 1 | -1) => { if (index !== null && N > 0) onIndexChange((index + dir + N) % N); };

  return (
    <dialog
      ref={ref}
      className="rv-view"
      aria-labelledby="rv-v-title"
      onClose={onClose}
      onClick={(e) => { if (e.target === ref.current) ref.current?.close(); }}
      onKeyDown={(e) => {
        if (e.key === 'ArrowRight') { e.preventDefault(); go(1); }
        if (e.key === 'ArrowLeft') { e.preventDefault(); go(-1); }
      }}
    >
      {item && (
        <>
          <div className="rv-v-head">
            <h2 id="rv-v-title">Item {item.index}: {item.title}</h2>
            <span>{item.agent}, {kindLabelOf(item).toLowerCase()}</span>
            <button className="btn rv-quiet" type="button" onClick={() => ref.current?.close()}>Tutup</button>
          </div>
          <div className="rv-v-body">
            <div className={`rv-v-media rv-v-media--${item.evidence.kind}`}><EvidenceMedia body={item.evidence} full /></div>
          </div>
          <div className="rv-v-foot">
            <p>{item.description}</p>
            <span className="vh" role="status">{index! + 1} dari {N}</span>
            <button className="btn" type="button" onClick={() => go(-1)}>Sebelumnya</button>
            <button className="btn" type="button" onClick={() => go(1)}>Berikutnya</button>
          </div>
        </>
      )}
    </dialog>
  );
}
