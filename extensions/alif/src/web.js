/*---------------------------------------------------------------------------------------------
 *  الف: دعم لغة الف في VS Code، في الديسكتوب وفي المتصفح.
 *
 *  ملف واحد CommonJS بالعمد: مضيف الإضافة في المتصفح بيحمّل الملف بـ new Function،
 *  و require هناك ما بيعرفش غير vscode، فأي require نسبي أو ES module بيفشل.
 *  نفس الملف main للديسكتوب و browser للويب، وممنوع فيه أي API من Node.
 *--------------------------------------------------------------------------------------------*/

const vscode = require('vscode');

const RTL_SETTING = 'rtlAutoDetect';
const RTL_NOTICE_KEY = 'alif.rtlNoticeShown';

// ---------- أدوات مشتركة ----------

function isWeb() {
	return !!(vscode.env && vscode.env.uiKind === vscode.UIKind.Web);
}

function activeEditor() {
	const editor = vscode.window.activeTextEditor;
	return editor && editor.document.languageId === 'alif' ? editor : undefined;
}

// الخيار مسجل لو المحرر مبني بالباتش: ساعتها له قيمة افتراضية منطقية
function rtlSupported(uri) {
	const inspect = vscode.workspace.getConfiguration('editor', uri).inspect(RTL_SETTING);
	return !!inspect && typeof inspect.defaultValue === 'boolean';
}

function rtlEnabled(uri) {
	return vscode.workspace.getConfiguration('editor', uri).get(RTL_SETTING, false) === true;
}

// ---------- التوثيق اللي يظهر عند المرور ----------

const DOCS = {
	دالة: "دالة تحتوي على مجموعة من الأوامر تُنفذ بالتسلسل.\n\nمثال:\n\nدالة مرحبا(اسم)\n\n    اطبع('السلام عليكم')\n\n    ارجع اسم",
	اطبع: "دالة لطباعة النصوص في الطرفية.\n\nمثال: اطبع('مرحبا')",
	ادخل: "دالة لقراءة مدخلات المستخدم.\n\nمثال:\n\nاسم = ادخل('أدخل اسمك: ')",
	اذا: "أداة لتنفيذ شرط معين، فإذا تحقق يتم تنفيذ الشفرة داخلها.\n\nمثال:\n\nاذا س < ص\n\n    اطبع('س أصغر من ص')",
	اواذا:
		"أداة تُستخدم بعد 'اذا' لإضافة شرط جديد يُنفذ في حال لم يتحقق الشرط الأول.\n\nمثال:\n\nاذا س < ص\n\n    اطبع('س أصغر من ص')\n\nاواذا س = ص\n\n    اطبع('س تساوي ص')",
	والا: "أداة تُستخدم مع 'اذا' و 'اواذا' لتنفيذ شفرة معين في حال لم تتحقق أي من الشروط السابقة.\n\nمثال:\n\nاذا س < ص\n\n    اطبع('س أصغر من ص')\n\nوالا\n\n    اطبع('س أكبر من أو يساوي ص')",
	لكل: "حلقة تكرارية تُستخدم لتنفيذ الشفرة عدة مرات بناءً على نطاق محدد.\n\nمثال:\n\nلكل ب في مدى(10)\n\n    اطبع(ب)\n\nتتكرر الحلقة من 0 إلى 9 يعني 10 مرات، وتطبع قيمة ب في كل تكرار.",
	ارجع: "دالة تُستخدم داخل الدوال لإرجاع قيمة معينة عند استدعاء الدالة.",
	استمر:
		"تُستخدم داخل الحلقات لتخطي التكرار الحالي والانتقال إلى التكرار التالي.\n\nمثال:\n\nاذا س == 4\n\n    س += 3\n\n    استمر",
	توقف: "تُستخدم داخل الحلقات لإنهاء تنفيذ الحلقة بالكامل عند تحقق شرط معين.\n\nمثال:\n\nاذا س == 4\n\n    س += 3\n\n    توقف",
	بينما:
		"حلقة تكرارية تستمر في التنفيذ طالما تحقق الشرط المحدد.\n\nمثال:\n\nس = 0\n\nبينما س < 5\n\n    اطبع(س)\n\n    س += 1",
	صنف: "يُستخدم لإنشاء كائنات وفق تصاميم محددة (البرمجة الكائنية).\n\nمثال:\n\nصنف شخص\n\n    دالة _تهيئة_(اسم)\n\n        هذا.الاسم = اسم",
	استورد: "يُستخدم لاستيراد مكتبات خارجية.\n\nمثال:\n\nاستورد تاريخ_هجري",
	من: "يُستخدم لاستيراد عنصر معين من مكتبة.\n\nمثال:\n\nاستورد غفوة من وقت",
	نوع: "دالة تُستخدم لمعرفة نوع المتغير.\n\nمثال:\n\nاطبع(نوع(5))",
	صحيح: "دالة لتحويل النص إلى عدد صحيح.\n\nمثال:\n\nرقم = صحيح('123')",
	عشري: "دالة لتحويل النص إلى عدد عشري (كسري).\n\nمثال:\n\nرقم = عشري('12.34')",
	نص: "دالة لتحويل أي قيمة إلى نص.\n\nمثال:\n\nاطبع(نص(123))",
	طول: "ترجع عدد عناصر النص أو المصفوفة.\n\nمثال:\n\nاطبع(طول('الف'))",
	مدى: "تُنشئ مدى من الأرقام يُستخدم في الحلقات.\n\nمثال:\n\nلكل ب في مدى(0, 10)",
	نهاية: "تُستخدم لإغلاق بلوك صراحةً عند الحاجة.",
	حاول: "تُستخدم لتجربة شفرة قد يحدث فيها خطأ.\n\nمثال:\n\nحاول\n\n    اطبع(1)\n\nخلل\n\n    اطبع('حصل خطأ')",
	خلل: "تُنفذ لو حصل خطأ داخل 'حاول'.",
	".اضف":
		"يُستخدم لإضافة عنصر جديد إلى المصفوفة.\n\nمثال:\n\nمصفوفة = [4, 'سلام']\n\nمصفوفة.اضف(5)\n\nالنتيجة: [4, 'سلام', 5]",
	".امسح":
		"يُستخدم لحذف عنصر معين من المصفوفة.\n\nمثال:\n\nمصفوفة = [4, 'سلام', 5]\n\nمصفوفة.امسح(5)\n\nالنتيجة: [4, 'سلام']",
	".ادرج":
		"يُستخدم لإضافة عنصر في موقع معين داخل المصفوفة.\n\nمثال:\n\nمصفوفة = [4, 'سلام']\n\nمصفوفة.ادرج(1, 'صح')\n\nالنتيجة: [4, 'صح', 'سلام']",
	".مفاتيح":
		"تُستخدم لاسترجاع مفاتيح الكائن (الفهرس).\n\nمثال:\n\nس = {'أ': 5, 'ب': 7, 'ت': 9}\n\nاطبع(س.مفاتيح())",
	".هذا": "يشير إلى الكائن الحالي داخل الصنف.",
	احذف: "يُستخدم لحذف متغير من الذاكرة.\n\nمثال:\n\nس = 5\n\nاحذف س",
	"+": "عملية حسابية تُستخدم للجمع بين قيمتين.\n\nمثال: 1 + 2 = 3",
	"-": "عملية حسابية تُستخدم للطرح بين قيمتين.\n\nمثال: 9 - 3 = 6",
	"*": "عملية حسابية تُستخدم للضرب بين قيمتين.\n\nمثال: 2 * 8 = 16",
	"\\": "عملية حسابية تُستخدم للقسمة بين قيمتين.\n\nمثال: 9 \\ 3 = 3",
	"\\\\": "عملية حسابية تُستخدم لإيجاد باقي القسمة.\n\nمثال: 8 \\\\ 5 = 3",
	"\\*": "عملية حسابية تُستخدم لإيجاد ناتج القسمة بدون باقي.\n\nمثال: 8 \\* 3 = 2",
	"^": "عملية حسابية تُستخدم لإيجاد القوة.\n\nمثال: 4 ^ 2 = 16",
	"\\^": "عملية حسابية تُستخدم لإيجاد الجذر.\n\nمثال: \\^ 4 = 2",
	"==": "عملية مقارنة تُستخدم للتحقق من التساوي بين قيمتين.\n\nمثال: 9 == 9",
	"!=": "عملية مقارنة تُستخدم للتحقق من عدم التساوي بين قيمتين.\n\nمثال: 9 != 9",
	">": "عملية مقارنة تُستخدم للتحقق إذا كانت القيمة الأولى أكبر من الثانية.\n\nمثال: 3 > 6",
	"<": "عملية مقارنة تُستخدم للتحقق إذا كانت القيمة الأولى أصغر من الثانية.\n\nمثال: 6 < 9",
	">=": "عملية مقارنة تُستخدم للتحقق إذا كانت القيمة الأولى أكبر من أو تساوي الثانية.\n\nمثال: 6 >= 6",
	"<=": "عملية مقارنة تُستخدم للتحقق إذا كانت القيمة الأولى أصغر من أو تساوي الثانية.\n\nمثال: 9 <= 3",
	و: "عملية منطقية تُستخدم لربط شرطين بحيث يكون الناتج صحيحًا إذا تحقق الشرطان.\n\nمثال: صح و صح",
	او: "عملية منطقية تُستخدم لربط شرطين بحيث يكون الناتج صحيحًا إذا تحقق أحد الشرطين.\n\nمثال: صح او خطأ",
	ليس: "عملية منطقية تُستخدم لعكس قيمة شرط معين.\n\nمثال: ليس خطأ",
	"=": "تُستخدم لإسناد قيمة إلى متغير.\n\nمثال: س = 9",
	"+=": "تُستخدم لإعادة الإسناد بإضافة قيمة معينة للمتغير.\n\nمثال: س += 5",
	"-=": "تُستخدم لإعادة الإسناد بطرح قيمة معينة من المتغير.\n\nمثال: س -= 3",
	"*=": "تُستخدم لإعادة الإسناد بضرب قيمة معينة في المتغير.\n\nمثال: س *= 2",
	"\\=": "تُستخدم لإعادة الإسناد بقسمة قيمة معينة على المتغير.\n\nمثال: س \\= 7",
	"^=": "تُستخدم لإعادة الإسناد برفع المتغير إلى قوة معينة.\n\nمثال: س ^= 3",
	"\\*=": "تُستخدم لإعادة الإسناد بإيجاد ناتج القسمة بدون باقي.\n\nمثال: س \\*= 7",
	"\\\\=": "تُستخدم لإعادة الإسناد بإيجاد باقي القسمة.\n\nمثال: س \\\\= 9",
	في: "تُستخدم للتحقق من وجود عنصر ضمن مجموعة، أو للمرور على عناصرها.\n\nمثال: 7 في [3, 2, 9]",
	عام: "تُستخدم لجعل متغير عام داخل نطاق معين.\n\nمثال: عام عدد",
	اصل: "تُستخدم للإشارة إلى الصنف الأب في حالة الوراثة.\n\nمثال: اصل()._تهيئة_(المعاملات)",
	غفوة: "تُستخدم لتأخير تنفيذ الشفرة لفترة زمنية معينة.\n\nمثال: غفوة(2) # تأخير لمدة ثانيتين",
	الوقت: "مكتبة الوقت: الوقت.الوقت() ترجع الوقت الحالي بالثواني.",
	الرياضيات: "مكتبة رياضية: جيب، تجيب، ظل.\n\nمثال:\n\nاستورد جيب من الرياضيات",
	صح: "القيمة الصحيحة.",
	خطأ: "القيمة غير الصحيحة.",
	خطا: "القيمة غير الصحيحة.",
};

