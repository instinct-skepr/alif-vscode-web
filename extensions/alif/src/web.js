/*---------------------------------------------------------------------------------------------
 *  الف — Alif language support, single-file web build
 *
 *  Web extensions run inside the extension host worker, which loads the entry file
 *  with `new Function(...)` and a `require` that only knows the built-in modules
 *  (`vscode` and a few node shims): relative `require()`/`import` of sibling files
 *  cannot work, and the worker does not support ES modules at all. So everything
 *  lives in this one CommonJS file.
 *
 *  Ported from iskepr/AlifExtension v0.6.7. Differences from the desktop extension:
 *   - the RTL command toggles the `editor.rtlAutoDetect` setting that this VS Code
 *     build patches into the editor, instead of appending CSS to the workbench
 *     stylesheet with fs + sudo-prompt;
 *   - the run command explains that running Alif needs a local interpreter,
 *     instead of spawning `alif` through child_process;
 *   - `checkTemplateSyntax()` (called by diagnostics, but commented out in the
 *     original) is gone, and hover returns early when there is no word.
 *--------------------------------------------------------------------------------------------*/

const vscode = require('vscode');

// ---------------------------------------------------------------------------
// hover.js
// ---------------------------------------------------------------------------

function registerHoverProvider() {
  return vscode.languages.registerHoverProvider("alif", {
    provideHover(document, position) {
      const wordRange = document.getWordRangeAtPosition(position);
      if (!wordRange) {
        return undefined;
      }
      const word = document.getText(wordRange);
      const hoverContent = getHoverContent(word);
      if (hoverContent) {
        return new vscode.Hover(
          new vscode.MarkdownString(
            `**فائدة امر ${word}**
            \n\n${hoverContent}
            \n\n[📖 المزيد من المعلومات](https://aliflang.org/Docs#${word})`
          )
        );
      }
    },
  });
}

