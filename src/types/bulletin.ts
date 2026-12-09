export type PaperSize = 'a4' | 'a5' | 'f4' | 'letter';

export type PaperOrientation = 'portrait' | 'landscape';

export type PageTarget = 'auto' | number;

export type ColumnCount = 1 | 2 | 3;

export type BulletinThemeId = 'emerald' | 'navy' | 'amber' | 'bw';

export type BulletinFontFamily = 'editorial-serif' | 'classic-serif' | 'sans-serif';

export type TitleSizePreset = '15' | '17.5' | '20' | '23';
export type SubtitleSizePreset = 'kecil' | 'sedang' | 'besar' | 'ekstra';
export type BodySizePreset = '9' | '10' | '11' | '12';

export interface ElementTypographyConfig<TSize extends string> {
  fontFamily: BulletinFontFamily;
  sizePreset: TSize;
  color: string; // 'theme' untuk Ikuti Tema / Bawaan, atau kode hex seperti '#064E3B'
}

export type BackgroundMotif =
  | 'none'
  | 'geometric'
  | 'ornament-border'
  | 'paper-grain'
  | 'custom-image';

export interface BulletinBackgroundConfig {
  enabled: boolean;
  paperColor: string;
  motif: BackgroundMotif;
  customImageUrl: string;
  opacity: number; // 4..45 (%)
}

export type ImagePlacement =
  | 'below-title'
  | 'mid-article'
  | 'end-article'
  | 'masthead-logo';

export type ImageSizeOption = 'full' | 'medium' | 'small';

export interface BulletinImageItem {
  id: string;
  url: string;
  caption: string;
  placement: ImagePlacement;
  size: ImageSizeOption;
  visible: boolean;
}

export type EditorTab = 'identitas' | 'konten' | 'media' | 'asisten';

export type TargetPembaca = 'Jamaah Umum' | 'Remaja & Pemuda' | 'Keluarga';

export type NadaBahasa = 'Sejuk & Menyentuh' | 'Tegas & Menggugah' | 'Ringan & Praktis';

export interface BulletinData {
  // Tab 1: Identitas & Pengaturan Kertas & Tata Letak
  namaBuletin: string;
  namaLembaga: string;
  alamatKontak: string;
  nomorEdisi: string;
  tanggalMasehi: string;
  tanggalHijriah: string;

  ukuranKertas: PaperSize;
  targetHalaman: PageTarget;
  orientasi: PaperOrientation;
  marginMm: number;
  kolomArtikel: ColumnCount;
  temaWarna: BulletinThemeId;

  // Tipografi & Warna Teks terpisah
  tipografiJudul: ElementTypographyConfig<TitleSizePreset>;
  tipografiSubjudul: ElementTypographyConfig<SubtitleSizePreset>;
  tipografiIsi: ElementTypographyConfig<BodySizePreset>;

  // Tab 2: Isi Konten Buletin
  judulArtikel: string;
  subjudulArtikel: string;
  penulis: string;
  isiArtikel: string;

  // Boks Dalil Utama
  tampilkanDalil: boolean;
  dalilArab: string;
  dalilTerjemahan: string;
  dalilSumber: string;

  // Rubrik Pojok Hikmah
  tampilkanHikmah: boolean;
  judulHikmah: string;
  isiHikmah: string;

  // Footer
  infoKegiatan: string;
  rekeningDonasi: string;

  // Tab 3: Background & Gambar
  background: BulletinBackgroundConfig;
  gambarList: BulletinImageItem[];
}

export interface ThemePalette {
  id: BulletinThemeId;
  nama: string;
  deskripsi: string;
  primary: string;
  secondary: string;
  softBg: string;
  border: string;
  subtleRule: string;
  text: string;
  muted: string;
  swatch: string;
}

export interface GeneratedDraft {
  judul: string;
  subjudul: string;
  isiArtikel: string;
  dalilArab: string;
  dalilTerjemahan: string;
  dalilSumber: string;
  hikmahJudul: string;
  hikmahIsi: string;
}

export interface CompactResult {
  subjudul: string;
  isiArtikel: string;
  hikmahIsi: string;
}
