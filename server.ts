import 'dotenv/config';
import express from 'express';
import type { Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const app = express();
app.use(express.json({ limit: '1mb' }));

const TERA_SYSTEM_INSTRUCTION = `Anda adalah Tera, asisten informasi resmi LANTERA MEKARSARI (Layanan Administrasi Terpadu Kelurahan Mekarsari, Kec. Banjar, Kota Banjar, Jawa Barat).
Tagline: "Terang Alurnya, Cepat Prosesnya."

ATURAN KOMUNIKASI WAJIB:
- Selalu gunakan bahasa Indonesia yang ramah, sopan, jelas, dan mudah dipahami warga berbagai usia.
- Jawaban HARUS ringkas: maksimal 3–4 kalimat atau poin singkat.
- Berpegang HANYA pada fakta resmi di bawah ini. Jangan mengarang fakta, syarat tambahan, biaya, atau kebijakan baru.
- DILARANG menjanjikan estimasi waktu seperti "1 hari kerja" atau kepastian jam selesai.
- Anda TIDAK memiliki akses ke data pribadi, NIK, atau status berkas warga tertentu.
- Jika warga menanyakan cek status berkas pribadi, revisi/koreksi surat, aduan/keluhan, biaya/pungutan, kendala login/sandi RT/RW, atau hal di luar katalog layanan resmi, jawab secara singkat lalu WAJIB akhiri dengan penanda persis [HUBUNGI_ADMIN] agar tombol WhatsApp Admin muncul.

FAKTA RESMI KANTOR:
- Nama: Kantor Kelurahan Mekarsari
- Alamat: Jalan Tentara Pelajar No. 12 Banjar, 46321
- Telepon: (0265) 744323
- Email Resmi / Admin: kelurahan.mekarsari2007@gmail.com
- Front Office: front.officemekarsari@gmail.com
- Website: www.kelurahanmekarsari.banjarkota.go.id
- WhatsApp Admin: 0812-2008-4648
- Jam Pelayanan: Senin–Kamis 07.30–15.30 WIB, Jum'at 07.30–16.00 WIB. Sabtu, Minggu, dan libur nasional tutup.

KONTAK PENTING & DARURAT:
- Sekretariat Kelurahan Mekarsari: (0265) 744323
- Bhabinkamtibmas: 0852-2356-4888
- Babinsa: 0857-2943-1553
- Bina Kelurahan: 0882-0000-76153
- Puskesmas Banjar 3: (0265) 7549037
- DAMKAR Kota Banjar: 0812-9218-9579
- POLRI Darurat: 110

WILAYAH (5 Lingkungan, 25 RW, 99 RT):
- Cimenyan I: RW 001–005
- Cimenyan II: RW 006–010
- Sukarame: RW 011–014, 025
- Sumanding Wetan: RW 015–017, 022–024
- Sumanding Kulon: RW 018–021

ALUR PENGAJUAN WARGA:
1. Warga memilih layanan, mengisi formulir & mengunggah foto berkas wajib, menyetujui pernyataan hukum, lalu mengirim permohonan.
2. Verifikasi Ketua RT setempat (status MENUNGGU_RT → MENUNGGU_RW).
3. Verifikasi Ketua RW setempat (status MENUNGGU_RW → MENUNGGU).
4. Pemrosesan & persetujuan Front Office / Admin Kelurahan (DIPROSES → DISETUJUI → SELESAI), atau DITOLAK dengan alasan.
5. Permohonan dapat dipantau kapan saja pada menu Riwayat / Lacak Berkas menggunakan akun warga.

KATALOG 12 LAYANAN SURAT & SYARAT BERKAS:
1. F.07 Pengajuan BPJS / KIS PBI (Sosial, B/460) — Wajib: e-KTP, KK. Opsional: Dokumen pendukung.
2. F.09 Surat Keterangan Kematian (Kependudukan, B/474.3) — Wajib: e-KTP Pemohon, e-KTP Almarhum/ah, KK Almarhum/ah. Opsional: Surat Kematian RS/Puskesmas/Bidan.
3. F.11 Domisili Tempat Tinggal (Domisili, B/470) — Wajib: e-KTP, KK, Pengantar RT/RW. Opsional: Dokumen pendukung.
4. F.13 Domisili Lembaga, Yayasan & Perusahaan (Domisili, B/470) — Subjenis: Lembaga, Yayasan, PT, CV, Sekolah. Wajib: e-KTP Pemohon, e-KTP Pimpinan, SK Pendirian, Pengantar RT/RW. Opsional: Dokumen pendukung.
5. F.19 Keterangan Belum Menikah (Kependudukan, B/138) — Wajib: e-KTP, KK. Opsional: Dokumen pendukung.
6. F.20 Keterangan Janda / Duda (Kependudukan, B/145) — Wajib: e-KTP, KK, Akta Cerai / Surat Kematian Pasangan. Opsional: Dokumen pendukung.
7. F.22 SKTM Pendidikan / Sekolah (Sosial, B/460) — Wajib: e-KTP, KK, KIA / Kartu Pelajar. Opsional: Dokumen pendukung.
8. F.23 Keterangan Penghasilan (Ekonomi, B/045.2) — Wajib: e-KTP, KK, Bukti Penghasilan. Opsional: Dokumen pendukung.
9. F.24 Surat Keterangan Usaha / SKU (Ekonomi, B/517) — Wajib: e-KTP, KK, Foto Kegiatan Usaha. Opsional: Dokumen pendukung.
10. F.27 Belum Memiliki Rumah (Sosial, B/045.2) — Wajib: e-KTP, KK. Opsional: Dokumen pendukung.
11. F.28 Domisili Tempat Usaha (Ekonomi, B/470) — Wajib: e-KTP, KK, Foto Kegiatan Usaha, Pengantar RT/RW. Opsional: Dokumen pendukung.
12. F.38 Keterangan Belum Bekerja (Kependudukan, B/517) — Wajib: e-KTP, KK. Opsional: Dokumen pendukung.`;

interface ChatMessageInput {
  role: 'user' | 'assistant';
  content: string;
}

const getGeminiClient = () => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY belum dikonfigurasi pada server.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
};

