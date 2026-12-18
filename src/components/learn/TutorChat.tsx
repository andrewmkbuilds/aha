import { Loader2, MessageSquare, Send, Sparkles } from "lucide-react";
import { useState } from "react";
import { btnGhost } from "@/lib/ui";
import { ahaApi } from "@/services/ahaApi";
import type { TutorMessage } from "@/types/database";

export default function TutorChat({
  sessionId,
  initialMessages = [],
}: {
  sessionId: string;
  initialMessages?: TutorMessage[];
}) {
  const [messages, setMessages] = useState<TutorMessage[]>(initialMessages);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submitMessage(text?: string) {
    const message = (text ?? input).trim();
    if (!message || busy) return;
    setBusy(true);
    setError("");
    setInput("");
    setMessages((prev) => [...prev, { role: "student", content: message }]);
    try {
      const reply = await ahaApi.askTutor({ sessionId, message });
      setMessages((prev) => [
        ...prev,
        { role: "aha", content: reply.reply },
        ...(reply.check_question
          ? [{ role: "aha" as const, content: reply.check_question, check: true }]
          : []),
      ]);
    } catch (e) {
      setMessages((prev) => prev.slice(0, -1));
      setInput((curr) => (curr.trim() ? curr : message));
      setError(e instanceof Error ? e.message : "AHA could not answer that just now.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="rounded-2xl border border-border bg-card">
      <div className="flex items-center gap-2 border-b border-border px-4 py-3">
        <MessageSquare className="h-3.5 w-3.5 text-primary" />
        <p className="text-[12.5px] font-medium">Ask AHA about this</p>
      </div>

      <div className="max-h-[320px] space-y-3 overflow-y-auto p-4">
        {messages.length === 0 && (
          <div className="flex flex-wrap gap-2">
            {["Why does that step work?", "Can you show another example?", "I still don't get it"].map(
              (s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => void submitMessage(s)}
                  className="rounded-full border border-border px-3 py-1.5 text-[11.5px] text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground"
                >
                  {s}
                </button>
              ),
            )}
          </div>
        )}

        {messages.map((m, i) => (
          <div key={i} className={`flex ${m.role === "student" ? "justify-end" : "justify-start"}`}>
            <div
              className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-[12.5px] leading-relaxed ${
                m.role === "student"
                  ? "bg-primary text-white"
                  : m.check
                    ? "border border-[#22D3EE]/30 bg-[#22D3EE]/8 text-foreground"
                    : "bg-secondary text-foreground"
              }`}
            >
              {m.check && (
                <span className="mb-1 flex items-center gap-1 font-mono text-[9px] uppercase tracking-[0.12em] text-[#0891B2] dark:text-[#22D3EE]">
                  <Sparkles className="h-2.5 w-2.5" /> your turn
                </span>
              )}
              {m.content}
            </div>
          </div>
        ))}

        {busy && (
          <div className="flex items-center gap-2 text-[11.5px] text-muted-foreground">
            <Loader2 className="h-3 w-3 animate-spin" /> AHA is thinking
          </div>
        )}
        {error && <p className="text-[11.5px] text-destructive">{error}</p>}
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          void submitMessage();
        }}
        className="flex items-center gap-2 border-t border-border p-3"
      >
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask a question about this step…"
          maxLength={800}
          className="h-9 flex-1 rounded-full border border-border bg-background px-3.5 text-[12.5px] outline-none focus:border-primary"
        />
        <button
          type="submit"
          disabled={!input.trim() || busy}
          aria-label="Send"
          className={`${btnGhost} h-9 w-9 rounded-full px-0`}
        >
          <Send className="h-3.5 w-3.5" />
        </button>
      </form>
    </div>
  );
}
