import { useId, type TextareaHTMLAttributes } from 'react';
import '../styles/parts-khusus.css';

export type CatatanUbahProps = Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, 'id'> & { untuk: string; galat?: string };

/** Catatan untuk agent saat desain diminta Ubah; galat bila Kirim tanpa catatan. */
export function CatatanUbah({ untuk, galat, ...rest }: CatatanUbahProps) {
  const id = useId();
  return (
    <div className={`kotak catatan${galat ? ' kotak--galat' : ''}`}>
      <label className="kotak__label" htmlFor={id}>Catatan untuk {untuk}</label>
      <textarea id={id} rows={3} className="kotak__isi" aria-invalid={galat ? true : undefined} aria-describedby={galat ? `${id}-g` : undefined} {...rest} />
      {galat && <span id={`${id}-g`} className="kotak__galat">{galat}</span>}
    </div>
  );
}
