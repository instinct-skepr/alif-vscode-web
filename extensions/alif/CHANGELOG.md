# Changelog

## [0.8.2] - 2026-12-27

آخر إصدار منشور على Open VSX هو 0.8.1، والترقيم 0.9.x كان داخليًا ولم يُنشر، فالإصدار ده يكمل سلسلة 0.8.x ويجمع كل ما جاء بعد 0.8.1.

### Fixed
- **التشغيل كان يعلّق بلا مخرجات**: كان `isWeb()` يعيد `true` دائمًا، فيتوجّه التشغيل على الديسكتوب إلى سيرفر التشغيل بدل المفسّر المحلي، ويبقى في وضع "قيد التشغيل" بلا نهاية. أُعيد الفحص الحقيقي (`vscode.env.uiKind`)، فأصبح الديسكتوب يستخدم المفسّر المحلي، والمتصفح وحده يستخدم السيرفر.
- التشغيل عبر السيرفر لم يبقَ قابلًا للتعليق: مهلة لكل محاولة اتصال (20 ثانية)، ومهلة لأول مخرجات (45 ثانية)، وسقف زمني للتشغيل كله (5 دقائق)، وكل واحدة منها تُنهي التشغيل وتحرّر الزر برسالة صريحة. ويُمسح ناتج التشغيل السابق عند كل تشغيل جديد.
- أثناء انتظار السيرفر يظهر سطر واحد «جارٍ الاتصال بسيرفر التشغيل…» ويُمحى تلقائيًا عند وصول أول مخرجات.
- كلمة `لاجل` صارت `لكل` في الإكمال التلقائي والمقتطفات والتلوين والتوثيق وفحص الإزاحة. و`لاجل` باقية كصيغة قديمة في التلوين وفحص الإزاحة فقط، حتى لا تتعطّل الملفات القديمة.
- كل الرسائل التي تظهر للمستخدم صارت بالفصحى.

### Added
- اتجاه النص من اليمين إلى اليسار في VS Code العادي من غير باتش: كل سطر فيه عربي يُعرض من اليمين إلى اليسار ومحاذيًا لليمين، والسطور اللاتينية تبقى كما هي. الخيار `alif.rtlText` (مفعّل افتراضيًا)، و`alif.rtlTextAllFiles` يفرضه على أي ملف، وأمر "تشغيل/إيقاف اتجاه النص من اليمين لليسار". يُتجاهل تلقائيًا في نسخة ألف المعدّلة لأن المحرر يتولى الاتجاه بنفسه.

### Changed
- ناتج التشغيل في لوحة "الف" صار مخرج البرنامج فقط: أُزيلت سطور الفواصل والتوقيتات، وهيدر "تشغيل … · السيرفر"، وسطر "خلص."، وسطر الصدى. الأخطاء تبدأ بعلامة ✖ في سطر مستقل، ورمز الخروج غير الصفري يظهر في سطر واحد صريح.
- الخط الافتراضي لملفات `.alif` صار monospace للعربي واللاتيني معًا: `"Courier New", "DejaVu Sans Mono", Consolas, "Liberation Mono", monospace`.

### Note
- التحديد بالموس في الأسطر المعروضة من اليمين يظل محسوبًا من اليسار، وهي خاصية في المحرر نفسه وليست في الإضافة؛ وُضّح ذلك في وصف الخيار `alif.rtlText`.
- الأخطاء في لوحة المخرج غير ملوّنة، لأن اللوحة نص عادي؛ والتيرمنال الذي يدعم الألوان يرسم العربي بالترتيب المنطقي فيظهر مقلوبًا.

## [0.9.3] - 2026-12-27

