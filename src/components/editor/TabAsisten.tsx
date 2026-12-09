import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  BookOpenCheck,
  CheckCircle2,
  FileText,
  Loader2,
  Minimize2,
  Minus,
  PenTool,
  Plus,
} from 'lucide-react';
import {
  MAX_CUSTOM_PAGES,
  MIN_CUSTOM_PAGES,
  PAPER_SPECS,
  QUICK_TOPICS,
} from '../../data/presets';
import {
  BulletinData,
  CompactResult,
  GeneratedDraft,
  NadaBahasa,
  TargetPembaca,
} from '../../types/bulletin';
import { computeBulletinWordEstimate } from '../../utils/wordEstimate';

interface TabAsistenProps {
  data: BulletinData;
  onChange: <K extends keyof BulletinData>(field: K, value: BulletinData[K]) => void;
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
const ASSISTANT_PAGE_PRESETS: number[] = [1, 2, 4, 6, 8, 10, 12];

export function TabAsisten({
  data,
  onChange,
  onApplyDraft,
  onApplyCompact,
  onSwitchToContent,
  compactTriggerRef,
}: TabAsistenProps) {
  const [topik, setTopik] = useState('Menjaga Lisan di Era Media Sosial');
  const [targetPembaca, setTargetPembaca] = useState<TargetPembaca>('Jamaah Umum');
  const [nadaBahasa, setNadaBahasa] = useState<NadaBahasa>('Sejuk & Menyentuh');

  const [customPageInput, setCustomPageInput] = useState<string>(
    data.targetHalaman === 'auto' ? '' : String(data.targetHalaman)
  );

  useEffect(() => {
    setCustomPageInput(data.targetHalaman === 'auto' ? '' : String(data.targetHalaman));
  }, [data.targetHalaman]);

  const [isGenerating, setIsGenerating] = useState(false);
  const [isCompacting, setIsCompacting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const estimate = useMemo(() => computeBulletinWordEstimate(data), [data]);
  const paperSpec = PAPER_SPECS[data.ukuranKertas];
  const isLandscape = data.orientasi === 'landscape';

  const applyClampedPages = (rawVal: number) => {
    const clamped = Math.min(MAX_CUSTOM_PAGES, Math.max(MIN_CUSTOM_PAGES, Math.round(rawVal)));
    onChange('targetHalaman', clamped);
    setCustomPageInput(String(clamped));
  };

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
          targetHalaman: estimate.effectivePages,
          modeHalaman: data.targetHalaman === 'auto' ? 'otomatis' : 'kustom',
          targetKata: estimate.targetWords,
          minKata: estimate.minWords,
          maxKata: estimate.maxWords,
          jumlahSubjudul: estimate.recommendedSections,
          jumlahParagraf: estimate.recommendedParagraphs,
          ukuranKertas: data.ukuranKertas,
          kolomArtikel: data.kolomArtikel,
          sertakanDalil: data.tampilkanDalil,
          sertakanHikmah: data.tampilkanHikmah,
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
        `Draf buletin untuk target ${estimate.effectivePages} halaman ${paperSpec.nama} (~${estimate.targetWords.toLocaleString('id-ID')} kata) berhasil dibuat dan diisikan ke editor.`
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
            Susun draf artikel kajian, kutipan dalil, dan poin hikmah sesuai target halaman cetak.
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

        {/* Kontrol Target Jumlah Halaman Buletin (Sinkron dengan Tata Letak) */}
        <div className="space-y-3 rounded-lg border border-stone-200 bg-stone-50/60 p-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold text-stone-800">
              Target Jumlah Halaman Buletin
            </span>
            <span className="text-[11px] font-semibold text-[#0F5132] tabular-nums">
              {data.targetHalaman === 'auto'
                ? `Otomatis · ${estimate.effectivePages} Hal. (${paperSpec.nama})`
                : `${data.targetHalaman} Halaman · ${paperSpec.nama}`}
            </span>
          </div>
          <p className="text-[11px] leading-relaxed text-stone-500">
            Terhubung langsung dengan pengaturan halaman di tab Tata Letak. Ubah jumlah halaman
            untuk menyesuaikan panjang draf yang disusun asisten.
          </p>

          <div className="grid grid-cols-4 gap-1.5">
            <button
              type="button"
              onClick={() => onChange('targetHalaman', 'auto')}
              className={`h-9 rounded-md border px-2 text-[11px] font-semibold transition-colors whitespace-nowrap ${
                data.targetHalaman === 'auto'
                  ? 'border-[#0F5132] bg-[#0F5132] text-white'
                  : 'border-stone-200 bg-white text-stone-700 hover:bg-stone-50'
              }`}
            >
              Otomatis
            </button>
            {ASSISTANT_PAGE_PRESETS.map((num) => {
              const active = data.targetHalaman === num;
              return (
                <button
                  key={num}
                  type="button"
                  onClick={() => onChange('targetHalaman', num)}
                  className={`h-9 rounded-md border px-2 text-[11px] font-medium transition-colors tabular-nums whitespace-nowrap ${
                    active
                      ? 'border-[#0F5132] bg-[#0F5132] text-white font-semibold'
                      : 'border-stone-200 bg-white text-stone-700 hover:bg-stone-50'
                  }`}
                >
                  {num} Hal
                </button>
              );
            })}
          </div>

          <div
            className={`flex flex-wrap items-center justify-between gap-2 rounded-md border px-2.5 py-2 transition-colors ${
              data.targetHalaman !== 'auto' &&
              !ASSISTANT_PAGE_PRESETS.includes(data.targetHalaman)
                ? 'border-[#0F5132] bg-[#F2F8F4]'
                : 'border-stone-200 bg-white'
            }`}
          >
            <label
              htmlFor="asistenCustomPageInput"
              className="text-[11px] font-medium text-stone-700"
            >
              Jumlah Kustom ({MIN_CUSTOM_PAGES}–{MAX_CUSTOM_PAGES} hal):
            </label>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  const current =
                    data.targetHalaman === 'auto'
                      ? estimate.effectivePages
                      : Number(data.targetHalaman);
                  applyClampedPages(current - 1);
                }}
                aria-label="Kurangi target halaman"
                className="inline-flex h-7 w-7 items-center justify-center rounded border border-stone-200 bg-stone-50 text-stone-700 transition-colors hover:bg-stone-100"
              >
                <Minus className="h-3 w-3" aria-hidden="true" />
              </button>
              <input
                id="asistenCustomPageInput"
                type="number"
                min={MIN_CUSTOM_PAGES}
                max={MAX_CUSTOM_PAGES}
                step={1}
                placeholder="Bebas"
                value={customPageInput}
                onChange={(e) => {
                  const val = e.target.value;
                  setCustomPageInput(val);
                  if (val.trim() === '') return;
                  const parsed = Number(val);
                  if (
                    Number.isFinite(parsed) &&
                    parsed >= MIN_CUSTOM_PAGES &&
                    parsed <= MAX_CUSTOM_PAGES
                  ) {
                    onChange('targetHalaman', Math.round(parsed));
                  }
                }}
                onBlur={() => {
                  if (customPageInput.trim() === '') {
                    setCustomPageInput(
                      data.targetHalaman === 'auto' ? '' : String(data.targetHalaman)
                    );
                    return;
                  }
                  const parsed = Number(customPageInput);
                  if (!Number.isFinite(parsed)) {
                    setCustomPageInput(
                      data.targetHalaman === 'auto' ? '' : String(data.targetHalaman)
                    );
                    return;
                  }
                  applyClampedPages(parsed);
                }}
                className="h-7 w-16 rounded border border-stone-300 bg-white px-1.5 text-center text-xs font-semibold text-stone-900 tabular-nums focus:border-[#0F5132] focus:outline-none"
              />
              <button
                type="button"
                onClick={() => {
                  const current =
                    data.targetHalaman === 'auto'
                      ? estimate.effectivePages
                      : Number(data.targetHalaman);
                  applyClampedPages(current + 1);
                }}
                aria-label="Tambah target halaman"
                className="inline-flex h-7 w-7 items-center justify-center rounded border border-stone-200 bg-stone-50 text-stone-700 transition-colors hover:bg-stone-100"
              >
                <Plus className="h-3 w-3" aria-hidden="true" />
              </button>
              <span className="text-[11px] text-stone-500">Hal.</span>
            </div>
          </div>
        </div>

