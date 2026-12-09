import { useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Eye,
  EyeOff,
  ImagePlus,
  Layers,
  Trash2,
  Upload,
} from 'lucide-react';
import { BUILTIN_ILLUSTRATIONS, PAPER_BG_PRESETS } from '../../data/presets';
import {
  BackgroundMotif,
  BulletinData,
  BulletinImageItem,
  ImagePlacement,
  ImageSizeOption,
} from '../../types/bulletin';

interface TabMediaProps {
  data: BulletinData;
  onChange: <K extends keyof BulletinData>(field: K, value: BulletinData[K]) => void;
}

const INPUT_CLASS =
  'w-full rounded-lg border border-stone-200 bg-white px-3.5 py-2.5 text-sm text-stone-900 placeholder:text-stone-400 transition-colors focus:border-[#064E3B] focus:outline-none focus:ring-2 focus:ring-[#064E3B]/15';

const PLACEMENT_OPTIONS: { id: ImagePlacement; label: string }[] = [
  { id: 'below-title', label: 'Di Bawah Judul' },
  { id: 'mid-article', label: 'Di Tengah Artikel' },
  { id: 'end-article', label: 'Di Akhir Artikel' },
  { id: 'masthead-logo', label: 'Logo di Kop Buletin' },
];

const SIZE_OPTIONS: { id: ImageSizeOption; label: string }[] = [
  { id: 'full', label: 'Penuh' },
  { id: 'medium', label: 'Sedang' },
  { id: 'small', label: 'Kecil' },
];

function readImageFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Gagal membaca berkas gambar.'));
      }
    };
    reader.onerror = () => reject(new Error('Gagal membaca berkas gambar.'));
    reader.readAsDataURL(file);
  });
}

