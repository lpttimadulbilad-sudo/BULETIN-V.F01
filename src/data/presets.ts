import {
  BodySizePreset,
  BulletinBackgroundConfig,
  BulletinData,
  BulletinFontFamily,
  BulletinThemeId,
  PaperSize,
  SubtitleSizePreset,
  ThemePalette,
  TitleSizePreset,
} from '../types/bulletin';

export const STORAGE_KEY = 'studio_buletin_dakwah_draft_v1';

export const MIN_CUSTOM_PAGES = 1;
export const MAX_CUSTOM_PAGES = 50;

export const PAGE_TARGET_PRESETS: number[] = [1, 2, 4, 6, 8, 10, 12, 16, 20];

export const PAPER_SPECS: Record<
  PaperSize,
  {
    id: PaperSize;
    nama: string;
    dimensiLabel: string;
    halamanLabel: string;
    widthMm: number;
    heightMm: number;
  }
> = {
  a4: {
    id: 'a4',
    nama: 'A4',
    dimensiLabel: '210 × 297 mm',
    halamanLabel: '1+ Halaman',
    widthMm: 210,
    heightMm: 297,
  },
  a5: {
    id: 'a5',
    nama: 'A5 Booklet',
    dimensiLabel: '148 × 210 mm',
    halamanLabel: '2+ Halaman',
    widthMm: 148,
    heightMm: 210,
  },
  f4: {
    id: 'f4',
    nama: 'F4 / Folio',
    dimensiLabel: '215 × 330 mm',
    halamanLabel: '1+ Halaman',
    widthMm: 215,
    heightMm: 330,
  },
  letter: {
    id: 'letter',
    nama: 'Letter',
    dimensiLabel: '216 × 279 mm',
    halamanLabel: '1+ Halaman',
    widthMm: 216,
    heightMm: 279,
  },
};

export const THEME_PALETTES: Record<BulletinThemeId, ThemePalette> = {
  emerald: {
    id: 'emerald',
    nama: 'Hijau Zamrud',
    deskripsi: 'Klasik',
    primary: '#064E3B',
    secondary: '#0F5132',
    softBg: '#F2F8F4',
    border: '#A7D7BA',
    subtleRule: '#D1E7DA',
    text: '#1E293B',
    muted: '#475569',
    swatch: '#064E3B',
  },
  navy: {
    id: 'navy',
    nama: 'Biru Dongker',
    deskripsi: 'Elegan',
    primary: '#1E3A5F',
    secondary: '#1E3A8A',
    softBg: '#F2F6FA',
    border: '#B8CCE0',
    subtleRule: '#D6E2EE',
    text: '#0F172A',
    muted: '#475569',
    swatch: '#1E3A5F',
  },
  amber: {
    id: 'amber',
    nama: 'Cokelat Emas',
    deskripsi: 'Hangat',
    primary: '#78350F',
    secondary: '#92400E',
    softBg: '#FDF8EF',
    border: '#E5CFA8',
    subtleRule: '#EFE1C8',
    text: '#1C1917',
    muted: '#57534E',
    swatch: '#78350F',
  },
  bw: {
    id: 'bw',
    nama: 'Hitam-Putih',
    deskripsi: 'Hemat Tinta Fotokopi',
    primary: '#111827',
    secondary: '#374151',
    softBg: '#F4F4F5',
    border: '#A1A1AA',
    subtleRule: '#D4D4D8',
    text: '#09090B',
    muted: '#3F3F46',
    swatch: '#111827',
  },
};

export const DEFAULT_TYPOGRAPHY = {
  tipografiJudul: {
    fontFamily: 'editorial-serif' as BulletinFontFamily,
    sizePreset: '17.5' as TitleSizePreset,
    color: 'theme',
  },
  tipografiSubjudul: {
    fontFamily: 'classic-serif' as BulletinFontFamily,
    sizePreset: 'sedang' as SubtitleSizePreset,
    color: 'theme',
  },
  tipografiIsi: {
    fontFamily: 'classic-serif' as BulletinFontFamily,
    sizePreset: '10' as BodySizePreset,
    color: 'theme',
  },
};

export const DEFAULT_BACKGROUND: BulletinBackgroundConfig = {
  enabled: false,
  paperColor: '#FAF8F2',
  motif: 'geometric',
  customImageUrl: '',
  opacity: 12,
};

export const PAPER_BG_PRESETS = [
  { hex: '#FFFFFF', label: 'Putih Bersih' },
  { hex: '#FAF8F2', label: 'Putih Gading' },
  { hex: '#F7F1E3', label: 'Krem Hangat' },
  { hex: '#F2F8F4', label: 'Hijau Lembut' },
  { hex: '#F2F6FA', label: 'Biru Lembut' },
  { hex: '#F4F4F5', label: 'Abu Halus' },
];

