import { GoogleGenAI, Type } from '@google/genai';

export interface AiServiceResult<T> {
  status: number;
  data?: T;
  error?: string;
}

export interface GeneratedDraftPayload {
  judul: string;
  subjudul: string;
  isiArtikel: string;
  dalilArab: string;
  dalilTerjemahan: string;
  dalilSumber: string;
  hikmahJudul: string;
  hikmahIsi: string;
}

export interface CompactDraftPayload {
  subjudul: string;
  isiArtikel: string;
  hikmahIsi: string;
}

const ACTIVE_FLASH_MODELS = [
  'gemini-4-hydrogen',
  'gemini-3.1-flash-lite',
  'gemini-3-flash-preview',
] as const;

const RETRY_DELAYS_MS = [1500, 3000, 4500] as const;

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function cleanJsonResponse(raw: string): string {
  const trimmed = raw.trim();
  if (trimmed.startsWith('```')) {
    return trimmed
      .replace(/^```(?:json)?\s*/i, '')
      .replace(/\s*```$/, '')
      .trim();
  }
  return trimmed;
}

function isModelNotFoundError(err: unknown): boolean {
  const message = err instanceof Error ? err.message.toLowerCase() : String(err).toLowerCase();
  return (
    message.includes('404') ||
    message.includes('not_found') ||
    message.includes('not found') ||
    message.includes('no longer available') ||
    message.includes('is not supported')
  );
}

function isTransientUnavailableError(err: unknown): boolean {
  const status =
    typeof err === 'object' && err !== null && 'status' in err
      ? Number((err as { status?: unknown }).status)
      : NaN;
  if (status === 503) return true;

  const message = err instanceof Error ? err.message.toLowerCase() : String(err).toLowerCase();
  return (
    message.includes('503') ||
    message.includes('unavailable') ||
    message.includes('high demand') ||
    message.includes('overloaded')
  );
}

async function callModelWithRetry(
  ai: GoogleGenAI,
  model: string,
  params: Omit<Parameters<GoogleGenAI['models']['generateContent']>[0], 'model'>
) {
  let lastError: unknown;

  for (let attempt = 0; attempt <= RETRY_DELAYS_MS.length; attempt++) {
    try {
      return await ai.models.generateContent({
        model,
        ...params,
      });
    } catch (err) {
      lastError = err;
      const canRetry =
        attempt < RETRY_DELAYS_MS.length && isTransientUnavailableError(err);
      if (!canRetry) {
        throw err;
      }
      const delayMs = RETRY_DELAYS_MS[attempt];
      console.warn(
        `Gemini API (${model}) mengembalikan 503/UNAVAILABLE. Mencoba ulang ke-${attempt + 1} dalam ${delayMs}ms...`
      );
      await sleep(delayMs);
    }
  }

  throw lastError;
}

async function generateWithActiveModel(
  ai: GoogleGenAI,
  params: Omit<Parameters<GoogleGenAI['models']['generateContent']>[0], 'model'>
) {
  let lastError: unknown;
  for (const model of ACTIVE_FLASH_MODELS) {
    try {
      return await callModelWithRetry(ai, model, params);
    } catch (err) {
      lastError = err;
      if (!isModelNotFoundError(err)) {
        throw err;
      }
    }
  }
  throw lastError;
}

function formatGeminiError(err: unknown, fallbackPrefix: string): { status: number; error: string } {
  const message = err instanceof Error ? err.message : 'Terjadi kesalahan saat menghubungi Gemini API.';
  const lower = message.toLowerCase();

  if (
    lower.includes('api_key_invalid') ||
    lower.includes('api key not valid') ||
    lower.includes('403') ||
    lower.includes('permission_denied')
  ) {
    return {
      status: 403,
      error:
        'Kunci GEMINI_API_KEY tidak valid atau belum memiliki izin. Periksa pengaturan Environment Variable GEMINI_API_KEY.',
    };
  }

  if (isTransientUnavailableError(err)) {
    return {
      status: 503,
      error:
        'Layanan AI sedang mengalami trafik tinggi (503 UNAVAILABLE) setelah 3 kali percobaan ulang otomatis. Silakan coba kembali beberapa saat lagi.',
    };
  }

  if (lower.includes('429') || lower.includes('resource_exhausted') || lower.includes('quota')) {
    return {
      status: 429,
      error: 'Kuota permintaan Gemini API sedang penuh. Silakan tunggu beberapa saat lalu coba kembali.',
    };
  }

  return {
    status: 500,
    error: `${fallbackPrefix}: ${message}`,
  };
}

