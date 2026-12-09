import { useEffect, useId, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ImageOff,
  Minimize2,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  getFontClass,
  MAX_CUSTOM_PAGES,
  MIN_CUSTOM_PAGES,
  PAPER_SPECS,
  SUBTITLE_SIZE_MAP,
  THEME_PALETTES,
} from '../data/presets';
import {
  BulletinBackgroundConfig,
  BulletinData,
  BulletinImageItem,
  ThemePalette,
} from '../types/bulletin';

interface PreviewPanelProps {
  data: BulletinData;
  onRequestCompact: () => void;
}

interface ParsedBlock {
  type: 'heading' | 'paragraph';
  text: string;
}

const MM_TO_PX = 3.7795275591;

function resolveColor(setting: string, fallback: string): string {
  return setting === 'theme' || !setting ? fallback : setting;
}

function parseArticleBlocks(raw: string): ParsedBlock[] {
  const chunks = raw
    .split(/\n\s*\n/)
    .map((c) => c.trim())
    .filter(Boolean);

  return chunks.map((chunk) => {
    if (chunk.startsWith('## ')) {
      return { type: 'heading', text: chunk.replace(/^##\s+/, '').trim() };
    }
    return { type: 'paragraph', text: chunk.replace(/\n+/g, ' ') };
  });
}

function splitParagraphIntoTwo(text: string): [string, string] | null {
  const sentences = text.match(/[^.!?]+[.!?]+(?:\s+|$)|[^.!?]+$/g);
  if (sentences && sentences.length >= 2) {
    const mid = Math.ceil(sentences.length / 2);
    const first = sentences.slice(0, mid).join('').trim();
    const second = sentences.slice(mid).join('').trim();
    if (first && second) return [first, second];
  }

  const words = text.trim().split(/\s+/);
  if (words.length >= 24) {
    const mid = Math.ceil(words.length / 2);
    return [words.slice(0, mid).join(' '), words.slice(mid).join(' ')];
  }
  return null;
}

function expandBlocksForPagination(blocks: ParsedBlock[], minChunks: number): ParsedBlock[] {
  if (blocks.length === 0 || blocks.length >= minChunks) return blocks;

  const expanded = [...blocks];
  let safety = 0;

  while (expanded.length < minChunks && safety < 80) {
    safety += 1;
    let bestIdx = -1;
    let bestLen = 0;

    for (let i = 0; i < expanded.length; i++) {
      const b = expanded[i];
      if (b.type === 'paragraph' && b.text.length > bestLen) {
        bestLen = b.text.length;
        bestIdx = i;
      }
    }

    if (bestIdx === -1) break;
    const split = splitParagraphIntoTwo(expanded[bestIdx].text);
    if (!split) break;

    expanded.splice(
      bestIdx,
      1,
      { type: 'paragraph', text: split[0] },
      { type: 'paragraph', text: split[1] }
    );
  }

  return expanded;
}

function paginateBlocks(blocks: ParsedBlock[], pageCount: number): ParsedBlock[][] {
  if (pageCount <= 1) return [blocks];
  const prepared = expandBlocksForPagination(blocks, pageCount);
  if (prepared.length === 0) {
    return Array.from({ length: pageCount }, () => []);
  }

  const totalChars = prepared.reduce((acc, b) => acc + b.text.length + 40, 0);
  const weights = Array.from({ length: pageCount }, (_, idx) => {
    if (idx === 0) return 0.78;
    if (idx === pageCount - 1) return 0.72;
    return 1;
  });
  const totalWeight = weights.reduce((a, b) => a + b, 0);

  const pages: ParsedBlock[][] = Array.from({ length: pageCount }, () => []);
  let currentPage = 0;
  let runningChars = 0;
  let cumulativeTarget = (weights[0] / totalWeight) * totalChars;

  for (let i = 0; i < prepared.length; i++) {
    const block = prepared[i];
    pages[currentPage].push(block);
    runningChars += block.text.length + 40;

    const remainingBlocks = prepared.length - 1 - i;
    const remainingPages = pageCount - 1 - currentPage;
    const shouldAdvanceForRemainder =
      remainingPages > 0 && remainingBlocks <= remainingPages && block.type !== 'heading';

    if (
      currentPage < pageCount - 1 &&
      block.type !== 'heading' &&
      (runningChars >= cumulativeTarget || shouldAdvanceForRemainder)
    ) {
      currentPage += 1;
      cumulativeTarget += (weights[currentPage] / totalWeight) * totalChars;
    }
  }

  return pages;
}

function SheetBackgroundLayer({
  background,
  theme,
}: {
  background: BulletinBackgroundConfig;
  theme: ThemePalette;
}) {
  const patternId = useId().replace(/:/g, '');
  const [bgImgError, setBgImgError] = useState(false);

  useEffect(() => {
    setBgImgError(false);
  }, [background.customImageUrl]);

  if (!background.enabled || background.motif === 'none') {
    return null;
  }

  const opacityValue = Math.min(0.45, Math.max(0.04, background.opacity / 100));

  if (background.motif === 'custom-image' && background.customImageUrl.trim() && !bgImgError) {
    return (
      <img
        src={background.customImageUrl}
        alt=""
        aria-hidden="true"
        referrerPolicy="no-referrer"
        onError={() => setBgImgError(true)}
        className="pointer-events-none absolute inset-0 z-0 h-full w-full object-cover"
        style={{ opacity: opacityValue }}
      />
    );
  }

  if (background.motif === 'geometric') {
    return (
      <svg
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0 h-full w-full"
        style={{ opacity: opacityValue, color: theme.primary }}
      >
        <defs>
          <pattern
            id={`geo-${patternId}`}
            width="48"
            height="48"
            patternUnits="userSpaceOnUse"
          >
            <path
              d="M24 2 L30 18 L46 24 L30 30 L24 46 L18 30 L2 24 L18 18 Z"
              fill="none"
              stroke="currentColor"
              strokeWidth="0.9"
            />
            <rect
              x="12"
              y="12"
              width="24"
              height="24"
              fill="none"
              stroke="currentColor"
              strokeWidth="0.6"
              transform="rotate(45 24 24)"
            />
            <circle cx="24" cy="24" r="3.5" fill="none" stroke="currentColor" strokeWidth="0.6" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill={`url(#geo-${patternId})`} />
      </svg>
    );
  }

  if (background.motif === 'ornament-border') {
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-[5mm] z-0 border-[1.5px]"
        style={{ borderColor: theme.primary, opacity: opacityValue }}
      >
        <div
          className="absolute inset-[2mm] border"
          style={{ borderColor: theme.primary }}
        />
        <div
          className="absolute top-0 left-0 h-5 w-5 border-r-2 border-b-2"
          style={{ borderColor: theme.primary }}
        />
        <div
          className="absolute top-0 right-0 h-5 w-5 border-l-2 border-b-2"
          style={{ borderColor: theme.primary }}
        />
        <div
          className="absolute bottom-0 left-0 h-5 w-5 border-r-2 border-t-2"
          style={{ borderColor: theme.primary }}
        />
        <div
          className="absolute bottom-0 right-0 h-5 w-5 border-l-2 border-t-2"
          style={{ borderColor: theme.primary }}
        />
      </div>
    );
  }

  if (background.motif === 'paper-grain') {
    return (
      <svg
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0 h-full w-full"
        style={{ opacity: opacityValue, color: theme.muted }}
      >
        <defs>
          <pattern
            id={`grain-${patternId}`}
            width="24"
            height="24"
            patternUnits="userSpaceOnUse"
          >
            <circle cx="4" cy="6" r="0.6" fill="currentColor" />
            <circle cx="16" cy="4" r="0.5" fill="currentColor" />
            <circle cx="10" cy="15" r="0.6" fill="currentColor" />
            <circle cx="21" cy="19" r="0.5" fill="currentColor" />
            <path d="M0 12 H24" stroke="currentColor" strokeWidth="0.25" strokeDasharray="2 4" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill={`url(#grain-${patternId})`} />
      </svg>
    );
  }

  return null;
}

function BulletinFigure({
  item,
  theme,
  compact = false,
}: {
  item: BulletinImageItem;
  theme: ThemePalette;
  compact?: boolean;
}) {
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    setHasError(false);
  }, [item.url]);

  const widthClass =
    item.size === 'small'
      ? 'w-[46%] mx-auto'
      : item.size === 'medium'
      ? 'w-[74%] mx-auto'
      : 'w-full';

  const maxHeightClass = compact
    ? item.size === 'small'
      ? 'max-h-[26mm]'
      : 'max-h-[36mm]'
    : item.size === 'small'
    ? 'max-h-[34mm]'
    : item.size === 'medium'
    ? 'max-h-[46mm]'
    : 'max-h-[56mm]';

  return (
    <figure className={`break-inside-avoid-col my-2.5 ${widthClass}`}>
      {hasError ? (
        <div
          className="flex flex-col items-center justify-center gap-1 rounded border p-4 text-center"
          style={{ borderColor: theme.border, backgroundColor: theme.softBg }}
        >
          <ImageOff className="h-5 w-5" style={{ color: theme.muted }} aria-hidden="true" />
          <span className="text-[8pt]" style={{ color: theme.muted }}>
            Gambar tidak dapat dimuat
          </span>
        </div>
      ) : (
        <img
          src={item.url}
          alt={item.caption || 'Ilustrasi buletin dakwah'}
          referrerPolicy="no-referrer"
          onError={() => setHasError(true)}
          className={`w-full rounded border object-cover ${maxHeightClass}`}
          style={{ borderColor: theme.subtleRule }}
        />
      )}
      {item.caption.trim() && (
        <figcaption
          className="mt-1 text-center text-[7.5pt] italic leading-snug"
          style={{ color: theme.muted }}
        >
          {item.caption}
        </figcaption>
      )}
    </figure>
  );
}

