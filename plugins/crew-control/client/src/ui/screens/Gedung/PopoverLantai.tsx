import { KATA_STATUS, type Lantai } from './contoh.js';
import { useLetakPopover } from './KanvasRuangan.js';
import './gedung.css';

export type Letak = { x: number; y: number; lebar: number; tinggi: number };
export type PopoverLantaiProps = { lantai: Lantai; letak: Letak; onLihat: () => void };

/** Klik meja lantai: agent, status, item, durasi, tautan ke Detail gedung. */
export function PopoverLantai({ lantai, letak, onLihat }: PopoverLantaiProps) {
  const ref = useLetakPopover(letak.x, letak.y, letak.lebar, letak.tinggi);
  const rinci = [lantai.item ? `item ${lantai.item}` : 'tanpa item', lantai.durasi && `berjalan ${lantai.durasi}`].filter(Boolean).join(' · ');
  return (
    <div ref={ref} className="px ruang-pop" role="dialog" aria-label={`Lantai ${lantai.agent}`}>
      <p className={`ruang-pop__judul ruang-pop__judul--${lantai.status}`}>{lantai.agent} · {KATA_STATUS[lantai.status]}</p>
      <p className="ruang-pop__rinci">{rinci}</p>
      <button type="button" className="ruang-pop__tautan" onClick={onLihat}>Lihat pemanggilan</button>
    </div>
  );
}