function getHoverContent(word) {
  const documentation = {
    دالة: "دالة تحتوي على مجموعة من الأوامر تُنفذ بالتسلسل.\n\nمثال:\n\nدالة مرحبا()\n\n    اطبع('السلام عليكم')\n\n    اذا س < ص \n\n        اطبع('ص أكبر من س')",
    اطبع: "دالة لطباعة النصوص في الطرفية.\n\nمثال: اطبع('مرحبا')",
    ادخل: "دالة لقراءة مدخلات المستخدم.\n\nمثال:\n\nاسم = ادخل('أدخل اسمك: ')",
    اذا: "أداة لتنفيذ شرط معين، فإذا تحقق يتم تنفيذ الشفرة داخلها.\n\nمثال:\n\nاذا س < ص \n\n    اطبع('س أصغر من ص')",
    اواذا:
      "أداة تُستخدم بعد 'اذا' لإضافة شرط جديد يُنفذ في حال لم يتحقق الشرط الأول.\n\nمثال:\n\nاذا س < ص\n\n    اطبع('س أصغر من ص')\n\nاواذا س = ص\n\n    اطبع('س تساوي ص')",
    والا: "أداة تُستخدم مع 'اذا' و 'اواذا' لتنفيذ شفرة معين في حال لم تتحقق أي من الشروط السابقة.\n\nمثال:\n\nاذا س < ص\n\n    اطبع('س أصغر من ص')\n\nوالا\n\n    اطبع('س أكبر من أو يساوي ص')",
    لاجل: "حلقة تكرارية تُستخدم لتنفيذ الشفرة عدة مرات بناءً على نطاق محدد.\n\nمثال:\n\nلاجل ب في مدى(10)\n\n    اطبع(ب)\n\nفي هذا المثال، تتكرر الحلقة من 0 إلى 9 يعني 10 مرات، وتطبع قيمة ب في كل تكرار.",
    ارجع: "دالة تُستخدم داخل الدوال لإرجاع قيمة معينة عند استدعاء الدالة.",
    استمر:
      "تُستخدم داخل الحلقات لتخطي التكرار الحالي والانتقال إلى التكرار التالي.\n\nمثال:\n\nاذا س == 4:\n\n    س += 3\n\n    استمر",
    توقف: "تُستخدم داخل الحلقات لإنهاء تنفيذ الحلقة بالكامل عند تحقق شرط معين.\n\nمثال:\n\nاذا س == 4:\n\n    س += 3\n\n    توقف",
    بينما:
      "حلقة تكرارية تستمر في التنفيذ طالما تحقق الشرط المحدد.\n\nمثال:\n\nس = 0\n\n:بينما س < 5\n\n    اطبع(س)\n\n    س += 1",
    صنف: "يُستخدم لإنشاء كائنات وفق تصاميم محددة (البرمجة الكائنية).",
    استورد: "يُستخدم لاستيراد مكتبات خارجية.\n\nمثال:\n\nاستورد تاريخ_هجري",
    نوع: "دالة تُستخدم لمعرفة نوع المتغير.\n\nمثال:\n\nاطبع(نوع(5))",
    صحيح: "دالة لتحويل النص إلى عدد صحيح.\n\nمثال:\n\nرقم = صحيح('123')",
    عشري: "دالة لتحويل النص إلى عدد عشري (كسري).\n\nمثال:\n\nرقم = عشري('12.34')",
    نص: "دالة لتحويل أي قيمة إلى نص.\n\nمثال:\n\nاطبع(نص(123))",
    ".اضف":
      "يُستخدم لإضافة عنصر جديد إلى المصفوفة.\n\nمثال:\n\nمصفوفة = [4, 'سلام']\n\nمصفوفة.اضف(5)\n\nالنتيجة: [4, 'سلام', 5]",
    ".امسح":
      "يُستخدم لحذف عنصر معين من المصفوفة.\n\nمثال:\n\nمصفوفة = [4, 'سلام', 5]\n\nمصفوفة.امسح(5)\n\nالنتيجة: [4, 'سلام']",
    ".ادرج":
      "يُستخدم لإضافة عنصر في موقع معين داخل المصفوفة.\n\nمثال:\n\nمصفوفة = [4, 'سلام']\n\nمصفوفة.ادرج(1, 'صح')\n\nالنتيجة: [4, 'صح', 'سلام']",
    ".مفاتيح()":
      "تُستخدم لاسترجاع مفاتيح الكائن (الفهرس).\n\nمثال:\n\nس = {'أ': 5, 'ب': 7, 'ت': 9}\n\nاطبع(س.مفاتيح())",
    احذف: "يُستخدم لحذف متغير من الذاكرة.\n\nمثال:\n\nس = 5\n\nاحذف س",
    "+": "عملية حسابية تُستخدم للجمع بين قيمتين.\n\nمثال: 1 + 2 = 3",
    "-": "عملية حسابية تُستخدم للطرح بين قيمتين.\n\nمثال: 9 - 3 = 6",
    "*": "عملية حسابية تُستخدم للضرب بين قيمتين.\n\nمثال: 2 * 8 = 16",
    "\\": "عملية حسابية تُستخدم للقسمة بين قيمتين.\n\nمثال: 9 \\ 3 = 3",
    "\\\\": "عملية حسابية تُستخدم لإيجاد باقي القسمة.\n\nمثال: 8 \\\\ 5 = 3",
    "\\*":
      "عملية حسابية تُستخدم لإيجاد ناتج القسمة بدون باقي.\n\nمثال: 8 \\* 3 = 2",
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
    "\\=":
      "تُستخدم لإعادة الإسناد بقسمة قيمة معينة على المتغير.\n\nمثال: س \\= 7",
    "^=": "تُستخدم لإعادة الإسناد برفع المتغير إلى قوة معينة.\n\nمثال: س ^= 3",
    "\\*=":
      "تُستخدم لإعادة الإسناد بإيجاد ناتج القسمة بدون باقي.\n\nمثال: س \\*= 7",
    "\\\\=": "تُستخدم لإعادة الإسناد بإيجاد باقي القسمة.\n\nمثال: س \\\\= 9",
    في: "تُستخدم للتحقق من وجود عنصر ضمن مجموعة.\n\nمثال: 7 في [3, 2, 9]",
    عام: "تُستخدم لجعل متغير عام داخل نطاق معين.\n\nمثال: عام عدد",
    اصل: "تُستخدم للإشارة إلى الصنف الأب في حالة الوراثة.\n\nمثال: اصل()._تهيئة_(المعاملات)",
    غفوة: "تُستخدم لتأخير تنفيذ الشفرة لفترة زمنية معينة.\n\nمثال: غفوة(2) // تأخير لمدة ثانيتين",
    "الوقت()": "تُستخدم للحصول على الوقت الحالي بالثواني.\n\nمثال: الوقت.الوقت()",
  };

  return documentation[word];
}

