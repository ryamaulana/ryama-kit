// Konstanta bersama kota/energi (ARCHITECTURE bagian 7).
export const TERMINAL_ONLY_COMMANDS = ['/clear', '/exit', '/quit', '/login', '/logout', '/resume', '/config', '/doctor', '/terminal-setup'] as const;
export const ENERGY_DEFAULTS = { cacheReadPerItem: 2040000, orchestratorShare: 20 } as const;
export const WASTE_FACTOR = 1.2;
export const INACTIVE_DAYS = 7;
export const FLOOR_STATUS_LABEL = {
  diam: 'Diam', bekerja: 'Bekerja', menunggu: 'Menunggu kamu', gagal: 'Gagal', belum_bekerja: 'Belum bekerja',
} as const;
