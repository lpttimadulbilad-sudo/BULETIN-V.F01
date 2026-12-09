import { useEffect, useState } from 'react';
import { Minus, Plus, RotateCcw } from 'lucide-react';
import {
  BODY_COLOR_PRESETS,
  DEFAULT_TYPOGRAPHY,
  MAX_CUSTOM_PAGES,
  MIN_CUSTOM_PAGES,
  PAGE_TARGET_PRESETS,
  PAPER_SPECS,
  SUBTITLE_COLOR_PRESETS,
  SUBTITLE_SIZE_MAP,
  THEME_PALETTES,
  TITLE_COLOR_PRESETS,
} from '../../data/presets';
import {
  BodySizePreset,
  BulletinData,
  BulletinFontFamily,
  BulletinThemeId,
  ColumnCount,
  PaperOrientation,
  PaperSize,
  SubtitleSizePreset,
  TitleSizePreset,
} from '../../types/bulletin';

interface TabIdentitasProps {
  data: BulletinData;
  onChange: <K extends keyof BulletinData>(field: K, value: BulletinData[K]) => void;
}

const INPUT_CLASS =
  'w-full rounded-lg border border-stone-200 bg-white px-3.5 py-2.5 text-sm text-stone-900 placeholder:text-stone-400 transition-colors focus:border-[#064E3B] focus:outline-none focus:ring-2 focus:ring-[#064E3B]/15';

const LABEL_CLASS = 'block text-xs font-semibold text-stone-700 mb-1.5';

function ColorPickerGroup({
  title,
  currentColor,
  fallbackHex,
  presets,
  onSelect,
}: {
  title: string;
  currentColor: string;
  fallbackHex: string;
  presets: { id: string; label: string; hex: string }[];
  onSelect: (color: string) => void;
}) {
  const effectiveHex = currentColor === 'theme' ? fallbackHex : currentColor;

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-semibold text-stone-600">{title}</span>
        <span className="text-[11px] font-mono text-stone-500 tabular-nums">
          {currentColor === 'theme' ? `Bawaan (${effectiveHex})` : effectiveHex.toUpperCase()}
        </span>
      </div>

      <div className="grid grid-cols-3 gap-1.5">
        {presets.map((preset) => {
          const active = currentColor.toLowerCase() === preset.id.toLowerCase();
          const swatchHex = preset.hex || fallbackHex;
          return (
            <button
              key={preset.id}
              type="button"
              onClick={() => onSelect(preset.id)}
              className={`flex items-center gap-2 rounded-md border px-2.5 py-2 text-left text-[11px] font-medium transition-colors ${
                active
                  ? 'border-[#064E3B] bg-[#F2F8F4] text-stone-900'
                  : 'border-stone-200 bg-white text-stone-700 hover:bg-stone-50'
              }`}
            >
              <span
                className="h-3.5 w-3.5 shrink-0 rounded-sm border border-black/15"
                style={{ backgroundColor: swatchHex }}
                aria-hidden="true"
              />
              <span className="truncate">{preset.label}</span>
            </button>
          );
        })}
      </div>

      <div className="flex items-center justify-between gap-3 pt-0.5">
        <label className="flex items-center gap-2 text-[11px] font-medium text-stone-600">
          <span>Warna Bebas:</span>
          <input
            type="color"
            value={effectiveHex}
            onChange={(e) => onSelect(e.target.value.toUpperCase())}
            className="h-7 w-9 cursor-pointer rounded border border-stone-300 bg-white p-0.5"
            aria-label={`Pilih warna bebas untuk ${title}`}
          />
          <span className="font-mono text-[11px] text-stone-700 tabular-nums">
            {effectiveHex.toUpperCase()}
          </span>
        </label>
      </div>
    </div>
  );
}

