import type { ReactNode } from 'react';
import { useRun } from '../hooks/useRun.js';

type Kabel = Omit<ReturnType<typeof useRun>, 'keadaan'>;

/** Kabel data Kendali run (Mulai, antre, Hentikan) untuk gedung `id`; hasilnya disebar ke props Laci oleh pemanggil. Tanpa markup. */
export function KendaliRunContainer({ id, children }: { id: string; children: (k: Kabel & { keadaan: 'siap' | 'memuat' | 'galat' }) => ReactNode }) {
  return <>{children(useRun(id))}</>;
}
