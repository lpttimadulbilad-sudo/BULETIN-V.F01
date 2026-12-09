import { useCallback, useEffect, useRef, useState } from 'react';
import { Columns2, FileEdit, FileSearch, GripVertical } from 'lucide-react';
import { EditorPanel } from './components/EditorPanel';
import { PreviewPanel } from './components/PreviewPanel';
import { TopToolbar } from './components/TopToolbar';
import { EMPTY_BULLETIN, SAMPLE_BULLETIN, STORAGE_KEY } from './data/presets';
import {
  BulletinData,
  CompactResult,
  EditorTab,
  GeneratedDraft,
} from './types/bulletin';
import { exportToPdf, exportToWord } from './utils/exportBulletin';

type WorkspaceViewMode = 'split' | 'editor' | 'preview';

function loadInitialData(): BulletinData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<BulletinData>;
      return {
        ...SAMPLE_BULLETIN,
        ...parsed,
        tipografiJudul: {
          ...SAMPLE_BULLETIN.tipografiJudul,
          ...(parsed.tipografiJudul ?? {}),
        },
        tipografiSubjudul: {
          ...SAMPLE_BULLETIN.tipografiSubjudul,
          ...(parsed.tipografiSubjudul ?? {}),
        },
        tipografiIsi: {
          ...SAMPLE_BULLETIN.tipografiIsi,
          ...(parsed.tipografiIsi ?? {}),
        },
        background: {
          ...SAMPLE_BULLETIN.background,
          ...(parsed.background ?? {}),
        },
        gambarList: Array.isArray(parsed.gambarList) ? parsed.gambarList : [],
      };
    }
  } catch {
    // Abaikan jika penyimpanan lokal belum tersedia atau rusak
  }
  return SAMPLE_BULLETIN;
}

