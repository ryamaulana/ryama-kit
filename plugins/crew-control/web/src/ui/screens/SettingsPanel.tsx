import { useEffect, useRef } from 'react';
import { Icon } from '../parts/icons.js';
import './SettingsPanel.css';

export type ThemeChoice = 'light' | 'dark' | 'system';

/** Izin notifikasi desktop: belum ditanya, diizinkan, ditolak di browser, atau browser tak mendukung. */
export type NotifyState = 'default' | 'granted' | 'denied' | 'unsupported';

const BATCH_MIN = 1;
const BATCH_MAX = 10;

export interface SettingsPanelProps {
  /** Dikendalikan induk; sama dengan `settingsOpen` NavRail (aria-expanded tombol Pengaturan). */
  open: boolean;
  sound: boolean;
  onSoundChange(next: boolean): void;
  theme: ThemeChoice;
  onThemeChange(next: ThemeChoice): void;
  onClose(): void;
  /** Fase 2 (opsional; bagian hanya tampil bila diberikan). */
  notify?: NotifyState;
  onEnableNotify?(): void;
  /** Folder kerja ditetapkan di server (env); hanya dibaca. */
  workRoot?: string;
  /** Ukuran batch bawaan (1..10 item); proyek bisa menimpanya. */
  batchSize?: number;
  onBatchSizeChange?(next: number): void;
}

const THEMES: { id: ThemeChoice; label: string }[] = [
  { id: 'light', label: 'Terang' },
  { id: 'dark', label: 'Gelap' },
  { id: 'system', label: 'Ikut sistem' },
];

/** Panel samping Pengaturan (bunyi dan tema). Tersimpan per perangkat; Esc menutup. */
export function SettingsPanel({ open, sound, onSoundChange, theme, onThemeChange, onClose, notify, onEnableNotify, workRoot, batchSize, onBatchSizeChange }: SettingsPanelProps) {
  const closeRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onClose]);
  if (!open) return null;

  const moveTheme = (e: React.KeyboardEvent, i: number) => {
    const d = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0;
    if (!d) return;
    e.preventDefault();
    onThemeChange(THEMES[(i + d + THEMES.length) % THEMES.length].id);
  };

  return (
    <aside className="settings" role="complementary" aria-labelledby="settings-title">
      <header className="settings__head">
        <h2 id="settings-title" className="settings__title">Pengaturan</h2>
        <button ref={closeRef} type="button" className="settings__close" aria-label="Tutup Pengaturan" onClick={onClose}>
          {Icon.close()}
        </button>
      </header>

      <section className="settings__group" aria-labelledby="set-sound">
        <div className="settings__row">
          <div className="settings__text">
            <h3 id="set-sound" className="settings__label">Bunyi</h3>
            <p className="settings__help" id="set-sound-help">Berbunyi saat ada yang butuh kamu atau run selesai.</p>
          </div>
          <button
            type="button" role="switch" aria-checked={sound} aria-labelledby="set-sound" aria-describedby="set-sound-help"
            className="settings__switch" onClick={() => onSoundChange(!sound)}
          >
            <span className="settings__knob" aria-hidden="true" />
            <span className="settings__state">{sound ? 'Nyala' : 'Mati'}</span>
          </button>
        </div>
      </section>

      {notify && (
        <section className="settings__group" aria-labelledby="set-notify">
          <div className="settings__row">
            <div className="settings__text">
              <h3 id="set-notify" className="settings__label">Pemberitahuan</h3>
              <p className="settings__help" id="set-notify-help">
                {notify === 'granted' ? 'Aktif. Muncul di desktop saat ada yang butuh kamu.'
                  : notify === 'denied' ? 'Ditolak di browser ini.'
                  : notify === 'unsupported' ? 'Browser ini tidak mendukung pemberitahuan.'
                  : 'Dapat pemberitahuan desktop saat ada yang butuh kamu.'}
              </p>
            </div>
            {notify === 'granted' ? (
              <span className="settings__badge">{Icon.check()}Aktif</span>
            ) : (
              <button type="button" className="settings__action" aria-describedby="set-notify-help" disabled={notify !== 'default'} onClick={onEnableNotify}>Aktifkan</button>
            )}
          </div>
          {notify === 'denied' && (
            <p className="settings__hint" role="note">{Icon.warn()}<span>Buka pengaturan situs di browser, ubah Pemberitahuan ke Izinkan, lalu muat ulang halaman.</span></p>
          )}
          {notify === 'unsupported' && (
            <p className="settings__hint" role="note">{Icon.warn()}<span>Pakai judul tab dan bunyi, atau buka dashboard di browser lain.</span></p>
          )}
        </section>
      )}

      <section className="settings__group" aria-labelledby="set-theme">
        <h3 id="set-theme" className="settings__label">Tema</h3>
        <div className="settings__seg" role="radiogroup" aria-labelledby="set-theme">
          {THEMES.map((t, i) => (
            <button
              key={t.id} type="button" role="radio" aria-checked={theme === t.id}
              tabIndex={theme === t.id ? 0 : -1}
              className="settings__opt" onClick={() => onThemeChange(t.id)} onKeyDown={(e) => moveTheme(e, i)}
            >
              {t.label}
            </button>
          ))}
        </div>
        <p className="settings__help">Pilihan tersimpan di perangkat ini.</p>
      </section>

      {batchSize !== undefined && (
        <section className="settings__group" aria-labelledby="set-batch">
          <div className="settings__row">
            <div className="settings__text">
              <h3 id="set-batch" className="settings__label">Ukuran batch bawaan</h3>
              <p className="settings__help" id="set-batch-help">Item per batch sebelum commit dan sesi baru. Bisa diubah per proyek.</p>
            </div>
            <div className="settings__step" role="group" aria-labelledby="set-batch" aria-describedby="set-batch-help">
              <button type="button" className="settings__stepbtn" aria-label="Kurangi ukuran batch" disabled={batchSize <= BATCH_MIN} onClick={() => onBatchSizeChange?.(batchSize - 1)}>&minus;</button>
              <output className="settings__stepval" aria-live="polite">{batchSize}</output>
              <button type="button" className="settings__stepbtn" aria-label="Tambah ukuran batch" disabled={batchSize >= BATCH_MAX} onClick={() => onBatchSizeChange?.(batchSize + 1)}>+</button>
            </div>
          </div>
        </section>
      )}

      {workRoot && (
        <section className="settings__group" aria-labelledby="set-root">
          <h3 id="set-root" className="settings__label">Folder kerja</h3>
          <p className="settings__path" tabIndex={0} aria-label={`Folder kerja: ${workRoot}`}>{workRoot}</p>
          <p className="settings__help">Hanya dibaca. Ditetapkan di server lewat CREW_WORK_ROOT.</p>
        </section>
      )}
    </aside>
  );
}