function MastheadLogoImg({ item }: { item: BulletinImageItem }) {
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    setHasError(false);
  }, [item.url]);

  if (hasError) return null;

  return (
    <img
      src={item.url}
      alt={item.caption || 'Logo lembaga'}
      referrerPolicy="no-referrer"
      onError={() => setHasError(true)}
      className="mx-auto mb-1 h-10 w-auto max-w-[36mm] object-contain"
    />
  );
}

function BulletinMasthead({
  data,
  theme,
  logos,
  compact = false,
}: {
  data: BulletinData;
  theme: ThemePalette;
  logos: BulletinImageItem[];
  compact?: boolean;
}) {
  const titleFontClass = getFontClass(data.tipografiJudul.fontFamily);

  return (
    <header className={`relative z-10 ${compact ? 'mb-2.5' : 'mb-3.5'}`}>
      <div
        className="border-t-[3px] pt-2 pb-1.5 text-center"
        style={{ borderColor: theme.primary }}
      >
        {logos.length > 0 && (
          <div className="flex items-center justify-center gap-3">
            {logos.map((logo) => (
              <MastheadLogoImg key={logo.id} item={logo} />
            ))}
          </div>
        )}

        <p
          className="text-[8pt] font-semibold uppercase tracking-[0.14em]"
          style={{ color: theme.muted }}
        >
          {data.namaLembaga || 'Nama Lembaga / Masjid'}
        </p>

        <h1
          className={`mt-0.5 font-bold tracking-tight text-balance ${titleFontClass} ${
            compact ? 'text-[17pt] leading-tight' : 'text-[22pt] leading-tight'
          }`}
          style={{ color: theme.primary }}
        >
          {data.namaBuletin || 'Nama Buletin Dakwah'}
        </h1>

        {data.alamatKontak && (
          <p className="mt-0.5 text-[7.5pt]" style={{ color: theme.muted }}>
            {data.alamatKontak}
          </p>
        )}
      </div>

      <div
        className="mt-1 flex flex-wrap items-center justify-between gap-x-3 gap-y-0.5 border-y py-1 text-[8pt] font-medium"
        style={{ borderColor: theme.border, color: theme.text }}
      >
        <span>{data.nomorEdisi || 'Edisi 01'}</span>
        <div className="flex items-center gap-2">
          <span>{data.tanggalMasehi || 'Tanggal Masehi'}</span>
          <span aria-hidden="true" style={{ color: theme.muted }}>
            ·
          </span>
          <span>{data.tanggalHijriah || 'Tanggal Hijriah'}</span>
        </div>
      </div>
    </header>
  );
}

