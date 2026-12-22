// Web (browser) entry point for the Alif extension.
//
// The desktop extension in iskepr/AlifExtension writes CSS into the installed
// workbench stylesheet and spawns the `alif` runtime through child_process.
// Neither is possible in a browser, so this build keeps everything that only
// needs the extension API (language features) and replaces those two with the
// equivalents the web workbench can actually do:
//
//   - RTL  -> toggles the editor.rtlAutoDetect setting (patched into this build)
//   - run  -> explains that the runtime is local-only, instead of failing silently

import * as vscode from 'vscode';
import { registerHoverProvider } from './hover.js';
import { registerFormatter } from './formatter.js';
import { showAllWords } from './completions.js';
import { registerAutoImport } from './autoImport.js';
import { registerDiagnostics } from './diagnostics.js';
import { registerRtlCommand } from './rtl.js';
import { registerRunCommand } from './run.js';
import { registerSampleCommand } from './sample.js';

export function activate(context) {
	context.subscriptions.push(registerHoverProvider());
	context.subscriptions.push(registerFormatter());
	context.subscriptions.push(showAllWords(context));
	context.subscriptions.push(registerAutoImport(context));
	registerDiagnostics(context);
	context.subscriptions.push(registerRtlCommand(context));
	context.subscriptions.push(registerRunCommand());
	context.subscriptions.push(registerSampleCommand());
}

export function deactivate() { }
