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

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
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
      sendJson(res, 502, {
        error: 'Respons pemadatan teks kosong. Silakan coba lagi.',
      });
      return;
    }

    const parsed = JSON.parse(raw);
    sendJson(res, 200, parsed);
  } catch (err) {
    console.error('Vercel /api/buletin/compact error:', err);
    const message =
      err instanceof Error ? err.message : 'Terjadi kesalahan server saat memadatkan teks.';
    sendJson(res, 500, { error: message });
  }
}
