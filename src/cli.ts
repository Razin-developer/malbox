#!/usr/bin/env node
import { Command } from "commander";
import { renderTerminal } from "./renderer/renderTerminal.js";
import { startLive } from "./live/liveMode.js";
import { DEFAULTS, type ThemeName } from "./types.js";

interface RenderFlags {
  theme?: ThemeName;
  cols?: string;
  fontSize?: string;
  padding?: string;
  font?: string;
}

const program = new Command();

program
  .name("malbox")
  .description("Render Malayalam in any terminal — transparent half-block painting at the natural --font-size")
  .version("0.4.0");

program
  .argument("[text]", "Malayalam text to render (or pipe via stdin)")
  .option("--theme <name>", "dark | green | amber | blue | white | cyber", DEFAULTS.theme)
  .option("--cols <n>", "max output width in terminal columns (0 = no cap)")
  .option("--font-size <n>", "source SVG font size in pixels — bigger = more readable", String(DEFAULTS.fontSize))
  .option("--padding <n>", "source SVG padding in pixels", String(DEFAULTS.padding))
  .option("--font <css>", "override CSS font-family list")
  .action(async (text: string | undefined, flags: RenderFlags) => {
    const input = text && text.length > 0 ? text : await readStdin();
    if (!input) {
      program.outputHelp();
      process.exit(1);
    }
    try {
      const out = await renderTerminal(input, {
        theme: (flags.theme as ThemeName) ?? DEFAULTS.theme,
        cols: numOrUndef(flags.cols, /*allowZero*/ true),
        fontSize: numOr(flags.fontSize, DEFAULTS.fontSize),
        padding: numOr(flags.padding, DEFAULTS.padding),
        fontFamily: flags.font,
      });
      process.stdout.write(out + "\n");
    } catch (err) {
      process.stderr.write(`malbox: ${(err as Error).message}\n`);
      process.exit(1);
    }
  });

program
  .command("live")
  .description("interactive realtime mode — redraws in place")
  .action(() => startLive());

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
  return Number.isFinite(n) && n > 0 ? n : fallback;
}

function numOrUndef(v: string | undefined, allowZero = false): number | undefined {
  if (v === undefined) return undefined;
  const n = Number(v);
  if (!Number.isFinite(n)) return undefined;
  if (n === 0 && allowZero) return 0;
  return n > 0 ? n : undefined;
}
