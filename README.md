# malbox

> Render Malayalam in **any** terminal — transparent half-block painting at
> the natural `--font-size`.

`malbox` rasterizes Malayalam server-side (using a Malayalam-capable font via
sharp/librsvg/Pango), then paints the pixels into the terminal with
24-bit-color half-block characters (`▀ ▄ █`) on a **transparent background**.
The terminal's own background shows through, so it blends with your color
scheme.

Works in any terminal that supports 24-bit color and Unicode block characters
— Windows Terminal, iTerm2, GNOME Terminal, Alacritty, WezTerm, Kitty, and
VS Code's integrated terminal.

---

## Install

```bash
npm install
npm run build
npm install -g .
```

Or run via dev:

```bash
npm run dev -- "മലയാളം"
```

---

## Usage

```bash
malbox "മലയാളം"
malbox "ഞാൻ മലയാളം എഴുതുന്നു" --theme green
malbox "ക്ഷേത്രം" --theme cyber --font-size 128     # bigger = more visible
malbox "കേരളം" --font-size 48                       # smaller
echo "ഹലോ" | malbox --theme amber
```

### Options

| Flag                | Default       | Description                                              |
|---------------------|---------------|----------------------------------------------------------|
| `--theme <name>`    | `dark`        | `dark` `green` `amber` `blue` `white` `cyber`            |
| `--font-size <n>`   | `96`          | The readability knob. Bigger value = bigger output.      |
| `--cols <n>`        | term width    | Soft cap — only resizes down if natural width exceeds it. Pass `0` to disable. |
| `--padding <n>`     | `12`          | Source SVG padding in pixels                             |
| `--font <css>`      | system stack  | Override the CSS font-family list                        |

Output is at the **natural pixel size** produced by `--font-size`. The image
is only scaled down if it would overflow your terminal width (or the
`--cols` value you set). So increasing `--font-size` increases visibility,
period — it no longer shrinks back down.

### Live mode

```bash
malbox live
```

| Key      | Action               |
|----------|----------------------|
| `Ctrl+T` | cycle through themes |
| `Ctrl+L` | clear buffer         |
| `Ctrl+C` | exit                 |

---

## How it works

1. Build an SVG containing the Malayalam text on a **transparent** canvas
   with the foreground color of the chosen theme.
2. Rasterize via sharp/librsvg (uses Pango/HarfBuzz for proper Indic
   shaping).
3. Trim transparent edges.
4. For every 1×2 pixel block, emit one terminal cell:
   - both transparent → space (terminal bg shows through)
   - top ink only     → `▀` with fg = top color
   - bottom ink only  → `▄` with fg = bottom color
   - both ink, same   → `█`
   - both ink, mixed  → `▀` with fg = top, bg = bottom

No background fill is ever emitted unless absolutely needed for a mixed-ink
cell — so most of the output is just `▀ ▄ █` glyphs against your real
terminal background.

---

## License

MIT — see [LICENSE](./LICENSE).