// ---------------------------------------------------------------------------
// formatter.js
// ---------------------------------------------------------------------------

function registerFormatter() {
  return vscode.languages.registerDocumentFormattingEditProvider("alif", {
    provideDocumentFormattingEdits(document) {
      const edits = [];
      const text = document.getText();
      const lines = text.split(/\r?\n/);
      const spaces = "    ";
      const formattedLines = [];

      for (let i = 0; i < lines.length; i++) {
        const currentLine = document.lineAt(i);
        const trimmedLine = currentLine.text.trimEnd();
        let formattedLine = trimmedLine;
        // معالجة السطر التالي بشكل آمن
        const nextLine = i < lines.length - 1 ? document.lineAt(i + 1) : null;

        // تخطي السطور الفارغة المتكررة
        if (!trimmedLine) {
          if (
            formattedLines.length === 0 ||
            formattedLines[formattedLines.length - 1] !== ""
          ) {
            formattedLines.push("");
          }
          continue;
        }

        // إضافة مسافة قبل السطور التي تبدأ بـ "ارجاع" أو "استمر"
        if (
          formattedLine.startsWith("ارجاع") ||
          formattedLine.startsWith("استمر")
        ) {
          formattedLine = spaces + formattedLine;
        }
        formattedLines.push(formattedLine);
      }

      // إنشاء التعديل النهائي للنص بالكامل
      const start = new vscode.Position(0, 0);
      const end = new vscode.Position(
        document.lineCount - 1,
        document.lineAt(document.lineCount - 1).text.length
      );
      const range = new vscode.Range(start, end);

      edits.push(new vscode.TextEdit(range, formattedLines.join("\n")));
      return edits;
    },
  });
}

// ---------------------------------------------------------------------------
// completions.js
// ---------------------------------------------------------------------------

function showAllWords(context) {
  context.subscriptions.push(
    vscode.languages.registerCompletionItemProvider("alif", {
      provideCompletionItems(document, position) {
        const editor = vscode.window.activeTextEditor;
        if (!editor) {
          return [];
        }
        const text = document.getText();

        const words =
          text.match(
            /[\u0600-\u06FFa-zA-Z_][\u0600-\u06FFa-zA-Z0-9_]*\s*=\s*[^;]+/g
          ) || [];
        const variableNames = new Set();

        words.forEach((word) => {
          const variable = word.split(" = ")[0].trim();
          variableNames.add(variable);
        });

        const uniqueWords = Array.from(
          new Set(
            text.match(/[\u0600-\u06FFa-zA-Z_][\u0600-\u06FFa-zA-Z0-9_]*/g) ||
              []
          )
        );

        const completionItems = uniqueWords.map((word) => {
          const item = new vscode.CompletionItem(
            word,
            vscode.CompletionItemKind.Text
          );

          if (variableNames.has(word)) {
            item.kind = vscode.CompletionItemKind.Variable;
          }

          return item;
        });

        return completionItems;
      },
    })
  );
}

// ---------------------------------------------------------------------------
// autoImport.js
// ---------------------------------------------------------------------------

function registerAutoImport(context) {
  const importsMap = {
    الوقت: "استورد الوقت",
    غفوة: "استورد غفوة من وقت",
    تاريخ: "استورد تاريخ",
    ظل: "استورد ظل من الرياضيات",
    جيب: "استورد جيب من الرياضيات",
    تجيب: "استورد تجيب من الرياضيات",
  };

  context.subscriptions.push(
    vscode.languages.registerCompletionItemProvider(
      "alif",
      {
        provideCompletionItems(document, position) {
          const suggestions = [];

          for (const func in importsMap) {
            const completion = new vscode.CompletionItem(
              func,
              vscode.CompletionItemKind.Function
            );
            completion.insertText = func + "()";

            // ✅ اتأكد إن الاستيراد مش مكرر
            const alreadyImported = document
              .getText()
              .includes(importsMap[func]);
            if (!alreadyImported) {
              completion.additionalTextEdits = [
                vscode.TextEdit.insert(
                  new vscode.Position(0, 0),
                  importsMap[func] + "\n"
                ),
              ];
            }

            suggestions.push(completion);
          }

          return suggestions;
        },
      },
      "."
    )
  );
}

