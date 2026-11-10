import { FolderPopover, type FolderPopoverProps } from './FolderPopover.js';
import './FolderSheet.css';

export type FolderSheetProps = Omit<FolderPopoverProps, 'variant'>;

/** Pilih folder di HP (< 900, UX.md 5): lembar bawah di atas latar redup. Isi sama dengan FolderPopover; ketuk latar atau Tutup = onClose. */
export function FolderSheet(p: FolderSheetProps) {
  return (
    <div className="fsheet">
      <div className="fsheet__scrim" aria-hidden="true" onClick={p.onClose} />
      <FolderPopover {...p} variant="sheet" />
    </div>
  );
}
