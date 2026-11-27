import type { InputHTMLAttributes } from 'react';
import '../styles/parts.css';

export type PilihanProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> & { label: string };

export function Pilihan({ label, ...rest }: PilihanProps) {
  return (
    <label className="pilihan">
      <input type="radio" {...rest} />
      <span>{label}</span>
    </label>
  );
}
