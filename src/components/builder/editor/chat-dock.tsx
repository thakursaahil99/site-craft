"use client";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { ChevronUp, Mic, SendHorizontal, Sparkles, Square } from "lucide-react";
import { useI18n } from "@/components/providers";
import { cn } from "@/lib/cn";
import { LANGUAGES } from "@/lib/i18n/languages";
import { useSpeech } from "../use-speech";

export type ChatMessage = { id: number; role: "user" | "ai"; text: string; error?: boolean };

const SUGGESTION_KEYS = ["sg.1", "sg.2", "sg.3", "sg.4", "sg.5", "sg.6"] as const;

/** "Tell SiteCraft what to change" — a bottom sheet that expands to show the conversation. */
export function ChatDock({ messages, busy, onSend }: { messages: ChatMessage[]; busy: boolean; onSend: (text: string) => void }) {
  const { t, lang } = useI18n();
  const [text, setText] = useState("");
  const [open, setOpen] = useState(false);
  const [focused, setFocused] = useState(false);
  const list = useRef<HTMLDivElement>(null);
  const speech = useSpeech(LANGUAGES[lang].speech, (phrase) => setText((current) => `${current}${current ? " " : ""}${phrase}`));
  const last = messages[messages.length - 1];

  useEffect(() => {
    list.current?.scrollTo({ top: list.current.scrollHeight, behavior: "smooth" });
  }, [messages, open]);

  function send(value = text) {
    const instruction = value.trim();
    if (!instruction || busy) return;
    speech.stop();
    onSend(instruction);
    setText("");
  }

  const showSuggestions = (focused || open) && !text && !busy;

  return (
    <div className="safe-bottom fixed inset-x-0 bottom-0 z-30">
      {/* Latest AI reply floats above the dock when collapsed */}
      <AnimatePresence>
        {!open && last?.role === "ai" && (
          <motion.button
            key={last.id}
            onClick={() => setOpen(true)}
            initial={{ opacity: 0, y: 16, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8 }}
            className={cn("mx-auto mb-2 flex w-fit max-w-[calc(100%-2rem)] items-center gap-2 rounded-2xl px-4 py-2.5 text-left text-sm font-medium shadow-card", last.error ? "bg-danger text-white" : "bg-ink text-white")}
          >
            <Sparkles className="size-4 shrink-0 text-amber" />
            <span className="line-clamp-2">{last.text}</span>
          </motion.button>
        )}
      </AnimatePresence>

      <motion.div layout className="mx-auto max-w-2xl rounded-t-[1.75rem] bg-white px-4 pt-2 shadow-[0_-16px_50px_-20px_rgb(20_18_31/0.35)] ring-1 ring-line">
        <button onClick={() => setOpen(!open)} className="mx-auto flex h-6 w-full items-center justify-center" aria-expanded={open} aria-label={t("editor.chatTitle")}>
          <motion.span animate={{ rotate: open ? 180 : 0 }}>
            <ChevronUp className="size-5 text-ink-3" />
          </motion.span>
        </button>

        <AnimatePresence initial={false}>
          {open && (
            <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ type: "spring", stiffness: 300, damping: 32 }} className="overflow-hidden">
              <p className="px-1 pb-2 font-display text-lg font-bold">{t("editor.chatTitle")}</p>
              <div ref={list} className="max-h-[40dvh] space-y-2 overflow-y-auto px-1 pb-3">
                {messages.length === 0 && <p className="py-4 text-center text-sm text-ink-3">✦ {t("editor.suggestions")}…</p>}
                {messages.map((message) => (
                  <motion.div
                    key={message.id}
                    initial={{ opacity: 0, y: 10, scale: 0.96 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    className={cn(
                      "w-fit max-w-[85%] rounded-2xl px-3.5 py-2 text-sm",
                      message.role === "user" ? "ml-auto rounded-br-md bg-brand text-white" : message.error ? "rounded-bl-md bg-danger/10 text-danger" : "rounded-bl-md bg-paper-2 text-ink",
                    )}
                  >
                    {message.text}
                  </motion.div>
                ))}
                {busy && (
                  <div className="flex w-fit items-center gap-1 rounded-2xl rounded-bl-md bg-paper-2 px-4 py-3" aria-label={t("editor.thinking")}>
                    {[0, 1, 2].map((dot) => (
                      <motion.span key={dot} className="size-1.5 rounded-full bg-ink-3" animate={{ y: [0, -4, 0] }} transition={{ duration: 0.7, repeat: Infinity, delay: dot * 0.15 }} />
                    ))}
                  </div>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <AnimatePresence>
          {showSuggestions && (
            <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
              <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 pb-2.5">
                {SUGGESTION_KEYS.map((key, i) => {
                  const suggestion = t(key);
                  return (
                  <motion.button
                    key={suggestion}
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.04 }}
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={() => send(suggestion)}
                    className="shrink-0 rounded-full bg-brand-50 px-3.5 py-2 text-[0.82rem] font-semibold whitespace-nowrap text-brand"
                  >
                    {suggestion}
                  </motion.button>
                  );
                })}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <form
          onSubmit={(event) => {
            event.preventDefault();
            send();
          }}
          className="flex items-center gap-2 pb-1"
        >
          <div className={cn("relative flex h-13 flex-1 items-center rounded-2xl bg-paper-2 ring-1 transition", focused ? "ring-2 ring-brand" : "ring-transparent")}>
            <Sparkles className="ml-3.5 size-4.5 shrink-0 text-brand" />
            <input
              value={speech.listening && speech.interim ? `${text} ${speech.interim}` : text}
              onChange={(event) => setText(event.target.value)}
              onFocus={() => setFocused(true)}
              onBlur={() => setFocused(false)}
              placeholder={speech.listening ? t("wizard.listening") : t("editor.chatPlaceholder")}
              maxLength={800}
              enterKeyHint="send"
              className="h-full min-w-0 flex-1 bg-transparent px-2.5 text-[0.95rem] outline-none placeholder:text-ink-3"
              aria-label={t("editor.chatTitle")}
            />
            {speech.supported && (
              <button type="button" onClick={speech.listening ? speech.stop : speech.start} className={cn("mr-1.5 grid size-10 place-items-center rounded-xl transition", speech.listening ? "bg-danger text-white" : "text-ink-2 hover:bg-white")} aria-label={speech.listening ? t("wizard.listening") : t("wizard.tapToSpeak")}>
                {speech.listening ? (
                  <motion.span animate={{ scale: [1, 1.2, 1] }} transition={{ duration: 1, repeat: Infinity }}>
                    <Square className="size-4 fill-current" />
                  </motion.span>
                ) : (
                  <Mic className="size-5" />
                )}
              </button>
            )}
          </div>
          <motion.button whileTap={{ scale: 0.9 }} type="submit" disabled={!text.trim() || busy} className="grid size-13 shrink-0 place-items-center rounded-2xl bg-brand text-white shadow-glow transition disabled:bg-ink-3/40 disabled:shadow-none" aria-label={t("g.send")}>
            {busy ? (
              <motion.span animate={{ rotate: 360 }} transition={{ duration: 1, repeat: Infinity, ease: "linear" }}>
                <Sparkles className="size-5" />
              </motion.span>
            ) : (
              <SendHorizontal className="size-5" />
            )}
          </motion.button>
        </form>
      </motion.div>
    </div>
  );
}
