/** Batas tampilan HP (UX.md bagian 4, DESIGN.md): di bawah 900 px dipakai komponen HP. */
export const MOBILE_MAX = 900;
export const MOBILE_QUERY = `(max-width: ${MOBILE_MAX - 1}px)`;
export const isMobileWidth = (px: number) => px < MOBILE_MAX;
