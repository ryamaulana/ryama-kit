import { Lencana } from '../../parts/Lencana.js';
import { Tombol } from '../../parts/Tombol.js';

export type StatusRun = 'berjalan' | 'diam' | 'antre' | 'menghentikan';
export type KepalaGedungProps = {
  nama: string;
  path: string;
  run: StatusRun;
  /** Keterangan di samping lencana, mis. "fase M3 · gelombang 2 · 14 mnt". */
  ketRun?: string;
  menuTerbuka: boolean;
  idMenu: string;
  onHentikan: () => void;
  onMenu: () => void;
  onKeluar?: () => void;
};

const KATA_RUN: Record<StatusRun, string> = { berjalan: 'Run berjalan', diam: 'Diam', antre: 'Antre', menghentikan: 'Menghentikan…' };

export function KepalaGedung({ nama, path, run, ketRun, menuTerbuka, idMenu, onHentikan, onMenu, onKeluar }: KepalaGedungProps) {
  return (
    <header className="laci-kepala">
      <div className="laci-kepala__baris">
        <h1 className="laci-kepala__nama">{nama}</h1>
        {onKeluar && <Tombol varian="sekunder" onClick={onKeluar}>Keluar (Esc)</Tombol>}
      </div>
      <p className="laci-kepala__path">{path}</p>
      <div className="laci-kepala__status">
        {run === 'berjalan' ? <Lencana jenis="berjalan" /> : <span className="laci-kepala__kata">{KATA_RUN[run]}</span>}
        {ketRun && <span className="laci-kepala__ket">{ketRun}</span>}
      </div>
      <div className="laci-kepala__aksi">
        {run === 'berjalan' && <Tombol varian="sekunder" onClick={onHentikan}>Hentikan</Tombol>}
        <Tombol varian="sekunder" aria-expanded={menuTerbuka} aria-controls={idMenu} onClick={onMenu}>
          Lainnya <span className={`laci__caret${menuTerbuka ? ' laci__caret--buka' : ''}`} aria-hidden="true" />
        </Tombol>
      </div>
    </header>
  );
}
