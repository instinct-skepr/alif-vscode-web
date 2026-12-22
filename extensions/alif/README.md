# الف — نسخة الويب

[iskepr/AlifExtension](https://github.com/iskepr/AlifExtension) (v0.6.7) rebuilt as a
**web extension** so it can ship as a built-in extension inside a browser build of
Code - OSS.

## One file, CommonJS, on purpose

`src/web.js` is a single CommonJS file and that is not a style choice. In the browser the
extension host runs in a worker that loads the entry file like this
(`src/vs/workbench/api/worker/extHostExtensionService.ts` in VS Code):

```js
initFn = new Function('module', 'exports', 'require', fullSource);
```

`require` there only resolves the built-in modules (`vscode` and a few node shims) through a
fake module registry, and `_loadESMModule()` throws
`ESM modules are not supported in the web worker extension host`. So a sibling-file
`require('./hover')` fails with `Cannot load module`, and `import` does not work at all —
the extension would sit in "Activating..." forever. Everything therefore lives in one file
with one `require('vscode')`.

## What changed from the desktop extension

| Desktop (`main: src/extension.js`) | Here (`browser: src/web.js`) |
| --- | --- |
| `RTL.js` appended `direction: rtl` CSS to `workbench.desktop.main.css` with `fs` and `sudo-prompt` | the RTL command toggles the editor setting `editor.rtlAutoDetect`, which this VS Code build patches in; `configurationDefaults` turns it on for `[alif]` |
| `runAlif.js` spawned `alif <file>` through `child_process` | the command and its shortcut stay, and it explains that running needs a local interpreter |
| hover, formatter, completions, auto-import, diagnostics | unchanged logic, in the same file |
| `sudo-prompt` dependency | dropped, nothing in a browser can use it |

Two fixes while porting:

- `diagnostics.js` called `checkTemplateSyntax()`, whose definition is commented out in the
  original, so the first diagnostics run would have thrown. The call is gone.
- `hoverProvider.js` now returns early when the cursor is not on a word, instead of calling
  `document.getText(undefined)` and reading the whole document.

Added: `الف: افتح مثال` (`alt+shift+a`), which opens an untitled Alif document. A browser
build has no folder to open, so this is how the language support is visible straight away.

Everything else — grammar, snippets, theme, icon theme, menus, keybinding — is the original
manifest, minus the desktop-only `alif.previewScripts` contribution.
