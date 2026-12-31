"use client";

import { motion, AnimatePresence } from "framer-motion";
import { LYRIC_LINES, type LyricLine } from "../lyrics";

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));

// How long the previous pill stays stacked above the active one (seconds)
const LINGER = 0.9;

// Typewriter finishes within the first part of the line, never longer than 2.4s
function typingDuration(line: LyricLine) {
  return Math.min(2.4, Math.max(0.5, (line.end - line.start) * 0.45));
}

// ─── Single lyric pill ────────────────────────────────────────────────────────
function LyricPill({
  line,
  active,
  progress,
  currentTime,
  lightning,
  centered = false,
}: {
  line:        LyricLine;
  active:      boolean;
  progress:    number; // 0..1 through the line
  currentTime: number;
  lightning:   boolean;
  centered?:   boolean;
}) {
  const isLeft = line.side === "left";

  // Typing is derived from audio time, so pausing freezes it and seeking lands mid-word
  const elapsed    = currentTime - line.start;
  const typeDur    = typingDuration(line);
  const typedCount = active
    ? Math.max(0, Math.min(line.text.length, Math.floor((elapsed / typeDur) * line.text.length)))
    : line.text.length;
  const typed    = line.text.slice(0, typedCount);
  const isTyping = active && typedCount < line.text.length;

  const textCol = lightning ? "#ffffff" : "rgba(255,255,255,0.96)";

  const pillBg     = "rgba(3,2,12,0.62)";
  const pillBorder = lightning ? "rgba(255,255,255,0.55)" : "rgba(255,255,255,0.20)";

  const glowShadow = lightning
    ? "0 0 28px rgba(255,255,255,0.55), 0 4px 20px rgba(0,0,0,0.9)"
    : "0 4px 22px rgba(0,0,0,0.88)";

  const cursorColor = "#D32F2F";
  const accent      = lightning ? "#ffffff" : "#D32F2F";

  return (
    <motion.div
      layout
      initial={{ opacity: 0, x: isLeft ? -55 : 55, scale: 0.88, filter: "blur(8px)" }}
      animate={{
        opacity: active ? 1 : 0.42,
        x: 0,
        scale: active ? 1 : 0.94,
        filter: active ? "blur(0px)" : "blur(0.75px)",
      }}
      exit={{ opacity: 0, y: -22, scale: 0.95, filter: "blur(5px)" }}
      transition={{ duration: active ? 0.65 : 0.45, ease: [0.22, 1, 0.36, 1] }}
      className="w-full"
      style={{ textAlign: centered ? "center" : isLeft ? "right" : "left" }}
    >
      <div
        className="relative w-full overflow-hidden"
        style={{
          background:           pillBg,
          border:               `1px solid ${pillBorder}`,
          borderRadius:         "3px",
          padding:              "clamp(10px, 1.2vw, 12px) clamp(14px, 1.6vw, 20px) clamp(11px, 1.4vw, 14px)",
          backdropFilter:       "blur(18px)",
          WebkitBackdropFilter: "blur(18px)",
          boxShadow:            glowShadow,
          transition:           "border-color 0.12s, box-shadow 0.12s",
        }}
      >
        <span
          style={{
            fontFamily:    "var(--font-cormorant)",
            fontSize:      "clamp(1.15rem, 1.8vw + 0.7rem, 2.15rem)",
            fontWeight:    300,
            fontStyle:     "italic",
            color:         textCol,
            textShadow:    lightning
              ? "0 0 14px rgba(255,255,255,0.85)"
              : "0 2px 10px rgba(0,0,0,0.92)",
            letterSpacing: "0.01em",
            lineHeight:    1.25,
            transition:    "color 0.1s, text-shadow 0.1s",
            wordBreak:     "break-word",
            overflowWrap:  "anywhere",
          }}
        >
          {typed}
          {active && (
            <motion.span
              animate={isTyping ? { opacity: 1 } : { opacity: [1, 0] }}
              transition={
                isTyping
                  ? { duration: 0.08 }
                  : { duration: 0.55, repeat: Infinity, repeatType: "reverse", ease: "easeInOut" }
              }
              style={{ color: cursorColor, fontStyle: "normal", fontWeight: 400 }}
            >
              |
            </motion.span>
          )}
        </span>

        {/* Line progress */}
        <div
          className="absolute left-0 bottom-0 w-full"
          style={{ height: "2px", background: "rgba(255,255,255,0.07)" }}
        >
          <motion.div
            className="h-full w-full"
            style={{
              background: accent,
              boxShadow: `0 0 8px ${accent}`,
              transformOrigin: "left",
            }}
            animate={{ scaleX: progress }}
            transition={{ duration: 0.12, ease: "linear" }}
          />
        </div>
      </div>
    </motion.div>
  );
}