// أسماء الدوال بتتكتب بأشكال مختلفة: .اضف / مفاتيح / الوقت()
function hoverContentFor(word) {
	return DOCS['.' + word] || DOCS[word + '()'] || DOCS['.' + word + '()'] || DOCS[word];
}

function registerHoverProvider() {
	return vscode.languages.registerHoverProvider('alif', {
		provideHover(document, position) {
			const wordRange = document.getWordRangeAtPosition(position);
			if (!wordRange) {
				return undefined;
			}
			const word = document.getText(wordRange);
			const content = hoverContentFor(word);
			if (!content) {
				return undefined;
			}
			const md = new vscode.MarkdownString(
				`**${word}**\n\n${content}\n\n[الوثائق](https://aliflang.org/)`
			);
			md.isTrusted = false;
			return new vscode.Hover(md, wordRange);
		},
	});
}

// ---------- مساعدة التوقيع ----------

const SIGNATURES = {
	اطبع: { label: 'اطبع(القيمة)', params: ['القيمة المطلوب طباعتها'] },
	ادخل: { label: 'ادخل(الرسالة)', params: ['الرسالة التي تظهر للمستخدم'] },
	مدى: { label: 'مدى(النهاية) أو مدى(البداية, النهاية)', params: ['البداية', 'النهاية'] },
	نوع: { label: 'نوع(القيمة)', params: ['القيمة'] },
	طول: { label: 'طول(القيمة)', params: ['النص أو المصفوفة'] },
	نص: { label: 'نص(القيمة)', params: ['القيمة'] },
	صحيح: { label: 'صحيح(القيمة)', params: ['النص أو الرقم'] },
	عشري: { label: 'عشري(القيمة)', params: ['النص أو الرقم'] },
	غفوة: { label: 'غفوة(الثواني)', params: ['عدد الثواني'] },
	'الوقت.الوقت': { label: 'الوقت.الوقت()', params: [] },
};