export const BUILTIN_ILLUSTRATIONS = [
  {
    id: 'siluet-masjid',
    label: 'Siluet Masjid & Senja',
    url: '/src/assets/images/siluet_masjid_senja_1796828689169.jpg',
    defaultCaption: 'Suasana masjid menjelang senja yang teduh dan penuh kekhusyukan.',
  },
  {
    id: 'mushaf-terbuka',
    label: 'Ilustrasi Mushaf Terbuka',
    url: '/src/assets/images/ilustrasi_mushaf_terbuka_1796828691276.jpg',
    defaultCaption: 'Menelaah ayat-ayat Al-Qur’an sebagai pedoman hidup sehari-hari.',
  },
];

export const SUBTITLE_SIZE_MAP: Record<
  SubtitleSizePreset,
  { introPt: number; headingPt: number; label: string; detail: string }
> = {
  kecil: { introPt: 9, headingPt: 10, label: 'Kecil', detail: '9 / 10 pt' },
  sedang: { introPt: 9.8, headingPt: 11.5, label: 'Sedang', detail: '9.8 / 11.5 pt' },
  besar: { introPt: 11, headingPt: 13, label: 'Besar', detail: '11 / 13 pt' },
  ekstra: { introPt: 12.2, headingPt: 14.5, label: 'Ekstra', detail: '12.2 / 14.5 pt' },
};

export const TITLE_COLOR_PRESETS = [
  { id: 'theme', label: 'Ikuti Tema', hex: '' },
  { id: '#064E3B', label: 'Zamrud Tua', hex: '#064E3B' },
  { id: '#1E3A8A', label: 'Biru Dongker', hex: '#1E3A8A' },
  { id: '#78350F', label: 'Cokelat Klasik', hex: '#78350F' },
  { id: '#7F1D1D', label: 'Merah Marun', hex: '#7F1D1D' },
  { id: '#111827', label: 'Hitam Tinta', hex: '#111827' },
];

export const SUBTITLE_COLOR_PRESETS = [
  { id: 'theme', label: 'Ikuti Tema', hex: '' },
  { id: '#064E3B', label: 'Hijau Editorial', hex: '#064E3B' },
  { id: '#1E3A8A', label: 'Biru Aksen', hex: '#1E3A8A' },
  { id: '#92400E', label: 'Emas Gelap', hex: '#92400E' },
  { id: '#334155', label: 'Abu Arang', hex: '#334155' },
  { id: '#0F172A', label: 'Hitam Pekat', hex: '#0F172A' },
];

export const BODY_COLOR_PRESETS = [
  { id: 'theme', label: 'Bawaan', hex: '' },
  { id: '#09090B', label: 'Hitam Pekat', hex: '#09090B' },
  { id: '#1E293B', label: 'Arang Gelap', hex: '#1E293B' },
  { id: '#334155', label: 'Abu Tinta', hex: '#334155' },
  { id: '#451A03', label: 'Sepia Gelap', hex: '#451A03' },
  { id: '#064E3B', label: 'Hijau Gelap', hex: '#064E3B' },
];

export function getFontClass(family: BulletinFontFamily): string {
  switch (family) {
    case 'editorial-serif':
      return 'font-bulletin-display';
    case 'classic-serif':
      return 'font-bulletin-serif';
    case 'sans-serif':
      return 'font-bulletin-sans';
  }
}

