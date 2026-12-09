import {
  AlignmentType,
  BorderStyle,
  convertMillimetersToTwip,
  Document,
  ImageRun,
  Packer,
  PageOrientation,
  Paragraph,
  SectionType,
  ShadingType,
  Table,
  TableCell,
  TableRow,
  TextRun,
  WidthType,
} from 'docx';
import { toPng } from 'html-to-image';
import { jsPDF } from 'jspdf';
import {
  PAPER_SPECS,
  SUBTITLE_SIZE_MAP,
  THEME_PALETTES,
} from '../data/presets';
import {
  BulletinData,
  BulletinFontFamily,
  BulletinImageItem,
} from '../types/bulletin';

function stripHash(hex: string): string {
  return hex.replace(/^#/, '').toUpperCase();
}

function resolveColorHex(setting: string, fallback: string): string {
  const chosen = setting === 'theme' || !setting ? fallback : setting;
  return stripHash(chosen);
}

function mapWordFont(family: BulletinFontFamily): string {
  switch (family) {
    case 'editorial-serif':
      return 'Playfair Display';
    case 'classic-serif':
      return 'Georgia';
    case 'sans-serif':
      return 'Calibri';
  }
}

function triggerBlobDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function buildExportFilename(data: BulletinData, ext: 'docx' | 'pdf'): string {
  const base = (data.namaBuletin || 'buletin-dakwah')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  const edisi = (data.nomorEdisi || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  const stem = [base || 'buletin-dakwah', edisi].filter(Boolean).join('-');
  return `${stem}.${ext}`;
}

async function loadImageForDocx(
  url: string,
  maxWidthPx: number
): Promise<{
  data: Uint8Array;
  type: 'png' | 'jpg' | 'gif' | 'bmp';
  width: number;
  height: number;
} | null> {
  try {
    const img = new Image();
    if (!url.startsWith('data:') && !url.startsWith('/')) {
      img.crossOrigin = 'anonymous';
    }
    const loaded = await new Promise<HTMLImageElement>((resolve, reject) => {
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error('Gagal memuat gambar'));
      img.src = url;
    });

    const natW = loaded.naturalWidth || 800;
    const natH = loaded.naturalHeight || 500;
    const targetW = Math.min(maxWidthPx, natW);
    const targetH = Math.max(40, Math.round((natH / natW) * targetW));

    const canvas = document.createElement('canvas');
    canvas.width = natW;
    canvas.height = natH;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    ctx.drawImage(loaded, 0, 0);

    const pngBlob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob((b) => resolve(b), 'image/png')
    );
    if (!pngBlob) return null;
    const arrayBuffer = await pngBlob.arrayBuffer();

    return {
      data: new Uint8Array(arrayBuffer),
      type: 'png',
      width: targetW,
      height: targetH,
    };
  } catch {
    return null;
  }
}

async function buildImageParagraphs(
  items: BulletinImageItem[],
  contentWidthPx: number,
  mutedHex: string
): Promise<Paragraph[]> {
  const result: Paragraph[] = [];
  for (const item of items) {
    const ratio =
      item.size === 'small' ? 0.42 : item.size === 'medium' ? 0.72 : 0.96;
    const maxPx = Math.round(contentWidthPx * ratio);
    const loaded = await loadImageForDocx(item.url, maxPx);
    if (!loaded) continue;

    result.push(
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { before: 120, after: item.caption.trim() ? 60 : 140 },
        children: [
          new ImageRun({
            type: loaded.type,
            data: loaded.data,
            transformation: {
              width: loaded.width,
              height: loaded.height,
            },
          }),
        ],
      })
    );

    if (item.caption.trim()) {
      result.push(
        new Paragraph({
          alignment: AlignmentType.CENTER,
          spacing: { after: 140 },
          children: [
            new TextRun({
              text: item.caption.trim(),
              italics: true,
              size: 16, // 8pt
              color: mutedHex,
            }),
          ],
        })
      );
    }
  }
  return result;
}

