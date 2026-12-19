import React, { useEffect, useRef, useState } from 'react';
import { MessageCircle, Send, X } from 'lucide-react';
import { OFFICE_INFO } from '../config/officialData';
import { openDefaultAdminWa } from '../lib/formatters';

interface TeraMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  showAdminWa?: boolean;
}

interface TeraChatModalProps {
  open: boolean;
  onClose: () => void;
}

const QUICK_PROMPTS = [
  'Apa syarat Surat Keterangan Usaha (SKU)?',
  'Bagaimana alur verifikasi RT/RW?',
  'Jam berapa kantor Kelurahan buka?',
  'Apa syarat Surat Keterangan Kematian?',
];

export function TeraChatModal({ open, onClose }: TeraChatModalProps) {
  const [messages, setMessages] = useState<TeraMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      content:
        'Halo! Saya Tera, asisten informasi resmi LANTERA MEKARSARI. Ada yang bisa saya bantu seputar syarat surat, alur pengajuan, wilayah RW/RT, atau jam pelayanan kantor?',
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, loading]);

  if (!open) return null;

  const sendMessage = async (text: string) => {
    const clean = text.trim();
    if (!clean || loading) return;

    setErrorMsg(null);
    const userMsg: TeraMessage = {
      id: `u_${Date.now()}`,
      role: 'user',
      content: clean,
    };
    const assistantId = `a_${Date.now()}`;
    const nextHistory = [...messages, userMsg];

    setMessages([
      ...nextHistory,
      { id: assistantId, role: 'assistant', content: '' },
    ]);
    setInput('');
    setLoading(true);

    try {
      const response = await fetch('/api/tera/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: nextHistory
            .filter((m) => m.id !== 'welcome')
            .map((m) => ({ role: m.role, content: m.content })),
        }),
      });

      if (!response.ok) {
        const errData = (await response.json().catch(() => ({}))) as { error?: string };
        throw new Error(errData.error || 'Asisten Tera sedang tidak tersedia.');
      }

      if (!response.body) {
        throw new Error('Tidak dapat membaca respons streaming dari server.');
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';
      let rawAccum = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() || '';

        for (const line of lines) {
          const trimmed = line.trim();
          if (!trimmed.startsWith('data:')) continue;
          const payload = trimmed.slice(5).trim();
          if (payload === '[DONE]') continue;
          try {
            const parsed = JSON.parse(payload) as { text?: string; error?: string };
            if (parsed.error) throw new Error(parsed.error);
            if (parsed.text) {
              rawAccum += parsed.text;
              const needsWa = rawAccum.includes('[HUBUNGI_ADMIN]');
              const visibleText = rawAccum.replace(/\[HUBUNGI_ADMIN\]/g, '').trim();
              setMessages((prev) =>
                prev.map((m) =>
                  m.id === assistantId
                    ? { ...m, content: visibleText, showAdminWa: needsWa }
                    : m
                )
              );
            }
          } catch (e) {
            if (e instanceof Error && !e.message.includes('JSON')) {
              throw e;
            }
          }
        }
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal menghubungi asisten Tera.';
      setErrorMsg(msg);
      setMessages((prev) =>
        prev.map((m) =>
          m.id === assistantId
            ? {
                ...m,
                content:
                  'Maaf, layanan chat sedang mengalami gangguan. Silakan coba lagi atau hubungi Admin Kelurahan melalui WhatsApp.',
                showAdminWa: true,
              }
            : m
        )
      );
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    sendMessage(input);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4 bg-[#081936]/60 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Live Chat Tera"
    >
      <div className="w-full sm:max-w-lg h-[88vh] sm:h-[620px] flex flex-col bg-white dark:bg-[#0E1C36] border border-[#CFD8E5] dark:border-[#23385B] rounded-t-2xl sm:rounded-2xl overflow-hidden shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 px-4 py-3.5 bg-[#102A54] text-white shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <img
              src="/src/assets/images/lantera_tera_avatar_1797656766235.jpg"
              alt="Avatar Tera"
              referrerPolicy="no-referrer"
              className="w-10 h-10 rounded-full object-cover border border-white/20 shrink-0"
            />
            <div className="min-w-0">
              <h3 className="text-sm font-bold truncate">Tera — Asisten Kelurahan</h3>
              <p className="text-xs text-white/75 truncate">Informasi resmi layanan & persyaratan</p>
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label="Tutup live chat"
            className="w-10 h-10 rounded-lg flex items-center justify-center text-white/80 hover:text-white hover:bg-white/10 transition-colors shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Messages */}
        <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-3 bg-[#F6F8FB] dark:bg-[#081224]">
          {messages.map((m) => (
            <div key={m.id} className={`flex flex-col ${m.role === 'user' ? 'items-end' : 'items-start'}`}>
              <div
                className={`max-w-[85%] px-3.5 py-2.5 rounded-2xl text-sm leading-relaxed whitespace-pre-wrap ${
                  m.role === 'user'
                    ? 'bg-[#102A54] text-white rounded-br-md'
                    : 'bg-white dark:bg-[#0E1C36] border border-[#CFD8E5] dark:border-[#23385B] text-[#111B2B] dark:text-[#EDF2F9] rounded-bl-md'
                }`}
              >
                {m.content || (loading && m.role === 'assistant' ? 'Mengetik...' : '')}
              </div>
              {m.showAdminWa && (
                <a
                  href={openDefaultAdminWa(
                    `Halo Admin ${OFFICE_INFO.officeName}, saya ingin menanyakan informasi lebih lanjut melalui layanan LANTERA MEKARSARI.`
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-2 inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-[#128C4A] text-white text-xs font-semibold hover:opacity-90 transition-opacity"
                >
                  <MessageCircle className="w-4 h-4" />
                  Hubungi Admin WA ({OFFICE_INFO.whatsappDisplay})
                </a>
              )}
            </div>
          ))}

          {messages.length === 1 && (
            <div className="pt-2 space-y-1.5">
              <p className="text-xs font-medium text-[#4B5B71] dark:text-[#9DB0CA]">Pertanyaan cepat:</p>
              <div className="flex flex-wrap gap-2">
                {QUICK_PROMPTS.map((q) => (
                  <button
                    key={q}
                    onClick={() => sendMessage(q)}
                    className="text-left px-3 py-2 rounded-lg bg-white dark:bg-[#0E1C36] border border-[#CFD8E5] dark:border-[#23385B] text-xs font-medium text-[#102A54] dark:text-[#D8E4F8] hover:border-[#102A54] dark:hover:border-[#F4A800] transition-colors"
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>
          )}

          {errorMsg && (
            <p className="text-xs text-[#C0262D] dark:text-[#FF7D82] bg-[#FDE0E1] dark:bg-[#3E1216] px-3 py-2 rounded-lg">
              {errorMsg}
            </p>
          )}
        </div>

        {/* Input */}
        <form
          onSubmit={handleSubmit}
          className="p-3 bg-white dark:bg-[#0E1C36] border-t border-[#CFD8E5] dark:border-[#23385B] flex items-center gap-2 shrink-0 pb-safe"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Tulis pertanyaan seputar layanan..."
            className="flex-1 min-w-0 h-11 px-3.5 rounded-xl bg-[#F0F4F9] dark:bg-[#142544] border border-transparent focus:border-[#102A54] dark:focus:border-[#F4A800] text-sm text-[#111B2B] dark:text-[#EDF2F9] placeholder-[#4B5B71] dark:placeholder-[#9DB0CA] outline-none"
          />
          <button
            type="submit"
            disabled={loading || !input.trim()}
            aria-label="Kirim pesan"
            className="h-11 px-4 rounded-xl bg-[#102A54] text-white text-sm font-semibold flex items-center justify-center gap-1.5 disabled:opacity-50 hover:bg-[#1C3F78] transition-colors shrink-0"
          >
            <Send className="w-4 h-4" />
            <span className="hidden sm:inline">Kirim</span>
          </button>
        </form>
      </div>
    </div>
  );
}