export function TabIdentitas({ data, onChange }: TabIdentitasProps) {
  const themes = Object.values(THEME_PALETTES);
  const activeTheme = THEME_PALETTES[data.temaWarna];

  const [customPageInput, setCustomPageInput] = useState<string>(
    data.targetHalaman === 'auto' ? '' : String(data.targetHalaman)
  );

  useEffect(() => {
    setCustomPageInput(data.targetHalaman === 'auto' ? '' : String(data.targetHalaman));
  }, [data.targetHalaman]);

  const applyClampedPages = (rawVal: number) => {
    const clamped = Math.min(MAX_CUSTOM_PAGES, Math.max(MIN_CUSTOM_PAGES, Math.round(rawVal)));
    onChange('targetHalaman', clamped);
    setCustomPageInput(String(clamped));
  };

  const handleResetTypography = () => {
    onChange('tipografiJudul', DEFAULT_TYPOGRAPHY.tipografiJudul);
    onChange('tipografiSubjudul', DEFAULT_TYPOGRAPHY.tipografiSubjudul);
    onChange('tipografiIsi', DEFAULT_TYPOGRAPHY.tipografiIsi);
  };

  return (
    <div className="space-y-7">
      {/* Identitas Penerbit */}
      <section className="space-y-4">
        <div className="border-b border-stone-200 pb-2">
          <h2 className="text-sm font-semibold text-stone-900">Identitas Penerbit & Kop Buletin</h2>
          <p className="mt-0.5 text-xs text-stone-500">
            Informasi ini tampil di bagian paling atas lembar buletin.
          </p>
        </div>

        <div>
          <label htmlFor="namaBuletin" className={LABEL_CLASS}>
            Nama Buletin
          </label>
          <input
            id="namaBuletin"
            type="text"
            value={data.namaBuletin}
            onChange={(e) => onChange('namaBuletin', e.target.value)}
            placeholder="Contoh: Buletin Cahaya Jum'at"
            className={INPUT_CLASS}
          />
        </div>

        <div>
          <label htmlFor="namaLembaga" className={LABEL_CLASS}>
            Nama Lembaga / Masjid / Majelis
          </label>
          <input
            id="namaLembaga"
            type="text"
            value={data.namaLembaga}
            onChange={(e) => onChange('namaLembaga', e.target.value)}
            placeholder="Contoh: Dewan Kemakmuran Masjid Al-Ikhlas"
            className={INPUT_CLASS}
          />
        </div>

        <div>
          <label htmlFor="alamatKontak" className={LABEL_CLASS}>
            Alamat & Kontak Redaksi
          </label>
          <input
            id="alamatKontak"
            type="text"
            value={data.alamatKontak}
            onChange={(e) => onChange('alamatKontak', e.target.value)}
            placeholder="Contoh: Jl. Melati No. 24 · WA Redaksi: 0812-3456-7890"
            className={INPUT_CLASS}
          />
        </div>

        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
          <div>
            <label htmlFor="nomorEdisi" className={LABEL_CLASS}>
              Nomor Edisi
            </label>
            <input
              id="nomorEdisi"
              type="text"
              value={data.nomorEdisi}
              onChange={(e) => onChange('nomorEdisi', e.target.value)}
              placeholder="Edisi 148 / Th. IV"
              className={INPUT_CLASS}
            />
          </div>
          <div>
            <label htmlFor="tanggalMasehi" className={LABEL_CLASS}>
              Tanggal Masehi
            </label>
            <input
              id="tanggalMasehi"
              type="text"
              value={data.tanggalMasehi}
              onChange={(e) => onChange('tanggalMasehi', e.target.value)}
              placeholder="Jum'at, 11 Des 2026"
              className={INPUT_CLASS}
            />
          </div>
          <div>
            <label htmlFor="tanggalHijriah" className={LABEL_CLASS}>
              Tanggal Hijriah
            </label>
            <input
              id="tanggalHijriah"
              type="text"
              value={data.tanggalHijriah}
              onChange={(e) => onChange('tanggalHijriah', e.target.value)}
              placeholder="2 Rajab 1448 H"
              className={INPUT_CLASS}
            />
          </div>
        </div>
      </section>

      {/* Pengaturan Kertas & Tata Letak */}
      <section className="space-y-5">
        <div className="border-b border-stone-200 pb-2">
          <h2 className="text-sm font-semibold text-stone-900">Pengaturan Kertas & Tata Letak</h2>
          <p className="mt-0.5 text-xs text-stone-500">
            Atur ukuran kertas, orientasi, margin, jumlah kolom, dan tema warna buletin.
          </p>
        </div>

        {/* Ukuran Kertas */}
        <div>
          <span className={LABEL_CLASS}>Ukuran Kertas (Size)</span>
          <div className="grid grid-cols-2 gap-2.5">
            {(['a4', 'a5', 'f4', 'letter'] as PaperSize[]).map((sizeId) => {
              const spec = PAPER_SPECS[sizeId];
              const active = data.ukuranKertas === sizeId;
              return (
                <button
                  key={sizeId}
                  type="button"
                  onClick={() => onChange('ukuranKertas', sizeId)}
                  className={`rounded-lg border p-3 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#064E3B] ${
                    active
                      ? 'border-[#064E3B] bg-[#F2F8F4] text-stone-900'
                      : 'border-stone-200 bg-white text-stone-700 hover:bg-stone-50'
                  }`}
                >
                  <div className="text-xs font-semibold text-stone-900">{spec.nama}</div>
                  <div className="mt-0.5 text-[11px] text-stone-500 tabular-nums">
                    {spec.dimensiLabel} · {spec.halamanLabel}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Target Jumlah Halaman (Berlaku untuk semua ukuran kertas) */}
        <div className="space-y-3 border-y border-stone-200 py-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold text-stone-800">
              Target Jumlah Halaman
            </span>
            <span className="text-[11px] font-semibold text-[#064E3B] tabular-nums">
              {data.targetHalaman === 'auto'
                ? `Otomatis · ${PAPER_SPECS[data.ukuranKertas].nama}`
                : `${data.targetHalaman} Halaman · ${PAPER_SPECS[data.ukuranKertas].nama}`}
            </span>
          </div>
          <p className="text-[11px] leading-relaxed text-stone-500">
            Berlaku untuk seluruh ukuran kertas (A4, A5 Booklet, F4, dan Letter). Pilih otomatis
            sesuai panjang naskah, pilihan cepat, atau atur angka kustom 1–{MAX_CUSTOM_PAGES} halaman.
          </p>

          <div className="grid grid-cols-5 gap-1.5">
            <button
              type="button"
              onClick={() => onChange('targetHalaman', 'auto')}
              className={`h-9 rounded-md border px-1.5 text-[11px] font-semibold transition-colors whitespace-nowrap ${
                data.targetHalaman === 'auto'
                  ? 'border-[#064E3B] bg-[#064E3B] text-white'
                  : 'border-stone-200 bg-white text-stone-700 hover:bg-stone-50'
              }`}
            >
              Otomatis
            </button>
            {PAGE_TARGET_PRESETS.map((num) => {
              const active = data.targetHalaman === num;
              return (
                <button
                  key={num}
                  type="button"
                  onClick={() => onChange('targetHalaman', num)}
                  className={`h-9 rounded-md border px-1.5 text-[11px] font-medium transition-colors tabular-nums whitespace-nowrap ${
                    active
                      ? 'border-[#064E3B] bg-[#064E3B] text-white font-semibold'
                      : 'border-stone-200 bg-white text-stone-700 hover:bg-stone-50'
                  }`}
                >
                  {num} Hal
                </button>
              );
            })}
          </div>

          {/* Input Jumlah Halaman Kustom (1-50) */}
          <div
            className={`flex flex-wrap items-center justify-between gap-2.5 rounded-lg border px-3 py-2 transition-colors ${
              data.targetHalaman !== 'auto' &&
              !PAGE_TARGET_PRESETS.includes(data.targetHalaman)
                ? 'border-[#064E3B] bg-[#F2F8F4]'
                : 'border-stone-200 bg-stone-50/70'
            }`}
          >
            <label
              htmlFor="customPageTargetInput"
              className="text-xs font-medium text-stone-700"
            >
              Jumlah Kustom ({MIN_CUSTOM_PAGES}–{MAX_CUSTOM_PAGES} hal):
            </label>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  const current =
                    data.targetHalaman === 'auto' ? 2 : Number(data.targetHalaman);
                  applyClampedPages(current - 1);
                }}
                aria-label="Kurangi jumlah halaman"
                className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-stone-200 bg-white text-stone-700 transition-colors hover:bg-stone-100"
              >
                <Minus className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
              <input
                id="customPageTargetInput"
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
                className="h-8 w-20 rounded-md border border-stone-300 bg-white px-2 text-center text-xs font-semibold text-stone-900 tabular-nums focus:border-[#064E3B] focus:outline-none"
              />
              <button
                type="button"
                onClick={() => {
                  const current =
                    data.targetHalaman === 'auto' ? 1 : Number(data.targetHalaman);
                  applyClampedPages(current + 1);
                }}
                aria-label="Tambah jumlah halaman"
                className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-stone-200 bg-white text-stone-700 transition-colors hover:bg-stone-100"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
              <span className="text-[11px] text-stone-500">Halaman</span>
            </div>
          </div>
        </div>

        {/* Orientasi Halaman */}
        <div>
          <span className={LABEL_CLASS}>Orientasi Halaman (Orientation)</span>
          <div className="grid grid-cols-2 gap-2.5">
            {(
              [
                {
                  id: 'portrait' as PaperOrientation,
                  title: 'Potret (Tegak)',
                  desc: 'Standar buletin berdiri',
                },
                {
                  id: 'landscape' as PaperOrientation,
                  title: 'Lanskap (Mendatar)',
                  desc: 'Lebar horizontal / lipat',
                },
              ] as const
            ).map((opt) => {
              const active = data.orientasi === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onChange('orientasi', opt.id)}
                  className={`rounded-lg border p-3 text-left transition-colors ${
                    active
                      ? 'border-[#064E3B] bg-[#F2F8F4]'
                      : 'border-stone-200 bg-white hover:bg-stone-50'
                  }`}
                >
                  <div className="text-xs font-semibold text-stone-900">{opt.title}</div>
                  <div className="mt-0.5 text-[11px] text-stone-500">{opt.desc}</div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Batas Margin Kertas */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-stone-700">
              Batas Margin Kertas (Margin)
            </span>
            <span className="text-xs font-semibold text-[#064E3B] tabular-nums">
              {data.marginMm} mm
            </span>
          </div>

          <div className="grid grid-cols-3 gap-2">
            {(
              [
                { label: 'Sempit', val: 8 },
                { label: 'Sedang', val: 13 },
                { label: 'Lebar', val: 20 },
              ] as const
            ).map((preset) => {
              const active = data.marginMm === preset.val;
              return (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => onChange('marginMm', preset.val)}
                  className={`rounded-lg border px-3 py-2 text-center transition-colors ${
                    active
                      ? 'border-[#064E3B] bg-[#F2F8F4] text-stone-900'
                      : 'border-stone-200 bg-white text-stone-700 hover:bg-stone-50'
                  }`}
                >
                  <div className="text-xs font-semibold">{preset.label}</div>
                  <div className="text-[11px] text-stone-500 tabular-nums">{preset.val} mm</div>
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-3 pt-1">
            <input
              type="range"
              min={6}
              max={25}
              step={1}
              value={data.marginMm}
              onChange={(e) => onChange('marginMm', Number(e.target.value))}
              aria-label="Atur batas margin kertas dalam milimeter"
              className="h-1.5 flex-1 cursor-pointer accent-[#064E3B]"
            />
            <div className="flex items-center gap-1.5">
              <input
                type="number"
                min={6}
                max={25}
                value={data.marginMm}
                onChange={(e) => {
                  const v = Number(e.target.value);
                  if (!Number.isNaN(v)) {
                    onChange('marginMm', Math.min(25, Math.max(6, v)));
                  }
                }}
                aria-label="Nilai margin milimeter"
                className="w-16 rounded-md border border-stone-200 bg-white px-2 py-1 text-center text-xs font-semibold text-stone-900 tabular-nums focus:border-[#064E3B] focus:outline-none"
              />
              <span className="text-xs text-stone-500">mm</span>
            </div>
          </div>
        </div>

        {/* Jumlah Kolom Artikel */}
        <div>
          <span className={LABEL_CLASS}>Jumlah Kolom Artikel (Columns)</span>
          <div className="grid grid-cols-3 gap-2">
            {(
              [
                { count: 1 as ColumnCount, title: '1 Kolom', desc: 'Fokus & lega' },
                { count: 2 as ColumnCount, title: '2 Kolom', desc: 'Klasik buletin' },
                { count: 3 as ColumnCount, title: '3 Kolom', desc: 'Padat tabloid' },
              ] as const
            ).map((col) => {
              const active = data.kolomArtikel === col.count;
              return (
                <button
                  key={col.count}
                  type="button"
                  onClick={() => onChange('kolomArtikel', col.count)}
                  className={`rounded-lg border p-2.5 text-left transition-colors ${
                    active
                      ? 'border-[#064E3B] bg-[#F2F8F4]'
                      : 'border-stone-200 bg-white hover:bg-stone-50'
                  }`}
                >
                  <div className="text-xs font-semibold text-stone-900">{col.title}</div>
                  <div className="mt-0.5 text-[11px] text-stone-500">{col.desc}</div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Tema Warna Buletin */}
        <div>
          <span className={LABEL_CLASS}>Tema Warna Buletin</span>
          <div className="grid grid-cols-2 gap-2.5">
            {themes.map((theme) => {
              const active = data.temaWarna === theme.id;
              return (
                <button
                  key={theme.id}
                  type="button"
                  onClick={() => onChange('temaWarna', theme.id as BulletinThemeId)}
                  className={`flex items-center gap-3 rounded-lg border p-3 text-left transition-colors ${
                    active
                      ? 'border-stone-900 bg-stone-50'
                      : 'border-stone-200 bg-white hover:bg-stone-50'
                  }`}
                >
                  <span
                    className="h-6 w-6 shrink-0 rounded-md border border-black/10"
                    style={{ backgroundColor: theme.swatch }}
                    aria-hidden="true"
                  />
                  <div className="min-w-0">
                    <div className="truncate text-xs font-semibold text-stone-900">{theme.nama}</div>
                    <div className="truncate text-[11px] text-stone-500">{theme.deskripsi}</div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Tipografi & Warna Teks */}
      <section className="space-y-6">
        <div className="flex items-start justify-between gap-3 border-b border-stone-200 pb-2.5">
          <div>
            <h2 className="text-sm font-semibold text-stone-900">Tipografi & Warna Teks</h2>
            <p className="mt-0.5 text-xs text-stone-500">
              Sesuaikan gaya font, ukuran huruf, dan warna secara terpisah untuk Judul, Subjudul,
              dan Isi naskah.
            </p>
          </div>
          <button
            type="button"
            onClick={handleResetTypography}
            className="inline-flex items-center gap-1 rounded-md border border-stone-200 bg-white px-2.5 py-1.5 text-[11px] font-medium text-stone-700 transition-colors hover:bg-stone-50 whitespace-nowrap shrink-0"
          >
            <RotateCcw className="h-3 w-3" aria-hidden="true" />
            <span>Kembalikan ke Bawaan</span>
          </button>
        </div>

        {/* 1. Judul Utama Buletin */}
        <div className="space-y-3.5 border-b border-stone-200 pb-5">
          <div>
            <h3 className="text-xs font-bold text-stone-900">1. Judul Utama Buletin</h3>
            <p className="text-[11px] text-stone-500">
              Mengatur judul utama artikel di halaman pertama buletin.
            </p>
          </div>

          <div className="space-y-1.5">
            <span className="text-[11px] font-semibold text-stone-600">Gaya Font</span>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  {
                    id: 'editorial-serif' as BulletinFontFamily,
                    name: 'Editorial Serif',
                    desc: 'Playfair Display · Tegas & klasik',
                    cls: 'font-bulletin-display',
                  },
                  {
                    id: 'classic-serif' as BulletinFontFamily,
                    name: 'Serif Klasik',
                    desc: 'Source Serif · Berwibawa & rapi',
                    cls: 'font-bulletin-serif',
                  },
                  {
                    id: 'sans-serif' as BulletinFontFamily,
                    name: 'Sans-Serif Tegas',
                    desc: 'Plus Jakarta · Modern & lugas',
                    cls: 'font-bulletin-sans',
                  },
                ] as const
              ).map((f) => {
                const active = data.tipografiJudul.fontFamily === f.id;
                return (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() =>
                      onChange('tipografiJudul', { ...data.tipografiJudul, fontFamily: f.id })
                    }
                    className={`rounded-lg border p-2.5 text-left transition-colors ${
                      active
                        ? 'border-[#064E3B] bg-[#F2F8F4]'
                        : 'border-stone-200 bg-white hover:bg-stone-50'
                    }`}
                  >
                    <div className={`text-xs font-bold text-stone-900 ${f.cls}`}>{f.name}</div>
                    <div className="mt-0.5 text-[10px] leading-tight text-stone-500">{f.desc}</div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-1.5">
            <span className="text-[11px] font-semibold text-stone-600">Ukuran Font</span>
            <div className="grid grid-cols-4 gap-2">
              {(
                [
                  { id: '15' as TitleSizePreset, label: 'Kecil', detail: '15 pt' },
                  { id: '17.5' as TitleSizePreset, label: 'Sedang', detail: '17.5 pt' },
                  { id: '20' as TitleSizePreset, label: 'Besar', detail: '20 pt' },
                  { id: '23' as TitleSizePreset, label: 'Ekstra', detail: '23 pt' },
                ] as const
              ).map((sz) => {
                const active = data.tipografiJudul.sizePreset === sz.id;
                return (
                  <button
                    key={sz.id}
                    type="button"
                    onClick={() =>
                      onChange('tipografiJudul', { ...data.tipografiJudul, sizePreset: sz.id })
                    }
                    className={`rounded-md border px-2 py-2 text-center transition-colors ${
                      active
                        ? 'border-[#064E3B] bg-[#F2F8F4] text-stone-900'
                        : 'border-stone-200 bg-white text-stone-700 hover:bg-stone-50'
                    }`}
                  >
                    <div className="text-xs font-semibold">{sz.label}</div>
                    <div className="text-[10px] text-stone-500 tabular-nums">{sz.detail}</div>
                  </button>
                );
              })}
            </div>
          </div>

          <ColorPickerGroup
            title="Warna Teks"
            currentColor={data.tipografiJudul.color}
            fallbackHex={activeTheme.primary}
            presets={TITLE_COLOR_PRESETS}
            onSelect={(color) =>
              onChange('tipografiJudul', { ...data.tipografiJudul, color })
            }
          />
        </div>

        {/* 2. Subjudul & Subjudul Bagian (##) */}
        <div className="space-y-3.5 border-b border-stone-200 pb-5">
          <div>
            <h3 className="text-xs font-bold text-stone-900">
              2. Subjudul & Subjudul Bagian (##)
            </h3>
            <p className="text-[11px] text-stone-500">
              Mengatur pengantar singkat di bawah judul serta subjudul bagian bertanda ##.
            </p>
          </div>

          <div className="space-y-1.5">
            <span className="text-[11px] font-semibold text-stone-600">Gaya Font</span>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  {
                    id: 'classic-serif' as BulletinFontFamily,
                    name: 'Serif Klasik',
                    desc: 'Source Serif · Selaras naskah',
                    cls: 'font-bulletin-serif',
                  },
                  {
                    id: 'editorial-serif' as BulletinFontFamily,
                    name: 'Editorial Serif',
                    desc: 'Playfair Display · Menonjol',
                    cls: 'font-bulletin-display',
                  },
                  {
                    id: 'sans-serif' as BulletinFontFamily,
                    name: 'Sans-Serif Tegas',
                    desc: 'Plus Jakarta · Bersih & kontras',
                    cls: 'font-bulletin-sans',
                  },
                ] as const
              ).map((f) => {
                const active = data.tipografiSubjudul.fontFamily === f.id;
                return (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() =>
                      onChange('tipografiSubjudul', {
                        ...data.tipografiSubjudul,
                        fontFamily: f.id,
                      })
                    }
                    className={`rounded-lg border p-2.5 text-left transition-colors ${
                      active
                        ? 'border-[#064E3B] bg-[#F2F8F4]'
                        : 'border-stone-200 bg-white hover:bg-stone-50'
                    }`}
                  >
                    <div className={`text-xs font-bold text-stone-900 ${f.cls}`}>{f.name}</div>
                    <div className="mt-0.5 text-[10px] leading-tight text-stone-500">{f.desc}</div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-1.5">
            <span className="text-[11px] font-semibold text-stone-600">Ukuran Font</span>
            <div className="grid grid-cols-4 gap-2">
              {(['kecil', 'sedang', 'besar', 'ekstra'] as SubtitleSizePreset[]).map((szKey) => {
                const sz = SUBTITLE_SIZE_MAP[szKey];
                const active = data.tipografiSubjudul.sizePreset === szKey;
                return (
                  <button
                    key={szKey}
                    type="button"
                    onClick={() =>
                      onChange('tipografiSubjudul', {
                        ...data.tipografiSubjudul,
                        sizePreset: szKey,
                      })
                    }
                    className={`rounded-md border px-1.5 py-2 text-center transition-colors ${
                      active
                        ? 'border-[#064E3B] bg-[#F2F8F4] text-stone-900'
                        : 'border-stone-200 bg-white text-stone-700 hover:bg-stone-50'
                    }`}
                  >
                    <div className="text-xs font-semibold">{sz.label}</div>
                    <div className="text-[10px] text-stone-500 tabular-nums">{sz.detail}</div>
                  </button>
                );
              })}
            </div>
          </div>

          <ColorPickerGroup
            title="Warna Teks"
            currentColor={data.tipografiSubjudul.color}
            fallbackHex={activeTheme.primary}
            presets={SUBTITLE_COLOR_PRESETS}
            onSelect={(color) =>
              onChange('tipografiSubjudul', { ...data.tipografiSubjudul, color })
            }
          />
        </div>

        {/* 3. Isi Artikel, Rubrik & Naskah */}
        <div className="space-y-3.5">
          <div>
            <h3 className="text-xs font-bold text-stone-900">
              3. Isi Artikel, Rubrik & Naskah
            </h3>
            <p className="text-[11px] text-stone-500">
              Mengatur paragraf utama artikel, terjemahan dalil, dan teks Pojok Hikmah.
            </p>
          </div>

          <div className="space-y-1.5">
            <span className="text-[11px] font-semibold text-stone-600">Gaya Font</span>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  {
                    id: 'classic-serif' as BulletinFontFamily,
                    name: 'Serif Klasik',
                    desc: 'Source Serif · Nyaman dibaca panjang',
                    cls: 'font-bulletin-serif',
                  },
                  {
                    id: 'sans-serif' as BulletinFontFamily,
                    name: 'Sans-Serif Bersih',
                    desc: 'Plus Jakarta · Ringan & modern',
                    cls: 'font-bulletin-sans',
                  },
                  {
                    id: 'editorial-serif' as BulletinFontFamily,
                    name: 'Editorial Serif',
                    desc: 'Playfair · Nuansa majalah klasik',
                    cls: 'font-bulletin-display',
                  },
                ] as const
              ).map((f) => {
                const active = data.tipografiIsi.fontFamily === f.id;
                return (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() =>
                      onChange('tipografiIsi', { ...data.tipografiIsi, fontFamily: f.id })
                    }
                    className={`rounded-lg border p-2.5 text-left transition-colors ${
                      active
                        ? 'border-[#064E3B] bg-[#F2F8F4]'
                        : 'border-stone-200 bg-white hover:bg-stone-50'
                    }`}
                  >
                    <div className={`text-xs font-bold text-stone-900 ${f.cls}`}>{f.name}</div>
                    <div className="mt-0.5 text-[10px] leading-tight text-stone-500">{f.desc}</div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-1.5">
            <span className="text-[11px] font-semibold text-stone-600">Ukuran Font</span>
            <div className="grid grid-cols-4 gap-2">
              {(
                [
                  { id: '9' as BodySizePreset, label: 'Padat', detail: '9 pt' },
                  { id: '10' as BodySizePreset, label: 'Standar', detail: '10 pt' },
                  { id: '11' as BodySizePreset, label: 'Besar', detail: '11 pt' },
                  { id: '12' as BodySizePreset, label: 'Ekstra', detail: '12 pt' },
                ] as const
              ).map((sz) => {
                const active = data.tipografiIsi.sizePreset === sz.id;
                return (
                  <button
                    key={sz.id}
                    type="button"
                    onClick={() =>
                      onChange('tipografiIsi', { ...data.tipografiIsi, sizePreset: sz.id })
                    }
                    className={`rounded-md border px-2 py-2 text-center transition-colors ${
                      active
                        ? 'border-[#064E3B] bg-[#F2F8F4] text-stone-900'
                        : 'border-stone-200 bg-white text-stone-700 hover:bg-stone-50'
                    }`}
                  >
                    <div className="text-xs font-semibold">{sz.label}</div>
                    <div className="text-[10px] text-stone-500 tabular-nums">{sz.detail}</div>
                  </button>
                );
              })}
            </div>
          </div>

          <ColorPickerGroup
            title="Warna Teks"
            currentColor={data.tipografiIsi.color}
            fallbackHex={activeTheme.text}
            presets={BODY_COLOR_PRESETS}
            onSelect={(color) =>
              onChange('tipografiIsi', { ...data.tipografiIsi, color })
            }
          />
        </div>
      </section>
    </div>
  );
}
