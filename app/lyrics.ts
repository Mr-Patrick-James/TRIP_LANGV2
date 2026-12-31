// ─── Lyric sheet ───────────────────────────────────────────────────────────────
// Edit freely. `start` / `end` are seconds in the YouTube video (oXEyW4rA4Z8,
// 3:50) and already sit where each line is sung — keep them if you only swap
// the wording. The text below is original placeholder copy; replace it with
// lines you own the rights to.
//
// One entry per line, in order. `side` picks the column that shows the pill
// ("left" / "right"); entries alternate in pairs so both columns stay in motion.

export interface LyricLine {
  id:    number;
  text:  string;
  start: number; // real video second
  end:   number; // real video second
  side:  "left" | "right";
}

export const LYRIC_LINES: LyricLine[] = [
  // ── VERSE 1 (0:04 – 0:30) ─────────────────────────────────────────
  { id:  1, text: "Summer after high school, when we first met",        start:   3.74, end:   7.20, side: "left"  },
  { id:  2, text: "We'd make out in your Mustang to Radiohead",        start:   7.20, end:  10.76, side: "left"  },
  { id:  3, text: "And on my eighteenth birthday, we got matching tattoos",start:  10.76, end:  17.70, side: "right" },
  { id:  4, text: "Used to steal your parents' liquor and climb to the roof",    start:  17.70, end:  21.59, side: "right" },
  { id:  5, text: "Talked about our future like we had a clue",          start:  21.59, end:  25.20, side: "left"  },
  { id:  6, text: "Never planned that one day I'd be losing you",     start:  25.20, end:  30.52, side: "left"  },

  // ── CHORUS 1 (0:30 – 1:01) ────────────────────────────────────────
  { id:  7, text: "sIn another life, I would be your girl", start:  30.52, end:  37.52, side: "right" },
  { id:  8, text: "We'd keep all our promises, be us against the world",   start:  37.52, end:  44.82, side: "right" },
  { id:  9, text: "In another life, I would make you stay", start:  44.82, end:  51.79, side: "left"  },
  { id: 10, text: "So I don't have to say you were the one that got away",  start:  51.79, end:  58.88, side: "left"  },
  { id: 11, text: "The one that got away",                      start:  58.88, end:  62.79, side: "right" },

  // ── VERSE 2 (1:01 – 1:28) ─────────────────────────────────────────
  { id: 12, text: "I was June, and you were my Johnny Cash",              start:  62.79, end:  66.23, side: "right" },
  { id: 13, text: "Never one without the other, we made a pact",                    start:  66.23, end:  69.92, side: "left"  },
  { id: 14, text: "Sometimes when I miss you, I put those records on, whoa",      start:  69.92, end:  76.93, side: "left"  },
  { id: 15, text: "Someone said you had your tattoo removed",           start:  76.93, end:  80.81, side: "right" },
  { id: 16, text: "Saw you downtown, singing the blues",             start:  80.81, end:  84.42, side: "right" },
  { id: 17, text: "It's time to face the music, I'm no longer your muse",           start:  84.42, end:  89.50, side: "left"  },

  // ── CHORUS 2 (1:31 – 2:00) ────────────────────────────────────────
  { id: 18, text: "But in another life, I would be your girl", start:  89.50, end:  96.72, side: "left"  },
  { id: 19, text: "We'd keep all our promises, be us against the world",   start:  96.72, end: 104.01, side: "right" },
  { id: 20, text: "In another life, I would make you stay", start: 104.01, end: 110.89, side: "right" },
  { id: 21, text: "So I don't have to say you were the one that got away",  start: 110.89, end: 118.16, side: "left"  },
  { id: 22, text: "The one that got away",                      start: 118.16, end: 121.72, side: "left"  },

  // ── POST-CHORUS (2:00 – 2:15) ─────────────────────────────────────
  { id: 23, text: "The one",                          start: 121.72, end: 125.31, side: "right" },
  { id: 24, text: "The one",                           start: 125.31, end: 128.79, side: "right" },
  { id: 25, text: "The one",                         start: 128.79, end: 132.33, side: "left"  },
  { id: 26, text: "The one that got away",                              start: 132.33, end: 135.74, side: "left"  },

  // ── BRIDGE (2:15 – 2:40) ──────────────────────────────────────────
  { id: 27, text: "All this money can't buy me a time machine, no",  start: 135.74, end: 143.23, side: "right" },
  { id: 28, text: "Can't replace you with a million rings, no", start: 143.23, end: 150.29, side: "right" },
  { id: 29, text: "I should've told you what you meant to me, whoa",   start: 150.29, end: 157.51, side: "left"  },
  { id: 30, text: "'Cause now I pay the price",                           start: 157.51, end: 161.25, side: "left"  },

  // ── FINAL CHORUS (2:43 – 3:09) ────────────────────────────────────
  { id: 31, text: "In another life, I would be your girl", start: 161.25, end: 168.34, side: "right" },
  { id: 32, text: "We'd keep all our promises, be us against the world",   start: 168.34, end: 175.59, side: "right" },
  { id: 33, text: "In another life, I would make you stay", start: 175.59, end: 182.59, side: "left"  },
  { id: 34, text: "So I don't have to say you were the one that got away",  start: 182.59, end: 189.75, side: "left"  },
  { id: 35, text: "The one that got away",                      start: 189.75, end: 193.54, side: "right" },

  // ── OUTRO (3:09 – 3:50) ───────────────────────────────────────────
  { id: 36, text: "The one (The one)",                 start: 193.54, end: 196.88, side: "right" },
  { id: 37, text: "The one (The one)",                 start: 196.88, end: 200.49, side: "left"  },
  { id: 38, text: "The one (The one)",                     start: 200.49, end: 204.36, side: "left"  },
  { id: 39, text: "In another life, I would make you stay",          start: 204.36, end: 211.29, side: "right" },
  { id: 40, text: "So I don't have to say you were the one that got away",         start: 211.29, end: 218.42, side: "right" },
  { id: 41, text: "that got away",                            start: 218.42, end: 221.60, side: "left"  },
];
