"use client";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Check, Mic, MessageCircle, Send, Sparkles } from "lucide-react";
import { useEffect, useState } from "react";

/**
 * A looping, scripted demo of the whole product inside a phone:
 * speak → AI crafts the site → "colour green kar do" → published.
 */

const SCRIPT = "Mera cafe Chai Adda hai, Indore mein. Masala chai ₹20, bun maska ₹30…";
const STAGES = ["speak", "craft", "site", "chat", "publish"] as const;
type Stage = (typeof STAGES)[number];
const DURATION: Record<Stage, number> = { speak: 3600, craft: 1900, site: 2600, chat: 2600, publish: 3000 };

const MENU = [
  { name: "Masala chai", price: "₹20" },
  { name: "Bun maska", price: "₹30" },
  { name: "Poha jalebi", price: "₹40" },
];

/** Types the transcript out; remounts (and restarts) every time the "speak" stage begins. */
function Typewriter({ text }: { text: string }) {
  const [typed, setTyped] = useState(0);
  useEffect(() => {
    const interval = window.setInterval(() => setTyped((n) => (n >= text.length ? n : n + 2)), 45);
    return () => window.clearInterval(interval);
  }, [text]);
  return (
    <p className="min-h-[4.5rem] text-left text-[0.82rem] leading-relaxed font-medium text-ink-2">
      {text.slice(0, typed)}
      <span className="ml-0.5 inline-block h-3.5 w-0.5 animate-pulse bg-brand align-middle" />
    </p>
  );
}