function DalilBox({
  data,
  theme,
  bodyFontClass,
  bodySizePt,
  bodyColor,
  compact = false,
}: {
  data: BulletinData;
  theme: ThemePalette;
  bodyFontClass: string;
  bodySizePt: number;
  bodyColor: string;
  compact?: boolean;
}) {
  const hasDalil =
    data.tampilkanDalil !== false &&
    Boolean(
      data.dalilArab.trim() || data.dalilTerjemahan.trim() || data.dalilSumber.trim()
    );
  if (!hasDalil) return null;

  const translationPt = Math.max(8, bodySizePt - 0.6);

  return (
    <section
      className={`relative z-10 break-inside-avoid-col rounded-md border ${
        compact ? 'p-2.5 my-2' : 'p-3 my-2.5'
      }`}
      style={{
        backgroundColor: theme.softBg,
        borderColor: theme.border,
      }}
    >
      <div
        className="mb-1 text-[7.5pt] font-bold uppercase tracking-wider"
        style={{ color: theme.primary }}
      >
        Dalil & Rujukan Utama
      </div>

      {data.dalilArab.trim() && (
        <p
          dir="rtl"
          className={`font-arabic text-right ${
            compact ? 'text-[13pt] leading-[1.9]' : 'text-[15pt] leading-[1.98]'
          }`}
          style={{ color: theme.text }}
        >
          {data.dalilArab}
        </p>
      )}

      {data.dalilTerjemahan.trim() && (
        <p
          className={`mt-1.5 italic leading-relaxed ${bodyFontClass}`}
          style={{ fontSize: `${translationPt}pt`, color: bodyColor }}
        >
          &ldquo;{data.dalilTerjemahan}&rdquo;
        </p>
      )}

      {data.dalilSumber.trim() && (
        <p className="mt-1 text-[8pt] font-semibold" style={{ color: theme.primary }}>
          ({data.dalilSumber})
        </p>
      )}
    </section>
  );
}

