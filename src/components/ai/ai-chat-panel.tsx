"use client";

import { useRef, useState, useTransition } from "react";
import Link from "next/link";
import { ArrowUp, Bot, Loader2, Sparkles, User } from "lucide-react";
import { sendAssistantMessage, type AssistantResult } from "@/app/actions/ai-assistant";

interface Msg {
  role: "user" | "assistant";
  content: string;
  meta?: { model: string; tokens: number; isByok: boolean };
}

const SUGGESTIONS = [
  "Draft a follow-up email to a lead who went quiet",
  "Outline an SOP for onboarding a new client",
  "Summarize what I should focus on this week",
  "Write a friendly appointment reminder SMS",
];

/**
 * Client chat surface for the AI assistant. Each turn calls the
 * sendAssistantMessage server action, which routes through the BYOK
 * dispatcher (usage-metered, key decrypted server-side). Failures map to
 * inline states: limit-reached (with upgrade CTA), setup-required, etc.
 */
export function AiChatPanel() {
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [pending, startTransition] = useTransition();
  const [limitHit, setLimitHit] = useState(false);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  function send(text: string) {
    const trimmed = text.trim();
    if (!trimmed || pending) return;
    const nextMessages: Msg[] = [...messages, { role: "user", content: trimmed }];
    setMessages(nextMessages);
    setInput("");
    setLimitHit(false);

    startTransition(async () => {
      const res: AssistantResult = await sendAssistantMessage({
        messages: nextMessages.map((m) => ({ role: m.role, content: m.content })),
      });
      if (res.ok) {
        setMessages((prev) => [
          ...prev,
          {
            role: "assistant",
            content: res.text,
            meta: { model: res.model, tokens: res.totalTokens, isByok: res.isByok },
          },
        ]);
      } else {
        if (res.kind === "limit") setLimitHit(true);
        setMessages((prev) => [
          ...prev,
          { role: "assistant", content: `⚠️ ${res.error}` },
        ]);
      }
      requestAnimationFrame(() => {
        scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
      });
    });
  }

  return (
    <div className="flex h-[calc(100vh-220px)] min-h-[480px] flex-col rounded-2xl border border-brand-border bg-brand-surface">
      <div ref={scrollRef} className="flex-1 space-y-4 overflow-y-auto p-5">
        {messages.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-violet-50 text-brand-violet">
              <Sparkles className="h-6 w-6" />
            </div>
            <h3 className="mt-3 text-base font-semibold text-brand-deep">
              How can I help?
            </h3>
            <p className="mt-1 max-w-sm text-sm text-brand-muted">
              Ask me to draft, summarize, or outline. Every request counts
              toward your workspace AI usage.
            </p>
            <div className="mt-5 grid w-full max-w-lg grid-cols-1 gap-2 sm:grid-cols-2">
              {SUGGESTIONS.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => send(s)}
                  className="rounded-lg border border-brand-border px-3 py-2 text-left text-sm text-brand-ink hover:border-brand-blue/40 hover:bg-brand-subtle"
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        ) : (
          messages.map((m, i) => (
            <div key={i} className={m.role === "user" ? "flex justify-end" : "flex justify-start"}>
              <div className={`flex max-w-[85%] gap-2.5 ${m.role === "user" ? "flex-row-reverse" : ""}`}>
                <span
                  className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${
                    m.role === "user" ? "bg-brand-blue text-white" : "bg-violet-50 text-brand-violet"
                  }`}
                >
                  {m.role === "user" ? <User className="h-4 w-4" /> : <Bot className="h-4 w-4" />}
                </span>
                <div
                  className={`rounded-2xl px-3.5 py-2.5 text-sm ${
                    m.role === "user"
                      ? "bg-brand-blue text-white"
                      : "border border-brand-border bg-brand-subtle text-brand-ink"
                  }`}
                >
                  <p className="whitespace-pre-line">{m.content}</p>
                  {m.meta ? (
                    <p className="mt-1.5 text-[11px] text-brand-muted">
                      {m.meta.model} · {m.meta.tokens} tokens
                      {m.meta.isByok ? " · your key" : ""}
                    </p>
                  ) : null}
                </div>
              </div>
            </div>
          ))
        )}
        {pending ? (
          <div className="flex items-center gap-2 text-sm text-brand-muted">
            <Loader2 className="h-4 w-4 animate-spin" /> Thinking…
          </div>
        ) : null}
      </div>

      {limitHit ? (
        <div className="border-t border-amber-200 bg-amber-50 px-5 py-2.5 text-sm text-amber-900">
          You&apos;ve hit your AI usage limit.{" "}
          <Link href="/app/billing/add-ons" className="font-medium underline">
            Upgrade your AI add-on
          </Link>{" "}
          or{" "}
          <Link href="/app/settings/ai/usage" className="font-medium underline">
            view usage
          </Link>
          .
        </div>
      ) : null}

      <form
        onSubmit={(e) => {
          e.preventDefault();
          send(input);
        }}
        className="flex items-end gap-2 border-t border-brand-border p-3"
      >
        <textarea
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              send(input);
            }
          }}
          rows={1}
          placeholder="Message the assistant…  (Enter to send, Shift+Enter for newline)"
          className="input max-h-32 min-h-[40px] flex-1 resize-none"
          disabled={pending}
        />
        <button
          type="submit"
          disabled={pending || !input.trim()}
          className="btn-primary h-10 w-10 shrink-0 justify-center p-0 disabled:opacity-50"
          aria-label="Send"
        >
          <ArrowUp className="h-4 w-4" />
        </button>
      </form>
    </div>
  );
}
