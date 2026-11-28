import { MeterEnergi, type TingkatEnergi } from '../../parts/MeterEnergi.js';
import { PapanAngka } from '../../parts/PapanAngka.js';

export type AngkaFaseProps = {
  /** Mis. "Progres M3". */
  labelProgres: string;
  /** Mis. "7 / 12"; "—" bila tanpa backlog. */
  progres: string;
  gelombang: string;
  bekerja: number;
  menunggu: number;
  energi: TingkatEnergi;
  /** Baris kedua meter, mis. "2,9 jt per item · ambang 2,04 jt". */
  rinciEnergi?: string;
  hrefLaporan: string;
};

export function AngkaFase({ labelProgres, progres, gelombang, bekerja, menunggu, energi, rinciEnergi, hrefLaporan }: AngkaFaseProps) {
  return (
    <section className="laci-bagian" aria-label="Angka fase dan energi">
      <div className="laci-angka">
        <PapanAngka label={labelProgres} nilai={progres} />
        <PapanAngka label="Gelombang" nilai={gelombang} />
        <PapanAngka label="Lantai bekerja" nilai={bekerja} />
        <PapanAngka label="Menunggu kamu" nilai={menunggu} menunggu={menunggu > 0} />
      </div>
      <a className="laci-meter" href={hrefLaporan}>
        <span className="laci-meter__baris"><span className="laci-meter__label">Meter energi</span><MeterEnergi tingkat={energi} /></span>
        {rinciEnergi && <span className="laci-meter__rinci">{rinciEnergi}</span>}
      </a>
    </section>
  );
}