export async function generateBulletinDraft(input: {
  topik?: unknown;
  targetPembaca?: unknown;
  nadaBahasa?: unknown;
  targetHalaman?: unknown;
  modeHalaman?: unknown;
  targetKata?: unknown;
  minKata?: unknown;
  maxKata?: unknown;
  jumlahSubjudul?: unknown;
  jumlahParagraf?: unknown;
  ukuranKertas?: unknown;
  kolomArtikel?: unknown;
  sertakanDalil?: unknown;
  sertakanHikmah?: unknown;
}): Promise<AiServiceResult<GeneratedDraftPayload>> {
  const ai = getGeminiClient();
  if (!ai) {
    return {
      status: 503,
      error:
        'GEMINI_API_KEY belum diatur di server. Tambahkan GEMINI_API_KEY pada Environment Variables (di Vercel atau Settings > Secrets) agar Asisten Dakwah dapat bekerja.',
    };
  }

  const {
    topik,
    targetPembaca,
    nadaBahasa,
    targetHalaman,
    targetKata,
    minKata,
    maxKata,
    jumlahSubjudul,
    jumlahParagraf,
    ukuranKertas,
    kolomArtikel,
    sertakanDalil,
    sertakanHikmah,
  } = input;

  if (!topik || typeof topik !== 'string' || !topik.trim()) {
    return { status: 400, error: 'Topik atau tema kajian wajib diisi.' };
  }

  const reader = typeof targetPembaca === 'string' && targetPembaca ? targetPembaca : 'Jamaah Umum';
  const tone = typeof nadaBahasa === 'string' && nadaBahasa ? nadaBahasa : 'Sejuk & Menyentuh';

  const pagesNum =
    typeof targetHalaman === 'number' && Number.isFinite(targetHalaman) && targetHalaman >= 1
      ? Math.min(50, Math.round(targetHalaman))
      : 1;
  const targetWordsNum =
    typeof targetKata === 'number' && Number.isFinite(targetKata) && targetKata >= 80
      ? Math.round(targetKata)
      : 380;
  const minWordsNum =
    typeof minKata === 'number' && Number.isFinite(minKata) && minKata >= 60
      ? Math.round(minKata)
      : Math.max(80, Math.round(targetWordsNum * 0.85));
  const maxWordsNum =
    typeof maxKata === 'number' && Number.isFinite(maxKata) && maxKata > minWordsNum
      ? Math.round(maxKata)
      : Math.round(targetWordsNum * 1.1);

  const subjudulCount =
    typeof jumlahSubjudul === 'number' && Number.isFinite(jumlahSubjudul) && jumlahSubjudul >= 1
      ? Math.min(12, Math.round(jumlahSubjudul))
      : pagesNum > 1
      ? Math.min(10, Math.max(2, pagesNum))
      : 2;
  const paragrafCount =
    typeof jumlahParagraf === 'number' && Number.isFinite(jumlahParagraf) && jumlahParagraf >= 2
      ? Math.min(40, Math.round(jumlahParagraf))
      : Math.max(3, Math.round(targetWordsNum / 85));

  const paperLabelMap: Record<string, string> = {
    a4: 'A4 (210 × 297 mm)',
    a5: 'A5 Booklet (148 × 210 mm)',
    f4: 'F4 / Folio (215 × 330 mm)',
    letter: 'Letter (216 × 279 mm)',
  };
  const paperLabel = paperLabelMap[String(ukuranKertas)] ?? 'A4 (210 × 297 mm)';
  const colNum =
    typeof kolomArtikel === 'number' && [1, 2, 3].includes(kolomArtikel) ? kolomArtikel : 2;
  const includeDalil = sertakanDalil !== false;
  const includeHikmah = sertakanHikmah !== false;

  try {
    const response = await generateWithActiveModel(ai, {
      contents: `Susun satu edisi buletin dakwah Jumat / kajian mingguan berbahasa Indonesia dengan spesifikasi berikut:
- Topik / Tema Kajian: ${topik.trim()}
- Target Pembaca: ${reader}
- Nada Bahasa: ${tone}
- Format Cetak: ${paperLabel}, ${colNum} kolom, target ${pagesNum} halaman
- Target Panjang Isi Artikel: sekitar ${targetWordsNum} kata (usahakan berada pada rentang ${minWordsNum}–${maxWordsNum} kata)
- Boks Dalil Utama: ${includeDalil ? 'Aktif (sertakan dalil Arab, terjemahan, dan sumber)' : 'Nonaktif (kosongkan dalilArab, dalilTerjemahan, dalilSumber)'}
- Rubrik Pojok Hikmah: ${includeHikmah ? 'Aktif (sertakan judul dan isi hikmah penutup)' : 'Nonaktif (kosongkan hikmahJudul dan hikmahIsi)'}

Ketentuan penulisan:
1. "judul": Judul artikel utama yang menarik, hangat, dan menggugah (maksimal 10 kata).
2. "subjudul": Pengantar singkat atau dek artikel (1-2 kalimat ringkas, maksimal 25 kata).
3. "isiArtikel": Artikel utama sepanjang sekitar ${targetWordsNum} kata (rentang ${minWordsNum}–${maxWordsNum} kata), dibagi menjadi sekitar ${paragrafCount} paragraf yang mengalir rapi dan nyaman dibaca di kertas cetak ${pagesNum} halaman. Sertakan sekitar ${subjudulCount} sub-judul bagian di tengah artikel menggunakan awalan "## " pada baris tersendiri (contoh: "## Menjaga Lisan di Ruang Digital"). Pisahkan setiap paragraf dan sub-judul dengan dua baris baru (\\n\\n).
4. "dalilArab": ${includeDalil ? "Satu kutipan ayat Al-Qur'an atau hadis sahih yang relevan dengan topik dalam teks Arab asli berharakat. Pastikan memilih ayat atau hadis yang masyhur dan akurat." : 'Isi dengan string kosong "" karena Boks Dalil dinonaktifkan.'}
5. "dalilTerjemahan": ${includeDalil ? 'Terjemahan bahasa Indonesia yang akurat untuk dalil tersebut.' : 'Isi dengan string kosong "".'}
6. "dalilSumber": ${includeDalil ? 'Sumber rujukan yang jelas (contoh: "QS. Al-Hujurat: 12" atau "HR. Bukhari no. 6018 & Muslim no. 47").' : 'Isi dengan string kosong "".'}
7. "hikmahJudul": ${includeHikmah ? 'Judul singkat rubrik penutup (contoh: "Pojok Hikmah" atau "Renungan Sejenak").' : 'Isi dengan string kosong "".'}
8. "hikmahIsi": ${includeHikmah ? '2-3 poin praktis atau kalimat hikmah penutup yang ringkas (40-65 kata) agar jamaah bisa langsung mengamalkan pesan kajian.' : 'Isi dengan string kosong "".'}`,
      config: {
        systemInstruction:
          "Anda adalah redaktur ahli buletin dakwah Islam di Indonesia yang berpengalaman menyusun buletin Jumat masjid (A4, F4, Letter, maupun A5 booklet) dari 1 hingga multi-halaman. Gunakan bahasa Indonesia yang santun, baku namun mengalir, mencerahkan, tidak provokatif, patuhi target jumlah kata yang diminta agar pas di halaman cetak, dan selalu menjaga keakuratan rujukan Al-Qur'an serta hadis.",
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            judul: { type: Type.STRING, description: 'Judul utama artikel buletin' },
            subjudul: { type: Type.STRING, description: 'Subjudul atau pengantar singkat artikel' },
            isiArtikel: {
              type: Type.STRING,
              description: `Isi artikel utama sekitar ${targetWordsNum} kata (${minWordsNum}-${maxWordsNum} kata) dalam ~${paragrafCount} paragraf dengan ${subjudulCount} subjudul diawali ##`,
            },
            dalilArab: { type: Type.STRING, description: 'Teks Arab ayat atau hadis terkait (atau kosong jika nonaktif)' },
            dalilTerjemahan: { type: Type.STRING, description: 'Terjemahan Indonesia dari dalil (atau kosong jika nonaktif)' },
            dalilSumber: { type: Type.STRING, description: 'Sumber rujukan ayat atau hadis (atau kosong jika nonaktif)' },
            hikmahJudul: { type: Type.STRING, description: 'Judul rubrik pojok hikmah (atau kosong jika nonaktif)' },
            hikmahIsi: { type: Type.STRING, description: 'Isi ringkas poin hikmah penutup (atau kosong jika nonaktif)' },
          },
          required: [
            'judul',
            'subjudul',
            'isiArtikel',
            'dalilArab',
            'dalilTerjemahan',
            'dalilSumber',
            'hikmahJudul',
            'hikmahIsi',
          ],
        },
      },
    });

    const raw = cleanJsonResponse(response.text ?? '');
    if (!raw) {
      return {
        status: 502,
        error: 'Respons dari asisten penulisan kosong. Silakan coba lagi.',
      };
    }

    const parsed = JSON.parse(raw) as GeneratedDraftPayload;
    return { status: 200, data: parsed };
  } catch (err) {
    console.error('Error generating bulletin:', err);
    return formatGeminiError(err, 'Gagal membuat draf otomatis');
  }
}

