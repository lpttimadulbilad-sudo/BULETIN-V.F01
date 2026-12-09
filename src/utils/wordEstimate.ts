import { MAX_CUSTOM_PAGES, MIN_CUSTOM_PAGES, PAPER_SPECS } from '../data/presets';
import { BulletinData } from '../types/bulletin';

export interface BulletinWordEstimate {
  effectivePages: number;
  isAutoMode: boolean;
  targetWords: number;
  minWords: number;
  maxWords: number;
  wordsPerFullPage: number;
  recommendedSections: number;
  recommendedParagraphs: number;
  isTightLayout: boolean;
}

export function computeBulletinWordEstimate(data: BulletinData): BulletinWordEstimate {
  const paperSpec = PAPER_SPECS[data.ukuranKertas];
  const isA5 = data.ukuranKertas === 'a5';
  const isLandscape = data.orientasi === 'landscape';

  const sheetWidthMm = isLandscape ? paperSpec.heightMm : paperSpec.widthMm;
  const sheetHeightMm = isLandscape ? paperSpec.widthMm : paperSpec.heightMm;

  const printableW = Math.max(60, sheetWidthMm - data.marginMm * 2);
  const printableH = Math.max(80, sheetHeightMm - data.marginMm * 2);
  const printableArea = printableW * printableH;

  // Referensi area cetak A4 potret margin 13mm = 184 * 271 = 49.864 mm²
  const a4RefArea = 184 * 271;
  const areaRatio = printableArea / a4RefArea;

  const bodySizePt = Number(data.tipografiIsi.sizePreset) || 10;
  const fontScale = (10 / bodySizePt) * (10 / bodySizePt);

  // Kolom lebih banyak sedikit mengurangi kepadatan kata efektif karena jarak antar kolom & jeda baris
  const columnFactor =
    data.kolomArtikel === 1 ? 1.0 : data.kolomArtikel === 2 ? 0.97 : 0.91;

  // Kapasitas bruto kata ekuivalen per halaman penuh (tanpa kop/dalil/hikmah)
  const wordsPerFullPage = Math.max(
    110,
    Math.round(545 * areaRatio * fontScale * columnFactor)
  );

  const isAutoMode = data.targetHalaman === 'auto';
  const effectivePages = isAutoMode
    ? isA5
      ? 2
      : 1
    : Math.min(
        MAX_CUSTOM_PAGES,
        Math.max(MIN_CUSTOM_PAGES, Math.round(Number(data.targetHalaman) || 1))
      );

  // Beban ruang non-artikel (ekuivalen jumlah kata)
  const mastheadOverhead = isA5 ? 65 : 85;
  const runningHeaderOverhead = Math.max(0, effectivePages - 1) * (isA5 ? 16 : 20);
  const dalilOverhead = data.tampilkanDalil ? (isA5 ? 62 : 75) : 0;
  const hikmahOverhead = data.tampilkanHikmah ? (isA5 ? 52 : 65) : 0;
  const hasFooter = Boolean(data.infoKegiatan.trim() || data.rekeningDonasi.trim());
  const footerOverhead = hasFooter ? (isA5 ? 36 : 45) : 0;

  const activeInlineImages = (data.gambarList ?? []).filter(
    (img) => img.visible && img.url.trim() && img.placement !== 'masthead-logo'
  ).length;
  const imagesOverhead = activeInlineImages * (isA5 ? 65 : 85);

  const totalGrossCapacity = wordsPerFullPage * effectivePages;
  const totalOverhead =
    mastheadOverhead +
    runningHeaderOverhead +
    dalilOverhead +
    hikmahOverhead +
    footerOverhead +
    imagesOverhead;

  const rawArticleCapacity = totalGrossCapacity - totalOverhead;
  const isTightLayout = rawArticleCapacity < 150;

  // Target ideal sedikit di bawah kapasitas maksimum (~92%) agar margin napas cetak nyaman
  const targetWords = Math.max(120, Math.round(rawArticleCapacity * 0.92));
  const minWords = Math.max(95, Math.round(targetWords * 0.86));
  const maxWords = Math.max(minWords + 35, Math.round(targetWords * 1.08));

  const recommendedSections =
    effectivePages <= 1
      ? targetWords >= 320
        ? 2
        : 1
      : Math.min(12, Math.max(2, Math.round(effectivePages * 1.25)));

  const recommendedParagraphs = Math.max(
    3,
    Math.min(40, Math.round(targetWords / 88))
  );

  return {
    effectivePages,
    isAutoMode,
    targetWords,
    minWords,
    maxWords,
    wordsPerFullPage,
    recommendedSections,
    recommendedParagraphs,
    isTightLayout,
  };
}
