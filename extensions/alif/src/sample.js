// The web build has no file system provider by default, so an empty window
// would make the language support hard to see. This opens an untitled Alif
// document with mixed Arabic and ASCII lines, which is what the RTL detection
// in this build keys off.

import * as vscode from 'vscode';

const SAMPLE = `# مثال بلغة الف
اطبع("السلام عليكم يا عالم")

دالة مرحبا(اسم)
    اطبع("أهلاً يا " + اسم)
    ارجع صح

مرحبا("محمد")

س = 0
بينما س < 3
    اطبع("العدد: " + نص(س))
    س += 1

اذا س == 3
    اطبع("تم")
والا
    اطبع("لسه")

# السطر اللي تحت إنجليزي، لازم يفضل من الشمال لليمين
const total = 1 + 2;
`;

export function registerSampleCommand() {
	return vscode.commands.registerCommand('alif.openSample', async () => {
		const document = await vscode.workspace.openTextDocument({ language: 'alif', content: SAMPLE });
		await vscode.window.showTextDocument(document, { preview: false });
	});
}