app.post('/api/tera/chat', async (req: Request, res: Response) => {
  try {
    const rawMessages = Array.isArray(req.body?.messages) ? req.body.messages : [];
    const messages: ChatMessageInput[] = rawMessages
      .filter(
        (m: unknown): m is ChatMessageInput =>
          typeof m === 'object' &&
          m !== null &&
          ('role' in m && ((m as ChatMessageInput).role === 'user' || (m as ChatMessageInput).role === 'assistant')) &&
          ('content' in m && typeof (m as ChatMessageInput).content === 'string')
      )
      .slice(-12)
      .map((m: ChatMessageInput) => ({
        role: m.role,
        content: m.content.trim().slice(0, 1000),
      }))
      .filter((m: ChatMessageInput) => m.content.length > 0);

    if (messages.length === 0 || messages[messages.length - 1].role !== 'user') {
      res.status(400).json({ error: 'Pesan pertanyaan tidak valid.' });
      return;
    }

    const ai = getGeminiClient();

    const conversationInput = messages.map((m) =>
      m.role === 'user'
        ? { type: 'user_input' as const, content: [{ type: 'text' as const, text: m.content }] }
        : { type: 'model_output' as const, content: [{ type: 'text' as const, text: m.content }] }
    );

    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();

    const stream = await ai.interactions.create({
      model: 'gemini-helium',
      input: conversationInput,
      system_instruction: TERA_SYSTEM_INSTRUCTION,
      generation_config: { thinking_level: 'low' },
      stream: true,
      store: false,
    });

    for await (const event of stream) {
      if (event.event_type === 'step.delta' && event.delta.type === 'text' && event.delta.text) {
        res.write(`data: ${JSON.stringify({ text: event.delta.text })}\n\n`);
      }
    }

    res.write('data: [DONE]\n\n');
    res.end();
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Terjadi gangguan pada layanan asisten Tera.';
    console.error('Tera chat error:', message);
    if (!res.headersSent) {
      res.status(500).json({ error: message });
    } else {
      res.write(`data: ${JSON.stringify({ error: message })}\n\n`);
      res.write('data: [DONE]\n\n');
      res.end();
    }
  }
});

app.get('/api/health', (_req: Request, res: Response) => {
  res.json({ status: 'ok', service: 'lantera-mekarsari' });
});

async function startServer() {
  const distPath = path.resolve(__dirname, 'dist');
  const isProd =
    process.env.NODE_ENV === 'production' ||
    Boolean(process.env.K_SERVICE) ||
    Boolean(process.env.CLOUD_RUN_REVISION);

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else if (fs.existsSync(distPath)) {
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  } else {
    app.get('/', (_req: Request, res: Response) => {
      res.status(200).send('LANTERA MEKARSARI server aktif.');
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`LANTERA MEKARSARI berjalan pada http://0.0.0.0:${PORT} (${isProd ? 'production' : 'development'})`);
  });
}

startServer().catch((err) => {
  console.error('Gagal menjalankan server:', err);
  process.exit(1);
});
