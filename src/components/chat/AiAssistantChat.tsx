"use client";

import { Bot, Loader2, Send, Sparkles, UserRound } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { apiFetch } from "@/lib/auth/client";

type Message = { id: string; role: "user" | "assistant"; text: string; sources?: string[]; error?: boolean };

const SUGGESTIONS = [
  "Cách phòng bệnh cháy lá sầu riêng mùa mưa?",
  "Lịch bón phân giai đoạn nuôi trái như thế nào?",
  "Dấu hiệu nhận biết bệnh đốm rong tảo?",
  "Độ ẩm đất bao nhiêu là phù hợp cho sầu riêng?",
];
const STORAGE_KEY = "duriancare.ai-chat.v1";

function friendlyError(status: number) {
  if (status === 503) return "Trợ lý AI đang khởi động lại kho kiến thức. Bạn thử lại sau khoảng một phút nhé.";
  if (status === 502 || status === 504) return "Trợ lý AI trả lời chậm hơn bình thường. Vui lòng hỏi lại.";
  if (status === 422 || status === 400) return "Câu hỏi chưa hợp lệ, bạn viết rõ hơn giúp mình nhé.";
  return "Chưa kết nối được trợ lý AI. Vui lòng thử lại.";
}

/** Drops retrieval citations ("(Đoạn truy xuất 2)", "KIẾN THỨC CÓ CẤU TRÚC") and *italic* markers meant for engineers. */
export function cleanAnswer(text: string) {
  return text
    // The sources are listed once under the answer; drop the in-body "Nguồn tham khảo:" block.
    .replace(/\n\s*(?:\*\*)?(?:Nguồn tham khảo|Nguồn|Sources?)(?:\*\*)?\s*:?[ \t]*\n(?:[ \t]*[-•*].*(?:\n|$))+\s*$/i, "\n")
    .trimEnd()
    .replace(/\s*\((?:[^()]*?(?:Đoạn truy xuất|KIẾN THỨC CÓ CẤU TRÚC)[^()]*)\)/gi, "")
    .replace(/(^|[^*])\*(?!\s)([^*\n]+?)\*(?!\*)/g, "$1$2")
    .replace(/[ \t]+\./g, ".");
}

/** Renders **bold** and line breaks from the assistant's markdown-like answer without injecting HTML. */
function RichText({ text }: { text: string }) {
  return (
    <>
      {cleanAnswer(text).split("\n").map((line, lineIndex) => (
        <span key={lineIndex} className="block min-h-[0.6em]">
          {line.split(/(\*\*[^*]+\*\*)/g).map((part, partIndex) =>
            part.startsWith("**") && part.endsWith("**")
              ? <b key={partIndex}>{part.slice(2, -2)}</b>
              : <span key={partIndex}>{part.replace(/^\s*\*\s+/, "• ")}</span>)}
        </span>
      ))}
    </>
  );
}

