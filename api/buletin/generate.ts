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
    const { topik, targetPembaca, nadaBahasa } = body;

    if (!topik || typeof topik !== 'string' || !topik.trim()) {
      sendJson(res, 400, { error: 'Topik atau tema kajian wajib diisi.' });
      return;
    }

    const reader =
      typeof targetPembaca === 'string' && targetPembaca ? targetPembaca : 'Jamaah Umum';
    const tone =
      typeof nadaBahasa === 'string' && nadaBahasa ? nadaBahasa : 'Sejuk & Menyentuh';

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
      contents: `Susun satu edisi buletin dakwah Jumat / kajian mingguan berbahasa Indonesia dengan spesifikasi berikut:
- Topik / Tema Kajian: ${topik.trim()}
- Target Pembaca: ${reader}
- Nada Bahasa: ${tone}

Ketentuan penulisan:
1. "judul": Judul artikel utama yang menarik, hangat, dan menggugah (maksimal 9 kata).
2. "subjudul": Pengantar singkat atau dek artikel (1-2 kalimat ringkas, maksimal 25 kata).
3. "isiArtikel": Artikel utama sepanjang sekitar 350-430 kata, dibagi menjadi 3-4 paragraf yang mengalir rapi dan nyaman dibaca di kertas cetak. Sertakan 1 atau 2 sub-judul singkat di tengah artikel menggunakan awalan "## " pada baris tersendiri (contoh: "## Menjaga Lisan di Ruang Digital"). Pisahkan setiap paragraf dan sub-judul dengan dua baris baru (\\n\\n).
4. "dalilArab": Satu kutipan ayat Al-Qur'an atau hadis sahih yang relevan dengan topik dalam teks Arab asli berharakat. Pastikan memilih ayat atau hadis yang masyhur dan akurat.
5. "dalilTerjemahan": Terjemahan bahasa Indonesia yang akurat untuk dalil tersebut.
6. "dalilSumber": Sumber rujukan yang jelas (contoh: "QS. Al-Hujurat: 12" atau "HR. Bukhari no. 6018 & Muslim no. 47").
7. "hikmahJudul": Judul singkat rubrik penutup (contoh: "Pojok Hikmah" atau "Renungan Sejenak").
8. "hikmahIsi": 2-3 poin praktis atau kalimat hikmah penutup yang ringkas (40-65 kata) agar jamaah bisa langsung mengamalkan pesan kajian.`,
      config: {
        systemInstruction:
          "Anda adalah redaktur ahli buletin dakwah Islam di Indonesia yang berpengalaman menyusun buletin Jumat masjid (A4, F4, Letter, maupun A5 booklet). Gunakan bahasa Indonesia yang santun, baku namun mengalir, mencerahkan, tidak provokatif, dan selalu menjaga keakuratan rujukan Al-Qur'an serta hadis.",
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            judul: { type: Type.STRING, description: 'Judul utama artikel buletin' },
            subjudul: { type: Type.STRING, description: 'Subjudul atau pengantar singkat artikel' },
            isiArtikel: {
              type: Type.STRING,
              description:
                'Isi artikel utama 350-430 kata dalam 3-4 paragraf dan opsional subjudul diawali ##',
            },
            dalilArab: { type: Type.STRING, description: 'Teks Arab ayat atau hadis terkait' },
            dalilTerjemahan: { type: Type.STRING, description: 'Terjemahan Indonesia dari dalil' },
            dalilSumber: { type: Type.STRING, description: 'Sumber rujukan ayat atau hadis' },
            hikmahJudul: { type: Type.STRING, description: 'Judul rubrik pojok hikmah' },
            hikmahIsi: { type: Type.STRING, description: 'Isi ringkas poin hikmah penutup' },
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
      sendJson(res, 502, {
        error: 'Respons dari asisten penulisan kosong. Silakan coba lagi.',
      });
      return;
    }

    const parsed = JSON.parse(raw);
    sendJson(res, 200, parsed);
  } catch (err) {
    console.error('Vercel /api/buletin/generate error:', err);
    const message =
      err instanceof Error ? err.message : 'Terjadi kesalahan server saat membuat draf.';
    sendJson(res, 500, { error: message });
  }
}
