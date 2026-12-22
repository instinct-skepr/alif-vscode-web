// Desktop Alif runs the file with `alif <file>` through child_process.
// A browser cannot start processes, so the command stays in the UI (same
// button, same shortcut) and says what it would need.

import * as vscode from 'vscode';

export function registerRunCommand() {
	return vscode.commands.registerCommand('alif.runCode', () => {
		vscode.window.showInformationMessage(
			'تشغيل ملفات الف محتاج مفسّر الف على جهازك. النسخة دي شغالة جوه المتصفح، فمش قادرة تشغل برامج. تقدر تجرب التلوين والإكمال والاتجاه من غير تشغيل.'
		);
	});
}
