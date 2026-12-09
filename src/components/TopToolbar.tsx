import { useState } from 'react';
import { BookOpen, FilePlus2, Printer, RotateCcw, Save } from 'lucide-react';

interface TopToolbarProps {
  lastSavedText: string;
  onSaveDraft: () => void;
  onLoadSample: () => void;
  onResetForm: () => void;
  onPrint: () => void;
}

export function TopToolbar({
  lastSavedText,
  onSaveDraft,
  onLoadSample,
  onResetForm,
  onPrint,
}: TopToolbarProps) {
  const [confirmReset, setConfirmReset] = useState(false);

  const handleConfirmReset = () => {
    onResetForm();
    setConfirmReset(false);
  };

  return (
    <header className="no-print sticky top-0 z-30 border-b border-stone-200 bg-white">
      <div className="mx-auto flex h-16 max-w-[1600px] items-center justify-between gap-4 px-4 lg:px-6">
        <div className="flex items-center gap-3 min-w-0">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#0F5132] text-white">
            <BookOpen className="h-4 w-4" aria-hidden="true" />
          </div>
          <span className="truncate text-base font-bold tracking-tight text-stone-900 sm:text-lg whitespace-nowrap">
            Studio Buletin Dakwah
          </span>
        </div>

        <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
          {lastSavedText && (
            <span className="hidden xl:inline-block mr-2 text-xs text-stone-500 whitespace-nowrap tabular-nums">
              {lastSavedText}
            </span>
          )}

          <button
            type="button"
            onClick={onSaveDraft}
            className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-stone-200 bg-white px-3 text-xs font-medium text-stone-700 transition-colors hover:bg-stone-50 hover:text-stone-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F5132] whitespace-nowrap shrink-0"
            title="Simpan draf ke penyimpanan lokal browser"
          >
            <Save className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">Simpan Draf</span>
          </button>

          <button
            type="button"
            onClick={onLoadSample}
            className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-stone-200 bg-white px-3 text-xs font-medium text-stone-700 transition-colors hover:bg-stone-50 hover:text-stone-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F5132] whitespace-nowrap shrink-0"
            title="Muat contoh buletin siap pakai"
          >
            <FilePlus2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="hidden md:inline">Muat Contoh Edisi</span>
          </button>

          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-stone-200 bg-white px-3 text-xs font-medium text-stone-700 transition-colors hover:border-red-200 hover:bg-red-50 hover:text-red-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600 whitespace-nowrap shrink-0"
              title="Kosongkan seluruh isian formulir"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden md:inline">Reset Form</span>
            </button>
          ) : (
            <div className="flex items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-2 py-1">
              <span className="text-xs font-medium text-red-800 whitespace-nowrap">
                Hapus isian?
              </span>
              <button
                type="button"
                onClick={handleConfirmReset}
                className="rounded px-2 py-1 text-xs font-semibold bg-red-700 text-white hover:bg-red-800 transition-colors whitespace-nowrap"
              >
                Ya, Reset
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="rounded px-2 py-1 text-xs font-medium text-stone-700 hover:bg-white transition-colors whitespace-nowrap"
              >
                Batal
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={onPrint}
            className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#0F5132] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#0B3D26] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F5132] whitespace-nowrap shrink-0"
          >
            <Printer className="h-4 w-4" aria-hidden="true" />
            <span>Cetak / Simpan PDF</span>
          </button>
        </div>
      </div>
    </header>
  );
}