// ─── Column ───────────────────────────────────────────────────────────────────
function LyricColumn({
  side,
  currentTime,
  lightning,
}: {
  side:        "left" | "right";
  currentTime: number;
  lightning:   boolean;
}) {
  const sideLines = LYRIC_LINES.filter(l => l.side === side);

  // Last line on this side that has started
  let activeIdx = -1;
  for (let i = 0; i < sideLines.length; i++) {
    if (currentTime >= sideLines[i].start) activeIdx = i;
    else break;
  }

  const items: { line: LyricLine; active: boolean; progress: number }[] = [];
  if (activeIdx >= 0) {
    const cur = sideLines[activeIdx];
    const curActive = currentTime < cur.end;
    const prev = activeIdx > 0 ? sideLines[activeIdx - 1] : null;

    // Keep the previous pill briefly stacked above the new one
    if (curActive && prev && currentTime - prev.end < LINGER) {
      items.push({ line: prev, active: false, progress: 1 });
    }
    // When the line has ended but the next one hasn't started yet, keep it
    // dimmed in place so the column never collapses mid-phrase
    items.push({
      line: cur,
      active: curActive,
      progress: curActive ? clamp01((currentTime - cur.start) / (cur.end - cur.start)) : 1,
    });
  }

  return (
    <div
      className="flex flex-col gap-3 w-full"
      style={{
        alignItems:     side === "left" ? "flex-end" : "flex-start",
        justifyContent: "center",
        minHeight:      "260px",
      }}
    >
      <AnimatePresence mode="popLayout">
        {items.map(({ line, active, progress }) => (
          <LyricPill
            key={line.id}
            line={line}
            active={active}
            progress={progress}
            currentTime={currentTime}
            lightning={lightning}
          />
        ))}
      </AnimatePresence>
    </div>
  );
}

// ─── Export ───────────────────────────────────────────────────────────────────
export function LyricSlider({
  side,
  currentTime,
  lightning,
}: {
  side:        "left" | "right";
  currentTime: number;
  lightning:   boolean;
}) {
  return (
    <LyricColumn
      side={side}
      currentTime={currentTime}
      lightning={lightning}
    />
  );
}

// Single centered line for phones / narrow screens
export function LyricMobile({
  currentTime,
  lightning,
}: {
  currentTime: number;
  lightning:   boolean;
}) {
  let idx = -1;
  for (let i = 0; i < LYRIC_LINES.length; i++) {
    if (currentTime >= LYRIC_LINES[i].start) idx = i;
    else break;
  }

  return (
    <div className="w-full flex justify-center" style={{ minHeight: "72px" }}>
      <div className="w-full max-w-[460px]">
        <AnimatePresence mode="popLayout" initial={false}>
          {idx >= 0 && (() => {
            const line = LYRIC_LINES[idx];
            const active = currentTime < line.end;
            const progress = active
              ? clamp01((currentTime - line.start) / (line.end - line.start))
              : 1;
            return (
              <LyricPill
                key={line.id}
                line={line}
                active={active}
                progress={progress}
                currentTime={currentTime}
                lightning={lightning}
                centered
              />
            );
          })()}
        </AnimatePresence>
      </div>
    </div>
  );
}
