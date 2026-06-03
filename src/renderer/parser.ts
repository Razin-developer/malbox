import { isMalayalamChar, normalize } from "./textUtils.js";

/**
 * A grapheme cluster from a segmented Malayalam (or mixed) string.
 *
 *  text       — full cluster string (base consonant(s) + all combining marks)
 *  base       — the leading character, or null for non-Malayalam clusters
 *  marks      — combining marks in left-to-right order
 *  isMalayalam — true when the cluster contains at least one Malayalam char
 */
export interface Cluster {
  text: string;
  base: string | null;
  marks: string[];
  isMalayalam: boolean;
}

// Malayalam virama — U+0D4D — joins adjacent consonants into conjuncts.
const VIRAMA = "്";

/**
 * Returns true for Malayalam combining marks (dependent vowel signs,
 * anusvara, visarga, virama, au length mark, dependent vowel letters).
 *
 * Combining marks in the Malayalam Unicode block:
 *   U+0D00–U+0D03   anusvara / visarga family
 *   U+0D3E–U+0D4D   dependent vowel signs + virama
 *   U+0D55–U+0D57   additional vowel signs
 *   U+0D62–U+0D63   dependent vowel letters (ḷ, ḹ)
 */
function isCombining(ch: string): boolean {
  const cp = ch.codePointAt(0)!;
  return (
    (cp >= 0x0D00 && cp <= 0x0D03) ||
    (cp >= 0x0D3E && cp <= 0x0D4D) ||
    (cp >= 0x0D55 && cp <= 0x0D57) ||
    (cp >= 0x0D62 && cp <= 0x0D63)
  );
}

/**
 * Segment a string into grapheme clusters suitable for glyph generation.
 *
 * Algorithm:
 *  1. NFC-normalise.
 *  2. Walk code points left to right.
 *  3. A base Malayalam character opens a new cluster.
 *  4. Virama immediately absorbed; if the very next char is a consonant it is
 *     also absorbed (conjunct formation) — repeat for multi-level conjuncts.
 *  5. Other combining marks attach to the current cluster.
 *  6. Non-Malayalam / non-combining chars each become their own cluster.
 */
export function segment(input: string): Cluster[] {
  const s = normalize(input);
  const chars = Array.from(s);         // properly handles astral code points
  const clusters: Cluster[] = [];
  let i = 0;

  while (i < chars.length) {
    const ch = chars[i];

    // ── Non-Malayalam: single-char cluster ───────────────────────────────
    if (!isMalayalamChar(ch)) {
      clusters.push({ text: ch, base: null, marks: [], isMalayalam: false });
      i++;
      continue;
    }

    // ── Malayalam: open a new cluster ────────────────────────────────────
    let text = ch;
    const base = ch;
    const marks: string[] = [];
    i++;

    // Absorb combining marks and virama-joined consonants.
    let absorbing = true;
    while (absorbing && i < chars.length) {
      const next = chars[i];

      if (next === VIRAMA) {
        // Virama: look ahead for a consonant to conjoin.
        const afterVirama = chars[i + 1];
        if (afterVirama && isMalayalamChar(afterVirama) && !isCombining(afterVirama)) {
          // Conjunct — swallow virama + following consonant.
          marks.push(next);
          text += next;
          i++;
          text += chars[i];
          i++;
          // Continue — there may be another virama+consonant chain.
        } else {
          // Lone virama (halant) — still a combining mark, just no conjunct.
          marks.push(next);
          text += next;
          i++;
        }
        continue;
      }

      if (isCombining(next)) {
        marks.push(next);
        text += next;
        i++;
        continue;
      }

      // Anything else ends this cluster.
      absorbing = false;
    }

    clusters.push({ text, base, marks, isMalayalam: true });
  }

  return clusters;
}
