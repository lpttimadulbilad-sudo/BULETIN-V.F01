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

function formatGeminiError(err: unknown, fallbackPrefix: string): { status: number; error: string } {
  const message = err instanceof Error ? err.message : 'Terjadi kesalahan saat menghubungi Gemini API.';
  const lower = message.toLowerCase();

  if (lower.includes('api_key_invalid') || lower.includes('api key not valid') || lower.includes('403') || lower.includes('permission_denied')) {
    return {
      status: 403,
      error: 'Kunci GEMINI_API_KEY tidak valid atau belum memiliki izin. Periksa pengaturan Environment Variable GEMINI_API_KEY.',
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
}): Promise<AiServiceResult<GeneratedDraftPayload>> {
  const ai = getGeminiClient();
  if (!ai) {
    return {
      status: 503,
      error:
        'GEMINI_API_KEY belum diatur di server. Tambahkan GEMINI_API_KEY pada Environment Variables (di Vercel atau Settings > Secrets) agar Asisten Dakwah dapat bekerja.',
    };
  }

  const { topik, targetPembaca, nadaBahasa } = input;
  if (!topik || typeof topik !== 'string' || !topik.trim()) {
    return { status: 400, error: 'Topik atau tema kajian wajib diisi.' };
  }

  const reader = typeof targetPembaca === 'string' && targetPembaca ? targetPembaca : 'Jamaah Umum';
  const tone = typeof nadaBahasa === 'string' && nadaBahasa ? nadaBahasa : 'Sejuk & Menyentuh';

  try {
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
              description: 'Isi artikel utama 350-430 kata dalam 3-4 paragraf dan opsional subjudul diawali ##',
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