function HikmahBox({
  data,
  theme,
  bodyFontClass,
  bodySizePt,
  bodyColor,
  subtitleFontClass,
  subtitleColor,
  compact = false,
}: {
  data: BulletinData;
  theme: ThemePalette;
  bodyFontClass: string;
  bodySizePt: number;
  bodyColor: string;
  subtitleFontClass: string;
  subtitleColor: string;
  compact?: boolean;
}) {
  if (!data.tampilkanHikmah || (!data.judulHikmah.trim() && !data.isiHikmah.trim())) {
    return null;
  }

  const textPt = Math.max(8, bodySizePt - 0.5);

  return (
    <section
      className={`relative z-10 break-inside-avoid-col rounded-md border ${
        compact ? 'p-2.5 mt-2' : 'p-3 mt-2'
      }`}
      style={{
        borderColor: theme.subtleRule,
        backgroundColor: 'rgba(255, 255, 255, 0.88)',
      }}
    >
      <h3
        className={`text-[8.5pt] font-bold uppercase tracking-wider ${subtitleFontClass}`}
        style={{ color: subtitleColor }}
      >
        {data.judulHikmah || 'Pojok Hikmah'}
      </h3>
      <p
        className={`mt-1 leading-relaxed ${bodyFontClass}`}
        style={{ fontSize: `${textPt}pt`, color: bodyColor }}
      >
        {data.isiHikmah}
      </p>
    </section>
  );
}

function BulletinFooter({
  data,
  theme,
  compact = false,
}: {
  data: BulletinData;
  theme: ThemePalette;
  compact?: boolean;
}) {
  const hasFooter = data.infoKegiatan.trim() || data.rekeningDonasi.trim();
  if (!hasFooter) return null;

  return (
    <footer
      className={`relative z-10 mt-auto border-t-2 ${
        compact ? 'pt-2 text-[7.5pt]' : 'pt-2.5 text-[8pt]'
      }`}
      style={{ borderColor: theme.primary, color: theme.muted }}
    >
      <div className={`grid gap-3 ${compact ? 'grid-cols-1 gap-1.5' : 'grid-cols-2'}`}>
        {data.infoKegiatan.trim() && (
          <div>
            <span className="font-bold uppercase tracking-wide" style={{ color: theme.primary }}>
              Jadwal & Kegiatan:{' '}
            </span>
            <span style={{ color: theme.text }}>{data.infoKegiatan}</span>
          </div>
        )}
        {data.rekeningDonasi.trim() && (
          <div>
            <span className="font-bold uppercase tracking-wide" style={{ color: theme.primary }}>
              Infaq & Donasi:{' '}
            </span>
            <span style={{ color: theme.text }}>{data.rekeningDonasi}</span>
          </div>
        )}
      </div>
    </footer>
  );
}

