import { useEffect, useRef } from 'react';
import { Icon } from '../parts/icons.js';
import './SettingsPanel.css';

export type ThemeChoice = 'light' | 'dark' | 'system';

export interface SettingsPanelProps {
  /** Dikendalikan induk; sama dengan `settingsOpen` NavRail (aria-expanded tombol Pengaturan). */
  open: boolean;
  sound: boolean;
  onSoundChange(next: boolean): void;
  theme: ThemeChoice;
  onThemeChange(next: ThemeChoice): void;
  onClose(): void;
}

const THEMES: { id: ThemeChoice; label: string }[] = [
  { id: 'light', label: 'Terang' },
  { id: 'dark', label: 'Gelap' },
  { id: 'system', label: 'Ikut sistem' },
];

/** Panel samping Pengaturan (bunyi dan tema). Tersimpan per perangkat; Esc menutup. */
export function SettingsPanel({ open, sound, onSoundChange, theme, onThemeChange, onClose }: SettingsPanelProps) {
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
    </aside>
  );
}
