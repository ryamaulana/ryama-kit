// Loop rAF yang berhenti saat tab tersembunyi dan saat prefers-reduced-motion (UX 9). Reduced-motion: satu gambar lewat invalidate().
export type LoopEnv = {
  hidden(): boolean;
  reduced(): boolean;
  raf(cb: (t: number) => void): number;
  caf(id: number): void;
  /** Panggil cb saat visibilitas/preferensi berubah; kembalikan fungsi berhenti. */
  watch(cb: () => void): () => void;
};

export function browserEnv(): LoopEnv {
  const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
  return {
    hidden: () => document.hidden,
    reduced: () => mq.matches,
    raf: (cb) => requestAnimationFrame(cb),
    caf: (id) => cancelAnimationFrame(id),
    watch(cb) {
      document.addEventListener('visibilitychange', cb);
      mq.addEventListener('change', cb);
      return () => { document.removeEventListener('visibilitychange', cb); mq.removeEventListener('change', cb); };
    },
  };
}

export function createLoop(draw: (t: number) => void, env: LoopEnv = browserEnv()) {
  let id: number | null = null;
  let wanted = false;
  let once = false; // satu gambar tertunda (awal, invalidate, kembali terlihat)
  const animate = () => wanted && !env.hidden() && !env.reduced();
  const frame = (t: number) => {
    id = null;
    once = false;
    draw(t);
    if (animate()) id = env.raf(frame);
  };
  const sync = () => {
    if ((animate() || (once && !env.hidden())) && id === null) id = env.raf(frame);
    else if (!animate() && !(once && !env.hidden()) && id !== null) { env.caf(id); id = null; }
  };
  const unwatch = env.watch(() => { if (wanted && !env.hidden()) once = true; sync(); });
  return {
    start() { wanted = true; once = true; sync(); },
    stop() { wanted = false; once = false; sync(); },
    /** Minta satu gambar ulang (juga saat reduced-motion); tab tersembunyi menunda sampai terlihat. */
    invalidate() { once = true; sync(); },
    running: () => id !== null,
    destroy() { wanted = false; once = false; sync(); unwatch(); },
  };
}