export function PreviewPanel({ data, onRequestCompact }: PreviewPanelProps) {
  const theme = THEME_PALETTES[data.temaWarna];
  const paperSpec = PAPER_SPECS[data.ukuranKertas];
  const isA5 = data.ukuranKertas === 'a5';
  const isLandscape = data.orientasi === 'landscape';

  const sheetWidthMm = isLandscape ? paperSpec.heightMm : paperSpec.widthMm;
  const sheetHeightMm = isLandscape ? paperSpec.widthMm : paperSpec.heightMm;
  const sheetWidthPx = Math.round(sheetWidthMm * MM_TO_PX);
  const sheetHeightPx = Math.round(sheetHeightMm * MM_TO_PX);

  const titleFontClass = getFontClass(data.tipografiJudul.fontFamily);
  const titleSizePt = Number(data.tipografiJudul.sizePreset) || 17.5;
  const titleColor = resolveColor(data.tipografiJudul.color, theme.primary);

  const subtitleFontClass = getFontClass(data.tipografiSubjudul.fontFamily);
  const subtitleSizeSpec =
    SUBTITLE_SIZE_MAP[data.tipografiSubjudul.sizePreset] ?? SUBTITLE_SIZE_MAP.sedang;
  const subtitleColor = resolveColor(data.tipografiSubjudul.color, theme.primary);

  const bodyFontClass = getFontClass(data.tipografiIsi.fontFamily);
  const bodySizePt = Number(data.tipografiIsi.sizePreset) || 10;
  const bodyColor = resolveColor(data.tipografiIsi.color, theme.text);

  const blocks = useMemo(() => parseArticleBlocks(data.isiArtikel), [data.isiArtikel]);
  const wordCount = useMemo(() => {
    return data.isiArtikel.trim() ? data.isiArtikel.trim().split(/\s+/).length : 0;
  }, [data.isiArtikel]);

  const activeImages = useMemo(
    () => (data.gambarList ?? []).filter((img) => img.visible && img.url.trim()),
    [data.gambarList]
  );

  const mastheadLogos = useMemo(
    () => activeImages.filter((img) => img.placement === 'masthead-logo'),
    [activeImages]
  );
  const belowTitleImages = useMemo(
    () => activeImages.filter((img) => img.placement === 'below-title'),
    [activeImages]
  );
  const midArticleImages = useMemo(
    () => activeImages.filter((img) => img.placement === 'mid-article'),
    [activeImages]
  );
  const endArticleImages = useMemo(
    () => activeImages.filter((img) => img.placement === 'end-article'),
    [activeImages]
  );

  const pageCount = useMemo(() => {
    if (data.targetHalaman !== 'auto') {
      const parsed = Number(data.targetHalaman);
      if (Number.isFinite(parsed) && parsed >= MIN_CUSTOM_PAGES) {
        return Math.min(MAX_CUSTOM_PAGES, Math.max(MIN_CUSTOM_PAGES, Math.round(parsed)));
      }
    }

    const inlineImagesWeight =
      (belowTitleImages.length + midArticleImages.length + endArticleImages.length) * 85;

    if (isA5) {
      const printableAreaRatio =
        ((sheetWidthMm - data.marginMm * 2) * (sheetHeightMm - data.marginMm * 2)) /
        (122 * 184);
      const fontScale = (10 / bodySizePt) * (10 / bodySizePt);
      const wordsPerA5Page = Math.max(120, Math.round(175 * printableAreaRatio * fontScale));
      const extraBoxesWords =
        (data.tampilkanDalil !== false && data.dalilArab.trim() ? 65 : 0) +
        (data.tampilkanHikmah && data.isiHikmah.trim() ? 55 : 0) +
        (data.infoKegiatan.trim() || data.rekeningDonasi.trim() ? 45 : 0) +
        inlineImagesWeight;
      const estimatedPages = Math.ceil((wordCount + extraBoxesWords + 75) / wordsPerA5Page);
      const clamped = Math.min(MAX_CUSTOM_PAGES, Math.max(2, estimatedPages));
      return clamped % 2 === 0 ? clamped : Math.min(MAX_CUSTOM_PAGES, clamped + 1);
    }

    const printableAreaRatio =
      ((sheetWidthMm - data.marginMm * 2) * (sheetHeightMm - data.marginMm * 2)) /
      (184 * 271);
    const fontScale = (10 / bodySizePt) * (10 / bodySizePt);
    const capacityWords = Math.round(520 * printableAreaRatio * fontScale);
    const extraBoxesWords =
      (data.tampilkanDalil !== false && data.dalilArab.trim() ? 75 : 0) +
      (data.tampilkanHikmah && data.isiHikmah.trim() ? 65 : 0) +
      inlineImagesWeight;
    const totalEffective = wordCount + extraBoxesWords;

    if (totalEffective <= capacityWords) return 1;
    return Math.min(
      MAX_CUSTOM_PAGES,
      Math.ceil(totalEffective / Math.max(280, capacityWords))
    );
  }, [
    isA5,
    data.targetHalaman,
    data.marginMm,
    data.tampilkanDalil,
    data.dalilArab,
    data.tampilkanHikmah,
    data.isiHikmah,
    data.infoKegiatan,
    data.rekeningDonasi,
    sheetWidthMm,
    sheetHeightMm,
    bodySizePt,
    wordCount,
    belowTitleImages.length,
    midArticleImages.length,
    endArticleImages.length,
  ]);

  const paginatedPages = useMemo(
    () => paginateBlocks(blocks, pageCount),
    [blocks, pageCount]
  );

  const containerRef = useRef<HTMLDivElement | null>(null);
  const sheetRefs = useRef<(HTMLElement | null)[]>([]);

  const [zoomMode, setZoomMode] = useState<'auto' | '100'>('auto');
  const [autoScale, setAutoScale] = useState(0.8);
  const [overflowPages, setOverflowPages] = useState<number[]>([]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const updateScale = () => {
      const availableWidth = el.clientWidth - 40;
      if (availableWidth <= 0) return;
      const computed = Math.min(1, Math.max(0.35, availableWidth / sheetWidthPx));
      setAutoScale(Number(computed.toFixed(3)));
    };

    updateScale();
    const observer = new ResizeObserver(updateScale);
    observer.observe(el);
    return () => observer.disconnect();
  }, [sheetWidthPx]);

  useEffect(() => {
    sheetRefs.current = sheetRefs.current.slice(0, pageCount);
    const rafId = requestAnimationFrame(() => {
      const overflowing: number[] = [];
      for (let i = 0; i < pageCount; i++) {
        const el = sheetRefs.current[i];
        if (el && el.scrollHeight > el.clientHeight + 4) {
          overflowing.push(i + 1);
        }
      }
      setOverflowPages(overflowing);
    });
    return () => cancelAnimationFrame(rafId);
  }, [data, pageCount, paginatedPages]);

  const activeScale = zoomMode === '100' ? 1 : autoScale;
  const firstParagraphGlobalIdx = blocks.findIndex((b) => b.type === 'paragraph');
  const guideInsetMm = Math.max(1, data.marginMm - 1);
  const sheetBgColor = data.background.enabled ? data.background.paperColor : '#FFFFFF';

  return (
    <section
      aria-label="Pratinjau Kertas Buletin"
      className="print-only-container flex h-full min-h-0 flex-col overflow-hidden bg-[#EAE8E1]"
    >
      <style>{`
        @media print {
          @page {
            size: ${sheetWidthMm}mm ${sheetHeightMm}mm;
            margin: 0;
          }
          .print-sheet {
            width: ${sheetWidthMm}mm !important;
            height: ${Math.max(50, sheetHeightMm - 0.4)}mm !important;
          }
        }
      `}</style>

      {/* Bar Indikator Kepadatan & Kontrol Zoom */}
      <div className="no-print shrink-0 flex flex-wrap items-center justify-between gap-2 border-b border-stone-300/80 bg-[#F5F4EF] px-4 py-2.5 text-xs">
        <div className="flex items-center gap-2 min-w-0">
          {overflowPages.length > 0 ? (
            <div className="flex flex-wrap items-center gap-2 text-amber-900">
              <AlertTriangle className="h-4 w-4 shrink-0 text-amber-700" aria-hidden="true" />
              <span className="font-medium">
                Konten melebihi tinggi halaman {overflowPages.join(', ')} ({wordCount} kata).
              </span>
              <button
                type="button"
                onClick={onRequestCompact}
                className="inline-flex items-center gap-1 rounded-md border border-amber-300 bg-amber-100 px-2 py-1 text-[11px] font-semibold text-amber-950 transition-colors hover:bg-amber-200 whitespace-nowrap"
              >
                <Minimize2 className="h-3 w-3" aria-hidden="true" />
                <span>Padatkan Otomatis</span>
              </button>
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-1.5 text-stone-600 tabular-nums">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-[#064E3B]" aria-hidden="true" />
              <span>
                {paperSpec.nama} {isLandscape ? 'Lanskap' : 'Potret'} ({pageCount} Halaman
                {data.targetHalaman === 'auto' ? ' Otomatis' : ''} · Margin {data.marginMm} mm ·{' '}
                {data.kolomArtikel} Kolom)
              </span>
              <span aria-hidden="true">·</span>
              <span>{wordCount} kata</span>
            </div>
          )}
        </div>

        <div className="flex items-center gap-1 rounded-md border border-stone-200 bg-white p-0.5 shrink-0">
          <button
            type="button"
            onClick={() => setZoomMode('auto')}
            className={`inline-flex items-center gap-1 rounded px-2 py-1 text-[11px] font-medium transition-colors whitespace-nowrap ${
              zoomMode === 'auto'
                ? 'bg-stone-900 text-white'
                : 'text-stone-600 hover:text-stone-900'
            }`}
          >
            <ZoomOut className="h-3 w-3" aria-hidden="true" />
            <span>Pas Layar ({Math.round(autoScale * 100)}%)</span>
          </button>
          <button
            type="button"
            onClick={() => setZoomMode('100')}
            className={`inline-flex items-center gap-1 rounded px-2 py-1 text-[11px] font-medium transition-colors whitespace-nowrap ${
              zoomMode === '100'
                ? 'bg-stone-900 text-white'
                : 'text-stone-600 hover:text-stone-900'
            }`}
          >
            <ZoomIn className="h-3 w-3" aria-hidden="true" />
            <span>100%</span>
          </button>
        </div>
      </div>

      {/* Kanvas Pratinjau Kertas */}
      <div
        ref={containerRef}
        className="print-only-container min-h-0 flex-1 overflow-auto overscroll-contain p-5 lg:p-7"
      >
        <div className="print-paper-wrapper mx-auto flex flex-col items-center gap-6">
          {paginatedPages.map((pageBlocks, pageIndex) => {
            const isFirstPage = pageIndex === 0;
            const isLastPage = pageIndex === pageCount - 1;
            const firstParaText =
              firstParagraphGlobalIdx >= 0 ? blocks[firstParagraphGlobalIdx]?.text : '';
            const midInsertAfterIndex = Math.min(1, Math.max(0, pageBlocks.length - 1));

            return (
              <div
                key={`sheet-wrap-${pageIndex}`}
                className={`print-paper-wrapper print-sheet-item flex flex-col items-center ${
                  isLastPage ? 'print-page-last' : 'print-page-break'
                }`}
              >
                {pageCount > 1 && (
                  <div className="no-print mb-1.5 text-[11px] font-medium text-stone-500 tabular-nums">
                    Halaman {pageIndex + 1} dari {pageCount} ({paperSpec.nama})
                  </div>
                )}

                <div
                  style={{
                    width: `${sheetWidthPx * activeScale}px`,
                    height: `${sheetHeightPx * activeScale}px`,
                  }}
                  className="print-paper-wrapper shrink-0"
                >
                  <article
                    ref={(el) => {
                      sheetRefs.current[pageIndex] = el;
                    }}
                    className={`print-sheet relative flex flex-col overflow-hidden shadow-[0_12px_36px_rgba(28,25,23,0.12)] ring-1 ring-stone-300/80 ${bodyFontClass}`}
                    style={{
                      width: `${sheetWidthMm}mm`,
                      height: `${sheetHeightMm}mm`,
                      padding: `${data.marginMm}mm`,
                      transform: `scale(${activeScale})`,
                      transformOrigin: 'top left',
                      backgroundColor: sheetBgColor,
                      color: bodyColor,
                    }}
                  >
                    <SheetBackgroundLayer background={data.background} theme={theme} />

                    {/* Garis bantu batas margin (hilang saat cetak) */}
                    <div
                      aria-hidden="true"
                      className="print-margin-guide pointer-events-none absolute z-10 border border-dashed border-stone-300/60"
                      style={{ inset: `${guideInsetMm}mm` }}
                    />

                    {/* Kop Buletin di Halaman 1, atau Header Berjalan di Halaman 2+ */}
                    {isFirstPage ? (
                      <>
                        <BulletinMasthead
                          data={data}
                          theme={theme}
                          logos={mastheadLogos}
                          compact={isA5}
                        />

                        {/* Judul, Subjudul & Penulis */}
                        <div className={`relative z-10 ${isA5 ? 'mb-2.5' : 'mb-3.5'}`}>
                          <h2
                            className={`font-bold leading-[1.2] text-balance ${titleFontClass}`}
                            style={{
                              fontSize: `${titleSizePt}pt`,
                              color: titleColor,
                            }}
                          >
                            {data.judulArtikel || 'Judul Utama Artikel Buletin'}
                          </h2>

                          {data.subjudulArtikel.trim() && (
                            <p
                              className={`mt-1.5 leading-snug italic ${subtitleFontClass}`}
                              style={{
                                fontSize: `${subtitleSizeSpec.introPt}pt`,
                                color: subtitleColor,
                              }}
                            >
                              {data.subjudulArtikel}
                            </p>
                          )}

                          {data.penulis.trim() && (
                            <div
                              className="mt-1.5 text-[8.2pt] font-semibold"
                              style={{ color: theme.primary }}
                            >
                              Oleh: {data.penulis}
                            </div>
                          )}
                        </div>

                        {/* Gambar posisi Di Bawah Judul */}
                        {belowTitleImages.length > 0 && (
                          <div className="relative z-10 mb-2">
                            {belowTitleImages.map((img) => (
                              <BulletinFigure
                                key={img.id}
                                item={img}
                                theme={theme}
                                compact={isA5}
                              />
                            ))}
                          </div>
                        )}
                      </>
                    ) : (
                      <div
                        className="relative z-10 mb-3 flex items-center justify-between border-b pb-1.5 text-[7.8pt] font-medium"
                        style={{ borderColor: theme.border, color: theme.muted }}
                      >
                        <span className="font-semibold" style={{ color: theme.primary }}>
                          {data.namaBuletin} · {data.nomorEdisi}
                        </span>
                        <span className="tabular-nums">
                          Halaman {pageIndex + 1} / {pageCount}
                        </span>
                      </div>
                    )}

                    {/* Konten Kolom Artikel */}
                    <div
                      className="relative z-10 text-justify leading-[1.56]"
                      style={{
                        columnCount: data.kolomArtikel,
                        columnGap: data.kolomArtikel === 3 ? '4.5mm' : '6mm',
                        fontSize: `${bodySizePt}pt`,
                        color: bodyColor,
                      }}
                    >
                      {pageBlocks.length === 0 && isFirstPage ? (
                        <p className="italic text-stone-400">
                          Isi artikel akan tampil di sini sesuai jumlah kolom yang dipilih...
                        </p>
                      ) : (
                        pageBlocks.map((block, bIdx) => {
                          const showMidImagesHere =
                            isFirstPage &&
                            midArticleImages.length > 0 &&
                            bIdx === midInsertAfterIndex;

                          if (block.type === 'heading') {
                            return (
                              <div key={`p${pageIndex}-h-${bIdx}`}>
                                <h3
                                  className={`mt-2.5 mb-1 break-after-avoid font-bold leading-snug text-left ${subtitleFontClass}`}
                                  style={{
                                    fontSize: `${subtitleSizeSpec.headingPt}pt`,
                                    color: subtitleColor,
                                  }}
                                >
                                  {block.text}
                                </h3>
                                {showMidImagesHere &&
                                  midArticleImages.map((img) => (
                                    <BulletinFigure
                                      key={img.id}
                                      item={img}
                                      theme={theme}
                                      compact={isA5}
                                    />
                                  ))}
                              </div>
                            );
                          }

                          const isOpeningParagraph =
                            isFirstPage &&
                            bIdx === pageBlocks.findIndex((x) => x.type === 'paragraph') &&
                            block.text === firstParaText;

                          return (
                            <div key={`p${pageIndex}-p-${bIdx}`}>
                              <p
                                className={`mb-2 ${isOpeningParagraph ? 'bulletin-dropcap' : ''}`}
                                style={
                                  isOpeningParagraph
                                    ? ({ '--dropcap-color': titleColor } as React.CSSProperties)
                                    : undefined
                                }
                              >
                                {block.text}
                              </p>
                              {showMidImagesHere &&
                                midArticleImages.map((img) => (
                                  <BulletinFigure
                                    key={img.id}
                                    item={img}
                                    theme={theme}
                                    compact={isA5}
                                  />
                                ))}
                            </div>
                          );
                        })
                      )}
                    </div>

                    {/* Gambar posisi Di Akhir Artikel, Boks Dalil, Pojok Hikmah, & Footer pada halaman terakhir */}
                    {isLastPage ? (
                      <>
                        {endArticleImages.length > 0 && (
                          <div className="relative z-10 mt-1">
                            {endArticleImages.map((img) => (
                              <BulletinFigure
                                key={img.id}
                                item={img}
                                theme={theme}
                                compact={isA5}
                              />
                            ))}
                          </div>
                        )}
                        <DalilBox
                          data={data}
                          theme={theme}
                          bodyFontClass={bodyFontClass}
                          bodySizePt={bodySizePt}
                          bodyColor={bodyColor}
                          compact={isA5}
                        />
                        <HikmahBox
                          data={data}
                          theme={theme}
                          bodyFontClass={bodyFontClass}
                          bodySizePt={bodySizePt}
                          bodyColor={bodyColor}
                          subtitleFontClass={subtitleFontClass}
                          subtitleColor={subtitleColor}
                          compact={isA5}
                        />
                        <BulletinFooter data={data} theme={theme} compact={isA5} />
                      </>
                    ) : (
                      <div
                        className="relative z-10 mt-auto flex items-center justify-between border-t pt-1.5 text-[7.5pt]"
                        style={{ borderColor: theme.subtleRule, color: theme.muted }}
                      >
                        <span>{data.namaBuletin}</span>
                        <span className="tabular-nums">
                          Bersambung ke halaman {pageIndex + 2} · Hal. {pageIndex + 1}/{pageCount}
                        </span>
                      </div>
                    )}
                  </article>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
