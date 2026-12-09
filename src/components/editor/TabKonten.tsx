import { BulletinData } from '../../types/bulletin';

interface TabKontenProps {
  data: BulletinData;
  onChange: <K extends keyof BulletinData>(field: K, value: BulletinData[K]) => void;
}

const INPUT_CLASS =
  'w-full rounded-lg border border-stone-200 bg-white px-3.5 py-2.5 text-sm text-stone-900 placeholder:text-stone-400 transition-colors focus:border-[#0F5132] focus:outline-none focus:ring-2 focus:ring-[#0F5132]/15';

const LABEL_CLASS = 'block text-xs font-semibold text-stone-700 mb-1.5';

export function TabKonten({ data, onChange }: TabKontenProps) {
  const wordCount = data.isiArtikel.trim()
    ? data.isiArtikel.trim().split(/\s+/).length
    : 0;

  return (
    <div className="space-y-6">
      <section className="space-y-4">
        <div className="border-b border-stone-200 pb-2">
          <h2 className="text-sm font-semibold text-stone-900">Artikel Utama Buletin</h2>
        </div>

        <div>
          <label htmlFor="judulArtikel" className={LABEL_CLASS}>
            Judul Utama Artikel
          </label>
          <input
            id="judulArtikel"
            type="text"
            value={data.judulArtikel}
            onChange={(e) => onChange('judulArtikel', e.target.value)}
            placeholder="Masukkan judul kajian yang menarik..."
            className={INPUT_CLASS}
          />
        </div>

        <div>
          <label htmlFor="subjudulArtikel" className={LABEL_CLASS}>
            Subjudul / Pengantar Singkat
          </label>
          <textarea
            id="subjudulArtikel"
            rows={2}
            value={data.subjudulArtikel}
            onChange={(e) => onChange('subjudulArtikel', e.target.value)}
            placeholder="Ringkasan singkat pembuka artikel (1–2 kalimat)..."
            className={INPUT_CLASS}
          />
        </div>

        <div>
          <label htmlFor="penulis" className={LABEL_CLASS}>
            Nama Penulis / Tim Redaksi
          </label>
          <input
            id="penulis"
            type="text"
            value={data.penulis}
            onChange={(e) => onChange('penulis', e.target.value)}
            placeholder="Contoh: Ust. Muhammad Ridwan / Tim Redaksi"
            className={INPUT_CLASS}
          />
        </div>

        <div>
          <div className="mb-1.5 flex items-center justify-between gap-2">
            <label htmlFor="isiArtikel" className="text-xs font-semibold text-stone-700">
              Isi Artikel Utama
            </label>
            <span className="text-[11px] text-stone-500 tabular-nums">{wordCount} kata</span>
          </div>
          <textarea
            id="isiArtikel"
            rows={11}
            value={data.isiArtikel}
            onChange={(e) => onChange('isiArtikel', e.target.value)}
            placeholder="Tulis isi artikel dakwah di sini. Gunakan baris kosong untuk memisahkan paragraf."
            className={`${INPUT_CLASS} leading-relaxed`}
          />
          <p className="mt-1.5 text-[11px] text-stone-500">
            Tips tata letak: Pisahkan setiap paragraf dengan satu baris kosong. Awali baris dengan{' '}
            <code className="rounded bg-stone-100 px-1 py-0.5 font-mono text-stone-700">## </code>{' '}
            untuk membuat sub-judul bagian.
          </p>
        </div>
      </section>

      <section className="space-y-4">
        <div className="flex items-center justify-between border-b border-stone-200 pb-2">
          <div>
            <h2 className="text-sm font-semibold text-stone-900">
              Boks Dalil Utama (Al-Qur&apos;an / Hadis)
            </h2>
            <p className="mt-0.5 text-xs text-stone-500">
              Ditampilkan dalam kotak sorotan khusus pada lembaran buletin.
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={data.tampilkanDalil}
            onClick={() => onChange('tampilkanDalil', !data.tampilkanDalil)}
            className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border-2 border-transparent transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F5132] ${
              data.tampilkanDalil ? 'bg-[#0F5132]' : 'bg-stone-300'
            }`}
          >
            <span className="sr-only">Aktifkan Boks Dalil Utama</span>
            <span
              className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-sm transition-transform ${
                data.tampilkanDalil ? 'translate-x-5' : 'translate-x-0'
              }`}
            />
          </button>
        </div>

        {data.tampilkanDalil && (
          <div className="space-y-4">
            <div>
              <label htmlFor="dalilArab" className={LABEL_CLASS}>
                Teks Arab (Rata Kanan / RTL)
              </label>
              <textarea
                id="dalilArab"
                rows={3}
                dir="rtl"
                value={data.dalilArab}
                onChange={(e) => onChange('dalilArab', e.target.value)}
                placeholder="اكتب نص الآية أو الحديث هنا..."
                className={`${INPUT_CLASS} font-arabic text-right text-xl leading-[2.1]`}
              />
            </div>

            <div>
              <label htmlFor="dalilTerjemahan" className={LABEL_CLASS}>
                Terjemahan Bahasa Indonesia
              </label>
              <textarea
                id="dalilTerjemahan"
                rows={3}
                value={data.dalilTerjemahan}
                onChange={(e) => onChange('dalilTerjemahan', e.target.value)}
                placeholder="Masukkan arti ayat atau hadis dalam bahasa Indonesia..."
                className={INPUT_CLASS}
              />
            </div>

            <div>
              <label htmlFor="dalilSumber" className={LABEL_CLASS}>
                Sumber Rujukan
              </label>
              <input
                id="dalilSumber"
                type="text"
                value={data.dalilSumber}
                onChange={(e) => onChange('dalilSumber', e.target.value)}
                placeholder="Contoh: QS. Al-Baqarah: 183 atau HR. Bukhari no. 1442"
                className={INPUT_CLASS}
              />
            </div>
          </div>
        )}
      </section>

      <section className="space-y-4">
        <div className="flex items-center justify-between border-b border-stone-200 pb-2">
          <div>
            <h2 className="text-sm font-semibold text-stone-900">
              Rubrik Pojok Hikmah / Tanya Jawab Singkat
            </h2>
            <p className="text-xs text-stone-500 mt-0.5">
              Rubrik tambahan opsional di bagian akhir buletin.
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={data.tampilkanHikmah}
            onClick={() => onChange('tampilkanHikmah', !data.tampilkanHikmah)}
            className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border-2 border-transparent transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F5132] ${
              data.tampilkanHikmah ? 'bg-[#0F5132]' : 'bg-stone-300'
            }`}
          >
            <span className="sr-only">Aktifkan Pojok Hikmah</span>
            <span
              className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-sm transition-transform ${
                data.tampilkanHikmah ? 'translate-x-5' : 'translate-x-0'
              }`}
            />
          </button>
        </div>

        {data.tampilkanHikmah && (
          <div className="space-y-3.5">
            <div>
              <label htmlFor="judulHikmah" className={LABEL_CLASS}>
                Judul Rubrik
              </label>
              <input
                id="judulHikmah"
                type="text"
                value={data.judulHikmah}
                onChange={(e) => onChange('judulHikmah', e.target.value)}
                placeholder="Contoh: Pojok Hikmah / Tanya Jawab Singkat"
                className={INPUT_CLASS}
              />
            </div>

            <div>
              <label htmlFor="isiHikmah" className={LABEL_CLASS}>
                Isi Rubrik / Poin Hikmah
              </label>
              <textarea
                id="isiHikmah"
                rows={4}
                value={data.isiHikmah}
                onChange={(e) => onChange('isiHikmah', e.target.value)}
                placeholder="Tuliskan nasihat ringkas, tanya jawab singkat, atau amalan pekan ini..."
                className={INPUT_CLASS}
              />
            </div>
          </div>
        )}
      </section>

      <section className="space-y-4">
        <div className="border-b border-stone-200 pb-2">
          <h2 className="text-sm font-semibold text-stone-900">Kaki Halaman (Jadwal & Infaq)</h2>
        </div>

        <div>
          <label htmlFor="infoKegiatan" className={LABEL_CLASS}>
            Info Kegiatan & Jadwal Kajian
          </label>
          <textarea
            id="infoKegiatan"
            rows={2}
            value={data.infoKegiatan}
            onChange={(e) => onChange('infoKegiatan', e.target.value)}
            placeholder="Contoh: Kajian Rutin Ahad Subuh pkl 05.30 WIB bersama Ust. ..."
            className={INPUT_CLASS}
          />
        </div>

        <div>
          <label htmlFor="rekeningDonasi" className={LABEL_CLASS}>
            Rekening Donasi / Infaq Masjid
          </label>
          <textarea
            id="rekeningDonasi"
            rows={2}
            value={data.rekeningDonasi}
            onChange={(e) => onChange('rekeningDonasi', e.target.value)}
            placeholder="Contoh: Bank Syariah Indonesia (BSI) 7123-456-789 a.n. DKM Masjid..."
            className={INPUT_CLASS}
          />
        </div>
      </section>
    </div>
  );
}