// ---------------------------------------------------------------------------
// diagnostics.js
// ---------------------------------------------------------------------------

function registerDiagnostics(context) {
    const diagnosticCollection =
        vscode.languages.createDiagnosticCollection("alif");
    context.subscriptions.push(diagnosticCollection);

    // تحديث التشخيصات عند تغيير المستند أو فتحه
    vscode.workspace.onDidChangeTextDocument((event) =>
        updateDiagnostics(event.document, diagnosticCollection)
    );
    vscode.workspace.onDidOpenTextDocument((document) =>
        updateDiagnostics(document, diagnosticCollection)
    );
}

// تحديث التشخيصات للمستند
function updateDiagnostics(document, diagnosticCollection) {
    if (document.languageId !== "alif") return;

    const diagnostics = [];
    const lines = document.getText().split(/\r?\n/);

    const availableVariables = collectVariableNames(lines);

    lines.forEach((line, index) => {
        checkNextLines(line, index, lines, diagnostics);
        checkLines(line, index, availableVariables, diagnostics);
    });

    diagnosticCollection.set(document.uri, diagnostics);
}

// التحقق من المسافات البادئة
function checkNextLines(line, index, lines, diagnostics) {
    const trimmed = line.trim();
    if (!trimmed.startsWith("#")) {
        // إذا كان السطر ينتهي بـ ":"، يجب أن يكون السطر التالي مزودًا بمسافة بادئة
        if (trimmed.endsWith(":")) {
            const nextLine = lines[index + 1] || "";
            const nextLineTrimmed = nextLine.trim();

            if (
                nextLineTrimmed &&
                !nextLine.startsWith("\t") &&
                !nextLine.startsWith("  ")
            ) {
                const range = new vscode.Range(
                    index + 1,
                    0,
                    index + 1,
                    nextLine.length
                );
                const message = "السطر يجب أن يحتوي على مسافة بادئة";
                diagnostics.push(
                    new vscode.Diagnostic(
                        range,
                        message,
                        vscode.DiagnosticSeverity.Error
                    )
                );
            }
        }
    }
}

