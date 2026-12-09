import { useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  BookOpenCheck,
  CheckCircle2,
  Loader2,
  Minimize2,
  PenTool,
} from 'lucide-react';
import { QUICK_TOPICS } from '../../data/presets';
import {
  BulletinData,
  CompactResult,
  GeneratedDraft,
  NadaBahasa,
  TargetPembaca,
} from '../../types/bulletin';

interface TabAsistenProps {
  data: BulletinData;
  onApplyDraft: (draft: GeneratedDraft) => void;
  onApplyCompact: (compacted: CompactResult) => void;
  onSwitchToContent: () => void;
  compactTriggerRef?: React.MutableRefObject<(() => void) | null>;
}

const TARGET_OPTIONS: TargetPembaca[] = ['Jamaah Umum', 'Remaja & Pemuda', 'Keluarga'];
const NADA_OPTIONS: NadaBahasa[] = [
  'Sejuk & Menyentuh',
  'Tegas & Menggugah',
  'Ringan & Praktis',
];

export function TabAsisten({
  data,
  onApplyDraft,
  onApplyCompact,
  onSwitchToContent,
  compactTriggerRef,
}: TabAsistenProps) {
  const [topik, setTopik] = useState('Menjaga Lisan di Era Media Sosial');
  const [targetPembaca, setTargetPembaca] = useState<TargetPembaca>('Jamaah Umum');
  const [nadaBahasa, setNadaBahasa] = useState<NadaBahasa>('Sejuk & Menyentuh');

  const [isGenerating, setIsGenerating] = useState(false);
  const [isCompacting, setIsCompacting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const parseResponsePayload = async (res: Response) => {
    const text = await res.text();
    try {
      return JSON.parse(text) as Record<string, unknown>;
    } catch {
      return {
        error: text
          ? `Server mengembalikan respons non-JSON (${res.status}): ${text.slice(0, 140)}`
          : `Permintaan gagal dengan status ${res.status}.`,
      };
    }
  };

  const handleGenerate = async () => {
    if (!topik.trim()) {
      setErrorMsg('Silakan isi topik atau tema kajian terlebih dahulu.');
      return;
    }

    setErrorMsg(null);
    setSuccessMsg(null);
    setIsGenerating(true);

    try {
      const res = await fetch('/api/buletin/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          topik: topik.trim(),
          targetPembaca,
          nadaBahasa,
        }),
      });

      const payload = await parseResponsePayload(res);
      if (!res.ok) {
        throw new Error(
          typeof payload?.error === 'string' ? payload.error : 'Gagal membuat draf buletin.'
        );
      }

      onApplyDraft(payload as unknown as GeneratedDraft);
      setSuccessMsg(
        'Draf buletin berhasil dibuat dan diisikan ke formulir editor. Pratinjau kertas sudah diperbarui.'
      );
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Terjadi kendala saat menyusun draf.'
      );
    } finally {
      setIsGenerating(false);
    }
  };

  const handleCompact = async () => {
    if (!data.isiArtikel.trim()) {
      setErrorMsg('Isi artikel masih kosong. Buat draf atau isi artikel terlebih dahulu.');
      return;
    }

    setErrorMsg(null);
    setSuccessMsg(null);
    setIsCompacting(true);

    try {
      const res = await fetch('/api/buletin/compact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          judul: data.judulArtikel,
          subjudul: data.subjudulArtikel,
          isiArtikel: data.isiArtikel,
          hikmahIsi: data.isiHikmah,
          ukuranKertas: data.ukuranKertas,
        }),
      });

      const payload = await parseResponsePayload(res);
      if (!res.ok) {
        throw new Error(
          typeof payload?.error === 'string'
            ? payload.error
            : 'Gagal merapikan dan memadatkan teks.'
        );
      }

      onApplyCompact(payload as unknown as CompactResult);
      setSuccessMsg(
        'Artikel berhasil dirapikan dan dipadatkan agar lebih pas di lembar cetak.'
      );
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Terjadi kendala saat memadatkan teks.'
      );
    } finally {
      setIsCompacting(false);
    }
  };

  if (compactTriggerRef) {
    compactTriggerRef.current = handleCompact;
  }

  return (
    <div className="space-y-6">
      <section className="space-y-4">
        <div className="border-b border-stone-200 pb-2">
          <h2 className="text-sm font-semibold text-stone-900">
            Asisten Penulis Dakwah
          </h2>
          <p className="text-xs text-stone-500 mt-0.5">
            Susun draf artikel kajian, kutipan dalil, dan poin hikmah secara terstruktur.
          </p>
        </div>

        <div>
          <label htmlFor="topikKajian" className="block text-xs font-semibold text-stone-700 mb-1.5">
            Topik / Tema Kajian
          </label>
          <input
            id="topikKajian"
            type="text"
            value={topik}
            onChange={(e) => setTopik(e.target.value)}
            placeholder="Contoh: Menjaga Lisan di Era Media Sosial"
            className="w-full rounded-lg border border-stone-200 bg-white px-3.5 py-2.5 text-sm text-stone-900 placeholder:text-stone-400 transition-colors focus:border-[#0F5132] focus:outline-none focus:ring-2 focus:ring-[#0F5132]/15"
          />
          <div className="mt-2">
            <span className="block text-[11px] font-medium text-stone-500 mb-1.5">
              Ide topik cepat:
            </span>
            <div className="flex flex-wrap gap-1.5">
              {QUICK_TOPICS.map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => setTopik(item)}
                  className="rounded-md border border-stone-200 bg-stone-50 px-2.5 py-1 text-[11px] text-stone-700 transition-colors hover:border-[#0F5132] hover:bg-[#F2F8F4] hover:text-[#0F5132] text-left"
                >
                  {item}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div>
          <span className="block text-xs font-semibold text-stone-700 mb-1.5">
            Target Pembaca
          </span>
          <div className="grid grid-cols-3 gap-2">
            {TARGET_OPTIONS.map((option) => {
              const active = targetPembaca === option;
              return (
                <button
                  key={option}
                  type="button"
                  onClick={() => setTargetPembaca(option)}
                  className={`rounded-lg border px-2.5 py-2 text-xs font-medium transition-colors ${
                    active
                      ? 'border-[#0F5132] bg-[#F2F8F4] text-[#0F5132]'
                      : 'border-stone-200 bg-white text-stone-700 hover:bg-stone-50'
                  }`}
                >
                  {option}
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <span className="block text-xs font-semibold text-stone-700 mb-1.5">
            Nada Bahasa
          </span>
          <div className="grid grid-cols-3 gap-2">
            {NADA_OPTIONS.map((option) => {
              const active = nadaBahasa === option;
              return (
                <button
                  key={option}
                  type="button"
                  onClick={() => setNadaBahasa(option)}
                  className={`rounded-lg border px-2.5 py-2 text-xs font-medium transition-colors ${
                    active
                      ? 'border-[#0F5132] bg-[#F2F8F4] text-[#0F5132]'
                      : 'border-stone-200 bg-white text-stone-700 hover:bg-stone-50'
                  }`}
                >
                  {option}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-col gap-2.5 pt-1 sm:flex-row">
          <button
            type="button"
            onClick={handleGenerate}
            disabled={isGenerating || isCompacting}
            className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-lg bg-[#0F5132] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#0B3D26] disabled:cursor-not-allowed disabled:opacity-60 whitespace-nowrap"
          >
            {isGenerating ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                <span>Menyusun Draf...</span>
              </>
            ) : (
              <>
                <PenTool className="h-4 w-4" aria-hidden="true" />
                <span>Buat Draf Otomatis</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleCompact}
            disabled={isGenerating || isCompacting || !data.isiArtikel.trim()}
            className="inline-flex h-11 items-center justify-center gap-2 rounded-lg border border-stone-300 bg-white px-4 text-xs font-semibold text-stone-800 transition-colors hover:bg-stone-50 disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap"
          >
            {isCompacting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                <span>Memadatkan...</span>
              </>
            ) : (
              <>
                <Minimize2 className="h-4 w-4" aria-hidden="true" />
                <span>Rapikan & Padatkan Teks</span>
              </>
            )}
          </button>
        </div>
      </section>

      {errorMsg && (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 p-3.5 text-xs text-red-800"
        >
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-red-700" aria-hidden="true" />
            <div className="leading-relaxed">{errorMsg}</div>
          </div>
        </div>
      )}

      {successMsg && (
        <div className="rounded-lg border border-emerald-200 bg-[#F2F8F4] p-3.5 text-xs text-stone-800">
          <div className="flex items-start gap-2.5">
            <CheckCircle2
              className="mt-0.5 h-4 w-4 shrink-0 text-[#0F5132]"
              aria-hidden="true"
            />
            <div className="space-y-2">
              <p className="leading-relaxed text-stone-800">{successMsg}</p>
              <button
                type="button"
                onClick={onSwitchToContent}
                className="inline-flex items-center gap-1 font-semibold text-[#0F5132] hover:underline"
              >
                <span>Sunting hasil di tab Isi Konten</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="rounded-lg border border-amber-200 bg-amber-50/70 p-4">
        <div className="flex items-start gap-2.5">
          <BookOpenCheck
            className="mt-0.5 h-4 w-4 shrink-0 text-amber-800"
            aria-hidden="true"
          />
          <div className="space-y-1 text-xs leading-relaxed text-amber-950">
            <p className="font-semibold">Pengingat Verifikasi Dalil</p>
            <p className="text-amber-900">
              Mohon periksa kembali teks Arab beserta harakatnya, nomor ayat Al-Qur&apos;an,
              serta status dan nomor hadis pada mushaf atau kitab rujukan tepercaya sebelum
              buletin dicetak dan disebarluaskan kepada jamaah.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