export const SAMPLE_BULLETIN: BulletinData = {
  namaBuletin: "Buletin Cahaya Jum'at",
  namaLembaga: 'Dewan Kemakmuran Masjid Al-Ikhlas',
  alamatKontak: 'Jl. Melati Indah No. 24, Kec. Sukamaju · WA Redaksi: 0812-3456-7890',
  nomorEdisi: 'Edisi 148 / Tahun IV',
  tanggalMasehi: "Jum'at, 11 Desember 2026",
  tanggalHijriah: '2 Rajab 1448 H',

  ukuranKertas: 'a4',
  targetHalaman: 'auto',
  orientasi: 'portrait',
  marginMm: 13,
  kolomArtikel: 2,
  temaWarna: 'emerald',

  ...DEFAULT_TYPOGRAPHY,

  judulArtikel: 'Keutamaan Sedekah Subuh: Membuka Pintu Berkah Sejak Dini Hari',
  subjudulArtikel:
    'Mengawali hari dengan berbagi bukan sekadar amal sosial, melainkan ikhtiar menjemput doa para malaikat dan kelapangan rezeki.',
  penulis: 'Tim Redaksi Dakwah Masjid Al-Ikhlas',
  isiArtikel: `Setiap pagi ketika fajar menyingsing, seorang mukmin dihadapkan pada lembaran hari baru yang penuh harapan. Sebelum kaki melangkah menuju tempat kerja atau ruang belajar, Islam mengajarkan sebuah amalan ringan namun memiliki bobot keutamaan yang luar biasa, yaitu sedekah di waktu subuh. Amalan ini menjadi tanda syukur atas nikmat napas dan kesehatan yang kembali Allah karuniakan setelah tidur malam.

## Mengapa Waktu Subuh Begitu Istimewa?

Waktu subuh adalah saat peralihan dari gelap menuju terang, ketika doa-doa masih bersih dari hiruk-pikuk urusan dunia. Rasulullah shallallahu 'alaihi wa sallam mengabarkan bahwa setiap pagi terdapat dua malaikat yang turun ke bumi. Malaikat pertama memanjatkan doa kebaikan agar Allah mengganti harta orang yang gemar berinfak, sementara malaikat lainnya mendoakan kehancuran bagi harta orang yang enggan berbagi. Mendapatkan doa langsung dari malaikat tentu menjadi dambaan setiap hamba yang menginginkan keberkahan hidup.

## Memulai dari Kebiasaan Kecil di Rumah

Sedekah subuh tidak menuntut jumlah nominal yang besar. Justru keistiqamahan dalam jumlah yang sesuai kemampuan jauh lebih dicintai oleh Allah Ta'ala. Jamaah dapat menyiapkan sebuah kotak infaq keluarga di rumah untuk diisi setiap selesai shalat subuh, lalu menyalurkannya secara berkala setiap hari Jumat ke masjid, anak yatim, atau tetangga yang membutuhkan. Selain melatih keikhlasan hati, kebiasaan ini juga menjadi teladan nyata bagi anak-anak tentang indahnya kepedulian sosial.

Dengan membiasakan diri memberi di awal hari, hati akan terasa lebih lapang dan dijauhkan dari sifat kikir. Harta yang dikeluarkan di jalan kebaikan sejatinya tidak pernah berkurang, melainkan tumbuh menjadi tabungan abadi yang kelak menaungi pemiliknya di hari perhitungan.`,

  tampilkanDalil: true,
  dalilArab:
    'مَا مِنْ يَوْمٍ يُصْبِحُ الْعِبَادُ فِيهِ إِلَّا مَلَكَانِ يَنْزِلَانِ فَيَقُولُ أَحَدُهُمَا: اللَّهُمَّ أَعْطِ مُنْفِقًا خَلَفًا، وَيَقُولُ الْآخَرُ: اللَّهُمَّ أَعْطِ مُمْسِكًا تَلَفًا',
  dalilTerjemahan:
    'Tidak ada satu subuh pun yang dialami hamba-hamba Allah melainkan turun kepada mereka dua malaikat. Salah satunya berdoa: Ya Allah, berilah ganti bagi orang yang berinfak. Sedangkan yang satunya lagi berdoa: Ya Allah, berilah kerusakan bagi orang yang menahan hartanya.',
  dalilSumber: 'HR. Bukhari no. 1442 & Muslim no. 1010',

  tampilkanHikmah: true,
  judulHikmah: 'Pojok Hikmah & Amalan Pekan Ini',
  isiHikmah:
    'Niatkan setiap sedekah subuh untuk meraih ridha Allah sekaligus mendoakan kesembuhan keluarga yang sakit atau kelancaran urusan. Bersedekahlah dengan senyuman bila diberikan langsung kepada penerima, karena wajah yang ramah adalah bagian dari sedekah.',

  infoKegiatan:
    'Kajian Tafsir Tematik: Sabtu Ba’da Subuh (05.30 WIB) bersama Ust. Ahmad Fauzi · Kajian Remaja Masjid: Ahad pukul 16.00 WIB di Ruang Utama.',
  rekeningDonasi:
    'Infaq & Sedekah Operasional Masjid: Bank Syariah Indonesia (BSI) 7123-456-789 a.n. DKM Masjid Al-Ikhlas · Mohon konfirmasi ke bendahara bila memerlukan tanda terima.',

  background: DEFAULT_BACKGROUND,
  gambarList: [],
};

export const EMPTY_BULLETIN: BulletinData = {
  namaBuletin: "Buletin Cahaya Jum'at",
  namaLembaga: 'Nama Masjid / Majelis Taklim',
  alamatKontak: 'Alamat lengkap & nomor kontak redaksi',
  nomorEdisi: 'Edisi 01 / Tahun I',
  tanggalMasehi: "Jum'at, 11 Desember 2026",
  tanggalHijriah: '2 Rajab 1448 H',

  ukuranKertas: 'a4',
  targetHalaman: 'auto',
  orientasi: 'portrait',
  marginMm: 13,
  kolomArtikel: 2,
  temaWarna: 'emerald',

  ...DEFAULT_TYPOGRAPHY,

  judulArtikel: '',
  subjudulArtikel: '',
  penulis: 'Tim Redaksi',
  isiArtikel: '',

  tampilkanDalil: true,
  dalilArab: '',
  dalilTerjemahan: '',
  dalilSumber: '',

  tampilkanHikmah: true,
  judulHikmah: 'Pojok Hikmah',
  isiHikmah: '',

  infoKegiatan: '',
  rekeningDonasi: '',

  background: DEFAULT_BACKGROUND,
  gambarList: [],
};

export const QUICK_TOPICS: string[] = [
  'Menjaga Lisan di Era Media Sosial',
  'Keutamaan Shalat Berjamaah di Masjid',
  'Berbakti kepada Orang Tua sebagai Pembuka Pintu Surga',
  'Mengelola Amarah dengan Sabar dan Istighfar',
  'Keberkahan Harta yang Halal dan Dijauhi Riba',
];
