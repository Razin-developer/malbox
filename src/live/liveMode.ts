import { renderTerminal } from "../renderer/renderTerminal.js";
import { countMalayalam } from "../renderer/textUtils.js";
import { DEFAULTS, type ThemeName } from "../types.js";

const THEME_CYCLE: ThemeName[] = ["dark", "green", "amber", "blue", "white", "cyber"];

const ALT_SCREEN_ON  = "\x1b[?1049h";
const ALT_SCREEN_OFF = "\x1b[?1049l";
const CURSOR_HIDE    = "\x1b[?25l";
const CURSOR_SHOW    = "\x1b[?25h";
const HOME           = "\x1b[H";
const CLEAR          = "\x1b[2J";

interface LiveState {
  buffer: string;
  themeIdx: number;
  rendering: boolean;
  pending: boolean;
  lastError: string;
}

async function paint(state: LiveState): Promise<void> {
  if (state.rendering) {
    state.pending = true;
    return;
  }
  state.rendering = true;
  try {
    const theme = THEME_CYCLE[state.themeIdx];
    const cols = Math.min(process.stdout.columns ?? 80, 100);
    let body = "";
    try {
      body = await renderTerminal(state.buffer || " ", { theme, cols });
      state.lastError = "";
    } catch (err) {
      state.lastError = (err as Error).message;
    }
    const header =
      `\x1b[2mmalbox live · theme=${theme} · len=${state.buffer.length} · ml=${countMalayalam(state.buffer)}\x1b[0m\n` +
      `\x1b[2mCtrl+T theme · Ctrl+L clear · Ctrl+C exit\x1b[0m\n`;
    const errLine = state.lastError ? `\x1b[31m${state.lastError}\x1b[0m\n` : "";
    process.stdout.write(HOME + CLEAR + header + errLine + "\n" + body + "\n");
  } finally {
    state.rendering = false;
    if (state.pending) {
      state.pending = false;
      void paint(state);
    }
  }
}

function quit(): never {
  process.stdout.write(CURSOR_SHOW + ALT_SCREEN_OFF);
  process.exit(0);
}

export function startLive(): void {
  if (!process.stdin.isTTY) {
    process.stderr.write("malbox live: needs an interactive TTY.\n");
    process.exit(1);
  }

  const state: LiveState = {
    buffer: "",
    themeIdx: 0,
    rendering: false,
    pending: false,
    lastError: "",
  };

  process.stdout.write(ALT_SCREEN_ON + CURSOR_HIDE);
  process.on("exit", () => process.stdout.write(CURSOR_SHOW + ALT_SCREEN_OFF));
  process.on("SIGINT", () => quit());

  process.stdin.setRawMode(true);
  process.stdin.resume();
  process.stdin.setEncoding("utf8");
  void paint(state);

  process.stdin.on("data", (chunk: string) => {
    let dirty = false;
    let i = 0;
    while (i < chunk.length) {
      const ch = chunk[i];
      const code = ch.charCodeAt(0);
      if (code === 0x03) quit();
      else if (code === 0x0c) { state.buffer = ""; dirty = true; }
      else if (code === 0x14) { state.themeIdx = (state.themeIdx + 1) % THEME_CYCLE.length; dirty = true; }
      else if (code === 0x7f || code === 0x08) {
        state.buffer = Array.from(state.buffer).slice(0, -1).join("");
        dirty = true;
      } else if (code === 0x0d || code === 0x0a) {
        state.buffer += "\n";
        dirty = true;
      } else if (code === 0x1b) {
        while (i + 1 < chunk.length) {
          i++;
          const c = chunk.charCodeAt(i);
          if (c >= 0x40 && c <= 0x7e) break;
        }
      } else if (code >= 0x20) {
        state.buffer += ch;
        dirty = true;
      }
      i++;
    }
    if (dirty) void paint(state);
  });
}
