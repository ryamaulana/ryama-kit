import { ItemButuhKamu, type ItemButuhKamuProps } from '../../parts/ItemButuhKamu.js';

export type ItemGedung = Omit<ItemButuhKamuProps, 'onJawab' | 'berisi'> & { id: string };
export type AksiJawab = Parameters<NonNullable<ItemButuhKamuProps['onJawab']>>[0];

export function ButuhKamuGedung({ item, onJawab }: { item: ItemGedung[]; onJawab: (id: string, aksi: AksiJawab, isi?: string) => void }) {
  const teratas = item.findIndex((i) => i.status !== 'dijawab' && i.status !== 'kedaluwarsa');
  return (
    <section className="laci-bagian" aria-labelledby="laci-butuh">
      <h2 id="laci-butuh" className="laci-judul">
        Butuh kamu di gedung ini
        {item.length > 0 && <span className="laci-hitung" aria-label={`${item.length} item`}>{item.length}</span>}
      </h2>
      {item.length === 0 ? (
        <p className="laci-kosong">Tidak ada yang menunggu kamu.</p>
      ) : (
        <div className="laci-butuh__daftar">
          {item.map(({ id, ...p }, i) => <ItemButuhKamu key={id} {...p} berisi={i === teratas} onJawab={(a, isi) => onJawab(id, a, isi)} />)}
        </div>
      )}
    </section>
  );
}