        {/* Panel Prediksi Estimasi Jumlah Kata Real-Time */}
        <div className="space-y-3 rounded-lg border border-emerald-200/80 bg-[#F2F8F4]/70 p-3.5">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2">
              <FileText className="h-4 w-4 shrink-0 text-[#0F5132]" aria-hidden="true" />
              <div>
                <div className="text-xs font-semibold text-stone-900">
                  Prediksi Target Panjang Artikel
                </div>
                <div className="text-[11px] text-stone-600 tabular-nums">
                  Rentang ideal {estimate.minWords.toLocaleString('id-ID')}–
                  {estimate.maxWords.toLocaleString('id-ID')} kata ·{' '}
                  {estimate.recommendedSections} subjudul · ~{estimate.recommendedParagraphs}{' '}
                  paragraf
                </div>
              </div>
            </div>
            <div className="text-right shrink-0">
              <div className="text-base font-bold text-[#0F5132] tabular-nums leading-tight">
                ~{estimate.targetWords.toLocaleString('id-ID')} kata
              </div>
              <div className="text-[10px] text-stone-500 tabular-nums">
                {estimate.effectivePages} halaman
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-x-3 gap-y-1.5 border-t border-emerald-200/70 pt-2.5 text-[11px]">
            <div className="text-stone-600">
              Kertas:{' '}
              <span className="font-semibold text-stone-800">
                {paperSpec.nama} ({isLandscape ? 'Lanskap' : 'Potret'})
              </span>
            </div>
            <div className="text-stone-600 tabular-nums">
              Margin & Kolom:{' '}
              <span className="font-semibold text-stone-800">
                {data.marginMm} mm · {data.kolomArtikel} Kolom
              </span>
            </div>
            <div className="text-stone-600 tabular-nums">
              Ukuran Huruf Isi:{' '}
              <span className="font-semibold text-stone-800">
                {data.tipografiIsi.sizePreset} pt
              </span>
            </div>
            <div className="text-stone-600 tabular-nums">
              Kapasitas Penuh:{' '}
              <span className="font-semibold text-stone-800">
                ~{estimate.wordsPerFullPage.toLocaleString('id-ID')} kata/hal
              </span>
            </div>
          </div>