### Fixed
- **التشغيل كان يعلّق بلا مخرجات**: كان `isWeb()` يعيد `true` دائمًا، فيتوجّه التشغيل على الديسكتوب إلى سيرفر التشغيل بدل المفسّر المحلي، ويبقى في وضع "قيد التشغيل" بلا نهاية. أُعيد الفحص الحقيقي (`vscode.env.uiKind`)، فأصبح الديسكتوب يستخدم المفسّر المحلي، والمتصفح وحده يستخدم السيرفر.
- التشغيل عبر السيرفر لم يبقَ قابلًا للتعليق: مهلة لكل محاولة اتصال (20 ثانية)، ومهلة لأول مخرجات (45 ثانية)، وسقف زمني للتشغيل كله (5 دقائق)، وكل واحدة منها تُنهي التشغيل وتحرّر الزر برسالة صريحة. ويُمسح ناتج التشغيل السابق عند كل تشغيل جديد.
- أثناء انتظار السيرفر يظهر سطر واحد «جارٍ الاتصال بسيرفر التشغيل…» ويُمحى تلقائيًا عند وصول أول مخرجات، حتى لا تبدو اللوحة فارغة بلا سبب.
- كلمة `لاجل` صارت `لكل` في الإكمال التلقائي والمقتطفات والتلوين والتوثيق وفحص الإزاحة. و`لاجل` باقية كصيغة قديمة في التلوين وفحص الإزاحة فقط، حتى لا تتعطّل الملفات القديمة.
- كل الرسائل التي تظهر للمستخدم صارت بالفصحى.

### Note
- التحديد بالموس في الأسطر المعروضة من اليمين يظل محسوبًا من اليسار، وهي خاصية في المحرر نفسه وليست في الإضافة؛ وُضّح ذلك في وصف الخيار `alif.rtlText`.

## [0.9.2] - 2026-12-24

### Changed
- الخط الافتراضي لملفات `.alif` بقى monospace للعربي واللاتيني مع بعض: `"Courier New", "DejaVu Sans Mono", Consolas, "Liberation Mono", monospace`. قبل كده كان فيه خط عربي proportional في أول القائمة، فالفراغات حوالين الأرقام والكود اللاتيني كانت بتطلع أوسع من خانة الحرف. الملفات التانية ما اتأثرتش.
## [0.9.1] - 2026-12-24

### Changed
- ناتج التشغيل في لوحة "الف" بقى مخرج البرنامج بس: اتشالت سطور الفواصل والتوقيتات، وهيدر "تشغيل ... · السيرفر" قبل كل تشغيل، وسطر "خلص."، وسطر الصدى اللي السيرفر بيبعته فيه اسم الملف والتوقيت.
- الأخطاء بقت تبدأ بعلامة ✖ في سطر لوحدها، وكود الخروج غير الصفري بيطلع سطر واحد صريح في آخر التشغيل.

### Note
- الأخطاء مش ملوّنة: لوحة المخرج في VS Code نص عادي مالوش ألوان، والتيرمنال (اللي بيدعم الألوان) بيرسم العربي بالترتيب المنطقي من غير bidi فيطلع مقلوب، فاتفضّل النص العادي.
## [0.9.0] - 2026-12-24

### Added
- اتجاه النص من اليمين للشمال في VS Code العادي، من غير باتش: كل سطر فيه عربي بيتعرض من اليمين للشمال ومحاذي يمين، والسطور اللاتينية تفضل زي ما هي. decorations على مستوى السطر، والنص نفسه ما بيتغيّرش. الخيار `alif.rtlText` (افتراضي مفعّل)، و`alif.rtlTextAllFiles` يفرضه على أي ملف، وأمر "Alif: تشغيل/إيقاف اتجاه النص من اليمين".
- الخيار بيتجاهل نفسه في نسخة ألف المعدّلة، لأن المحرر بيعمل الاتجاه بنفسه هناك.

### Known limitation
- VS Code بيحسب مكان المؤشر والنقر من يسار السطر، ففي السطور المعروضة من اليمين المؤشر والنقر بيتحسبوا بالمقلوب. العرض سليم، لكن تحريك المؤشر بالماوس على سطر عربي بيحط المؤشر في المكان المقابل من الناحية التانية.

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
