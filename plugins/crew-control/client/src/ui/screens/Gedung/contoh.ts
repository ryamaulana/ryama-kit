/** Data contoh bagian dalam gedung (ryama-kit, lantai 7 menunggu kamu). Bentuknya kontrak props, bukan data server. */

export type StatusLantai = 'diam' | 'bekerja' | 'menunggu' | 'gagal' | 'belum';
/** no 0 = lobi. */
export type Lantai = { no: number; agent: string; status: StatusLantai; item?: string; durasi?: string };
export type Orang = { id: string; skill: string; jenis: 'penghuni' | 'tamu'; n: number; letak?: string };
/** Kotak ketuk dalam satuan piksel gambar ruangan (sebelum diskalakan). */
export type Hit = { id: string; label: string; x: number; y: number; w: number; h: number };

export const KATA_STATUS: Record<StatusLantai, string> = { diam: 'diam', bekerja: 'bekerja', menunggu: 'menunggu kamu', gagal: 'gagal', belum: 'belum bekerja' };

export const namaLantai = (l: Lantai) => (l.no === 0 ? `lobi · ${l.agent}` : l.agent);
/** "bekerja · t11", "bekerja · tanpa item", "diam". */
export const ketLantai = (l: Lantai) =>
  l.item ? `${KATA_STATUS[l.status]} · ${l.item}` : l.status === 'bekerja' ? 'bekerja · tanpa item' : KATA_STATUS[l.status];

/** Urutan atas ke bawah, lobi paling bawah (crew/team.json). */
export const contohLantai: Lantai[] = [
  { no: 11, agent: 'cyber', status: 'belum' },
  { no: 10, agent: 'ui-critic', status: 'belum' },
  { no: 9, agent: 'qa', status: 'bekerja', item: 't11', durasi: '2:40' },
  { no: 8, agent: 'fe', status: 'gagal', item: 't14', durasi: '9:05' },
  { no: 7, agent: 'ui-designer', status: 'menunggu', item: 't13', durasi: '6:12' },
  { no: 6, agent: 'be', status: 'bekerja', item: 't12', durasi: '4:31' },
  { no: 5, agent: 'pemeriksa-backlog', status: 'belum' },
  { no: 4, agent: 'backlog', status: 'diam' },
  { no: 3, agent: 'architect', status: 'menunggu', item: 't09', durasi: '12:48' },
  { no: 2, agent: 'ux', status: 'diam' },
  { no: 1, agent: 'prd', status: 'diam' },
  { no: 0, agent: 'orkestrator', status: 'bekerja', durasi: '14:02' },
];

/** Gedung lobi (F9): hanya lobi, tanpa Lift. */
export const contohLantaiLobi: Lantai[] = [{ no: 0, agent: 'Claude', status: 'bekerja', durasi: '3:10' }];

export const contohPenghuni: Orang[] = [
  { id: 'o-design-principles', skill: 'design-principles', jenis: 'penghuni', n: 3 },
  { id: 'o-ui-craft', skill: 'ui-craft', jenis: 'penghuni', n: 4 },
  { id: 'o-antislop', skill: 'antislop', jenis: 'penghuni', n: 2 },
  { id: 'o-project-context', skill: 'project-context', jenis: 'penghuni', n: 6 },
  { id: 'o-kontrak-bukti', skill: 'kontrak-bukti', jenis: 'penghuni', n: 5 },
];
export const contohTamu: Orang[] = [{ id: 't-web-design-guidelines', skill: 'web-design-guidelines', jenis: 'tamu', n: 1, letak: 'di pintu lift' }];

/** Ruangan contoh: potongan gambar lantai 5x (760 x 900), kotak ketuk dari jangkar hi-fi. */
export const contohRuang = { lebar: 760, tinggi: 900 };
export const contohHit: Hit[] = [
  { id: 'meja', label: 'Meja lantai 7: ui-designer, menunggu kamu', x: 310, y: 260, w: 230, h: 150 },
  { id: 'o-design-principles', label: 'design-principles, penghuni', x: 155, y: 251, w: 50, h: 95 },
  { id: 'o-ui-craft', label: 'ui-craft, penghuni', x: 285, y: 186, w: 50, h: 95 },
  { id: 'o-antislop', label: 'antislop, penghuni', x: 395, y: 201, w: 50, h: 95 },
  { id: 'o-project-context', label: 'project-context, penghuni', x: 222, y: 366, w: 50, h: 95 },
  { id: 'o-kontrak-bukti', label: 'kontrak-bukti, penghuni', x: 470, y: 416, w: 50, h: 95 },
  { id: 't-web-design-guidelines', label: 'web-design-guidelines, tamu', x: 575, y: 306, w: 50, h: 95 },
];

/** Titik tengah label fasad (lantai 6 lalu 5) di gambar ruangan contoh, laptop saja. */
export const contohFasad = [{ x: 385, y: 700 }, { x: 440, y: 820 }];
