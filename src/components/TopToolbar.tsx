import { useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  FileDown,
  FilePlus2,
  FileText,
  Loader2,
  Printer,
  RotateCcw,
  Save,
  X,
} from 'lucide-react';

interface TopToolbarProps {
  lastSavedText: string;
  isExportingWord: boolean;
  isExportingPdf: boolean;
  exportError: string | null;
  onDismissExportError: () => void;
  onSaveDraft: () => void;
  onLoadSample: () => void;
  onResetForm: () => void;
  onDownloadWord: () => void;
  onDownloadPdf: () => void;
  onPrint: () => void;
}

export function TopToolbar({
  lastSavedText,
  isExportingWord,
  isExportingPdf,
  exportError,
  onDismissExportError,
  onSaveDraft,
  onLoadSample,
  onResetForm,
  onDownloadWord,
  onDownloadPdf,
  onPrint,
}: TopToolbarProps) {
  const [confirmReset, setConfirmReset] = useState(false);

  const handleConfirmReset = () => {
    onResetForm();
    setConfirmReset(false);
  };

  return (
    <header className="no-print sticky top-0 z-30 border-b border-stone-200 bg-white">
      <div className="mx-auto flex h-16 max-w-[1600px] items-center justify-between gap-3 px-4 lg:px-6">
        <div className="flex items-center gap-3 min-w-0">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#064E3B] text-white">
            <BookOpen className="h-4 w-4" aria-hidden="true" />
          </div>
          <span className="truncate text-base font-bold tracking-tight text-stone-900 sm:text-lg whitespace-nowrap">
            Studio Buletin Dakwah
          </span>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {lastSavedText && (
            <span className="hidden 2xl:inline-block mr-1.5 text-xs text-stone-500 whitespace-nowrap tabular-nums">
              {lastSavedText}
            </span>
          )}

          <button
            type="button"
            onClick={onSaveDraft}
            className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-stone-200 bg-white px-2.5 sm:px-3 text-xs font-medium text-stone-700 transition-colors hover:bg-stone-50 hover:text-stone-900 whitespace-nowrap shrink-0"
            title="Simpan draf ke penyimpanan lokal browser"
          >
            <Save className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="hidden xl:inline">Simpan Draf</span>
          </button>

          <button
            type="button"
            onClick={onLoadSample}
            className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-stone-200 bg-white px-2.5 sm:px-3 text-xs font-medium text-stone-700 transition-colors hover:bg-stone-50 hover:text-stone-900 whitespace-nowrap shrink-0"
            title="Muat contoh buletin siap pakai"
          >
            <FilePlus2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="hidden xl:inline">Contoh Edisi</span>
          </button>

          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-stone-200 bg-white px-2.5 sm:px-3 text-xs font-medium text-stone-700 transition-colors hover:border-red-200 hover:bg-red-50 hover:text-red-700 whitespace-nowrap shrink-0"
              title="Kosongkan seluruh isian formulir"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden xl:inline">Reset</span>
            </button>
          ) : (
            <div className="flex items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-2 py-1">
              <span className="text-xs font-medium text-red-800 whitespace-nowrap">
                Hapus?
              </span>
              <button
                type="button"
                onClick={handleConfirmReset}
                className="rounded px-2 py-1 text-xs font-semibold bg-red-700 text-white hover:bg-red-800 transition-colors whitespace-nowrap"
              >
                Ya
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

          <div className="mx-0.5 hidden h-6 w-px bg-stone-200 sm:block" aria-hidden="true" />

          <button
            type="button"
            onClick={onDownloadWord}
            disabled={isExportingWord || isExportingPdf}
            className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-[#1E3A5F]/25 bg-[#F2F6FA] px-3 text-xs font-semibold text-[#1E3A5F] transition-colors hover:bg-[#E4ECF6] disabled:cursor-not-allowed disabled:opacity-60 whitespace-nowrap shrink-0"
            title="Unduh file Microsoft Word (.docx)"
          >
            {isExportingWord ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <FileText className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            <span>{isExportingWord ? 'Menyiapkan...' : 'Download Word'}</span>
          </button>

          <button
            type="button"
            onClick={onDownloadPdf}
            disabled={isExportingWord || isExportingPdf}
            className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-[#064E3B] px-3.5 text-xs font-semibold text-white transition-colors hover:bg-[#04392B] disabled:cursor-not-allowed disabled:opacity-60 whitespace-nowrap shrink-0"
            title="Unduh file PDF siap cetak (.pdf)"
          >
            {isExportingPdf ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <FileDown className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            <span>{isExportingPdf ? 'Menyiapkan...' : 'Download PDF'}</span>
          </button>

          <button
            type="button"
            onClick={onPrint}
            className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-stone-300 bg-white px-3 text-xs font-semibold text-stone-800 transition-colors hover:bg-stone-50 whitespace-nowrap shrink-0"
            title="Buka dialog cetak printer browser"
          >
            <Printer className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="hidden md:inline">Cetak</span>
          </button>
        </div>
      </div>

      {exportError && (
        <div
          role="alert"
          className="border-t border-red-200 bg-red-50 px-4 py-2 text-xs text-red-800 lg:px-6"
        >
          <div className="mx-auto flex max-w-[1600px] items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 shrink-0 text-red-700" aria-hidden="true" />
              <span>{exportError}</span>
            </div>
            <button
              type="button"
              onClick={onDismissExportError}
              className="rounded p-1 text-red-700 hover:bg-red-100"
              aria-label="Tutup peringatan ekspor"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
