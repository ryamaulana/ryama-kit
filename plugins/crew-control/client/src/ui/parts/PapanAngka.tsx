import '../styles/parts.css';

export type PapanAngkaProps = { label: string; nilai: string | number; keterangan?: string; menunggu?: boolean };

/** Satu-satunya papan berbingkai tebal + bayangan adalah yang menunggu. */
export function PapanAngka({ label, nilai, keterangan, menunggu = false }: PapanAngkaProps) {
  return (
    <div className={`papan${menunggu ? ' papan--menunggu' : ''}`}>
      <span className="papan__label">{label}</span>
      <span className="papan__nilai">{nilai}</span>
      {keterangan && <span className="papan__ket">{keterangan}</span>}
    </div>
  );
}
