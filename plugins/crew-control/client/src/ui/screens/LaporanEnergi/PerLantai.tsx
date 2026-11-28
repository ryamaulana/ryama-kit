import type { Lantai } from './contoh.js';

/** Isi batang diatur lewat CSSOM (el.style), bukan atribut style: CSP style-src self. */
const isi = (porsi: number) => (el: HTMLElement | null) => { if (el) el.style.width = `${Math.min(100, Math.max(0, porsi))}%`; };

/** Token per agent (lantai), terbesar di atas. Terbesar ditandai kata "terbesar" + batang gelap; porsi = persen dari total fase. */
export function PerLantai({ lantai, boros, onPilih }: { lantai: Lantai[]; boros: boolean; onPilih?: (agent: string) => void }) {
  const urut = [...lantai].sort((a, b) => b.porsi - a.porsi);
  return (
    <ul className="lpr-lantai">
      {urut.map((l, i) => {
        const besar = i === 0;
        return (
          <li key={l.agent} className={`lpr-lantai__baris${besar ? ' lpr-lantai__baris--besar' : ''}${besar && boros ? ' lpr-lantai__baris--boros' : ''}`}>
            <button type="button" className="lpr-lantai__nama" onClick={() => onPilih?.(l.agent)} aria-label={`${l.agent}, buka pemanggilannya di Detail gedung`}>
              {l.agent}{besar && <span className="lpr-lantai__tanda">terbesar</span>}
            </button>
            <span className="lpr-lantai__jalur" aria-hidden="true"><span className="lpr-lantai__isi" ref={isi(l.porsi)} /></span>
            <span className="lpr-lantai__angka">{l.token} · {l.porsi}%</span>
          </li>
        );
      })}
    </ul>
  );
}
