#!/usr/bin/env node
import { Command } from "commander";
import { renderMalbox } from "./renderer/render.js";
import { DEFAULTS, type ThemeName } from "./types.js";

interface RenderFlags {
  theme?: string;
  bold?: boolean;
  color?: boolean;   // Commander sets this to false when --no-color is passed
  letterSpacing?: string;
}

const program = new Command();

program
  .name("malbox")
  .description("Render Malayalam text as rounded box-drawing glyphs in any terminal")
  .version("0.4.0");

program
  .argument("[text]", "Malayalam text to render (or pipe via stdin)")
  .option("--theme <name>", "dark | green | amber | blue | white | cyber | none", DEFAULTS.theme)
  .option("--bold", "render in bold", false)
  .option("--no-color", "disable ANSI colour")
  .option("--letter-spacing <n>", "spaces between glyph blocks", String(DEFAULTS.letterSpacing))
  .action(async (text: string | undefined, flags: RenderFlags) => {
    const input = text && text.length > 0 ? text : await readStdin();
    if (!input) {
      program.outputHelp();
      process.exit(1);
    }
    try {
      const out = renderMalbox(input, {
        theme:         (flags.theme as ThemeName) ?? DEFAULTS.theme,
        bold:          flags.bold ?? false,
        color:         flags.color !== false,
        letterSpacing: numOr(flags.letterSpacing, DEFAULTS.letterSpacing),
      });
      process.stdout.write(out + "\n");
    } catch (err) {
      process.stderr.write(`malbox: ${(err as Error).message}\n`);
      process.exit(1);
    }
  });

program.parseAsync(process.argv).catch((err) => {
  process.stderr.write(`malbox: ${err?.message ?? err}\n`);
  process.exit(1);
});

async function readStdin(): Promise<string> {
  if (process.stdin.isTTY) return "";
  const chunks: Buffer[] = [];
  for await (const chunk of process.stdin) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  }
  return Buffer.concat(chunks).toString("utf8").replace(/\r?\n$/, "");
}

function numOr(v: string | undefined, fallback: number): number {
  if (v === undefined) return fallback;
  const n = Number(v);
  return Number.isFinite(n) && n >= 0 ? n : fallback;
}
