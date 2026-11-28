import type { Orang } from './contoh.js';
import { useLetakPopover } from './KanvasRuangan.js';
import type { Letak } from './PopoverLantai.js';
import './gedung.css';

/** "termuat 4 kali di gedung ini" (penghuni) / "dipanggil 1 kali di gedung ini" (tamu). Dipakai juga KartuPenghuni. */
export const ketOrang = (o: Orang) => `${o.jenis === 'penghuni' ? 'termuat' : 'dipanggil'} ${o.n} kali di gedung ini`;

/** Klik orang di ruangan (F3). Di HP isinya tampil di KartuPenghuni. */
export function PopoverOrang({ orang, letak }: { orang: Orang; letak: Letak }) {
  const ref = useLetakPopover(letak.x, letak.y, letak.lebar, letak.tinggi);
  return (
    <div ref={ref} className="px ruang-pop" role="dialog" aria-label={`Skill ${orang.skill}`}>
      <p className="ruang-pop__judul">skill: {orang.skill} ({orang.jenis})</p>
      <p className="ruang-pop__rinci">{ketOrang(orang)}</p>
    </div>
  );
}
