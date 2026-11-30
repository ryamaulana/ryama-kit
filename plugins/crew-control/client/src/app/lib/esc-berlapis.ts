// Esc berlapis (F10). GedungScreen sudah mengurus popover lalu kota, dan Modal menutup dirinya bila fokus di dalamnya;
// di sini hanya dua celah: modal yang kehilangan fokus (tombolnya nonaktif) dan menu "Lainnya".
export type Lapisan = { modal: boolean; fokusDiModal: boolean; menu: boolean };
export type TindakanEsc = 'biarkan' | 'tutup-modal' | 'tutup-menu';

export function lapisanEsc({ modal, fokusDiModal, menu }: Lapisan): TindakanEsc {
  if (modal) return fokusDiModal ? 'biarkan' : 'tutup-modal';
  return menu ? 'tutup-menu' : 'biarkan';
}

// shortcut: keadaan modal/menu ada di dalam Laci tanpa props, jadi ditutup lewat tombolnya sendiri; ganti dengan props bila Laci menyediakannya.
/** Klik tombol terakhir (Batal) pada modal yang terbuka; tanpa modal tidak melakukan apa-apa. */
export const tutupModal = () => document.querySelector<HTMLButtonElement>('.modal__aksi button:last-child')?.click();

/** Pendengar fase capture: jalan sebelum pendengar Esc milik layar. Mengembalikan pelepas. */
export function pasangEscBerlapis(): () => void {
  const tekan = (e: KeyboardEvent) => {
    if (e.key !== 'Escape') return;
    const modal = document.querySelector('.modal');
    const menu = document.querySelector('.laci-menu');
    const t = lapisanEsc({ modal: !!modal, fokusDiModal: !!modal?.contains(e.target as Node), menu: !!menu });
    if (t === 'biarkan') return;
    e.stopImmediatePropagation();
    if (t === 'tutup-modal') return void tutupModal();
    const pemicu = document.querySelector<HTMLButtonElement>(`[aria-controls="${menu!.id}"]`);
    pemicu?.click();
    pemicu?.focus();
  };
  window.addEventListener('keydown', tekan, true);
  return () => window.removeEventListener('keydown', tekan, true);
}
