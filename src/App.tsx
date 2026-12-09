import { useCallback, useEffect, useRef, useState } from 'react';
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
  const [mobileView, setMobileView] = useState<'editor' | 'preview'>('editor');
  const [lastSavedText, setLastSavedText] = useState('Draf tersimpan otomatis');

  const compactTriggerRef = useRef<(() => void) | null>(null);

  // Simpan otomatis ke localStorage saat data berubah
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
    setTimeout(() => {
      compactTriggerRef.current?.();
    }, 60);
  }, []);

  const handlePrint = useCallback(() => {
    window.print();
  }, []);

  return (
    <div className="flex min-h-screen flex-col bg-[#F6F5F1] text-stone-900">
      <TopToolbar
        lastSavedText={lastSavedText}
        onSaveDraft={handleSaveDraft}
        onLoadSample={handleLoadSample}
        onResetForm={handleResetForm}
        onPrint={handlePrint}
      />

      {/* Pengalih panel responsif untuk layar kecil */}
      <div className="no-print border-b border-stone-200 bg-white px-4 py-2 lg:hidden">
        <div className="grid grid-cols-2 gap-1 rounded-lg bg-stone-100 p-1">
          <button
            type="button"
            onClick={() => setMobileView('editor')}
            className={`h-9 rounded-md text-xs font-semibold transition-colors ${
              mobileView === 'editor'
                ? 'bg-white text-stone-900 shadow-xs'
                : 'text-stone-600'
            }`}
          >
            Panel Editor
          </button>
          <button
            type="button"
            onClick={() => setMobileView('preview')}
            className={`h-9 rounded-md text-xs font-semibold transition-colors ${
              mobileView === 'preview'
                ? 'bg-white text-stone-900 shadow-xs'
                : 'text-stone-600'
            }`}
          >
            Pratinjau Kertas
          </button>
        </div>
      </div>

      {/* Split-Screen Workspace: Kiri 45%, Kanan 55% */}
      <main className="flex flex-1 flex-col lg:h-[calc(100vh-64px)] lg:flex-row lg:overflow-hidden">
        <div
          className={`w-full lg:block lg:h-full lg:w-[45%] ${
            mobileView === 'editor' ? 'block' : 'hidden'
          }`}
        >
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

        <div
          className={`w-full flex-1 lg:block lg:h-full lg:w-[55%] ${
            mobileView === 'preview' ? 'block' : 'hidden'
          }`}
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