export function TabMedia({ data, onChange }: TabMediaProps) {
  const [newImageUrl, setNewImageUrl] = useState('');
  const [newImageCaption, setNewImageCaption] = useState('');
  const [newImagePlacement, setNewImagePlacement] = useState<ImagePlacement>('below-title');
  const [formError, setFormError] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const bgFileInputRef = useRef<HTMLInputElement | null>(null);
  const replaceFileInputRef = useRef<HTMLInputElement | null>(null);
  const [replacingId, setReplacingId] = useState<string | null>(null);

  const { background, gambarList } = data;

  const updateBackground = (patch: Partial<typeof background>) => {
    onChange('background', { ...background, ...patch });
  };

  const handleUploadNewImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setFormError('Pilih berkas gambar yang valid (JPG, PNG, WebP, atau SVG).');
      return;
    }
    try {
      const dataUrl = await readImageFileAsDataUrl(file);
      setNewImageUrl(dataUrl);
      setFormError(null);
    } catch {
      setFormError('Gagal memuat berkas gambar dari perangkat.');
    }
  };

  const handleUploadBgImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) return;
    try {
      const dataUrl = await readImageFileAsDataUrl(file);
      updateBackground({ motif: 'custom-image', customImageUrl: dataUrl });
    } catch {
      // Abaikan kegagalan baca berkas
    }
  };

  const handleReplaceImageFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !replacingId) return;
    try {
      const dataUrl = await readImageFileAsDataUrl(file);
      onChange(
        'gambarList',
        gambarList.map((img) => (img.id === replacingId ? { ...img, url: dataUrl } : img))
      );
    } finally {
      setReplacingId(null);
    }
  };

  const handlePickBuiltin = (item: (typeof BUILTIN_ILLUSTRATIONS)[number]) => {
    setNewImageUrl(item.url);
    if (!newImageCaption.trim()) {
      setNewImageCaption(item.defaultCaption);
    }
    setFormError(null);
  };

  const handleAddImage = () => {
    const trimmedUrl = newImageUrl.trim();
    if (!trimmedUrl) {
      setFormError('Masukkan URL gambar, unggah berkas, atau pilih ilustrasi bawaan terlebih dahulu.');
      return;
    }

    const newItem: BulletinImageItem = {
      id: `img-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      url: trimmedUrl,
      caption: newImageCaption.trim(),
      placement: newImagePlacement,
      size: newImagePlacement === 'masthead-logo' ? 'small' : 'full',
      visible: true,
    };

    onChange('gambarList', [...gambarList, newItem]);
    setNewImageUrl('');
    setNewImageCaption('');
    setFormError(null);
  };

  const updateImageItem = (id: string, patch: Partial<BulletinImageItem>) => {
    onChange(
      'gambarList',
      gambarList.map((img) => (img.id === id ? { ...img, ...patch } : img))
    );
  };

  const removeImageItem = (id: string) => {
    onChange(
      'gambarList',
      gambarList.filter((img) => img.id !== id)
    );
  };

  const moveImageItem = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= gambarList.length) return;
    const next = [...gambarList];
    const [moved] = next.splice(index, 1);
    next.splice(target, 0, moved);
    onChange('gambarList', next);
  };

  return (
    <div className="space-y-7">
      {/* Bagian 1: Latar Belakang Buletin (Background) */}
      <section className="space-y-4">
        <div className="flex items-start justify-between gap-3 border-b border-stone-200 pb-2.5">
          <div>
            <h2 className="text-sm font-semibold text-stone-900">
              Latar Belakang Buletin (Background)
            </h2>
            <p className="mt-0.5 text-xs text-stone-500">
              Atur warna kertas atau gambar/motif latar belakang pada halaman cetak.
            </p>
          </div>
          <label className="flex cursor-pointer items-center gap-2 shrink-0">
            <span className="text-xs font-semibold text-stone-700">Aktifkan Background</span>
            <button
              type="button"
              role="switch"
              aria-checked={background.enabled}
              onClick={() => updateBackground({ enabled: !background.enabled })}
              className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border-2 border-transparent transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#064E3B] ${
                background.enabled ? 'bg-[#064E3B]' : 'bg-stone-300'
              }`}
            >
              <span className="sr-only">Aktifkan Background</span>
              <span
                className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-sm transition-transform ${
                  background.enabled ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </label>
        </div>

        {background.enabled ? (
          <div className="space-y-4">
            {/* Warna Dasar Kertas */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-stone-700">Warna Kertas</span>
                <span className="font-mono text-[11px] text-stone-500 tabular-nums">
                  {background.paperColor.toUpperCase()}
                </span>
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {PAPER_BG_PRESETS.map((preset) => {
                  const active =
                    background.paperColor.toLowerCase() === preset.hex.toLowerCase();
                  return (
                    <button
                      key={preset.hex}
                      type="button"
                      onClick={() => updateBackground({ paperColor: preset.hex })}
                      className={`flex items-center gap-2 rounded-md border px-2.5 py-2 text-left text-[11px] font-medium transition-colors ${
                        active
                          ? 'border-[#064E3B] bg-[#F2F8F4] text-stone-900'
                          : 'border-stone-200 bg-white text-stone-700 hover:bg-stone-50'
                      }`}
                    >
                      <span
                        className="h-4 w-4 shrink-0 rounded-sm border border-stone-300"
                        style={{ backgroundColor: preset.hex }}
                        aria-hidden="true"
                      />
                      <span className="truncate">{preset.label}</span>
                    </button>
                  );
                })}
              </div>
              <label className="flex items-center gap-2 pt-0.5 text-[11px] font-medium text-stone-600">
                <span>Warna Kertas Bebas:</span>
                <input
                  type="color"
                  value={background.paperColor}
                  onChange={(e) =>
                    updateBackground({ paperColor: e.target.value.toUpperCase() })
                  }
                  className="h-7 w-9 cursor-pointer rounded border border-stone-300 bg-white p-0.5"
                />
              </label>
            </div>

            {/* Motif / Gambar Latar */}
            <div className="space-y-2">
              <span className="block text-xs font-semibold text-stone-700">
                Motif atau Gambar Latar Belakang
              </span>
              <div className="grid grid-cols-2 gap-2">
                {(
                  [
                    { id: 'none' as BackgroundMotif, title: 'Polos (Warna Saja)', desc: 'Tanpa motif' },
                    {
                      id: 'geometric' as BackgroundMotif,
                      title: 'Geometris Islami',
                      desc: 'Pola bintang segi delapan halus',
                    },
                    {
                      id: 'ornament-border' as BackgroundMotif,
                      title: 'Bingkai Sudut Klasik',
                      desc: 'Garis tepi ornamen cetak',
                    },
                    {
                      id: 'paper-grain' as BackgroundMotif,
                      title: 'Tekstur Serat Kertas',
                      desc: 'Nuansa kertas klasik',
                    },
                    {
                      id: 'custom-image' as BackgroundMotif,
                      title: 'Gambar Latar Kustom',
                      desc: 'URL / unggah gambar sendiri',
                    },
                  ] as const
                ).map((m) => {
                  const active = background.motif === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => updateBackground({ motif: m.id })}
                      className={`rounded-lg border p-2.5 text-left transition-colors ${
                        active
                          ? 'border-[#064E3B] bg-[#F2F8F4]'
                          : 'border-stone-200 bg-white hover:bg-stone-50'
                      }`}
                    >
                      <div className="text-xs font-semibold text-stone-900">{m.title}</div>
                      <div className="mt-0.5 text-[10px] text-stone-500">{m.desc}</div>
                    </button>
                  );
                })}
              </div>

              {background.motif === 'custom-image' && (
                <div className="mt-2 space-y-2 rounded-lg border border-stone-200 bg-stone-50 p-3">
                  <label className="block text-[11px] font-semibold text-stone-700">
                    URL atau Berkas Gambar Latar
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={background.customImageUrl}
                      onChange={(e) => updateBackground({ customImageUrl: e.target.value })}
                      placeholder="https://contoh.com/motif.jpg"
                      className={INPUT_CLASS}
                    />
                    <button
                      type="button"
                      onClick={() => bgFileInputRef.current?.click()}
                      className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-stone-300 bg-white px-3 text-xs font-semibold text-stone-800 hover:bg-stone-100 whitespace-nowrap"
                    >
                      <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Unggah</span>
                    </button>
                    <input
                      ref={bgFileInputRef}
                      type="file"
                      accept="image/*"
                      onChange={handleUploadBgImage}
                      className="hidden"
                    />
                  </div>
                </div>
              )}

              {background.motif !== 'none' && (
                <div className="pt-1">
                  <div className="mb-1 flex items-center justify-between">
                    <span className="text-[11px] font-semibold text-stone-600">
                      Transparansi Motif / Gambar Latar
                    </span>
                    <span className="text-[11px] font-semibold text-[#064E3B] tabular-nums">
                      {background.opacity}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={4}
                    max={45}
                    step={1}
                    value={background.opacity}
                    onChange={(e) => updateBackground({ opacity: Number(e.target.value) })}
                    className="h-1.5 w-full cursor-pointer accent-[#064E3B]"
                  />
                  <p className="mt-1 text-[10px] text-stone-500">
                    Disarankan 8%–18% agar teks artikel tetap jelas dan kontras saat dicetak.
                  </p>
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="rounded-lg border border-dashed border-stone-200 bg-stone-50/70 px-3.5 py-3 text-xs text-stone-500 flex items-center gap-2">
            <Layers className="h-4 w-4 shrink-0 text-stone-400" aria-hidden="true" />
            <span>
              Background kertas saat ini putih polos standar cetak. Aktifkan sakelar di atas untuk
              mengatur warna kertas atau motif Islami.
            </span>
          </div>
        )}
      </section>

      {/* Bagian 2: Sisipkan Gambar / Ilustrasi */}
      <section className="space-y-4">
        <div className="border-b border-stone-200 pb-2">
          <h2 className="text-sm font-semibold text-stone-900">Sisipkan Gambar / Ilustrasi</h2>
          <p className="mt-0.5 text-xs text-stone-500">
            Tambahkan foto kegiatan, logo lembaga, atau ilustrasi yang dapat diganti dan diedit
            kapan saja.
          </p>
        </div>

        {/* Form Tambah Gambar Baru */}
        <div className="space-y-3.5 rounded-lg border border-stone-200 bg-stone-50/60 p-4">
          <h3 className="text-xs font-bold text-stone-900">Tambah Gambar Baru</h3>

          <div>
            <label htmlFor="newImageUrl" className="block text-xs font-semibold text-stone-700 mb-1.5">
              URL Gambar atau Unggah Berkas
            </label>
            <div className="flex gap-2">
              <input
                id="newImageUrl"
                type="text"
                value={newImageUrl}
                onChange={(e) => {
                  setNewImageUrl(e.target.value);
                  setFormError(null);
                }}
                placeholder="https://contoh.com/foto.jpg"
                className={INPUT_CLASS}
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-stone-300 bg-white px-3.5 text-xs font-semibold text-stone-800 transition-colors hover:bg-stone-100 whitespace-nowrap"
              >
                <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Unggah</span>
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleUploadNewImage}
                className="hidden"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="newImageCaption"
              className="block text-xs font-semibold text-stone-700 mb-1.5"
            >
              Keterangan / Caption Gambar (Opsional)
            </label>
            <input
              id="newImageCaption"
              type="text"
              value={newImageCaption}
              onChange={(e) => setNewImageCaption(e.target.value)}
              placeholder="Contoh: Suasana kajian pekanan masjid"
              className={INPUT_CLASS}
            />
          </div>

          <div>
            <span className="block text-[11px] font-semibold text-stone-600 mb-1.5">
              Pilih Cepat Ilustrasi Bawaan:
            </span>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {BUILTIN_ILLUSTRATIONS.map((item) => {
                const selected = newImageUrl === item.url;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handlePickBuiltin(item)}
                    className={`flex items-center gap-2.5 rounded-lg border p-2 text-left transition-colors ${
                      selected
                        ? 'border-[#064E3B] bg-[#F2F8F4]'
                        : 'border-stone-200 bg-white hover:bg-stone-50'
                    }`}
                  >
                    <img
                      src={item.url}
                      alt={item.label}
                      referrerPolicy="no-referrer"
                      className="h-10 w-14 shrink-0 rounded object-cover border border-stone-200"
                    />
                    <span className="text-xs font-semibold text-stone-800 leading-snug">
                      {item.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <span className="block text-[11px] font-semibold text-stone-600 mb-1.5">
              Posisi Gambar di Halaman
            </span>
            <div className="grid grid-cols-2 gap-1.5">
              {PLACEMENT_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setNewImagePlacement(opt.id)}
                  className={`rounded-md border px-2.5 py-1.5 text-[11px] font-medium transition-colors ${
                    newImagePlacement === opt.id
                      ? 'border-[#064E3B] bg-[#F2F8F4] text-[#064E3B]'
                      : 'border-stone-200 bg-white text-stone-700 hover:bg-stone-50'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {formError && (
            <p className="text-xs font-medium text-red-700">{formError}</p>
          )}

          <button
            type="button"
            onClick={handleAddImage}
            className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-[#064E3B] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#04392B]"
          >
            <ImagePlus className="h-4 w-4" aria-hidden="true" />
            <span>Masukkan ke Buletin</span>
          </button>
        </div>

        {/* Daftar Gambar Aktif */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold text-stone-900 tabular-nums">
              Daftar Gambar Aktif ({gambarList.length})
            </h3>
          </div>

          <input
            ref={replaceFileInputRef}
            type="file"
            accept="image/*"
            onChange={handleReplaceImageFile}
            className="hidden"
          />

          {gambarList.length === 0 ? (
            <div className="rounded-lg border border-dashed border-stone-200 bg-white px-4 py-6 text-center text-xs text-stone-500">
              Belum ada gambar yang disisipkan. Tambahkan gambar melalui form di atas.
            </div>
          ) : (
            <div className="space-y-3">
              {gambarList.map((item, idx) => (
                <div
                  key={item.id}
                  className="space-y-3 rounded-lg border border-stone-200 bg-white p-3.5"
                >
                  <div className="flex items-start gap-3">
                    <img
                      src={item.url}
                      alt={item.caption || 'Gambar buletin'}
                      referrerPolicy="no-referrer"
                      className="h-14 w-20 shrink-0 rounded border border-stone-200 bg-stone-100 object-cover"
                    />
                    <div className="min-w-0 flex-1 space-y-1.5">
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-[11px] font-semibold text-stone-500 tabular-nums">
                          Gambar #{idx + 1}
                        </span>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => moveImageItem(idx, -1)}
                            disabled={idx === 0}
                            title="Geser ke atas"
                            className="rounded p-1 text-stone-500 hover:bg-stone-100 disabled:opacity-30"
                          >
                            <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={() => moveImageItem(idx, 1)}
                            disabled={idx === gambarList.length - 1}
                            title="Geser ke bawah"
                            className="rounded p-1 text-stone-500 hover:bg-stone-100 disabled:opacity-30"
                          >
                            <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={() => updateImageItem(item.id, { visible: !item.visible })}
                            title={item.visible ? 'Sembunyikan sementara' : 'Tampilkan kembali'}
                            className="rounded p-1 text-stone-500 hover:bg-stone-100"
                          >
                            {item.visible ? (
                              <Eye className="h-3.5 w-3.5 text-[#064E3B]" aria-hidden="true" />
                            ) : (
                              <EyeOff className="h-3.5 w-3.5 text-stone-400" aria-hidden="true" />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => removeImageItem(item.id)}
                            title="Hapus gambar"
                            className="rounded p-1 text-red-600 hover:bg-red-50"
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      </div>

                      <div className="flex gap-1.5">
                        <input
                          type="text"
                          value={item.url.startsWith('data:') ? '(Berkas gambar lokal)' : item.url}
                          readOnly={item.url.startsWith('data:')}
                          onChange={(e) => updateImageItem(item.id, { url: e.target.value })}
                          placeholder="URL gambar..."
                          className="w-full rounded-md border border-stone-200 bg-stone-50 px-2.5 py-1.5 text-xs text-stone-700 focus:border-[#064E3B] focus:bg-white focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            setReplacingId(item.id);
                            replaceFileInputRef.current?.click();
                          }}
                          className="shrink-0 rounded-md border border-stone-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-stone-700 hover:bg-stone-50 whitespace-nowrap"
                        >
                          Ganti Berkas
                        </button>
                      </div>
                    </div>
                  </div>

                  <div>
                    <input
                      type="text"
                      value={item.caption}
                      onChange={(e) => updateImageItem(item.id, { caption: e.target.value })}
                      placeholder="Keterangan / caption gambar (opsional)..."
                      className="w-full rounded-md border border-stone-200 bg-white px-2.5 py-1.5 text-xs text-stone-800 placeholder:text-stone-400 focus:border-[#064E3B] focus:outline-none"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[10px] font-semibold text-stone-500 mb-1">
                        Posisi
                      </label>
                      <select
                        value={item.placement}
                        onChange={(e) =>
                          updateImageItem(item.id, {
                            placement: e.target.value as ImagePlacement,
                          })
                        }
                        className="w-full rounded-md border border-stone-200 bg-white px-2 py-1.5 text-xs text-stone-800 focus:border-[#064E3B] focus:outline-none"
                      >
                        {PLACEMENT_OPTIONS.map((opt) => (
                          <option key={opt.id} value={opt.id}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-[10px] font-semibold text-stone-500 mb-1">
                        Ukuran Tampilan
                      </label>
                      <select
                        value={item.size}
                        onChange={(e) =>
                          updateImageItem(item.id, { size: e.target.value as ImageSizeOption })
                        }
                        className="w-full rounded-md border border-stone-200 bg-white px-2 py-1.5 text-xs text-stone-800 focus:border-[#064E3B] focus:outline-none"
                      >
                        {SIZE_OPTIONS.map((opt) => (
                          <option key={opt.id} value={opt.id}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
