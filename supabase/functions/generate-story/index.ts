// Supabase Edge Function: generate-story
// Menulis kisah perjalanan cinta/taaruf (milestone) untuk undangan digital memakai Claude.
// Secret yang dibutuhkan: ANTHROPIC_API_KEY  (supabase secrets set ANTHROPIC_API_KEY=...)
import Anthropic from 'npm:@anthropic-ai/sdk';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

const SYSTEM_PROMPT = `Kamu penulis undangan pernikahan berbahasa Indonesia.
Tulis kisah perjalanan pasangan dalam 3-5 babak (milestone) yang hangat, sopan, dan tidak berlebihan.
Gunakan hanya fakta dari input; jangan mengarang nama orang, tempat, atau tanggal yang tidak diberikan.
Sesuaikan nada dengan pilihan "tone". Untuk nada islami, gunakan istilah yang santun (taaruf, khitbah, akad) bila relevan.
Setiap deskripsi maksimal 2 kalimat.`;

const storySchema = {
  type: 'object',
  properties: {
    story: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          year: { type: 'string' },
          title: { type: 'string' },
          description: { type: 'string' },
        },
        required: ['year', 'title', 'description'],
        additionalProperties: false,
      },
    },
  },
  required: ['story'],
  additionalProperties: false,
};

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405);

  const apiKey = Deno.env.get('ANTHROPIC_API_KEY');
  if (!apiKey) return json({ error: 'AI belum dikonfigurasi oleh admin.' }, 503);

  let input: Record<string, string>;
  try {
    input = await req.json();
  } catch {
    return json({ error: 'Body harus JSON.' }, 400);
  }

  const clip = (v: unknown, n = 600) => String(v ?? '').slice(0, n);
  const userPrompt = [
    `Mempelai pria: ${clip(input.groom, 80)}`,
    `Mempelai wanita: ${clip(input.bride, 80)}`,
    `Cara bertemu: ${clip(input.howMet)}`,
    `Momen penting: ${clip(input.moments)}`,
    `Tahun bertemu: ${clip(input.metYear, 10)}`,
    `Tahun menikah: ${clip(input.weddingYear, 10)}`,
    `Nada: ${clip(input.tone, 40) || 'islami & romantis'}`,
  ].join('\n');

  const client = new Anthropic({ apiKey });

  try {
    const response = await client.beta.messages.create({
      model: 'claude-opus-5-5',
      max_tokens: 4000,
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
      output_config: {
        effort: 'low',
        format: { type: 'json_schema', schema: storySchema },
      },
      system: SYSTEM_PROMPT,
      messages: [{ role: 'user', content: userPrompt }],
    });

    if (response.stop_reason === 'refusal') {
      return json({ error: 'AI tidak dapat menulis kisah ini. Coba ubah isian Anda.' }, 422);
    }

    const text = response.content
      .filter((b) => b.type === 'text')
      .map((b) => (b as { text: string }).text)
      .join('');
    const parsed = JSON.parse(text);
    return json({ story: parsed.story });
  } catch (err) {
    if (err instanceof Anthropic.RateLimitError) {
      return json({ error: 'AI sedang sibuk, coba lagi sebentar.' }, 429);
    }
    if (err instanceof Anthropic.APIError) {
      console.error('Anthropic API error', err.status, err.message);
      return json({ error: 'Gagal menghubungi AI.' }, 502);
    }
    console.error(err);
    return json({ error: 'Terjadi kesalahan saat membuat kisah.' }, 500);
  }
});
