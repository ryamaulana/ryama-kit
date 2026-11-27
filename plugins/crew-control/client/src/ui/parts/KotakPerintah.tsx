import { useId, type InputHTMLAttributes } from 'react';
import '../styles/parts.css';

export type KotakPerintahProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'id'> & { label: string; bantuan?: string; galat?: string };

export function KotakPerintah({ label, bantuan, galat, ...rest }: KotakPerintahProps) {
  const id = useId();
  const info = galat ? `${id}-g` : bantuan ? `${id}-b` : undefined;
  return (
    <div className={`kotak${galat ? ' kotak--galat' : ''}`}>
      <label className="kotak__label" htmlFor={id}>{label}</label>
      <input id={id} className="kotak__isi" aria-invalid={galat ? true : undefined} aria-describedby={info} {...rest} />
      {galat ? <span id={info} className="kotak__galat">{galat}</span> : bantuan ? <span id={info} className="kotak__bantu">{bantuan}</span> : null}
    </div>
  );
}
