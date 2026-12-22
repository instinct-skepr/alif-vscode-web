// Desktop Alif injected `direction: rtl` CSS into workbench.desktop.main.css.
// In the browser there is no file to patch, so the command flips the editor
// option this build adds (see patches/0001-rtl-autodetect.patch), which makes
// each line that contains Arabic render right-to-left on its own.

import * as vscode from 'vscode';

const SETTING = 'rtlAutoDetect';

export function registerRtlCommand(context) {
	return vscode.commands.registerCommand('rtl-alif.rtl', async () => {
		const config = vscode.workspace.getConfiguration('editor');

		if (!config.has(SETTING)) {
			vscode.window.showWarningMessage(
				'خيار محرر.rtlAutoDetect مش موجود في النسخة دي، يبقى الباتش مش متطبق على البيلد.'
			);
			return;
		}

		const current = config.get(SETTING, false);

		try {
			await config.update(SETTING, !current, vscode.ConfigurationTarget.Global);
			vscode.window.showInformationMessage(
				!current
					? 'اتفعل اتجاه النص من اليمين لليسار للأسطر العربي.'
					: 'اتقفل اتجاه النص من اليمين لليسار.'
			);
		} catch (error) {
			vscode.window.showErrorMessage(`مش قادر أغير الإعداد: ${error}`);
		}
	});
}