export async function exportToWord(data: BulletinData): Promise<void> {
  const theme = THEME_PALETTES[data.temaWarna];
  const paperSpec = PAPER_SPECS[data.ukuranKertas];
  const isLandscape = data.orientasi === 'landscape';

  const sheetWidthMm = isLandscape ? paperSpec.heightMm : paperSpec.widthMm;
  const sheetHeightMm = isLandscape ? paperSpec.widthMm : paperSpec.heightMm;

  const primaryHex = stripHash(theme.primary);
  const borderHex = stripHash(theme.border);
  const softBgHex = stripHash(theme.softBg);
  const mutedHex = stripHash(theme.muted);

  const titleFont = mapWordFont(data.tipografiJudul.fontFamily);
  const titlePt = Number(data.tipografiJudul.sizePreset) || 17.5;
  const titleHex = resolveColorHex(data.tipografiJudul.color, theme.primary);

  const subtitleFont = mapWordFont(data.tipografiSubjudul.fontFamily);
  const subtitleSizeSpec =
    SUBTITLE_SIZE_MAP[data.tipografiSubjudul.sizePreset] ?? SUBTITLE_SIZE_MAP.sedang;
  const subtitleHex = resolveColorHex(data.tipografiSubjudul.color, theme.primary);

  const bodyFont = mapWordFont(data.tipografiIsi.fontFamily);
  const bodyPt = Number(data.tipografiIsi.sizePreset) || 10;
  const bodyHex = resolveColorHex(data.tipografiIsi.color, theme.text);

  const marginTwips = convertMillimetersToTwip(data.marginMm);
  const contentWidthMm = Math.max(80, sheetWidthMm - data.marginMm * 2);
  const contentWidthPx = Math.round(contentWidthMm * 3.78);

  const pageSizeConfig = {
    width: convertMillimetersToTwip(sheetWidthMm),
    height: convertMillimetersToTwip(sheetHeightMm),
    orientation: isLandscape ? PageOrientation.LANDSCAPE : PageOrientation.PORTRAIT,
  };

  const pageMarginConfig = {
    top: marginTwips,
    right: marginTwips,
    bottom: marginTwips,
    left: marginTwips,
  };

  const activeImages = (data.gambarList ?? []).filter(
    (img) => img.visible && img.url.trim()
  );
  const mastheadLogos = activeImages.filter((i) => i.placement === 'masthead-logo');
  const belowTitleImages = activeImages.filter((i) => i.placement === 'below-title');
  const midArticleImages = activeImages.filter((i) => i.placement === 'mid-article');
  const endArticleImages = activeImages.filter((i) => i.placement === 'end-article');

  // Bagian 1: Kop Buletin, Judul Utama, Subjudul, Penulis & Gambar di Bawah Judul
  const headerChildren: (Paragraph | Table)[] = [];

  if (mastheadLogos.length > 0) {
    const logoParagraphs = await buildImageParagraphs(
      mastheadLogos,
      Math.round(contentWidthPx * 0.35),
      mutedHex
    );
    headerChildren.push(...logoParagraphs);
  }

  headerChildren.push(
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 40, after: 40 },
      border: {
        top: { style: BorderStyle.SINGLE, size: 18, color: primaryHex },
      },
      children: [
        new TextRun({
          text: (data.namaLembaga || 'Nama Lembaga / Masjid').toUpperCase(),
          bold: true,
          size: 16,
          color: mutedHex,
          font: bodyFont,
        }),
      ],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 40 },
      children: [
        new TextRun({
          text: data.namaBuletin || 'Nama Buletin Dakwah',
          bold: true,
          size: data.ukuranKertas === 'a5' ? 34 : 42,
          color: primaryHex,
          font: titleFont,
        }),
      ],
    })
  );

  if (data.alamatKontak.trim()) {
    headerChildren.push(
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { after: 80 },
        children: [
          new TextRun({
            text: data.alamatKontak.trim(),
            size: 15,
            color: mutedHex,
            font: bodyFont,
          }),
        ],
      })
    );
  }

  headerChildren.push(
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 40, after: 180 },
      border: {
        top: { style: BorderStyle.SINGLE, size: 6, color: borderHex },
        bottom: { style: BorderStyle.SINGLE, size: 6, color: borderHex },
      },
      children: [
        new TextRun({
          text: `${data.nomorEdisi || 'Edisi 01'}   ·   ${
            data.tanggalMasehi || ''
          }   ·   ${data.tanggalHijriah || ''}`,
          bold: true,
          size: 16,
          color: bodyHex,
          font: bodyFont,
        }),
      ],
    })
  );

  headerChildren.push(
    new Paragraph({
      spacing: { before: 40, after: 80 },
      children: [
        new TextRun({
          text: data.judulArtikel || 'Judul Utama Artikel Buletin',
          bold: true,
          size: Math.round(titlePt * 2),
          color: titleHex,
          font: titleFont,
        }),
      ],
    })
  );

  if (data.subjudulArtikel.trim()) {
    headerChildren.push(
      new Paragraph({
        spacing: { after: 80 },
        children: [
          new TextRun({
            text: data.subjudulArtikel.trim(),
            italics: true,
            size: Math.round(subtitleSizeSpec.introPt * 2),
            color: subtitleHex,
            font: subtitleFont,
          }),
        ],
      })
    );
  }

  if (data.penulis.trim()) {
    headerChildren.push(
      new Paragraph({
        spacing: { after: 160 },
        children: [
          new TextRun({
            text: `Oleh: ${data.penulis.trim()}`,
            bold: true,
            size: 17,
            color: primaryHex,
            font: bodyFont,
          }),
        ],
      })
    );
  }

  if (belowTitleImages.length > 0) {
    const figs = await buildImageParagraphs(belowTitleImages, contentWidthPx, mutedHex);
    headerChildren.push(...figs);
  }

  // Bagian 2: Isi Artikel Utama (Mendukung multi-kolom 1/2/3)
  const articleChildren: Paragraph[] = [];
  const rawChunks = data.isiArtikel
    .split(/\n\s*\n/)
    .map((c) => c.trim())
    .filter(Boolean);

  const colWidthPx = Math.round(contentWidthPx / data.kolomArtikel);
  const midInsertIdx = Math.min(1, Math.max(0, rawChunks.length - 1));

  for (let i = 0; i < rawChunks.length; i++) {
    const chunk = rawChunks[i];
    if (chunk.startsWith('## ')) {
      articleChildren.push(
        new Paragraph({
          spacing: { before: 160, after: 70 },
          keepNext: true,
          children: [
            new TextRun({
              text: chunk.replace(/^##\s+/, '').trim(),
              bold: true,
              size: Math.round(subtitleSizeSpec.headingPt * 2),
              color: subtitleHex,
              font: subtitleFont,
            }),
          ],
        })
      );
    } else {
      articleChildren.push(
        new Paragraph({
          alignment: AlignmentType.JUSTIFIED,
          spacing: { after: 120, line: 320 },
          children: [
            new TextRun({
              text: chunk.replace(/\n+/g, ' '),
              size: Math.round(bodyPt * 2),
              color: bodyHex,
              font: bodyFont,
            }),
          ],
        })
      );
    }

    if (midArticleImages.length > 0 && i === midInsertIdx) {
      const figs = await buildImageParagraphs(midArticleImages, colWidthPx, mutedHex);
      articleChildren.push(...figs);
    }
  }

  // Bagian 3: Gambar Akhir Artikel, Boks Dalil, Pojok Hikmah, & Footer
  const footerSectionChildren: (Paragraph | Table)[] = [];

  if (endArticleImages.length > 0) {
    const figs = await buildImageParagraphs(endArticleImages, contentWidthPx, mutedHex);
    footerSectionChildren.push(...figs);
  }

  const hasDalil =
    data.tampilkanDalil !== false &&
    Boolean(
      data.dalilArab.trim() || data.dalilTerjemahan.trim() || data.dalilSumber.trim()
    );
  if (hasDalil) {
    const dalilParagraphs: Paragraph[] = [
      new Paragraph({
        spacing: { after: 80 },
        children: [
          new TextRun({
            text: 'DALIL & RUJUKAN UTAMA',
            bold: true,
            size: 15,
            color: primaryHex,
            font: bodyFont,
          }),
        ],
      }),
    ];

    if (data.dalilArab.trim()) {
      dalilParagraphs.push(
        new Paragraph({
          alignment: AlignmentType.RIGHT,
          bidirectional: true,
          spacing: { after: 100, line: 380 },
          children: [
            new TextRun({
              text: data.dalilArab.trim(),
              size: 28,
              color: bodyHex,
              font: 'Amiri',
              rightToLeft: true,
            }),
          ],
        })
      );
    }

    if (data.dalilTerjemahan.trim()) {
      dalilParagraphs.push(
        new Paragraph({
          spacing: { after: 60, line: 290 },
          children: [
            new TextRun({
              text: `"${data.dalilTerjemahan.trim()}"`,
              italics: true,
              size: Math.round(Math.max(8.5, bodyPt - 0.5) * 2),
              color: bodyHex,
              font: bodyFont,
            }),
          ],
        })
      );
    }

    if (data.dalilSumber.trim()) {
      dalilParagraphs.push(
        new Paragraph({
          children: [
            new TextRun({
              text: `(${data.dalilSumber.trim()})`,
              bold: true,
              size: 16,
              color: primaryHex,
              font: bodyFont,
            }),
          ],
        })
      );
    }

    footerSectionChildren.push(
      new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        rows: [
          new TableRow({
            children: [
              new TableCell({
                shading: { type: ShadingType.CLEAR, fill: softBgHex, color: 'auto' },
                margins: { top: 140, bottom: 140, left: 180, right: 180 },
                borders: {
                  top: { style: BorderStyle.SINGLE, size: 6, color: borderHex },
                  bottom: { style: BorderStyle.SINGLE, size: 6, color: borderHex },
                  left: { style: BorderStyle.SINGLE, size: 6, color: borderHex },
                  right: { style: BorderStyle.SINGLE, size: 6, color: borderHex },
                },
                children: dalilParagraphs,
              }),
            ],
          }),
        ],
      })
    );
  }

  if (data.tampilkanHikmah && (data.judulHikmah.trim() || data.isiHikmah.trim())) {
    footerSectionChildren.push(
      new Paragraph({ spacing: { before: 140 } }),
      new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        rows: [
          new TableRow({
            children: [
              new TableCell({
                margins: { top: 120, bottom: 120, left: 160, right: 160 },
                borders: {
                  top: { style: BorderStyle.SINGLE, size: 4, color: borderHex },
                  bottom: { style: BorderStyle.SINGLE, size: 4, color: borderHex },
                  left: { style: BorderStyle.SINGLE, size: 4, color: borderHex },
                  right: { style: BorderStyle.SINGLE, size: 4, color: borderHex },
                },
                children: [
                  new Paragraph({
                    spacing: { after: 60 },
                    children: [
                      new TextRun({
                        text: (data.judulHikmah || 'Pojok Hikmah').toUpperCase(),
                        bold: true,
                        size: 17,
                        color: subtitleHex,
                        font: subtitleFont,
                      }),
                    ],
                  }),
                  new Paragraph({
                    spacing: { line: 280 },
                    children: [
                      new TextRun({
                        text: data.isiHikmah.trim(),
                        size: Math.round(Math.max(8.5, bodyPt - 0.5) * 2),
                        color: bodyHex,
                        font: bodyFont,
                      }),
                    ],
                  }),
                ],
              }),
            ],
          }),
        ],
      })
    );
  }

  if (data.infoKegiatan.trim() || data.rekeningDonasi.trim()) {
    const footerCells: TableCell[] = [];
    if (data.infoKegiatan.trim()) {
      footerCells.push(
        new TableCell({
          margins: { top: 100, bottom: 40, left: 40, right: 100 },
          borders: {
            top: { style: BorderStyle.SINGLE, size: 12, color: primaryHex },
            bottom: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
            left: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
            right: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
          },
          children: [
            new Paragraph({
              children: [
                new TextRun({
                  text: 'JADWAL & KEGIATAN: ',
                  bold: true,
                  size: 15,
                  color: primaryHex,
                  font: bodyFont,
                }),
                new TextRun({
                  text: data.infoKegiatan.trim(),
                  size: 15,
                  color: bodyHex,
                  font: bodyFont,
                }),
              ],
            }),
          ],
        })
      );
    }
    if (data.rekeningDonasi.trim()) {
      footerCells.push(
        new TableCell({
          margins: { top: 100, bottom: 40, left: 100, right: 40 },
          borders: {
            top: { style: BorderStyle.SINGLE, size: 12, color: primaryHex },
            bottom: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
            left: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
            right: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
          },
          children: [
            new Paragraph({
              children: [
                new TextRun({
                  text: 'INFAQ & DONASI: ',
                  bold: true,
                  size: 15,
                  color: primaryHex,
                  font: bodyFont,
                }),
                new TextRun({
                  text: data.rekeningDonasi.trim(),
                  size: 15,
                  color: bodyHex,
                  font: bodyFont,
                }),
              ],
            }),
          ],
        })
      );
    }

    footerSectionChildren.push(
      new Paragraph({ spacing: { before: 160 } }),
      new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        rows: [new TableRow({ children: footerCells })],
      })
    );
  }

  const sections =
    data.kolomArtikel === 1
      ? [
          {
            properties: {
              page: { size: pageSizeConfig, margin: pageMarginConfig },
            },
            children: [...headerChildren, ...articleChildren, ...footerSectionChildren],
          },
        ]
      : [
          {
            properties: {
              page: { size: pageSizeConfig, margin: pageMarginConfig },
            },
            children: headerChildren,
          },
          {
            properties: {
              type: SectionType.CONTINUOUS,
              page: { size: pageSizeConfig, margin: pageMarginConfig },
              column: {
                count: data.kolomArtikel,
                space: data.kolomArtikel === 3 ? 280 : 400,
              },
            },
            children:
              articleChildren.length > 0
                ? articleChildren
                : [new Paragraph({ text: '' })],
          },
          {
            properties: {
              type: SectionType.CONTINUOUS,
              page: { size: pageSizeConfig, margin: pageMarginConfig },
              column: { count: 1 },
            },
            children: footerSectionChildren,
          },
        ];

  const doc = new Document({
    title: data.judulArtikel || data.namaBuletin,
    creator: data.namaLembaga || 'Studio Buletin Dakwah',
    sections,
  });

  const blob = await Packer.toBlob(doc);
  triggerBlobDownload(blob, buildExportFilename(data, 'docx'));
}