          {/* Status Aktif/Nonaktif Boks Dalil & Pojok Hikmah (Memengaruhi Estimasi) */}
          <div className="grid grid-cols-2 gap-2 border-t border-emerald-200/70 pt-2.5">
            <button
              type="button"
              onClick={() => onChange('tampilkanDalil', !data.tampilkanDalil)}
              className={`flex items-center justify-between rounded-md border px-2.5 py-1.5 text-[11px] font-medium transition-colors ${
                data.tampilkanDalil
                  ? 'border-[#0F5132]/40 bg-white text-stone-900'
                  : 'border-stone-200 bg-stone-100/70 text-stone-500'
              }`}
            >
              <span>Boks Dalil</span>
              <span
                className={`font-semibold ${
                  data.tampilkanDalil ? 'text-[#0F5132]' : 'text-stone-500'
                }`}
              >
                {data.tampilkanDalil ? 'Aktif' : 'Nonaktif'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => onChange('tampilkanHikmah', !data.tampilkanHikmah)}
              className={`flex items-center justify-between rounded-md border px-2.5 py-1.5 text-[11px] font-medium transition-colors ${
                data.tampilkanHikmah
                  ? 'border-[#0F5132]/40 bg-white text-stone-900'
                  : 'border-stone-200 bg-stone-100/70 text-stone-500'
              }`}
            >
              <span>Pojok Hikmah</span>
              <span
                className={`font-semibold ${
                  data.tampilkanHikmah ? 'text-[#0F5132]' : 'text-stone-500'
                }`}
              >
                {data.tampilkanHikmah ? 'Aktif' : 'Nonaktif'}
              </span>
            </button>
          </div>

          {estimate.isTightLayout && (
            <p className="text-[11px] leading-snug text-amber-800">
              Catatan: Ruang cetak pada konfigurasi ini cukup padat. Pertimbangkan menambah jumlah
              halaman atau mengecilkan margin bila naskah terasa sempit.
            </p>
          )}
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
