import type { ReactNode } from 'react';

/** Pita kota HP (160): potongan daratan yang sama, digeser di dalam pita. Isi = kanvas renderer; ketuk gedung = baris daftar yang sama (diurus renderer). */
export function PitaKota({ children }: { children?: ReactNode }) {
  return (
    <section className="pita" aria-label="Pita kota, geser untuk melihat gedung lain" tabIndex={0}>
      {children}
    </section>
  );
}