export async function exportToPdf(data: BulletinData): Promise<void> {
  const sheetNodes = Array.from(
    document.querySelectorAll<HTMLElement>('.print-sheet')
  );

  if (sheetNodes.length === 0) {
    throw new Error('Lembar pratinjau buletin belum tersedia untuk diekspor ke PDF.');
  }

  const paperSpec = PAPER_SPECS[data.ukuranKertas];
  const isLandscape = data.orientasi === 'landscape';
  const sheetWidthMm = isLandscape ? paperSpec.heightMm : paperSpec.widthMm;
  const sheetHeightMm = isLandscape ? paperSpec.widthMm : paperSpec.heightMm;

  const pdf = new jsPDF({
    orientation: isLandscape ? 'landscape' : 'portrait',
    unit: 'mm',
    format: [sheetWidthMm, sheetHeightMm],
    compress: true,
  });

  const captureOptions = (node: HTMLElement, skipFonts = false) => ({
    width: node.offsetWidth,
    height: node.offsetHeight,
    pixelRatio: 2.2,
    cacheBust: true,
    skipFonts,
    backgroundColor: data.background.enabled ? data.background.paperColor : '#FFFFFF',
    style: {
      transform: 'none',
      margin: '0',
      boxShadow: 'none',
    },
    filter: (domNode: HTMLElement) => {
      if (domNode instanceof HTMLElement) {
        if (domNode.classList.contains('print-margin-guide')) return false;
        if (domNode.classList.contains('no-print')) return false;
      }
      return true;
    },
  });

  for (let i = 0; i < sheetNodes.length; i++) {
    const node = sheetNodes[i];
    let imgData: string;
    try {
      imgData = await toPng(node, captureOptions(node, false));
    } catch {
      // Fallback jika ada gambar eksternal atau stylesheet tanpa header CORS
      imgData = await toPng(node, captureOptions(node, true));
    }

    if (i > 0) {
      pdf.addPage([sheetWidthMm, sheetHeightMm], isLandscape ? 'landscape' : 'portrait');
    }

    pdf.addImage(imgData, 'PNG', 0, 0, sheetWidthMm, sheetHeightMm, undefined, 'FAST');
  }

  pdf.save(buildExportFilename(data, 'pdf'));
}
