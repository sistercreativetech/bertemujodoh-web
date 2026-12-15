export interface GuestEntry {
  key: string;
  name: string;
  /** Nomor WA format internasional tanpa '+', mis. 6281234567890. Kosong = pilih kontak di WhatsApp. */
  phone: string;
}

/** Normalisasi nomor Indonesia: 0812… / +62 812… / 812… → 62812… */
export function normalizeWaNumber(raw: string): string {
  let d = raw.replace(/\D/g, '');
  if (d.startsWith('0')) d = `62${d.slice(1)}`;
  else if (d.startsWith('8')) d = `62${d}`;
  return d.length >= 9 && d.length <= 15 ? d : '';
}

/** "Nama, 0812…" / "Nama - 0812…" / "Nama" per baris. */
export function parseGuests(text: string): GuestEntry[] {
  return text
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .slice(0, 300)
    .map((line, i) => {
      const m = line.match(/^(.*?)[\s,;|\-–]+(\+?[\d\s\-().]{8,})$/);
      const phone = m ? normalizeWaNumber(m[2]) : '';
      const name = (phone && m ? m[1] : line).trim() || line;
      return { key: `${i}-${line}`, name, phone };
    });
}

/** Link wa.me: dengan nomor langsung ke chat tamu, tanpa nomor memilih kontak di WhatsApp. */
export const waLink = (phone: string, text: string) => `https://wa.me/${phone}?text=${encodeURIComponent(text)}`;