export default function App() {
  const [data, setData] = useState<BulletinData>(loadInitialData);
  const [activeTab, setActiveTab] = useState<EditorTab>('identitas');

  // Kontrol mode tampilan & pembatas geser desktop
  const [viewMode, setViewMode] = useState<WorkspaceViewMode>('split');
  const [splitPercent, setSplitPercent] = useState<number>(45);
  const [isDraggingDivider, setIsDraggingDivider] = useState(false);

  // Pengalih layar kecil (< lg)
  const [mobileView, setMobileView] = useState<'editor' | 'preview'>('editor');

  const [lastSavedText, setLastSavedText] = useState('Draf tersimpan otomatis');
  const [isExportingWord, setIsExportingWord] = useState(false);
  const [isExportingPdf, setIsExportingPdf] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);

  const compactTriggerRef = useRef<(() => void) | null>(null);
  const workspaceRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
        const now = new Date();
        const hh = String(now.getHours()).padStart(2, '0');
        const mm = String(now.getMinutes()).padStart(2, '0');
        setLastSavedText(`Tersimpan otomatis pukul ${hh}:${mm}`);
      } catch {
        setLastSavedText('Gagal menyimpan ke penyimpanan lokal');
      }
    }, 350);
    return () => clearTimeout(timer);
  }, [data]);

  // Logika geser pembatas panel kiri & kanan pada desktop
  useEffect(() => {
    if (!isDraggingDivider) return;

    const prevCursor = document.body.style.cursor;
    const prevSelect = document.body.style.userSelect;
    document.body.style.cursor = 'col-resize';
    document.body.style.userSelect = 'none';

    const handlePointerMove = (e: PointerEvent) => {
      const container = workspaceRef.current;
      if (!container) return;
      const rect = container.getBoundingClientRect();
      if (rect.width <= 0) return;
      const rawPercent = ((e.clientX - rect.left) / rect.width) * 100;
      const clamped = Math.min(72, Math.max(28, rawPercent));
      setSplitPercent(Math.round(clamped * 10) / 10);
    };

    const handlePointerUp = () => {
      setIsDraggingDivider(false);
    };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('pointercancel', handlePointerUp);

    return () => {
      document.body.style.cursor = prevCursor;
      document.body.style.userSelect = prevSelect;
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('pointercancel', handlePointerUp);
    };
  }, [isDraggingDivider]);

  const handleFieldChange = useCallback(
    <K extends keyof BulletinData>(field: K, value: BulletinData[K]) => {
      setData((prev) => ({ ...prev, [field]: value }));
    },
    []
  );

  const handleSaveDraft = useCallback(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
      const now = new Date();
      const hh = String(now.getHours()).padStart(2, '0');
      const mm = String(now.getMinutes()).padStart(2, '0');
      const ss = String(now.getSeconds()).padStart(2, '0');
      setLastSavedText(`Draf disimpan (${hh}:${mm}:${ss})`);
    } catch {
      setLastSavedText('Gagal menyimpan draf');
    }
  }, [data]);

  const handleLoadSample = useCallback(() => {
    setData((prev) => ({
      ...SAMPLE_BULLETIN,
      ukuranKertas: prev.ukuranKertas,
      targetHalamanA5: prev.targetHalamanA5,
      orientasi: prev.orientasi,
      marginMm: prev.marginMm,
      kolomArtikel: prev.kolomArtikel,
      temaWarna: prev.temaWarna,
      tipografiJudul: prev.tipografiJudul,
      tipografiSubjudul: prev.tipografiSubjudul,
      tipografiIsi: prev.tipografiIsi,
      background: prev.background,
      gambarList: prev.gambarList,
    }));
  }, []);

  const handleResetForm = useCallback(() => {
    setData(EMPTY_BULLETIN);
  }, []);

  const handleApplyDraft = useCallback((draft: GeneratedDraft) => {
    setData((prev) => ({
      ...prev,
      judulArtikel: draft.judul || prev.judulArtikel,
      subjudulArtikel: draft.subjudul || prev.subjudulArtikel,
      isiArtikel: draft.isiArtikel || prev.isiArtikel,
      dalilArab: draft.dalilArab || prev.dalilArab,
      dalilTerjemahan: draft.dalilTerjemahan || prev.dalilTerjemahan,
      dalilSumber: draft.dalilSumber || prev.dalilSumber,
      tampilkanHikmah: true,
      judulHikmah: draft.hikmahJudul || prev.judulHikmah,
      isiHikmah: draft.hikmahIsi || prev.isiHikmah,
    }));
  }, []);

  const handleApplyCompact = useCallback((compacted: CompactResult) => {
    setData((prev) => ({
      ...prev,
      subjudulArtikel: compacted.subjudul || prev.subjudulArtikel,
      isiArtikel: compacted.isiArtikel || prev.isiArtikel,
      isiHikmah: compacted.hikmahIsi || prev.isiHikmah,
    }));
  }, []);

  const handleRequestCompactFromPreview = useCallback(() => {
    setActiveTab('asisten');
    setMobileView('editor');
    if (viewMode === 'preview') {
      setViewMode('split');
    }
    setTimeout(() => {
      compactTriggerRef.current?.();
    }, 60);
  }, [viewMode]);

  const handleDownloadWord = useCallback(async () => {
    setExportError(null);
    setIsExportingWord(true);
    try {
      await exportToWord(data);
    } catch (err) {
      setExportError(
        err instanceof Error
          ? `Gagal membuat file Word: ${err.message}`
          : 'Gagal mengekspor dokumen Word.'
      );
    } finally {
      setIsExportingWord(false);
    }
  }, [data]);

  const handleDownloadPdf = useCallback(async () => {
    setExportError(null);
    setIsExportingPdf(true);
    try {
      await exportToPdf(data);
    } catch (err) {
      setExportError(
        err instanceof Error
          ? `Gagal membuat file PDF: ${err.message}. Anda juga dapat memakai tombol Cetak > Simpan sebagai PDF.`
          : 'Gagal mengekspor PDF. Silakan gunakan tombol Cetak > Simpan sebagai PDF.'
      );
    } finally {
      setIsExportingPdf(false);
    }
  }, [data]);

  const handlePrint = useCallback(() => {
    window.print();
  }, []);

  const handleSelectViewMode = (mode: WorkspaceViewMode) => {
    setViewMode(mode);
    if (mode === 'split') {
      setSplitPercent(45);
    } else if (mode === 'editor') {
      setMobileView('editor');
    } else if (mode === 'preview') {
      setMobileView('preview');
    }
  };

  const handleDividerKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      setSplitPercent((prev) => Math.max(28, Math.round(prev - 2)));
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      setSplitPercent((prev) => Math.min(72, Math.round(prev + 2)));
    } else if (e.key === 'Home') {
      e.preventDefault();
      setSplitPercent(45);
    }
  };

  const roundedEditorPct = Math.round(splitPercent);
  const roundedPreviewPct = 100 - roundedEditorPct;

  // Kelas visibilitas panel kiri (editor) pada mobile & desktop
  const editorVisibilityClass =
    viewMode === 'preview'
      ? 'hidden lg:hidden'
      : viewMode === 'editor'
      ? 'block lg:block lg:w-full'
      : mobileView === 'editor'
      ? 'block'
      : 'hidden lg:block';

  // Kelas visibilitas panel kanan (pratinjau kertas) — tetap ter-render offscreen saat tersembunyi agar Download PDF & Cetak selalu bekerja
  const previewOffscreenClass =
    'fixed -left-[9999px] top-0 pointer-events-none opacity-0';

  const previewVisibilityClass =
    viewMode === 'editor'
      ? previewOffscreenClass
      : viewMode === 'preview'
      ? 'block lg:block lg:w-full'
      : mobileView === 'preview'
      ? 'block'
      : `${previewOffscreenClass} lg:static lg:block lg:pointer-events-auto lg:opacity-100`;

  return (
    <div className="flex min-h-screen flex-col bg-[#F6F5F1] text-stone-900">
      <TopToolbar
        lastSavedText={lastSavedText}
        isExportingWord={isExportingWord}
        isExportingPdf={isExportingPdf}
        exportError={exportError}
        onDismissExportError={() => setExportError(null)}
        onSaveDraft={handleSaveDraft}
        onLoadSample={handleLoadSample}
        onResetForm={handleResetForm}
        onDownloadWord={handleDownloadWord}
        onDownloadPdf={handleDownloadPdf}
        onPrint={handlePrint}
      />

      {/* Bilah Kontrol Mode Tampilan Workspace */}
      <div className="no-print border-b border-stone-200 bg-[#FAF9F6] px-4 py-2 lg:px-6">
        <div className="mx-auto flex max-w-[1600px] items-center justify-between gap-4">
          {/* Desktop Mode Tampilan */}
          <div className="hidden lg:flex items-center gap-3">
            <span className="text-xs font-semibold text-stone-600 whitespace-nowrap">
              Mode Tampilan:
            </span>
            <div
              role="group"
              aria-label="Pilih mode tampilan workspace"
              className="inline-flex items-center gap-1 rounded-lg border border-stone-200 bg-stone-100 p-0.5"
            >
              <button
                type="button"
                onClick={() => handleSelectViewMode('split')}
                className={`inline-flex h-8 items-center gap-1.5 rounded-md px-3 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  viewMode === 'split'
                    ? 'bg-white text-stone-900 shadow-xs'
                    : 'text-stone-600 hover:text-stone-900'
                }`}
              >
                <Columns2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Split (45/55)</span>
              </button>

              <button
                type="button"
                onClick={() => handleSelectViewMode('editor')}
                className={`inline-flex h-8 items-center gap-1.5 rounded-md px-3 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  viewMode === 'editor'
                    ? 'bg-white text-stone-900 shadow-xs'
                    : 'text-stone-600 hover:text-stone-900'
                }`}
              >
                <FileEdit className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Fokus Editor</span>
              </button>

              <button
                type="button"
                onClick={() => handleSelectViewMode('preview')}
                className={`inline-flex h-8 items-center gap-1.5 rounded-md px-3 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  viewMode === 'preview'
                    ? 'bg-white text-stone-900 shadow-xs'
                    : 'text-stone-600 hover:text-stone-900'
                }`}
              >
                <FileSearch className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Fokus Kertas</span>
              </button>
            </div>
          </div>

          <div className="hidden lg:flex items-center gap-2 text-xs text-stone-500 tabular-nums whitespace-nowrap">
            {viewMode === 'split' ? (
              <span>
                Proporsi: Editor {roundedEditorPct}% · Pratinjau {roundedPreviewPct}% (geser
                pembatas di tengah untuk mengubah lebar)
              </span>
            ) : viewMode === 'editor' ? (
              <span>Menampilkan panel editor penuh · Pratinjau tetap siap untuk PDF & Cetak</span>
            ) : (
              <span>Menampilkan pratinjau kertas buletin layar penuh</span>
            )}
          </div>

          {/* Mobile Pengalih Panel (< lg) */}
          <div className="grid w-full grid-cols-2 gap-1 rounded-lg bg-stone-200/70 p-1 lg:hidden">
            <button
              type="button"
              onClick={() => {
                setViewMode('split');
                setMobileView('editor');
              }}
              className={`inline-flex h-9 items-center justify-center gap-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
                mobileView === 'editor'
                  ? 'bg-white text-stone-900 shadow-xs'
                  : 'text-stone-600'
              }`}
            >
              <FileEdit className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Fokus Editor</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setViewMode('split');
                setMobileView('preview');
              }}
              className={`inline-flex h-9 items-center justify-center gap-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
                mobileView === 'preview'
                  ? 'bg-white text-stone-900 shadow-xs'
                  : 'text-stone-600'
              }`}
            >
              <FileSearch className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Fokus Kertas</span>
            </button>
          </div>
        </div>
      </div>

      {/* Workspace Utama (Split-Screen Resizable / Fokus Editor / Fokus Kertas) */}
      <main
        ref={workspaceRef}
        className="flex flex-1 flex-col lg:h-[calc(100vh-112px)] lg:flex-row lg:overflow-hidden"
      >
        {/* Panel Kiri: Editor & Asisten */}
        <div
          className={`no-print w-full lg:h-full ${
            viewMode === 'split' ? 'split-editor-pane' : ''
          } ${editorVisibilityClass}`}
          style={
            viewMode === 'split'
              ? ({ '--editor-w': `${splitPercent}%` } as React.CSSProperties)
              : undefined
          }
        >
          <div className="h-full w-full">
            <EditorPanel
              activeTab={activeTab}
              onTabChange={setActiveTab}
              data={data}
              onChange={handleFieldChange}
              onApplyDraft={handleApplyDraft}
              onApplyCompact={handleApplyCompact}
              compactTriggerRef={compactTriggerRef}
            />
          </div>
        </div>

        {/* Pembatas Geser (Drag Divider) di Desktop saat mode Split */}
        {viewMode === 'split' && (
          <div
            role="separator"
            tabIndex={0}
            aria-orientation="vertical"
            aria-label="Geser untuk mengatur lebar panel editor dan pratinjau kertas"
            aria-valuemin={28}
            aria-valuemax={72}
            aria-valuenow={roundedEditorPct}
            title="Geser kiri/kanan untuk mengatur lebar panel · Klik ganda untuk kembali ke 45/55"
            onPointerDown={(e) => {
              e.preventDefault();
              setIsDraggingDivider(true);
            }}
            onDoubleClick={() => setSplitPercent(45)}
            onKeyDown={handleDividerKeyDown}
            className={`no-print hidden lg:flex w-2.5 shrink-0 cursor-col-resize items-center justify-center border-x border-stone-200 transition-colors select-none focus-visible:outline-2 focus-visible:outline-[#064E3B] ${
              isDraggingDivider
                ? 'bg-[#064E3B]/15 border-[#064E3B]/40'
                : 'bg-stone-100 hover:bg-stone-200/80'
            }`}
          >
            <GripVertical
              className={`h-4 w-4 ${
                isDraggingDivider ? 'text-[#064E3B]' : 'text-stone-400'
              }`}
              aria-hidden="true"
            />
          </div>
        )}

        {/* Panel Kanan: Pratinjau Kertas Buletin */}
        <div
          className={`print-force-visible w-full flex-1 lg:h-full lg:min-w-0 ${previewVisibilityClass}`}
        >
          <PreviewPanel
            data={data}
            onRequestCompact={handleRequestCompactFromPreview}
          />
        </div>
      </main>
    </div>
  );
}
