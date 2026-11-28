import { useState, type KeyboardEvent } from 'react';
import { KotakPerintah } from '../../parts/KotakPerintah.js';
import { Tombol } from '../../parts/Tombol.js';

export type Saran = { perintah: string; ket: string };
export type KendaliRunProps = {
  perintah: string;
  onUbahPerintah: (v: string) => void;
  /** Disaring menurut awalan saat perintah diawali "/". */
  saran?: Saran[];
  berjalan: boolean;
  /** Mis. "Antre: 2 dari 2 run berjalan. Mulai otomatis saat ada slot."; tanpa = tidak antre. */
  antre?: string;
  memulai?: boolean;
  galatMulai?: string;
  /** Id sesi untuk "claude --resume <id>"; tanpa = baris tidak tampil. */
  sesiId?: string;
  onMulai: () => void;
  onBatalAntre?: () => void;
};

export function KendaliRun({ perintah, onUbahPerintah, saran = [], berjalan, antre, memulai, galatMulai, sesiId, onMulai, onBatalAntre }: KendaliRunProps) {
  const [aktif, setAktif] = useState(0);
  const [tertutup, setTertutup] = useState(false);
  const [tersalin, setTersalin] = useState(false);
  const cocok = perintah.startsWith('/') && !perintah.includes(' ') && !tertutup ? saran.filter((s) => s.perintah.startsWith(perintah)) : [];
  const buka = cocok.length > 0;
  const pilih = (s: Saran) => { onUbahPerintah(`${s.perintah} `); setTertutup(true); };
  const tekan = (e: KeyboardEvent) => {
    if (!buka) return;
    if (e.key === 'ArrowDown') { e.preventDefault(); setAktif((aktif + 1) % cocok.length); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setAktif((aktif + cocok.length - 1) % cocok.length); }
    else if (e.key === 'Enter') { e.preventDefault(); pilih(cocok[aktif] ?? cocok[0]); }
    else if (e.key === 'Escape') { e.stopPropagation(); setTertutup(true); }
  };
  const perintahResume = `claude --resume${sesiId ? ` ${sesiId}` : ''}`;
  const salin = () => {
    void navigator.clipboard?.writeText(perintahResume).then(() => { setTersalin(true); setTimeout(() => setTersalin(false), 2000); });
  };
  const mati = berjalan || !!antre || !!memulai || !perintah.trim();
  return (
    <section className="laci-bagian" aria-labelledby="laci-kendali">
      <h2 id="laci-kendali" className="laci-judul">Kendali run</h2>
      <div className="laci-kendali__isi" onKeyDown={tekan}>
        <KotakPerintah
          label="Perintah" value={perintah} disabled={berjalan || !!antre} spellCheck={false} autoComplete="off"
          role="combobox" aria-expanded={buka} aria-autocomplete="list" aria-controls="laci-saran"
          bantuan={berjalan ? 'Run sedang berjalan di gedung ini.' : undefined}
          galat={galatMulai ? `Run tidak bisa dimulai: ${galatMulai}` : undefined}
          onChange={(e) => { onUbahPerintah(e.target.value); setTertutup(false); setAktif(0); }}
        />
        {buka && (
          <ul id="laci-saran" role="listbox" aria-label="Saran perintah" className="laci-saran">
            {cocok.map((s, i) => (
              <li key={s.perintah} role="option" aria-selected={i === aktif} className={`laci-saran__item${i === aktif ? ' laci-saran__item--aktif' : ''}`} onMouseDown={(e) => { e.preventDefault(); pilih(s); }}>
                <b>{s.perintah}</b><span>{s.ket}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
      {antre && (
        <p className="laci-antre" role="status">{antre} {onBatalAntre && <Tombol varian="sekunder" onClick={onBatalAntre}>Batalkan antre</Tombol>}</p>
      )}
      <div className="laci-kendali__aksi">
        <Tombol varian={mati ? 'sekunder' : 'utama'} disabled={mati} onClick={onMulai}>{memulai ? 'Memulai…' : 'Mulai'}</Tombol>
      </div>
      {sesiId !== undefined && (
        <p className="laci-resume">
          <span>Lanjutkan di terminal: <code>{perintahResume}</code></span>
          <Tombol varian="sekunder" onClick={salin} aria-live="polite">{tersalin ? 'Tersalin' : 'Salin'}</Tombol>
        </p>
      )}
    </section>
  );
}
