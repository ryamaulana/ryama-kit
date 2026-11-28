import '../styles/parts-khusus.css';

export type TabBawahProps = { tab: { id: string; label: string }[]; aktif: string; onPilih: (id: string) => void };

/** Navigasi bawah HP: tinggi 56 + safe area; tab aktif terisi tinta. */
export function TabBawah({ tab, aktif, onPilih }: TabBawahProps) {
  return (
    <nav className="tab-bawah" aria-label="Navigasi utama">
      {tab.map((t) => (
        <button key={t.id} type="button" className={`tab-bawah__tab${t.id === aktif ? ' tab-bawah__tab--aktif' : ''}`} aria-current={t.id === aktif ? 'page' : undefined} onClick={() => onPilih(t.id)}>{t.label}</button>
      ))}
    </nav>
  );
}