/** Ask the agronomy assistant (RAG over the DurianCare knowledge base, /api/v1/chat/ask). */
export function AiAssistantChat() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const endRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    try {
      const saved = window.sessionStorage.getItem(STORAGE_KEY);
      if (saved) setMessages(JSON.parse(saved) as Message[]);
    } catch { /* storage unavailable: start empty */ }
  }, []);
  useEffect(() => {
    try { window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(messages.slice(-40))); } catch { /* ignore */ }
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages]);

  const ask = async (question: string) => {
    const text = question.trim();
    if (!text || busy) return;
    setDraft("");
    setBusy(true);
    setMessages((current) => [...current, { id: crypto.randomUUID(), role: "user", text }]);
    try {
      const response = await apiFetch("/api/v1/chat/ask", { method: "POST", body: JSON.stringify({ question: text }) });
      const payload = await response.json().catch(() => null) as { data?: { answer?: string; sources?: string[] } } | null;
      if (!response.ok || !payload?.data?.answer) throw Object.assign(new Error("ai"), { status: response.status });
      setMessages((current) => [...current, {
        id: crypto.randomUUID(), role: "assistant", text: payload.data!.answer!, sources: payload.data!.sources ?? [],
      }]);
    } catch (caught) {
      const status = (caught as { status?: number }).status ?? 0;
      setMessages((current) => [...current, { id: crypto.randomUUID(), role: "assistant", text: friendlyError(status), error: true }]);
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="panel flex min-h-[560px] flex-col overflow-hidden">
      <header className="flex items-center gap-3 border-b border-[#e8ece7] px-5 py-4">
        <span className="grid size-10 place-items-center rounded-xl bg-[#e9f0ea] text-[#2E5A44]"><Bot size={20} /></span>
        <div>
          <h2 className="text-[15px] font-extrabold text-neutral-900">Trợ lý AI DurianCare</h2>
          <p className="text-[12px] text-neutral-500">Trả lời 24/7 từ cẩm nang canh tác sầu riêng đã kiểm duyệt.</p>
        </div>
      </header>

      <div className="flex-1 space-y-4 overflow-y-auto bg-[#fbfcfa] px-5 py-5">
        {messages.length === 0 ? (
          <div className="mx-auto max-w-xl py-6 text-center">
            <Sparkles className="mx-auto text-[#2E5A44]" size={26} />
            <p className="mt-3 text-[14px] font-bold text-neutral-800">Hỏi bất cứ điều gì về chăm sóc sầu riêng</p>
            <div className="mt-4 grid gap-2 sm:grid-cols-2">
              {SUGGESTIONS.map((suggestion) => (
                <button key={suggestion} type="button" onClick={() => void ask(suggestion)}
                  className="rounded-xl border border-[#dfe5de] bg-white px-3 py-2.5 text-left text-[13px] font-semibold text-[#2E5A44] hover:border-[#2E5A44]">
                  {suggestion}
                </button>
              ))}
            </div>
          </div>
        ) : null}
        {messages.map((message) => (
          <div key={message.id} className={`flex gap-3 ${message.role === "user" ? "flex-row-reverse" : ""}`}>
            <span className={`grid size-8 shrink-0 place-items-center rounded-full ${message.role === "user" ? "bg-[#EED56D] text-[#2E5A44]" : "bg-[#2E5A44] text-white"}`}>
              {message.role === "user" ? <UserRound size={15} /> : <Bot size={15} />}
            </span>
            <div className={`max-w-[80%] rounded-2xl px-4 py-3 text-[14px] leading-6 ${message.role === "user" ? "bg-[#2E5A44] text-white" : message.error ? "border border-amber-200 bg-amber-50 text-amber-900" : "border border-[#e3eae3] bg-white text-neutral-800"}`}>
              <RichText text={message.text} />
              {message.sources?.length ? (
                <p className="mt-2 border-t border-[#eef2ee] pt-2 text-[11px] text-neutral-500">
                  Nguồn: {message.sources.slice(0, 3).join(" · ")}
                </p>
              ) : null}
            </div>
          </div>
        ))}
        {busy ? <p className="flex items-center gap-2 text-[13px] text-neutral-500"><Loader2 className="animate-spin" size={14} />Trợ lý đang tra cứu…</p> : null}
        <div ref={endRef} />
      </div>

      <form className="flex gap-2 border-t border-[#e8ece7] p-4" onSubmit={(event) => { event.preventDefault(); void ask(draft); }}>
        <input
          aria-label="Câu hỏi cho trợ lý AI"
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          maxLength={2000}
          placeholder="Nhập câu hỏi về sâu bệnh, phân bón, tưới nước…"
          className="h-11 flex-1 rounded-xl border border-[#dfe5de] px-4 text-[14px] outline-none focus:border-[#2E5A44]"
        />
        <button type="submit" disabled={busy || !draft.trim()} className="inline-flex h-11 items-center gap-2 rounded-xl bg-[#2E5A44] px-4 text-[14px] font-bold text-white disabled:opacity-50">
          <Send size={15} /> Gửi
        </button>
      </form>
    </section>
  );
}