export function HeroDemo() {
  const reduce = useReducedMotion();
  const [stage, setStage] = useState<Stage>(reduce ? "site" : "speak");

  useEffect(() => {
    if (reduce) return;
    const timer = window.setTimeout(() => setStage((current) => STAGES[(STAGES.indexOf(current) + 1) % STAGES.length]), DURATION[stage]);
    return () => window.clearTimeout(timer);
  }, [stage, reduce]);

  const green = stage === "chat" || stage === "publish";
  const primary = green ? "#1f6f4a" : "#5b3a29";
  const showSite = stage === "site" || stage === "chat" || stage === "publish";

  return (
    <div className="relative mx-auto w-[min(19rem,78vw)]">
      {/* Phone */}
      <motion.div
        initial={{ opacity: 0, y: 40, rotate: -4 }}
        animate={{ opacity: 1, y: 0, rotate: -2.5 }}
        transition={{ duration: 1, ease: [0.16, 1, 0.3, 1], delay: 0.2 }}
        className="relative aspect-[9/18.5] rounded-[2.6rem] bg-ink p-2.5 shadow-[0_40px_80px_-30px_rgb(20_18_31/0.55),inset_0_0_0_2px_rgb(255_255_255/0.08)]"
      >
        <div className="absolute top-3.5 left-1/2 z-20 h-5 w-20 -translate-x-1/2 rounded-full bg-ink" />
        <div className="relative h-full overflow-hidden rounded-[2.1rem] bg-paper">
          <AnimatePresence mode="wait">
            {stage === "speak" && (
              <motion.div key="speak" className="flex h-full flex-col items-center justify-center gap-6 px-5 text-center" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, scale: 0.95 }}>
                <p className="text-[0.7rem] font-bold tracking-[0.18em] text-ink-3 uppercase">Bol ke batao</p>
                <div className="relative grid size-20 place-items-center">
                  {[0, 1, 2].map((ring) => (
                    <motion.span
                      key={ring}
                      className="absolute inset-0 rounded-full bg-brand/25"
                      animate={{ scale: [1, 1.9], opacity: [0.5, 0] }}
                      transition={{ duration: 1.8, repeat: Infinity, delay: ring * 0.6, ease: "easeOut" }}
                    />
                  ))}
                  <span className="relative grid size-20 place-items-center rounded-full bg-brand text-white shadow-glow">
                    <Mic className="size-8" />
                  </span>
                </div>
                <div className="flex h-6 items-end gap-1">
                  {Array.from({ length: 14 }).map((_, i) => (
                    <motion.span key={i} className="w-1 rounded-full bg-brand/70" animate={{ height: [6, 8 + ((i * 7) % 18), 6] }} transition={{ duration: 0.6 + (i % 4) * 0.12, repeat: Infinity, ease: "easeInOut" }} />
                  ))}
                </div>
                <Typewriter text={SCRIPT} />
              </motion.div>
            )}

            {stage === "craft" && (
              <motion.div key="craft" className="flex h-full flex-col gap-3 p-4 pt-12" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                <div className="flex items-center gap-2 text-[0.75rem] font-bold text-brand">
                  <motion.span animate={{ rotate: 360 }} transition={{ duration: 1.4, repeat: Infinity, ease: "linear" }}>
                    <Sparkles className="size-4" />
                  </motion.span>
                  Crafting your homepage…
                </div>
                <div className="skeleton h-32 rounded-2xl" />
                <div className="skeleton h-5 w-3/4 rounded-lg" />
                <div className="skeleton h-4 w-1/2 rounded-lg" />
                <div className="mt-2 grid gap-2">
                  {[0, 1, 2].map((i) => (
                    <div key={i} className="skeleton h-9 rounded-xl" />
                  ))}
                </div>
              </motion.div>
            )}

            {showSite && (
              <motion.div key="site" className="h-full" initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}>
                <motion.div className="relative h-[42%] overflow-hidden px-4 pt-11 text-white" animate={{ backgroundColor: primary }} transition={{ duration: 0.8 }}>
                  <motion.div className="absolute -top-6 -right-8 size-28 rounded-full bg-amber/80" animate={{ y: [0, -8, 0] }} transition={{ duration: 4, repeat: Infinity }} />
                  <p className="relative text-[0.6rem] font-bold tracking-[0.2em] uppercase opacity-80">Indore · Since 1998</p>
                  <motion.h3 className="relative mt-1 font-display text-[1.7rem] leading-none font-extrabold" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 }}>
                    Chai Adda
                  </motion.h3>
                  <motion.p className="relative mt-1.5 text-[0.72rem] opacity-90" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.4 }}>
                    Garam chai, garam baatein.
                  </motion.p>
                  <motion.span className="relative mt-3 inline-flex items-center gap-1 rounded-full bg-white px-3 py-1.5 text-[0.65rem] font-bold" animate={{ color: primary }} initial={{ opacity: 0, scale: 0.8 }} whileInView={{ opacity: 1, scale: 1 }}>
                    <MessageCircle className="size-3" /> WhatsApp us
                  </motion.span>
                </motion.div>
                <div className="space-y-2 p-4">
                  <p className="text-[0.62rem] font-bold tracking-[0.18em] text-ink-3 uppercase">Menu</p>
                  {MENU.map((item, i) => (
                    <motion.div key={item.name} className="flex items-center gap-2 rounded-xl bg-white px-3 py-2 text-[0.75rem] shadow-soft" initial={{ opacity: 0, x: -16 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.5 + i * 0.12 }}>
                      <span className="grid size-3 place-items-center rounded-[3px] border-[1.5px] border-[#1a8a3c]">
                        <span className="size-1.5 rounded-full bg-[#1a8a3c]" />
                      </span>
                      <span className="font-semibold">{item.name}</span>
                      <span className="flex-1 border-b border-dotted border-ink/20" />
                      <motion.span className="font-bold" animate={{ color: primary }}>
                        {item.price}
                      </motion.span>
                    </motion.div>
                  ))}
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Chat bubble: "colour green kar do" */}
          <AnimatePresence>
            {stage === "chat" && (
              <motion.div className="absolute inset-x-3 bottom-3 flex items-center gap-2 rounded-2xl bg-white p-2 pl-3 shadow-card" initial={{ y: 60, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 60, opacity: 0 }} transition={{ type: "spring", damping: 22 }}>
                <span className="flex-1 text-[0.75rem] font-medium">colour green kar do 🌿</span>
                <span className="grid size-8 place-items-center rounded-xl bg-brand text-white">
                  <Send className="size-3.5" />
                </span>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </motion.div>

      {/* Published chip */}
      <AnimatePresence>
        {stage === "publish" && (
          <motion.div
            className="absolute -bottom-5 left-1/2 z-30 flex -translate-x-1/2 items-center gap-2 rounded-full bg-ink py-2 pr-4 pl-2 text-xs font-semibold whitespace-nowrap text-white shadow-card"
            initial={{ opacity: 0, y: 20, scale: 0.8 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.9 }}
            transition={{ type: "spring", stiffness: 400, damping: 20 }}
          >
            <span className="grid size-6 place-items-center rounded-full bg-success">
              <Check className="size-3.5" />
            </span>
            Live at chaiadda.sitecraftai.in
          </motion.div>
        )}
      </AnimatePresence>

      {/* Confetti-ish sparks on publish */}
      <AnimatePresence>
        {stage === "publish" &&
          Array.from({ length: 10 }).map((_, i) => (
            <motion.span
              key={i}
              className="absolute bottom-10 left-1/2 z-20 size-2 rounded-sm"
              style={{ background: i % 2 ? "#FFB020" : "#3B2FDB" }}
              initial={{ x: 0, y: 0, opacity: 1, rotate: 0 }}
              animate={{ x: Math.cos((i / 10) * Math.PI * 2) * 120, y: Math.sin((i / 10) * Math.PI * 2) * 90 - 60, opacity: 0, rotate: 180 }}
              transition={{ duration: 1.1, ease: "easeOut" }}
            />
          ))}
      </AnimatePresence>
    </div>
  );
}
