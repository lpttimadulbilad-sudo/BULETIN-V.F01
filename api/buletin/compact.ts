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
    const { judul, subjudul, isiArtikel, hikmahIsi, ukuranKertas } = body;

    if (!isiArtikel || typeof isiArtikel !== 'string' || !isiArtikel.trim()) {
      sendJson(res, 400, {
        error: 'Isi artikel masih kosong sehingga belum bisa dirapikan.',
      });
      return;
    }

    const paperDescMap: Record<string, string> = {
      a5: 'A5 Booklet (ringkas 2–8 halaman)',
      f4: 'F4 / Folio (215 × 330 mm)',
      letter: 'Letter (216 × 279 mm)',
      a4: 'A4 (210 × 297 mm)',
    };
    const paperDesc = paperDescMap[String(ukuranKertas)] ?? 'A4 (210 × 297 mm)';

    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });

    const requestPayload = {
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
              `Vercel /api/buletin/compact (${model}) 503/UNAVAILABLE. Retry ke-${attempt + 1} dalam ${delayMs}ms...`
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
        error: 'Respons pemadatan teks kosong. Silakan coba lagi.',
      });
      return;
    }

    const parsed = JSON.parse(raw);
    sendJson(res, 200, parsed);
  } catch (err) {
    console.error('Vercel /api/buletin/compact error:', err);
    if (isTransientUnavailableError(err)) {
      sendJson(res, 503, {
        error:
          'Layanan AI sedang mengalami trafik tinggi (503 UNAVAILABLE) setelah 3 kali percobaan ulang otomatis. Silakan coba kembali beberapa saat lagi.',
      });
      return;
    }
    const message =
      err instanceof Error ? err.message : 'Terjadi kesalahan server saat memadatkan teks.';
    sendJson(res, 500, { error: message });
  }
}
