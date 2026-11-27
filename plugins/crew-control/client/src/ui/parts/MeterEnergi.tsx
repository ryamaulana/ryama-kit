import '../styles/parts.css';

export type TingkatEnergi = 'hemat' | 'normal' | 'boros' | 'none';
const ISI = { hemat: 1, normal: 2, boros: 3, none: 0 } as const;
const KATA = { hemat: 'hemat', normal: 'normal', boros: 'boros', none: 'tanpa data' } as const;

export function MeterEnergi({ tingkat }: { tingkat: TingkatEnergi }) {
  return (
    <span className={`meter meter--${tingkat}`}>
      <span className="meter__bata" aria-hidden="true">
        {[0, 1, 2].map((i) => <i key={i} className={i < ISI[tingkat] ? 'isi' : ''} />)}
      </span>
      {KATA[tingkat]}
    </span>
  );
}