function checkLines(line, index, availableVariables, diagnostics) {
    const trimmed = line.trim();

    if (!trimmed.startsWith("#")) {
        function checkSyntaxErrors(trimmed, index, diagnostics) {
            const patterns = [
                {
                    condition: (line) =>
                        (line.match(/"/g) || []).length % 2 !== 0 ||
                        (line.match(/'/g) || []).length % 2 !== 0,
                    symbol: `" أو '`,
                },
                {
                    condition: (line) => {
                        const open = (line.match(/\(/g) || []).length;
                        const close = (line.match(/\)/g) || []).length;
                        return (open && !close) || (!open && close);
                    },
                    symbol: `( أو )`,
                },
            ];

            patterns.forEach(({ condition, symbol }) => {
                if (condition(trimmed)) {
                    const range = new vscode.Range(
                        index,
                        0,
                        index,
                        trimmed.length
                    );
                    const message = `علامة ${symbol} غير موجودة`;
                    diagnostics.push(
                        new vscode.Diagnostic(
                            range,
                            message,
                            vscode.DiagnosticSeverity.Error
                        )
                    );
                }
            });
        }
        // checkSyntaxErrors(trimmed, index, diagnostics);
    }
}

// // التحقق من الاقواس
// function checkTemplateSyntax(lines, diagnostics) {
//     const brackets = {
//         "{": { close: "}", openLine: -1, isOpen: false },
//         "[": { close: "]", openLine: -1, isOpen: false },
//         "(": { close: ")", openLine: -1, isOpen: false },
//     };

//     lines.forEach((line, index) => {
//         for (const open in brackets) {
//             const close = brackets[open].close;

//             if (line.includes(open)) {
//                 if (brackets[open].isOpen) {
//                     const range = new vscode.Range(
//                         index,
//                         0,
//                         index,
//                         line.length
//                     );
//                     diagnostics.push(
//                         new vscode.Diagnostic(
//                             range,
//                             `القوس ${open} مغلق في مكان غير صحيح`,
//                             vscode.DiagnosticSeverity.Error
//                         )
//                     );
//                 } else {
//                     brackets[open].isOpen = true;
//                     brackets[open].openLine = index;
//                 }
//             }

//             if (line.includes(close)) {
//                 if (!brackets[open].isOpen) {
//                     const range = new vscode.Range(
//                         index,
//                         0,
//                         index,
//                         line.length
//                     );
//                     diagnostics.push(
//                         new vscode.Diagnostic(
//                             range,
//                             `القوس ${close} غير مفتوح`,
//                             vscode.DiagnosticSeverity.Error
//                         )
//                     );
//                 } else {
//                     brackets[open].isOpen = false;
//                     brackets[open].openLine = -1;
//                 }
//             }
//         }
//     });
//     for (const open in brackets) {
//         const b = brackets[open];
//         if (b.isOpen && b.openLine !== -1) {
//             const range = new vscode.Range(
//                 b.openLine,
//                 0,
//                 b.openLine,
//                 lines[b.openLine].length
//             );
//             diagnostics.push(
//                 new vscode.Diagnostic(
//                     range,
//                     `القوس ${b.close} غير مغلق`,
//                     vscode.DiagnosticSeverity.Error
//                 )
//             );
//         }
//     }
// }

// جمع أسماء المتغيرات المعروفة
function collectVariableNames(lines) {
    const variables = [];
    lines.forEach((line) => {
        const trimmed = line.trim();
        if (trimmed.includes(" = ")) {
            const parts = trimmed.split("=");
            if (parts.length >= 2) {
                const variableName = parts[0].trim();
                if (
                    /^[\u0600-\u06FFa-zA-Z][\u0600-\u06FFa-zA-Z0-9_]*$/.test(
                        variableName
                    )
                ) {
                    variables.push(variableName);
                }
            }
        }
    });
    return variables;
}

// ---------------------------------------------------------------------------
// rtl.js
// ---------------------------------------------------------------------------

// Desktop Alif injected `direction: rtl` CSS into workbench.desktop.main.css.
// In the browser there is no file to patch, so the command flips the editor
// option this build adds (see patches/0001-rtl-autodetect.patch), which makes
// each line that contains Arabic render right-to-left on its own.

const SETTING = 'rtlAutoDetect';

function registerRtlCommand(context) {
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

// ---------------------------------------------------------------------------
// run.js
// ---------------------------------------------------------------------------

// Desktop Alif runs the file with `alif <file>` through child_process.
// A browser cannot start processes, so the command stays in the UI (same
// button, same shortcut) and says what it would need.

function registerRunCommand() {
	return vscode.commands.registerCommand('alif.runCode', () => {
		vscode.window.showInformationMessage(
			'تشغيل ملفات الف محتاج مفسّر الف على جهازك. النسخة دي شغالة جوه المتصفح، فمش قادرة تشغل برامج. تقدر تجرب التلوين والإكمال والاتجاه من غير تشغيل.'
		);
	});
}

// ---------------------------------------------------------------------------
// sample.js
// ---------------------------------------------------------------------------

// The web build has no file system provider by default, so an empty window
// would make the language support hard to see. This opens an untitled Alif
// document with mixed Arabic and ASCII lines, which is what the RTL detection
// in this build keys off.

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

function registerSampleCommand() {
	return vscode.commands.registerCommand('alif.openSample', async () => {
		const document = await vscode.workspace.openTextDocument({ language: 'alif', content: SAMPLE });
		await vscode.window.showTextDocument(document, { preview: false });
	});
}


// ---------------------------------------------------------------------------
// activation
// ---------------------------------------------------------------------------

function activate(context) {
	context.subscriptions.push(registerHoverProvider());
	context.subscriptions.push(registerFormatter());
	context.subscriptions.push(showAllWords(context));
	context.subscriptions.push(registerAutoImport(context));
	registerDiagnostics(context);
	context.subscriptions.push(registerRtlCommand(context));
	context.subscriptions.push(registerRunCommand());
	context.subscriptions.push(registerSampleCommand());
}

function deactivate() { }

module.exports = { activate, deactivate };
