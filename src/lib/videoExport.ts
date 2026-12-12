import { FONT_FAMILIES, getTheme } from '@/lib/themes';
import type { InvitationContent } from '@/services/invitationService';

const W = 720;
const H = 1280;
const FPS = 30;

function loadImage(src: string): Promise<HTMLImageElement | null> {
  if (!src) return Promise.resolve(null);
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function pickMimeType(): { mime: string; ext: 'mp4' | 'webm' } {
  const candidates: Array<[string, 'mp4' | 'webm']> = [
    ['video/mp4;codecs=avc1', 'mp4'],
    ['video/mp4', 'mp4'],
    ['video/webm;codecs=vp9', 'webm'],
    ['video/webm;codecs=vp8', 'webm'],
    ['video/webm', 'webm'],
  ];
  for (const [m, ext] of candidates) {
    if (typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported(m)) return { mime: m, ext };
  }
  return { mime: '', ext: 'webm' };
}

export function canExportVideo(): boolean {
  return typeof MediaRecorder !== 'undefined' && typeof HTMLCanvasElement.prototype.captureStream === 'function';
}

function drawCover(ctx: CanvasRenderingContext2D, img: HTMLImageElement, zoom: number) {
  const scale = Math.max(W / img.width, H / img.height) * zoom;
  const w = img.width * scale;
  const h = img.height * scale;
  ctx.drawImage(img, (W - w) / 2, (H - h) / 2, w, h);
}

function wrapText(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, maxWidth: number, lineHeight: number) {
  const words = text.split(/\s+/);
  let line = '';
  let yy = y;
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      ctx.fillText(line, x, yy);
      line = word;
      yy += lineHeight;
    } else {
      line = test;
    }
  }
  if (line) ctx.fillText(line, x, yy);
}

/**
 * Render a ~15s vertical (9:16) teaser video of the invitation and return it as a Blob.
 */
export async function exportInvitationVideo(
  themeId: string,
  c: InvitationContent,
  onProgress?: (p: number) => void
): Promise<{ blob: Blob; ext: 'mp4' | 'webm' }> {
  const theme = getTheme(themeId);
  const accent = c.style.accentColor || theme.colors.accent;
  const headingFont = FONT_FAMILIES[c.style.headingFont || theme.font];
  await document.fonts?.ready;

  const [cover, hero, ...gallery] = await Promise.all([
    loadImage(c.coverImageUrl),
    loadImage(c.heroImageUrl || c.coverImageUrl),
    ...c.gallery.slice(0, 3).map(loadImage),
  ]);

  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;

  const names = `${c.groom.nickname || 'Mempelai Pria'} & ${c.bride.nickname || 'Mempelai Wanita'}`;
  const ev = c.events.find((e) => e.date) || c.events[0];
  const dateStr = ev?.date
    ? new Date(`${ev.date}T00:00:00`).toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
    : '';

  const photos = gallery.filter(Boolean) as HTMLImageElement[];
  type Scene = { dur: number; draw: (t: number) => void };

  const bg = (img: HTMLImageElement | null, t: number, dark = 0.45) => {
    if (img) {
      drawCover(ctx, img, 1.15 - 0.15 * t);
    } else {
      const g = ctx.createLinearGradient(0, 0, W, H);
      g.addColorStop(0, theme.colors.coverFrom);
      g.addColorStop(1, theme.colors.coverTo);
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);
    }
    ctx.fillStyle = `rgba(0,0,0,${dark})`;
    ctx.fillRect(0, 0, W, H);
  };

  const centered = (text: string, y: number, font: string, color = '#fff') => {
    ctx.font = font;
    ctx.fillStyle = color;
    ctx.textAlign = 'center';
    ctx.fillText(text, W / 2, y);
  };

  const scenes: Scene[] = [
    {
      dur: 4,
      draw: (t) => {
        bg(cover, t, 0.5);
        ctx.globalAlpha = Math.min(1, t * 3);
        centered((c.title || 'The Wedding of').toUpperCase(), H / 2 - 160, '600 26px "Plus Jakarta Sans"');
        centered(c.groom.nickname || 'Mempelai Pria', H / 2 - 40, `86px ${headingFont}`);
        centered('&', H / 2 + 50, `60px ${headingFont}`, accent);
        centered(c.bride.nickname || 'Mempelai Wanita', H / 2 + 150, `86px ${headingFont}`);
        ctx.globalAlpha = 1;
      },
    },
    {
      dur: 4,
      draw: (t) => {
        bg(hero, t, 0.55);
        ctx.globalAlpha = Math.min(1, t * 3);
        ctx.font = 'italic 30px "Cormorant Garamond", serif';
        ctx.fillStyle = '#fff';
        ctx.textAlign = 'center';
        wrapText(ctx, `“${c.quoteTranslation}”`, W / 2, H / 2 - 120, W - 140, 44);
        centered(c.quoteSource, H / 2 + 220, '600 26px "Plus Jakarta Sans"', accent);
        ctx.globalAlpha = 1;
      },
    },
    ...photos.map<Scene>((img) => ({
      dur: 2.5,
      draw: (t) => {
        bg(img, t, 0.15);
      },
    })),
    {
      dur: 4.5,
      draw: (t) => {
        bg(cover || hero, t, 0.6);
        ctx.globalAlpha = Math.min(1, t * 3);
        centered('SAVE THE DATE', H / 2 - 200, '700 30px "Plus Jakarta Sans"', accent);
        centered(names, H / 2 - 100, `64px ${headingFont}`);
        centered(dateStr, H / 2, '500 32px "Plus Jakarta Sans"');
        if (ev?.venue) centered(ev.venue, H / 2 + 70, '400 28px "Plus Jakarta Sans"');
        centered('Buka undangan lengkap di link kami 💌', H / 2 + 220, '400 24px "Plus Jakarta Sans"');
        ctx.globalAlpha = 1;
      },
    },
  ];

  const total = scenes.reduce((s, x) => s + x.dur, 0);
  const { mime, ext } = pickMimeType();
  const stream = canvas.captureStream(FPS);
  const recorder = new MediaRecorder(stream, mime ? { mimeType: mime, videoBitsPerSecond: 5_000_000 } : undefined);
  const chunks: BlobPart[] = [];
  recorder.ondataavailable = (e) => e.data.size && chunks.push(e.data);
  const done = new Promise<void>((resolve) => (recorder.onstop = () => resolve()));

  // Paint the first frame before starting so the video does not open on black.
  scenes[0].draw(0);
  recorder.start(250);

  const start = performance.now();
  await new Promise<void>((resolve) => {
    const frame = () => {
      const elapsed = (performance.now() - start) / 1000;
      if (elapsed >= total) {
        resolve();
        return;
      }
      let acc = 0;
      for (let i = 0; i < scenes.length; i++) {
        const s = scenes[i];
        if (elapsed < acc + s.dur) {
          const t = (elapsed - acc) / s.dur;
          ctx.clearRect(0, 0, W, H);
          s.draw(t);
          // Cross-fade the last 0.4s into black between scenes
          const fadeOut = Math.max(0, (elapsed - (acc + s.dur - 0.4)) / 0.4);
          if (fadeOut > 0 && i < scenes.length - 1) {
            ctx.fillStyle = `rgba(0,0,0,${fadeOut})`;
            ctx.fillRect(0, 0, W, H);
          }
          break;
        }
        acc += s.dur;
      }
      onProgress?.(Math.min(1, elapsed / total));
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  });

  recorder.stop();
  await done;
  stream.getTracks().forEach((tr) => tr.stop());
  return { blob: new Blob(chunks, { type: mime || 'video/webm' }), ext };
}
