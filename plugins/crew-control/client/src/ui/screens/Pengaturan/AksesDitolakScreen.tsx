import './pengaturan.css';

/** Pesan sistem tanpa navigasi: daratan kosong (satu petak bergaris) dengan papan kata di atasnya. */
export function AksesDitolakScreen() {
  return (
    <main className="akses">
      <div className="akses__papan">
        <p className="akses__merek">Crew Control</p>
        <h1 className="akses__judul">Akses ditolak</h1>
        <p className="akses__teks">Buka Crew Control di laptop ini atau lewat Tailscale.</p>
      </div>
      <span className="akses__tiang" aria-hidden="true" />
      <svg className="akses__petak" viewBox="0 0 160 88" width="160" height="88" aria-hidden="true" focusable="false">
        <polygon className="akses__sisi" points="0,40 80,80 80,88 0,48" />
        <polygon className="akses__sisi akses__sisi--gelap" points="160,40 80,80 80,88 160,48" />
        <polygon className="akses__atas" points="80,0 160,40 80,80 0,40" />
      </svg>
    </main>
  );
}