function registerSignatureHelp() {
	return vscode.languages.registerSignatureHelpProvider(
		'alif',
		{
			provideSignatureHelp(document, position) {
				// اسم الدالة اللي قبل القوس الأخير في نفس السطر
				const line = document.lineAt(position.line).text.slice(0, position.character);
				const match = /([\u0600-\u06FFA-Za-z_][\u0600-\u06FFA-Za-z0-9_.]*)\s*\(([^()]*)$/.exec(line);
				if (!match) {
					return undefined;
				}
				const full = match[1];
				const last = full.split('.').pop();
				const signature = SIGNATURES[full] || SIGNATURES[last];
				if (!signature) {
					return undefined;
				}
				const info = new vscode.SignatureInformation(
					signature.label,
					new vscode.MarkdownString(DOCS[last] || DOCS['.' + last] || '')
				);
				info.parameters = signature.params.map((p) => new vscode.ParameterInformation(p));
				const help = new vscode.SignatureHelp();
				help.signatures = [info];
				help.activeSignature = 0;
				help.activeParameter = Math.min(
					(match[2].match(/,/g) || []).length,
					Math.max(signature.params.length - 1, 0)
				);
				return help;
			},
		},
		'(',
		','
	);
}

// ---------- التنسيق ----------

// تنسيق آمن: بيشيل المسافات في آخر السطور ويضغط السطور الفاضية، وبيتكرر بنفس النتيجة
function provideDocumentFormattingEdits(document) {
	const text = document.getText();
	const endsWithNewline = /\r?\n$/.test(text);
	const lines = text.split(/\r?\n/);
	const out = [];
	let blanks = 0;

	for (const line of lines) {
		const trimmed = line.replace(/[ \t]+$/, '');
		if (trimmed.trim() === '') {
			blanks++;
			if (blanks > 1) {
				continue;
			}
			out.push('');
			continue;
		}
		blanks = 0;
		out.push(trimmed);
	}
	while (out.length && out[out.length - 1] === '') {
		out.pop();
	}

	const formatted = out.join('\n') + (endsWithNewline ? '\n' : '');
	if (formatted === text) {
		return [];
	}
	// تعديل تفاضلي: لو عدد السطور ما اتغيّرش، بنستبدل السطور اللي اتغيّرت بس
	// بدل ما نستبدل الملف كله (المحرر بيعيد رسم اللي اتغيّر بس، والمؤشر بيفضل مكانه)
	const newLines = formatted.split('\n');
	if (newLines.length === lines.length) {
		const edits = [];
		for (let i = 0; i < lines.length; i++) {
			if (lines[i] === newLines[i]) {
				continue;
			}
			edits.push(vscode.TextEdit.replace(document.lineAt(i).range, newLines[i]));
		}
		if (edits.length) {
			return edits;
		}
	}
	const full = new vscode.Range(document.positionAt(0), document.positionAt(text.length));
	return [vscode.TextEdit.replace(full, formatted)];
}

function registerFormatter() {
	return vscode.languages.registerDocumentFormattingEditProvider('alif', {
		provideDocumentFormattingEdits,
	});
}

function registerFormatCommand() {
	return vscode.commands.registerCommand('alif.formatDocument', async () => {
		if (!activeEditor()) {
			vscode.window.showInformationMessage('افتح ملف ألف أولًا.');
			return;
		}
		await vscode.commands.executeCommand('editor.action.formatDocument');
	});
}

// ---------- الإكمال ----------

const WORD_PATTERN = /[\u0600-\u06FFa-zA-Z_][\u0600-\u06FFa-zA-Z0-9_]*/g;

// كلمات الملف محفوظة لحد ما الملف يتغير، عشان ما نمرش على النص في كل حرف
const wordCache = new Map();

// نص المستند مخزّن لكل إصدار، عشان أكتر من مزوّد إكمال ما يقراش الملف كله كل ضغطة
const textCache = new Map();

function documentText(document) {
	const key = document.uri.toString() + ':' + document.version;
	const cached = textCache.get(key);
	if (cached !== undefined) {
		return cached;
	}
	const text = document.getText();
	if (textCache.size > 20) {
		textCache.clear();
	}
	textCache.set(key, text);
	return text;
}

function documentWords(document) {
	const key = document.uri.toString() + ':' + document.version;
	const cached = wordCache.get(key);
	if (cached) {
		return cached;
	}
	const text = documentText(document);
	const words = Array.from(new Set(text.match(WORD_PATTERN) || []));
	const variables = new Set();
	for (const line of text.split(/\r?\n/)) {
		const match = /^([\u0600-\u06FFa-zA-Z_][\u0600-\u06FFa-zA-Z0-9_]*)\s*=/.exec(line.trim());
		if (match) {
			variables.add(match[1]);
		}
	}
	const result = { words, variables };
	if (wordCache.size > 40) {
		wordCache.clear();
	}
	wordCache.set(key, result);
	return result;
}

// عناصر الكلمات المفتاحية ثابتة، فبتتبني مرة واحدة بدل كل استدعاء
let keywordItems = null;

function keywordCompletionItems() {
	if (keywordItems) {
		return keywordItems;
	}
	keywordItems = [];
	for (const keyword of Object.keys(DOCS)) {
		if (/^[.\s]/.test(keyword) || /[+*/\\^=<>!]/.test(keyword)) {
			continue;
		}
		const item = new vscode.CompletionItem(keyword, vscode.CompletionItemKind.Keyword);
		item.documentation = new vscode.MarkdownString(DOCS[keyword]);
		keywordItems.push(item);
	}
	return keywordItems;
}

// أسماء المكتبة القياسية والنواة من مستودع ألف (commit d95ca0f): library/*.aliflib و Objects/clinic/*.cpp.h
const STDLIB = {
	'المكتبة القياسية': [
	'تسوية_الترميز', 'دالة_البحث', 'عزل', 'طول_انتقائي', 'اوجد_انتقائي', 'حقن_غير_مرتب', 'ت_',
	'ولد_عدد_صحيح_عام', 'تكيف', 'ولد_اعداد', 'ترميز_مرمز_سقيم', 'الترميز', 'مرمز_تزايدي',
	'فاك_ترميز_تزايدي', 'تدفق_الكتابة', 'تدفق_القراءة', 'اجلب_مدخل_السجل', 'عشوائية',
	'معلومات_برمجية_الترميز'
	],
	'النواة': [
	'__استورد__', 'اجمع', 'احذف_صفة', 'ادخل', 'اسماء_عامة', 'اسماء_محلية', 'اضف_صفة', 'تحقق_الكل',
	'تحقق_اي', 'ترجم', 'ثماني', 'ثنائي', 'حرف', 'رمز', 'ست_عشري', 'قرب', 'نفذ', 'هل_نوع',
	'يملك_صفة', 'اضف', 'اطل', 'استبدل', 'احضر', 'اسحب', 'عناصر', 'قيم', 'مفاتيح', '__تنسيق__',
	'__قرب__', 'اجلب_كائن_مصرف', 'انشئ_حيوي', 'انشئ_ضمني', 'اوجد_مصرف', 'لاحقات_الامتداد',
	'نفذ_حيوي', 'نفذ_ضمني', 'هل_ضمني', 'هل_مصرف', 'ادرج', 'امسح', 'رتب', 'طول_الثنائي', 'المضروب',
	'حد_ادنى', 'حد_اعلى', 'درجة', 'راديان', 'قم_اصغر', 'قم_اكبر', 'مسافة', 'اخرج', 'خطاف_الخلل',
	'__اجلب_وسيطات_جديدة__', '__subclasses__', 'ازل_سابقة', 'ازل_لاحقة', 'افصل', 'افصل_ع', 'اقسم',
	'اقسم_ع', 'اوجد', 'جرد', 'جرد_يسار', 'جرد_يمين', 'حرف_صغير', 'كم', 'هل_ترميز_بدائي',
	'هل_حرف_عدد', 'يبدا_ب', 'ينتهي_ب'
	],
};

// القائمة ثابتة فبتتبني مرة واحدة، والفلترة بالبادئة زي كلمات الملف
let stdlibItems = null;

function stdlibCompletionItems(prefix) {
	if (!stdlibItems) {
		stdlibItems = [];
		for (const group of Object.keys(STDLIB)) {
			for (const name of STDLIB[group]) {
				const item = new vscode.CompletionItem(name, vscode.CompletionItemKind.Function);
				// detail لاتيني قصير: العربي في قائمة الإكمال بيطلع معكوس في VS Code
				item.detail = group === 'النواة' ? 'core' : 'stdlib';
				stdlibItems.push(item);
			}
		}
	}
	return stdlibItems.filter((item) => !prefix || String(item.label).startsWith(prefix));
}

function registerWordCompletion() {
	return vscode.languages.registerCompletionItemProvider('alif', {
		provideCompletionItems(document, position) {
			const { words, variables } = documentWords(document);
			// السقف على المطابقات مش على أول الكلمات: بنفلتر بالبادئة اللي قبل المؤشر
			const limit = 400;
			const line = position ? document.lineAt(position.line).text : '';
			const before = position ? line.slice(0, position.character) : '';
			const match = /[\u0600-\u06FFa-zA-Z0-9_]+$/.exec(before);
			const prefix = match ? match[0] : '';
			const pool = prefix ? words.filter((word) => word.startsWith(prefix)) : words;
			const items = pool.slice(0, limit).map((word) => {
				const item = new vscode.CompletionItem(word, vscode.CompletionItemKind.Text);
				if (variables.has(word)) {
					item.kind = vscode.CompletionItemKind.Variable;
				}
				return item;
			});
			// كلمات اللغة نفسها، مش كلمات الملف بس (ومفلترة بالبادئة برضه)
			for (const item of keywordCompletionItems()) {
				if (!prefix || String(item.label).startsWith(prefix)) {
					items.push(item);
				}
			}
			// المكتبة القياسية والنواة، من غير تكرار لكلمة موجودة أصلاً في الملف
			const seen = new Set(items.map((item) => String(item.label)));
			for (const item of stdlibCompletionItems(prefix)) {
				if (!seen.has(String(item.label))) {
					items.push(item);
				}
			}
			return items;
		},
	});
}

function registerAutoImport(context) {
	const importsMap = {
		الوقت: 'استورد الوقت',
		غفوة: 'استورد غفوة من وقت',
		تاريخ: 'استورد تاريخ',
		ظل: 'استورد ظل من الرياضيات',
		جيب: 'استورد جيب من الرياضيات',
		تجيب: 'استورد تجيب من الرياضيات',
	};

	context.subscriptions.push(
		vscode.languages.registerCompletionItemProvider(
			'alif',
			{
				provideCompletionItems(document, position) {
					const suggestions = [];
					// نفس النص بيتقرا في كل استدعاء؛ بناخده من الكاش بدل getText كل مرة
					const text = documentText(document);
					// البادئة اللي بعد آخر نقطة على نفس السطر، عشان القائمة تتفلتر زي باقي الإكمال
					const linePrefix = position ? document.lineAt(position.line).text.slice(0, position.character) : '';
					const dot = linePrefix.lastIndexOf('.');
					const typed = dot === -1 ? '' : linePrefix.slice(dot + 1);

					for (const func in importsMap) {
						if (typed && func.indexOf(typed) !== 0) {
							continue;
						}
						const completion = new vscode.CompletionItem(
							func,
							vscode.CompletionItemKind.Function
						);
						completion.insertText = func + '()';
						completion.detail = 'مع ' + importsMap[func];

						if (!text.includes(importsMap[func])) {
							completion.additionalTextEdits = [
								vscode.TextEdit.insert(
									new vscode.Position(0, 0),
									importsMap[func] + '\n'
								),
							];
						}

						suggestions.push(completion);
					}

					return suggestions;
				},
			},
			'.'
		)
	);
}

// ---------- التشخيصات ----------

// لكل هي الصيغة الحالية، ولاجل باقية كاسم قديم عشان الملفات القديمة تفضل شغالة
const BLOCK_OPENERS = ['دالة', 'اذا', 'اواذا', 'والا', 'بينما', 'لكل', 'لاجل', 'صنف', 'حاول', 'خلل'];
const DEDENT_KEYWORDS = ['والا', 'اواذا', 'خلل', 'نهاية'];

function startsWithKeyword(line, keywords) {
	const trimmed = line.trim();
	return keywords.some(
		(k) => trimmed === k || trimmed.startsWith(k + ' ') || trimmed.startsWith(k + '(')
	);
}

function indentOf(line) {
	return line.length - line.trimStart().length;
}

const INDENT_UNIT = '    ';
const LEGACY_FOR = 'لاجل';
// مرة واحدة برّه اللوب: بناء RegExp لكل سطر كان بيتكرر 20 ألف مرة
const LEGACY_RE = new RegExp('(^|[\\s(])' + LEGACY_FOR + '([\\s)]|$)');

// تشخيص واحد بكود وإصلاح سريع؛ الكود هو اللي بيحدد نوع الإصلاح بعدين
function alifDiagnostic(range, message, code, severity) {
	const diagnostic = new vscode.Diagnostic(range, message, severity ?? vscode.DiagnosticSeverity.Warning);
	diagnostic.source = 'ألف';
	diagnostic.code = code;
	return diagnostic;
}

function computeDiagnostics(document) {
	const diagnostics = [];
	// قياس عادل على 20 ألف سطر (تسخين + 9 محاولات + الوسيط): lineAt = 0.61-0.83 مللي،
	// و split = 1.45-1.52 مللي. فـlineAt أسرع، وبنقرا سطر بسطر من غير ما ننسخ الملف كله.
	const count = document.lineCount;
	const lineAt = (index) => document.lineAt(index).text;

	for (let i = 0; i < count; i++) {
		const line = lineAt(i);
		const trimmed = line.trim();
		if (!trimmed) {
			continue;
		}
		// مسافة بادئة مختلطة: تاب ومسافات مع بعض في نفس السطر
		const lead = line.slice(0, indentOf(line));
		if (lead.indexOf('\t') !== -1 && lead.indexOf(' ') !== -1) {
			diagnostics.push(
				alifDiagnostic(
					new vscode.Range(i, 0, i, lead.length),
					'الإزاحة مختلطة: مسافات وتاب في نفس السطر. استخدم مسافات فقط.',
					'tabs'
				)
			);
		}
		if (trimmed.startsWith('#')) {
			continue;
		}
		// بنقنّع النصوص والتعليقات بنفس الطول عشان مانطابقش جوه نص أو تعليق
		const masked = line
			.replace(/"[^"]*"/g, (m) => '"' + ' '.repeat(Math.max(0, m.length - 2)) + '"')
			.replace(/#.*/, (m) => ' '.repeat(m.length));
		const legacy = LEGACY_RE.exec(masked);
		if (legacy) {
			const start = legacy.index + legacy[1].length;
			diagnostics.push(
				alifDiagnostic(
					new vscode.Range(i, start, i, start + LEGACY_FOR.length),
					'«لاجل» صيغة قديمة، والكلمة الحالية هي «لكل».',
					'legacy-for'
				)
			);
		}
		if (!startsWithKeyword(line, BLOCK_OPENERS)) {
			continue;
		}
		// السطر اللي بعد فاتحة البلوك لازم يكون متزحزح، إلا لو البلوك فاضي
		let next = i + 1;
		while (next < count && lineAt(next).trim() === '') {
			next++;
		}
		if (next >= count) {
			continue;
		}
		const nextLine = lineAt(next);
		if (startsWithKeyword(nextLine, DEDENT_KEYWORDS)) {
			continue;
		}
		if (indentOf(nextLine) <= indentOf(line)) {
			diagnostics.push(
				alifDiagnostic(
					new vscode.Range(next, 0, next, nextLine.length),
					`السطر التالي لـ"${trimmed.split(/[\s(]/)[0]}" يجب أن يكون مُزاحًا داخل البلوك`,
					'indent'
				)
			);
		}
	}
	return diagnostics;
}

// إصلاح سريع للحالات اللي ليها حل واضح، وبس. أي تشخيص بلا إصلاح آمن مابيظهرش له زر
function registerCodeActions() {
	return vscode.languages.registerCodeActionsProvider(
		'alif',
		{
			provideCodeActions(document, range, context) {
				const actions = [];
				for (const diagnostic of context.diagnostics) {
					if (diagnostic.source !== 'ألف') {
						continue;
					}
					if (diagnostic.code === 'indent') {
						const line = document.lineAt(diagnostic.range.start.line);
						// إزاحة الأب: أقرب سطر غير فاضي فوق السطر اللي عليه التشخيص
						let parent = line.lineNumber - 1;
						while (parent >= 0 && document.lineAt(parent).text.trim() === '') {
							parent--;
						}
						const target = ' '.repeat((parent >= 0 ? indentOf(document.lineAt(parent).text) : 0) + INDENT_UNIT.length);
						actions.push(
							quickFix(document, diagnostic, 'أضف إزاحة داخل البلوك', [
								vscode.TextEdit.replace(
									new vscode.Range(line.lineNumber, 0, line.lineNumber, indentOf(line.text)),
									target
								)
							])
						);
					} else if (diagnostic.code === 'legacy-for') {
						actions.push(
							quickFix(document, diagnostic, 'استبدل «لاجل» بـ«لكل»', [
								vscode.TextEdit.replace(diagnostic.range, 'لكل')
							])
						);
					} else if (diagnostic.code === 'tabs') {
						const line = document.lineAt(diagnostic.range.start.line);
						const lead = line.text.slice(0, indentOf(line.text));
						const spaces = expandTabs(lead);
						if (spaces !== lead) {
							actions.push(
								quickFix(document, diagnostic, 'حوّل الإزاحة إلى مسافات', [
									vscode.TextEdit.replace(
										new vscode.Range(line.lineNumber, 0, line.lineNumber, lead.length),
										spaces
									)
								])
							);
						}
					}
				}
				return actions;
			}
		},
		{ providedCodeActionKinds: [vscode.CodeActionKind.QuickFix] }
	);
}

// توسيع التاب حسب العمود اللي واقف فيه، مش أربع مسافات ثابتة
function expandTabs(lead) {
	let out = '';
	for (const ch of lead) {
		out += ch === '\t' ? ' '.repeat(INDENT_UNIT.length - (out.length % INDENT_UNIT.length)) : ch;
	}
	return out;
}

function quickFix(document, diagnostic, title, edits) {
	const action = new vscode.CodeAction(title, vscode.CodeActionKind.QuickFix);
	action.diagnostics = [diagnostic];
	action.edit = new vscode.WorkspaceEdit();
	// set بيحافظ على نوع كل TextEdit (إدراج/استبدال) بدل ما نحوّلهم كلهم لـreplace
	action.edit.set(document.uri, edits);
	action.isPreferred = true;
	return action;
}

function registerDiagnostics(context) {
	const collection = vscode.languages.createDiagnosticCollection('alif');
	context.subscriptions.push(collection);

	// مؤقت لكل ملف على حدة: تعديل في ملف ما يلغيش مؤقت ملف تاني،
	// والمؤقت بيتلغى لما الملف يتقفل بدل ما يفضل شغال على الفاضي
	const timers = new Map();
	const run = (document) => {
		if (document.languageId !== 'alif') {
			return;
		}
		if (document.lineCount > 20000) {
			collection.delete(document.uri);
			return;
		}
		collection.set(document.uri, computeDiagnostics(document));
	};
	// مستنية 250 مللي بعد آخر تعديل، عشان الكتابة السريعة ما تعملش حساب لكل حرف
	const schedule = (document) => {
		const key = document.uri.toString();
		clearTimeout(timers.get(key));
		timers.set(key, setTimeout(() => {
			timers.delete(key);
			run(document);
		}, 250));
	};
	diagnosticTimers = timers;

	context.subscriptions.push(
		vscode.workspace.onDidChangeTextDocument((event) => schedule(event.document)),
		vscode.workspace.onDidOpenTextDocument((document) => run(document)),
		vscode.workspace.onDidCloseTextDocument((document) => collection.delete(document.uri))
	);

	if (vscode.window.activeTextEditor) {
		run(vscode.window.activeTextEditor.document);
	}
}

// ---------- الاتجاه من اليمين لليسار ----------

// النسخة العادية من VS Code ما فيهاش editor.rtlAutoDetect، فالمعاينة هي البديل
function registerRtlCommand() {
	return vscode.commands.registerCommand('rtl-alif.rtl', async () => {
		const uri = vscode.window.activeTextEditor && vscode.window.activeTextEditor.document.uri;
		if (!rtlSupported(uri)) {
			vscode.window.showInformationMessage(
				'ميزة اتجاه النص لكل سطر تحتاج نسخة المحرر المعدّلة. استخدم "معاينة من اليمين لليسار" بدلًا منها.'
			);
			return;
		}

		const config = vscode.workspace.getConfiguration('editor', uri);
		const current = rtlEnabled(uri);
		try {
			await config.update(RTL_SETTING, !current, vscode.ConfigurationTarget.Global);
			vscode.window.showInformationMessage(
				!current
					? 'تم تشغيل اتجاه النص من اليمين لليسار للأسطر العربية.'
					: 'تم إيقاف اتجاه النص من اليمين لليسار.'
			);
		} catch (error) {
			vscode.window.showErrorMessage(`تعذّر تغيير الإعداد: ${error}`);
		}
	});
}

function escapeHtml(text) {
	return text
		.replace(/&/g, '&amp;')
		.replace(/</g, '&lt;')
		.replace(/>/g, '&gt;')
		.replace(/"/g, '&quot;');
}

function previewHtml(document) {
	const lines = document.getText().split(/\r?\n/);
	const body = lines
		.map((line) => {
			const html = escapeHtml(line);
			// dir=auto بيخلي السطر العربي من اليمين والإنجليزي من الشمال، سطر بسطر
			return `<div class="line" dir="auto">${html || '&nbsp;'}</div>`;
		})
		.join('\n');
	return `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
<meta charset="UTF-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline';">
<style>
	body { margin: 0; padding: 16px 20px; background: #1e1e1e; color: #d4d4d4;
		font-family: 'MiSans Arabic', 'DejaVu Sans Mono', 'Noto Sans Mono', 'Liberation Mono', Consolas, monospace;
		font-size: 15px; line-height: 1.6; }
	.line { white-space: pre-wrap; text-align: start; }
</style>
</head>
<body>
${body}
</body>
</html>`;
}

function registerRtlPreview(context) {
	return vscode.commands.registerCommand('alif.previewRtl', () => {
		const editor = activeEditor();
		if (!editor) {
			vscode.window.showInformationMessage('افتح ملف ألف أولًا.');
			return;
		}
		const document = editor.document;
		const panel = vscode.window.createWebviewPanel(
			'alifRtlPreview',
			'الف: من اليمين لليسار',
			{ viewColumn: vscode.ViewColumn.Beside, preserveFocus: true },
			{ enableScripts: false, retainContextWhenHidden: true }
		);
		// المعاينة بتتبني من النص كله، فبنعيدها بس لو النص اتغيّر فعلًا
		let lastText = null;
		const render = () => {
			const text = document.getText();
			if (text === lastText) {
				return;
			}
			lastText = text;
			panel.webview.html = previewHtml(document);
		};
		render();

		let timer = null;
		const sub = vscode.workspace.onDidChangeTextDocument((event) => {
			if (event.document !== document) {
				return;
			}
			if (timer) {
				clearTimeout(timer);
			}
			timer = setTimeout(render, 150);
		});
		panel.onDidDispose(() => {
			if (timer) {
				clearTimeout(timer);
			}
			sub.dispose();
		});
		context.subscriptions.push(panel);
	});
}

// ---------- التشغيل ----------

let terminal = null;

function registerRunCommand() {
	return vscode.commands.registerCommand('alif.runCode', async () => {
		const editor = activeEditor();
		if (!editor) {
			vscode.window.showInformationMessage('افتح ملف ألف أولًا.');
			return;
		}
		if (isWeb()) {
			await runInBrowser(editor);
			return;
		}
		await runOnDesktop(editor);
	});
}

// على الديسكتوب: مفسّر محلي، ومفيش رجوع صامت للسيرفر لو مش موجود
async function runOnDesktop(editor) {
	const output = playgroundChannel();
	// الملف المتغيّر لازم يتسجل قبل التشغيل، وإلا المفسّر بيقرا النسخة القديمة من القرص
	if (editor.document.isDirty || editor.document.isUntitled) {
		const saved = await editor.document.save();
		if (!saved) {
			return;
		}
	}
	const exe = await findInterpreterAsync();
	if (!exe) {
		const choice = await vscode.window.showWarningMessage(
			'لا يوجد مفسّر ألف على الجهاز. حدّد مساره في الإعداد alif.interpreterPath، أو شغّل عبر سيرفر التشغيل.',
			'افتح الإعداد',
			'شغّل عبر السيرفر'
		);
		if (choice === 'افتح الإعداد') {
			vscode.commands.executeCommand('workbench.action.openSettings', 'alif.interpreterPath');
		} else if (choice === 'شغّل عبر السيرفر') {
			await runInBrowser(editor);
		}
		return;
	}
	const command = /\s/.test(exe) ? '"' + exe + '"' : exe;
	const file = '"' + editor.document.uri.fsPath + '"';
	if (!terminal) {
		terminal = vscode.window.createTerminal('الف');
	}
	terminal.show();
	terminal.sendText(command + ' ' + file);
}

// المفسّر المحلي: الإعداد الأول، وبعده أسماء الأداة المعروفة على PATH.
// البحث بيتعمل مرة واحدة ويتخزن، والفحص نفسه غير متزامن عشان ما يجمّدش المحرر.
let interpreterCache;
let interpreterProbe = null;

function findInterpreterAsync() {
	if (interpreterCache !== undefined) {
		return Promise.resolve(interpreterCache);
	}
	if (interpreterProbe) {
		return interpreterProbe;
	}
	interpreterProbe = probeInterpreter().then((found) => {
		interpreterCache = found;
		interpreterProbe = null;
		return found;
	});
	return interpreterProbe;
}

function probeInterpreter() {
	const configured = vscode.workspace.getConfiguration('alif').get('interpreterPath', 'alif') || 'alif';
	const names = [configured];
	for (const name of ['alif', 'aliflang', 'alif-lang', 'alef', 'Alef']) {
		if (names.indexOf(name) === -1) {
			names.push(name);
		}
	}
	let execFile = null;
	try {
		// الديسكتوب بس: في المتصفح require مش عارف غير vscode فبيمسك هنا
		execFile = require('child_process').execFile;
	} catch (error) {
		return Promise.resolve(null);
	}
	const tryName = (index) => {
		if (index >= names.length) {
			return Promise.resolve(null);
		}
		const name = names[index];
		return new Promise((resolve) => {
			let settled = false;
			const done = (ok) => {
				if (settled) {
					return;
				}
				settled = true;
				resolve(ok ? name : null);
			};
			try {
				const child = execFile(name, ['--version'], { timeout: 2000, windowsHide: true }, (error) => done(!error));
				if (child && child.on) {
					child.on('error', () => done(false));
				}
			} catch (error) {
				done(false);
			}
		}).then((found) => (found ? found : tryName(index + 1)));
	};
	return tryName(0);
}

// المفسّر المحلي: الإعداد الأول، وبعده أسماء الأداة المعروفة على PATH
function findInterpreter() {
	const configured = vscode.workspace.getConfiguration('alif').get('interpreterPath', 'alif') || 'alif';
	const names = [configured];
	for (const name of ['alif', 'aliflang', 'alif-lang', 'alef', 'Alef']) {
		if (names.indexOf(name) === -1) {
			names.push(name);
		}
	}
	let spawnSync = null;
	try {
		// الديسكتوب بس: في المتصفح require مش عارف غير vscode فبيمسك هنا
		spawnSync = require('child_process').spawnSync;
	} catch (error) {
		return null;
	}
	for (const name of names) {
		try {
			const probe = spawnSync(name, ['--version'], { timeout: 4000, windowsHide: true });
			if (probe && !probe.error) {
				return name;
			}
		} catch (error) {
			// جرب الاسم اللي بعده
		}
	}
	return null;
}

// ---------- التشغيل في المتصفح ----------

const PLAYGROUND_URL = 'wss://alif-playground.onrender.com';
const PLAYGROUND_TRIES = 4;
const PLAYGROUND_RETRY_MS = 3000;
// السيرفر على خطة مجانية، فأول اتصال بعد سكون بياخد ثواني طويلة. المدد دي
// هي اللي تمنع إن التشغيل يفضل معلّق للأبد من غير مخرجات ومن غير رسالة.
const CONNECT_TIMEOUT_MS = 20000;
const FIRST_OUTPUT_MS = 45000;
const RUN_LIMIT_MS = 300000;
const INPUT_GUARD = 'ادخل';

let playgroundSocket = null;
let playgroundBusy = false;
let playgroundRuns = 0;
let noticeShown = false;
let noticeTimer = null;
let firstOutputTimer = null;
let runLimitTimer = null;
let flushTimer = null;
let runToken = 0;
let outputChars = 0;
let outputTruncated = false;
let inputOpen = false;
const OUTPUT_LIMIT = 200000;

// اللوحة: مخرج البرنامج بس، من غير فواصل ولا هيدر. لوحة عادية مش تيرمنال،
// لأن تيرمنال VS Code بيرسم العربي بالترتيب المنطقي من غير bidi فيطلع مقلوب.
const ERROR_MARK = '\u2716 ';
let errorLineDecoration = null;
let diagnosticTimers = null;
const ECHO_LINE = /^\s*-{2,}.*-{2,}\s*$/;

let outputChannel = null;

function playgroundChannel() {
	if (!outputChannel) {
		outputChannel = vscode.window.createOutputChannel('الف');
	}
	return {
		append: (text) => outputChannel.append(String(text)),
		appendLine: (text) => outputChannel.appendLine(String(text)),
		error: (text) => outputChannel.appendLine(ERROR_MARK + String(text)),
		clear: () => outputChannel.clear(),
		show: () => outputChannel.show(true),
		dispose: () => outputChannel.dispose()
	};
}

// السيرفر على خطة مجانية وبيصحى بعد سكون، فأول اتصال بياخد وقت: بنستنى ونعيد بدل ما نفشل فورًا
function connectPlayground(output, token) {
	return new Promise((resolve, reject) => {
		let tries = 0;
		const attempt = () => {
			// الإلغاء بيوقف المحاولات الجديدة بدل ما تفضل تحاول بعد ما المستخدم يقف
			if (token !== runToken) {
				reject(new Error('cancelled'));
				return;
			}
			tries += 1;
			let settled = false;
			let socket = null;
			let timer = null;
			const settle = (ok) => {
				if (settled) {
					return;
				}
				settled = true;
				clearTimeout(timer);
				if (ok) {
					resolve(socket);
					return;
				}
				try {
					if (socket) {
						socket.close();
					}
				} catch (error) {
					// المقبس اللي فشل أصلاً مقفول
				}
				if (tries >= PLAYGROUND_TRIES) {
					reject(new Error('connect'));
					return;
				}
				setTimeout(() => {
					if (token !== runToken) {
						reject(new Error('cancelled'));
						return;
					}
					attempt();
				}, PLAYGROUND_RETRY_MS);
			};
			try {
				socket = new WebSocket(PLAYGROUND_URL);
			} catch (error) {
				settle(false);
				return;
			}
			socket.onopen = () => settle(true);
			socket.onerror = () => settle(false);
			socket.onclose = () => settle(false);
			timer = setTimeout(() => settle(false), CONNECT_TIMEOUT_MS);
		};
		attempt();
	});
}

function setRunning(running) {
	playgroundBusy = running;
	vscode.commands.executeCommand('setContext', 'alif.running', running);
}

function clearRunTimers() {
	if (flushTimer) {
		clearTimeout(flushTimer);
		flushTimer = null;
	}
	pendingOutput = '';
	if (noticeTimer) {
		clearTimeout(noticeTimer);
		noticeTimer = null;
	}
	if (firstOutputTimer) {
		clearTimeout(firstOutputTimer);
		firstOutputTimer = null;
	}
	if (runLimitTimer) {
		clearTimeout(runLimitTimer);
		runLimitTimer = null;
	}
	noticeShown = false;
}

function closePlayground() {
	if (playgroundSocket) {
		const socket = playgroundSocket;
		playgroundSocket = null;
		socket.onmessage = null;
		socket.onclose = null;
		socket.onerror = null;
		try {
			socket.close();
		} catch (error) {
			// مقفول خلاص
		}
	}
}

function finishRun(output, notice, exitCode) {
	flushOutput(output);
	// النهاية العادية بتسيب المقبس مفتوح عشان التشغيل اللي بعده يستخدمه بدل ما يفتح واحد جديد
	if (notice || (typeof exitCode === 'number' && exitCode !== 0)) {
		closePlayground();
	} else if (playgroundSocket && playgroundSocket.readyState > 1) {
		playgroundSocket = null;
	}
	// لو سطر الانتظار هو اللي في اللوحة، امسحه قبل رسالة النهاية عشان اللوحة تفضل نضيفة
	if (noticeShown) {
		noticeShown = false;
		output.clear();
	}
	clearRunTimers();
	setRunning(false);
	if (notice) {
		output.error(notice);
	}
	if (typeof exitCode === 'number' && exitCode !== 0) {
		output.error('رمز الخروج: ' + exitCode);
	}
}

// البروتوكول مالوش أمر إيقاف، فالإيقاف عندنا معناه نقفل الاتصال بس.
// وبنزوّد التوكن عشان أي تشغيل لسه مستني الاتصال ما يبعتش البرنامج بعد الإلغاء.
function stopRun() {
	const output = playgroundChannel();
	if (!playgroundBusy) {
		vscode.window.showInformationMessage('لا يوجد برنامج قيد التشغيل الآن.');
		return;
	}
	runToken += 1;
	finishRun(output, 'تم قطع الاتصال. البرنامج يستمر على السيرفر حتى ينتهي؛ لا يوجد أمر إيقاف في بروتوكول التشغيل.');
}

function markErrorLine(editor, text) {
	if (!editor) {
		return;
	}
	// السطر اللي في أول الرسالة بيطلع 0 في أخطاء النسق، فبنرجع لرقم السطر اللي جوه الأقواس
	const direct = /السطر\s*(\d+)/.exec(text);
	const tuple = /\.alif'\s*,\s*(\d+)\s*,\s*(\d+)/.exec(text);
	const number = direct && Number(direct[1]) > 0 ? Number(direct[1]) : tuple ? Number(tuple[1]) : 0;
	if (!number) {
		return;
	}
	const line = number - 1;
	if (!(line >= 0 && line < editor.document.lineCount)) {
		return;
	}
	// نوع الزخرفة بيتعمل مرة واحدة ويتعاد استخدامه بدل إنشاء نوع جديد لكل خطأ
	if (!errorLineDecoration) {
		errorLineDecoration = vscode.window.createTextEditorDecorationType({ isWholeLine: true, backgroundColor: 'rgba(255, 80, 80, 0.18)' });
	}
	const decoration = errorLineDecoration;
	editor.setDecorations(decoration, [new vscode.Range(line, 0, line, 0)]);
	setTimeout(() => {
		// بنشيل الزخرفة من المحرر بس، النوع نفسه بيفضل للاستخدام اللي بعده
		try {
			editor.setDecorations(decoration, []);
		} catch (error) {
			// المحرر اتقفل خلاص
		}
	}, 6000);
	const position = new vscode.Position(line, 0);
	editor.selection = new vscode.Selection(position, position);
	editor.revealRange(new vscode.Range(position, position), vscode.TextEditorRevealType.InCenterIfOutsideViewport);
}

function askForInput() {
	if (inputOpen) {
		return;
	}
	inputOpen = true;
	vscode.window
		.showInputBox({ prompt: 'البرنامج في انتظار إدخال', placeHolder: 'اكتب سطرًا واحدًا' })
		.then((value) => {
			inputOpen = false;
			if (playgroundSocket && playgroundSocket.readyState === 1) {
				playgroundSocket.send(JSON.stringify({ type: 'input', text: value == null ? '' : value }));
			}
		});
}

// السيرفر بيبعت سطر صدى فيه اسم الملف والتوقيت، وبنشيله عشان اللوحة تفضل مخرج البرنامج بس
function stripEcho(text) {
	if (!text) {
		return text;
	}
	return text
		.split(/(?<=\n)/)
		.filter((line) => !ECHO_LINE.test(line.replace(/\r?\n$/, '')))
		.join('');
}

// إطارات السيرفر بتيجي كتير وسريعة؛ بنجمعها ونكتبها مرة واحدة كل 50 مللي
let pendingOutput = '';

function flushOutput(output) {
	if (flushTimer) {
		clearTimeout(flushTimer);
		flushTimer = null;
	}
	if (!pendingOutput) {
		return;
	}
	let text = pendingOutput;
	pendingOutput = '';
	const remaining = OUTPUT_LIMIT - outputChars;
	if (remaining <= 0) {
		if (!outputTruncated) {
			outputTruncated = true;
			output.appendLine('… تم إيقاف العرض: تجاوزت المخرجات الحد المسموح.');
		}
		return;
	}
	// الدفعة الواحدة ممكن تكون أكبر من الباقي، فبنقصّها بدل ما نتعدّى الحد
	if (text.length > remaining) {
		text = text.slice(0, remaining);
		if (!outputTruncated) {
			outputTruncated = true;
			text += '\n… تم إيقاف العرض: تجاوزت المخرجات الحد المسموح.';
		}
	}
	outputChars += text.length;
	output.append(text);
}

function appendThrottled(output, text) {
	pendingOutput += text;
	if (pendingOutput.length > 8192) {
		flushOutput(output);
		return;
	}
	if (!flushTimer) {
		flushTimer = setTimeout(() => flushOutput(output), 50);
	}
}

function handleFrame(raw, editor, output, source, wantsInput) {
	let frame;
	try {
		frame = JSON.parse(raw);
	} catch (error) {
		output.append(String(raw));
		return;
	}
	const text = frame && frame.text != null ? String(frame.text) : '';
	if (frame.type === 'output' || frame.type === 'error') {
		// أول حاجة تيجي من البرنامج: امسح سطر الانتظار عشان اللوحة تفضل مخرج البرنامج بس
		if (noticeShown) {
			noticeShown = false;
			output.clear();
		}
		if (firstOutputTimer) {
			clearTimeout(firstOutputTimer);
			firstOutputTimer = null;
		}
	}
	if (frame.type === 'output') {
		const clean = stripEcho(text);
		if (clean) {
			appendThrottled(output, clean);
		}
		// ادخل() بييجي كإطار output من غير سطر جديد، وبنستنى رد المستخدم.
		// فحص وجود "ادخل" بيتم مرة واحدة لكل تشغيل مش مع كل إطار.
		if (wantsInput && text && !/\n$/.test(text)) {
			askForInput();
		}
		return;
	}
	if (frame.type === 'error') {
		flushOutput(output);
		output.error(text);
		markErrorLine(editor, text);
		return;
	}
	if (frame.type === 'done') {
		flushOutput(output);
		const code = frame.exitCode != null ? Number(frame.exitCode) : frame.code != null ? Number(frame.code) : 0;
		finishRun(output, '', code);
	}
}

async function runInBrowser(editor) {
	const output = playgroundChannel();
	output.clear();
	output.show(true);
	if (playgroundBusy) {
		output.appendLine('هناك برنامج قيد التشغيل بالفعل. اضغط "إيقاف التشغيل" أولًا.');
		return;
	}
	if (typeof WebSocket === 'undefined') {
		finishRun(output, 'هذا المحرر لا يوفّر WebSocket، فلا يمكن التشغيل عبر السيرفر.');
		return;
	}
	setRunning(true);
	playgroundRuns += 1;
	clearRunTimers();
	outputChars = 0;
	outputTruncated = false;
	const token = runToken;
	// سطر انتظار واحد بس، ويظهر لو الاتصال أخد وقت، وينمسح أول ما المخرجات تيجي
	noticeTimer = setTimeout(() => {
		noticeTimer = null;
		noticeShown = true;
		output.appendLine('جارٍ الاتصال بسيرفر التشغيل…');
	}, 2500);
	try {
		if (!playgroundSocket || playgroundSocket.readyState > 1) {
			playgroundSocket = await connectPlayground(output, token);
		}
	} catch (error) {
		if (error && error.message === 'cancelled') {
			finishRun(output, '');
			return;
		}
		finishRun(output, 'تعذّر الاتصال بسيرفر التشغيل بعد ' + PLAYGROUND_TRIES + ' محاولات. تحقّق من اتصال الإنترنت ثم أعد المحاولة.');
		return;
	}
	if (noticeTimer) {
		clearTimeout(noticeTimer);
		noticeTimer = null;
	}
	// لو المستخدم ضغط إيقاف والتشغيل لسه كان بيوصل، منبعتش البرنامج خالص
	if (token !== runToken) {
		finishRun(output, '');
		return;
	}
	const socket = playgroundSocket;
	const source = editor.document.getText();
	const wantsInput = source.indexOf(INPUT_GUARD) !== -1;
	socket.onmessage = (event) => handleFrame(event.data, editor, output, source, wantsInput);
	socket.onclose = () => {
		playgroundSocket = null;
		if (playgroundBusy) {
			finishRun(output, 'انقطع الاتصال بالسيرفر قبل انتهاء البرنامج.');
		}
	};
	try {
		socket.send(JSON.stringify({ type: 'run', code: source }));
	} catch (error) {
		finishRun(output, 'تعذّر إرسال البرنامج إلى السيرفر.');
		return;
	}
	firstOutputTimer = setTimeout(() => {
		firstOutputTimer = null;
		if (playgroundBusy) {
			finishRun(
				output,
				'لم يُرسل السيرفر أي مخرجات خلال ' + Math.round(FIRST_OUTPUT_MS / 1000) + ' ثانية، فأُوقف التشغيل حتى لا يبقى معلّقًا.'
			);
		}
	}, FIRST_OUTPUT_MS);
	runLimitTimer = setTimeout(() => {
		runLimitTimer = null;
		if (playgroundBusy) {
			finishRun(
				output,
				'تجاوز التشغيل ' + Math.round(RUN_LIMIT_MS / 60000) + ' دقائق فأُوقف. تحقّق من البرنامج، مثل حلقة لا تنتهي.'
			);
		}
	}, RUN_LIMIT_MS);
}

function registerStopCommand() {
	return vscode.commands.registerCommand('alif.stopRun', () => stopRun());
}

// ---------- مثال ----------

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
    اطبع("لم يحن بعد")

# السطر التالي إنجليزي، ويبقى من اليسار إلى اليمين
const total = 1 + 2;
`;

function registerSampleCommand() {
	return vscode.commands.registerCommand('alif.openSample', async () => {
		const document = await vscode.workspace.openTextDocument({ language: 'alif', content: SAMPLE });
		await vscode.window.showTextDocument(document, { preview: false });
	});
}

// ---------- اتجاه النص لكل سطر، من غير باتش المحرر ----------

// VS Code بيحط قيمة textDecoration جوه قاعدة CSS زي ما هي، فاللي بعد الفاصلة المنقوطة
// بيتنفذ كـCSS عادي على السطر كله: اتجاه rtl ومحاذاة يمين. و unicode-bidi: plaintext
// عشان الأرقام والكود اللاتيني يفضلوا بترتيبهم الصح جوه السطر العربي.
const RTL_TEXT_CSS = 'none; direction: rtl; text-align: right;';
const ARABIC_LETTER = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/;

function rtlTextOptions(uri) {
	const config = vscode.workspace.getConfiguration('alif', uri);
	return {
		on: config.get('rtlText', true) === true,
		everywhere: config.get('rtlTextAllFiles', false) === true
	};
}

function rtlTextApplies(uri, languageId) {
	// المحرر المعدّل (ألف) بيعمل الاتجاه بنفسه وبشكل صح مع المؤشر، فمنعرضش الاتنين مع بعض
	if (rtlSupported(uri)) {
		return false;
	}
	const { on, everywhere } = rtlTextOptions(uri);
	return on && (everywhere || languageId === 'alif');
}

function registerRtlText(context) {
	const decoration = vscode.window.createTextEditorDecorationType({
		isWholeLine: true,
		textDecoration: RTL_TEXT_CSS
	});
	context.subscriptions.push(decoration);

	// VS Code ماعندهاش editor.id، فبنعمل معرّف لكل محرر بنفسه.
	// قبل كده كان المفتاح undefined فكل المحررات بتتشارك نفس المؤقت
	const editorIds = new WeakMap();
	let nextEditorId = 1;
	const editorKey = (editor) => {
		let id = editorIds.get(editor);
		if (!id) {
			id = nextEditorId++;
			editorIds.set(editor, id);
		}
		return id;
	};
	// مفتاح كل مؤقت -> { timer, uri } عشان نعرف نلغي مؤقتات ملف معيّن لما يتقفل
	const timers = new Map();
	const apply = (editor) => {
		if (!editor) {
			return 0;
		}
		const document = editor.document;
		if (!rtlTextApplies(document.uri, document.languageId)) {
			editor.setDecorations(decoration, []);
			return 0;
		}
		// السطور المرئية بس: الملف الكبير ما بيتفحصش كله مع كل ضغطة مفتاح
		const ranges = [];
		for (const visible of editor.visibleRanges) {
			const last = Math.min(visible.end.line, document.lineCount - 1);
			for (let i = visible.start.line; i <= last; i++) {
				const line = document.lineAt(i);
				if (ARABIC_LETTER.test(line.text)) {
					ranges.push(new vscode.Range(i, 0, i, line.text.length));
				}
			}
		}
		editor.setDecorations(decoration, ranges);
		return ranges.length;
	};

	// تحديث مباشر مع خنق 16 مللي (إطار واحد) بدل تأخير 60 مللي:
	// التأخير كان بيخلي التزيين يوصل بعد الرسم فيبان وميض أثناء التمرير
	const schedule = (editor) => {
		if (!editor) {
			return;
		}
		const key = editorKey(editor);
		if (timers.has(key)) {
			return;
		}
		timers.set(key, {
			uri: editor.document.uri.toString(),
			timer: setTimeout(() => {
				timers.delete(key);
				apply(editor);
			}, 16)
		});
	};

	const applyAll = () => {
		let total = 0;
		for (const editor of vscode.window.visibleTextEditors) {
			total += apply(editor);
		}
		return total;
	};

	if (vscode.window.activeTextEditor) {
		schedule(vscode.window.activeTextEditor);
	}
	// التزيين بيظهر مع أول إعادة رسم للسطر؛ بنطبقه على المحرر الحالي فورًا
	applyAll();
	context.subscriptions.push(
		vscode.window.onDidChangeActiveTextEditor((editor) => schedule(editor)),
		vscode.window.onDidChangeVisibleTextEditors(() => applyAll()),
		vscode.window.onDidChangeTextEditorVisibleRanges((event) => schedule(event.textEditor)),
		vscode.workspace.onDidCloseTextDocument((document) => {
			const key = document.uri.toString();
			// تنضيف مؤقتات المحررات اللي كانت بتعرض الملف ده
			for (const [editorId, entry] of Array.from(timers.entries())) {
				if (entry.uri === key) {
					clearTimeout(entry.timer);
					timers.delete(editorId);
				}
			}
			for (const cache of [textCache, wordCache]) {
				for (const cachedKey of Array.from(cache.keys())) {
					if (cachedKey.startsWith(key + ':')) {
						cache.delete(cachedKey);
					}
				}
			}
		}),
		vscode.workspace.onDidChangeTextDocument((event) => {
			for (const editor of vscode.window.visibleTextEditors) {
				if (editor.document === event.document) {
					schedule(editor);
				}
			}
		}),
		vscode.workspace.onDidChangeConfiguration((event) => {
			if (event.affectsConfiguration('alif.rtlText') || event.affectsConfiguration('alif.rtlTextAllFiles')) {
				applyAll();
			}
		}),
		vscode.commands.registerCommand('alif.toggleRtlText', async () => {
			const config = vscode.workspace.getConfiguration('alif');
			const now = config.get('rtlText', true) === true;
			await config.update('rtlText', !now, vscode.ConfigurationTarget.Global);
			vscode.window.showInformationMessage(now ? 'تم إيقاف اتجاه النص لكل سطر.' : 'تم تشغيل اتجاه النص لكل سطر.');
		})
	);
}

// ---------- شريط الحالة ----------

function registerStatusBar(context) {
	const item = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Right, 100);
	context.subscriptions.push(item);

	const update = () => {
		const editor = vscode.window.activeTextEditor;
		// الشريط مالوش لازمة بره ملفات ألف، فبيختفي بدل ما ياخد مساحة على الفاضي
		if (!editor || editor.document.languageId !== 'alif') {
			item.hide();
			return;
		}
		const uri = editor.document.uri;
		if (rtlSupported(uri)) {
			item.text = rtlEnabled(uri) ? '$(arrow-swap) RTL' : '$(circle-slash) RTL';
			item.tooltip = rtlEnabled(uri)
				? 'اتجاه النص لكل سطر مفعّل. اضغط لإيقافه.'
				: 'اتجاه النص لكل سطر متوقف. اضغط لتشغيله.';
			item.command = 'rtl-alif.rtl';
		} else {
			item.text = '$(eye) RTL معاينة';
			item.tooltip =
				'هذه النسخة من المحرر لا تدعم اتجاه النص لكل سطر. اضغط لفتح معاينة من اليمين لليسار.';
			item.command = 'alif.previewRtl';
		}
		item.show();
	};

	update();
	context.subscriptions.push(
		vscode.window.onDidChangeActiveTextEditor(update),
		vscode.workspace.onDidChangeConfiguration((event) => {
			if (event.affectsConfiguration('editor.' + RTL_SETTING)) {
				update();
			}
		})
	);
}

// ---------- تنبيه مرة واحدة ----------

function announceRtlOnce(context) {
	if (rtlSupported(vscode.window.activeTextEditor && vscode.window.activeTextEditor.document.uri)) {
		return;
	}
	if (context.globalState.get(RTL_NOTICE_KEY)) {
		return;
	}
	context.globalState.update(RTL_NOTICE_KEY, true);
	vscode.window.showInformationMessage(
		'ميزة اتجاه النص لكل سطر تحتاج نسخة المحرر المعدّلة (Alif). بقية الإضافة تعمل بشكل عادي، وهناك "معاينة من اليمين لليسار" تعرض الملف بالاتجاه الصحيح.'
	);
}

// ---------- التفعيل ----------


function activate(context) {
	context.subscriptions.push(registerHoverProvider());
	context.subscriptions.push(registerSignatureHelp());
	context.subscriptions.push(registerFormatter());
	context.subscriptions.push(registerFormatCommand());
	context.subscriptions.push(registerWordCompletion());
	registerAutoImport(context);
	registerDiagnostics(context);
	context.subscriptions.push(registerCodeActions());
	context.subscriptions.push(registerRtlCommand());
	context.subscriptions.push(registerRtlPreview(context));
	context.subscriptions.push(registerRunCommand());
	context.subscriptions.push(registerStopCommand());
	context.subscriptions.push(registerSampleCommand());
	registerRtlText(context);
	registerStatusBar(context);
	announceRtlOnce(context);
}

// تعطيل الإضافة: نلغي المؤقتات ونشيل الزخارف والاتصال بدل ما تفضل شغالة في الخلفية
function deactivate() {
	for (const timer of [noticeTimer, firstOutputTimer, runLimitTimer, flushTimer]) {
		if (timer) {
			clearTimeout(timer);
		}
	}
	noticeTimer = null;
	firstOutputTimer = null;
	runLimitTimer = null;
	flushTimer = null;
	pendingOutput = '';
	if (diagnosticTimers) {
		for (const timer of diagnosticTimers.values()) {
			clearTimeout(timer);
		}
		diagnosticTimers.clear();
	}
	closePlayground();
	if (errorLineDecoration) {
		errorLineDecoration.dispose();
		errorLineDecoration = null;
	}
	if (terminal) {
		terminal.dispose();
		terminal = null;
	}
}

module.exports = { activate, deactivate };
