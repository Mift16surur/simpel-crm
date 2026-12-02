export interface WaTemplate {
  id: string;
  title: string;
  category: string;
  body: string;
}

export interface WaConfig {
  brandName: string;
  activeTemplateId: string;
  templates: WaTemplate[];
}

const STORAGE_KEY = 'simpel_crm_wa_config';

export const DEFAULT_WA_CONFIG: WaConfig = {
  brandName: 'Tim Kami',
  activeTemplateId: 'tpl-sapaan-awal',
  templates: [
    {
      id: 'tpl-sapaan-awal',
      title: 'Sapaan & Follow Up Awal',
      category: 'Follow Up',
      body: 'Halo Kak {nama}, perkenalkan saya {pic} dari {brand}. Izin follow up terkait minat Kakak pada {produk}. Apakah ada informasi yang bisa kami bantu hari ini?',
    },
    {
      id: 'tpl-penawaran',
      title: 'Follow Up Proposal / Penawaran',
      category: 'Penawaran',
      body: 'Halo Kak {nama}, saya {pic} dari {brand}. Apakah penawaran terkait {produk} yang kemarin kami kirimkan sudah sempat dicek? Jika ada pertanyaan atau penyesuaian, kami siap bantu ya Kak.',
    },
    {
      id: 'tpl-ramah-singkat',
      title: 'Sapaan Singkat & Ramah',
      category: 'Umum',
      body: 'Halo Kak {nama} 😊 Perkenalkan dari {brand}. Terima kasih sudah menghubungi kami. Boleh dibantu infokan kebutuhan Kakak untuk {produk} agar kami bisa berikan rekomendasi terbaik?',
    },
  ],
};

export function getWaConfig(): WaConfig {
  if (typeof window === 'undefined') return DEFAULT_WA_CONFIG;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_WA_CONFIG;
    const parsed = JSON.parse(raw) as Partial<WaConfig>;
    if (!parsed.templates || parsed.templates.length === 0) {
      return DEFAULT_WA_CONFIG;
    }
    return {
      brandName: parsed.brandName || DEFAULT_WA_CONFIG.brandName,
      activeTemplateId:
        parsed.activeTemplateId || parsed.templates[0].id,
      templates: parsed.templates,
    };
  } catch {
    return DEFAULT_WA_CONFIG;
  }
}

export function saveWaConfig(config: WaConfig): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
}

export function getActiveWaTemplate(config?: WaConfig): WaTemplate {
  const cfg = config || getWaConfig();
  return (
    cfg.templates.find((t) => t.id === cfg.activeTemplateId) ||
    cfg.templates[0] ||
    DEFAULT_WA_CONFIG.templates[0]
  );
}

export function renderWaTemplateBody(
  templateBody: string,
  vars: {
    nama?: string;
    produk?: string | null;
    brand?: string;
    pic?: string;
  }
): string {
  const nama = vars.nama?.trim() || 'Pelanggan';
  const produk = vars.produk?.trim() || 'layanan kami';
  const brand = vars.brand?.trim() || 'kami';
  const pic = vars.pic?.trim() || 'Admin';

  return templateBody
    .replace(/\{nama\}/gi, nama)
    .replace(/\{produk\}/gi, produk)
    .replace(/\{brand\}/gi, brand)
    .replace(/\{pic\}/gi, pic);
}