export async function compactBulletinDraft(input: {
  judul?: unknown;
  subjudul?: unknown;
  isiArtikel?: unknown;
  hikmahIsi?: unknown;
  ukuranKertas?: unknown;
}): Promise<AiServiceResult<CompactDraftPayload>> {
  const ai = getGeminiClient();
  if (!ai) {
    return {
      status: 503,
      error:
        'GEMINI_API_KEY belum diatur di server. Tambahkan GEMINI_API_KEY pada Environment Variables (di Vercel atau Settings > Secrets) agar Asisten Dakwah dapat bekerja.',
    };
  }

  const { judul, subjudul, isiArtikel, hikmahIsi, ukuranKertas } = input;
  if (!isiArtikel || typeof isiArtikel !== 'string' || !isiArtikel.trim()) {
    return {
      status: 400,
      error: 'Isi artikel masih kosong sehingga belum bisa dirapikan.',
    };
  }

  const paperDescMap: Record<string, string> = {
    a5: 'A5 Booklet (ringkas 2–8 halaman)',
    f4: 'F4 / Folio (215 × 330 mm)',
    letter: 'Letter (216 × 279 mm)',
    a4: 'A4 (210 × 297 mm)',
  };
  const paperDesc = paperDescMap[String(ukuranKertas)] ?? 'A4 (210 × 297 mm)';

  try {
    const response = await generateWithActiveModel(ai, {
      contents: `Rapikan dan padatkan naskah buletin dakwah berikut agar muat sempurna dalam format cetak ${paperDesc} tanpa kehilangan pesan inti, dalil, maupun kehangatan bahasanya.

Judul: ${typeof judul === 'string' ? judul : ''}
Subjudul saat ini: ${typeof subjudul === 'string' ? subjudul : ''}
Isi Artikel saat ini:
${isiArtikel}

Pojok Hikmah saat ini:
${typeof hikmahIsi === 'string' ? hikmahIsi : ''}

Target hasil:
- "subjudul": ringkas dan padat (maksimal 20 kata).
- "isiArtikel": rapikan alur dan padatkan menjadi sekitar 270-330 kata dalam 3-4 paragraf yang bersih, tetap mempertahankan subjudul "## ..." bila relevan, dipisahkan dengan \\n\\n.
- "hikmahIsi": padatkan menjadi maksimal 45 kata yang tetap menyentuh dan aplikatif.`,
      config: {
        systemInstruction:
          "Anda adalah editor tata letak media cetak dakwah Islam. Tugas Anda memadatkan naskah agar pas pada ukuran halaman cetak tanpa merusak makna syar'i atau keindahan bahasa Indonesia.",
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            subjudul: { type: Type.STRING, description: 'Subjudul yang telah dirapikan' },
            isiArtikel: {
              type: Type.STRING,
              description: 'Isi artikel yang telah dirapikan dan dipadatkan',
            },
            hikmahIsi: { type: Type.STRING, description: 'Poin hikmah penutup yang ringkas' },
          },
          required: ['subjudul', 'isiArtikel', 'hikmahIsi'],
        },
      },
    });

    const raw = cleanJsonResponse(response.text ?? '');
    if (!raw) {
      return {
        status: 502,
        error: 'Respons pemadatan teks kosong. Silakan coba lagi.',
      };
    }

    const parsed = JSON.parse(raw) as CompactDraftPayload;
    return { status: 200, data: parsed };
  } catch (err) {
    console.error('Error compacting bulletin:', err);
    return formatGeminiError(err, 'Gagal memadatkan teks');
  }
}
