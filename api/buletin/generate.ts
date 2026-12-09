import { GoogleGenAI, Type } from '@google/genai';

interface ReqLike {
  method?: string;
  body?: unknown;
  [Symbol.asyncIterator]?: () => AsyncIterator<Buffer | string>;
}

interface ResLike {
  statusCode: number;
  setHeader: (name: string, value: string) => void;
  end: (chunk?: string) => void;
  status?: (code: number) => { json: (data: unknown) => void };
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

function sendJson(res: ResLike, statusCode: number, payload: unknown) {
  if (typeof res.status === 'function') {
    res.status(statusCode).json(payload);
    return;
  }
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(payload));
}

async function parseRequestBody(req: ReqLike): Promise<Record<string, unknown>> {
  if (req.body && typeof req.body === 'object') {
    return req.body as Record<string, unknown>;
  }
  if (typeof req.body === 'string' && req.body.trim()) {
    return JSON.parse(req.body) as Record<string, unknown>;
  }
  if (typeof req[Symbol.asyncIterator] === 'function') {
    const chunks: Buffer[] = [];
    for await (const chunk of req as AsyncIterable<Buffer | string>) {
      chunks.push(typeof chunk === 'string' ? Buffer.from(chunk) : chunk);
    }
    const raw = Buffer.concat(chunks).toString('utf8').trim();
    if (raw) {
      return JSON.parse(raw) as Record<string, unknown>;
    }
  }
  return {};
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

export default async function handler(req: ReqLike, res: ResLike) {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');

  try {
    if (req.method === 'OPTIONS') {
      sendJson(res, 200, { ok: true });
      return;
    }

    if (req.method !== 'POST') {
      sendJson(res, 405, { error: 'Metode tidak diizinkan. Gunakan POST.' });
      return;
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
      sendJson(res, 503, {
        error:
          'GEMINI_API_KEY belum diatur di Environment Variables Vercel. Tambahkan GEMINI_API_KEY di Project Settings > Environment Variables lalu Redeploy.',
      });
      return;
    }

    const body = await parseRequestBody(req);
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
    } = body;

    if (!topik || typeof topik !== 'string' || !topik.trim()) {
      sendJson(res, 400, { error: 'Topik atau tema kajian wajib diisi.' });
      return;
    }

    const reader =
      typeof targetPembaca === 'string' && targetPembaca ? targetPembaca : 'Jamaah Umum';
    const tone =
      typeof nadaBahasa === 'string' && nadaBahasa ? nadaBahasa : 'Sejuk & Menyentuh';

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
      typeof jumlahSubjudul === 'number' &&
      Number.isFinite(jumlahSubjudul) &&
      jumlahSubjudul >= 1
        ? Math.min(12, Math.round(jumlahSubjudul))
        : pagesNum > 1
        ? Math.min(10, Math.max(2, pagesNum))
        : 2;
    const paragrafCount =
      typeof jumlahParagraf === 'number' &&
      Number.isFinite(jumlahParagraf) &&
      jumlahParagraf >= 2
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

    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });

    const requestPayload = {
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
    };

    let response;
    let lastError: unknown;
    for (const model of ACTIVE_FLASH_MODELS) {
      let modelDone = false;
      for (let attempt = 0; attempt <= RETRY_DELAYS_MS.length; attempt++) {
        try {
          response = await ai.models.generateContent({
            model,
            ...requestPayload,
          });
          modelDone = true;
          break;
        } catch (err) {
          lastError = err;
          if (attempt < RETRY_DELAYS_MS.length && isTransientUnavailableError(err)) {
            const delayMs = RETRY_DELAYS_MS[attempt];
            console.warn(
              `Vercel /api/buletin/generate (${model}) 503/UNAVAILABLE. Retry ke-${attempt + 1} dalam ${delayMs}ms...`
            );
            await sleep(delayMs);
            continue;
          }
          if (!isModelNotFoundError(err)) {
            throw err;
          }
          break;
        }
      }
      if (modelDone) break;
    }

    if (!response) {
      throw lastError ?? new Error('Tidak ada model Gemini yang tersedia.');
    }

    const raw = cleanJsonResponse(response.text ?? '');
    if (!raw) {
      sendJson(res, 502, {
        error: 'Respons dari asisten penulisan kosong. Silakan coba lagi.',
      });
      return;
    }

    const parsed = JSON.parse(raw);
    sendJson(res, 200, parsed);
  } catch (err) {
    console.error('Vercel /api/buletin/generate error:', err);
    if (isTransientUnavailableError(err)) {
      sendJson(res, 503, {
        error:
          'Layanan AI sedang mengalami trafik tinggi (503 UNAVAILABLE) setelah 3 kali percobaan ulang otomatis. Silakan coba kembali beberapa saat lagi.',
      });
      return;
    }
    const message =
      err instanceof Error ? err.message : 'Terjadi kesalahan server saat membuat draf.';
    sendJson(res, 500, { error: message });
  }
}
