# Changelog

## [0.8.0] - 2026-12-24

### Added
- "Alif: تشغيل الملف" runs the active file. In the browser it runs on the playground server over its WebSocket: output in an "الف" panel, `ادخل()` asks for a line, errors jump to the line the server names, and a separator marks each run. On the desktop it runs the local interpreter from `alif.interpreterPath` (or `alif` on PATH) in a terminal, and says so instead of falling back to the server when there is none.
- "Alif: إيقاف التشغيل" stops the browser run by closing the socket.

## [0.7.0] - 2026-12-23

First release meant for the Open VSX listing.

### Added
- `LICENSE` (MIT), matching the manifest.
- A 256x256 icon, so the listing is not a blank tile.
- `CHANGELOG.md`, `homepage`, `bugs`, and `repository` pointing at this repo.
- README with a screenshot, what the extension does, and how to use it.
- Hover documentation for the keywords and built-ins that were missing: `طول`, `مدى`, `نهاية`, `حاول`, `خلل`, `من`, `الرياضيات`, `صح`, `خطأ`, `.هذا`.
- Hover now finds member functions too: `.اضف`, `.امسح`, `.ادرج`, `.مفاتيح` (they were unreachable before).
- Signature help for the built-ins, `(` and `,` as triggers.
- Keyword completion next to the words already in the file.
- "Alif: معاينة من اليمين لليسار": a preview panel that lays out every line by its own direction. This is what makes RTL usable in a stock VS Code, where `editor.rtlAutoDetect` does not exist.
- "Alif: نسّق الملف" command.
- Status bar item: RTL state, or a shortcut to the preview when the patched build is not there.
- `alif.interpreterPath` setting.
- A wider snippet library: try/catch, formatted strings, arrays, a full program.
- Language configuration: word pattern, bracket pairs, folding markers, auto-closing for `م"`, and real indentation rules based on the block keywords instead of a trailing colon.

### Changed
- The extension no longer writes the editor's global chrome into `configurationDefaults`. Installing it from a marketplace used to turn off tabs, move the activity bar, change the theme and turn on autosave for every file in the editor. Those defaults now belong to the app build (`app.defaults.json`, merged into the built-in copy by the workflow); the extension only sets `[alif]`-scoped editor defaults.
- Diagnostics are debounced (250 ms) instead of running a full-document scan on every keystroke, and the heuristic indentation check is a warning, not an error.
- Word completion caches its word list per document version instead of re-scanning the whole file on every keystroke.
- The formatter no longer adds 4 spaces before `ارجع`/`استمر` on every run. It was not idempotent: saving twice indented those lines twice. It now only trims trailing whitespace and collapses blank lines, so running it twice changes nothing.
- The run command opens a terminal and runs `alif <file>` on desktop. In the browser it says why it cannot, once, instead of failing.
- The RTL command says plainly that per-line RTL needs the patched build, and does not write an unknown setting into `settings.json`.
- One-time notice on first activation when the editor has no `editor.rtlAutoDetect`, instead of a warning every time the command is used.

### Fixed
- `showAllWords` registered its provider twice.
- The hover provider threw on `.مفاتيح()`-style entries it could never reach.

## [0.6.7] - 2025

- Web build of the desktop extension: one CommonJS file, `editor.rtlAutoDetect` instead of CSS injection, no `child_process`.
