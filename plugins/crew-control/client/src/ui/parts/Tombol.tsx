import type { ButtonHTMLAttributes } from 'react';
import '../styles/parts.css';

export type TombolProps = ButtonHTMLAttributes<HTMLButtonElement> & { varian?: 'utama' | 'sekunder' | 'tenang' };

export function Tombol({ varian = 'utama', className = '', type = 'button', ...rest }: TombolProps) {
  return <button type={type} className={`px tombol tombol--${varian} ${className}`} {...rest} />;
}
