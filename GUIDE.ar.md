# استخدام K Liquid Glass

## جرّب المادة

افتح الملف المستقل `dist/Studio.html`. إذا عندك الكود وحده، شغّل `npm run demo` من مجلد المكتبة حتى يتولّد الملف. ما تحتاج تثبّت حزم إضافية.

1. اختار **Grid** وطفّي **Icons & type** و **Simulated glow**. حرّك **Refraction** من صفر إلى ٠٫٨ وراقب انحناء الخطوط.
2. جرّب **Edge depth** لتوسيع المنطقة المنحنية و **Highlights** حتى تنظّم اللمعة. قلّل **Dispersion** إذا شفت ألوان مزعجة على الحواف.
3. شغّل **Inner lens** وطفّيه حتى تشوف أثر الطبقة الثانية. أثناء السحب، النص والأيقونات يبقون واضحين لأنهم مرسومين فوق الزجاج.
4. جرّب **Lens** واسحب العدسة فوق خطوط الشبكة. بعدها اختار **Panel** وخلفية **Dusk** وجرّب **Crystal** و **Frost** و **Smoke**.
5. افتح صورة محلية من **+ Image** وشغّل **Motion**. تگدر توقف وتسحب شريط الوقت. **Get code** ينسخ إعدادات اللحظة الحالية ويترك اختيار الخلفية إلك.

## استخدمها بالويب

بالكود، حدّد مصدر الخلفية ومرّره للمحرّك. مثال بسيط بملف JavaScript يستخدم ES modules داخل مشروعك، ويفترض وجود صورة محمّلة وعنصر canvas.

```js
import { createGlass } from './src/index.js';

const image = document.querySelector('img');
await image.decode();
const canvas = document.querySelector('canvas');
canvas.width = image.naturalWidth;
canvas.height = image.naturalHeight;

const glass = createGlass(canvas);
glass.setSource(image);
glass.draw({
  width: 0.62,
  height: 0.35,
  round: 0.45,
  depth: 0.75,
  frost: 0.28,
  shine: 0.82
});
```

خلي النصوص والأزرار بطبقة HTML فوق الزجاج. إذا عندك خلفية متحركة، حدّث المصدر بعد تجهيز كل فريم. استدعِ `glass.dispose()` عند إزالة العنصر.

## استخدمها بالموشن

```js
import { sampleFrame } from './src/motion.js';

const keys = [
  { time: 0, width: 0.25, pulse: 0 },
  { time: 0.3, width: 0.72, pulse: 0.85 },
  { time: 0.55, width: 0.66, pulse: 0.15 }
];

function drawFrame(frame, fps) {
  const state = sampleFrame(frame, fps, keys);
  glass.draw({ ...state, height: 0.32, round: 1, glowSpread: 0.82 });
}
drawFrame(18, 60);
```

مرّر رقم الفريم ومعدل الإطارات من برنامج الموشن. أزمنة المفاتيح بالثواني. إذا تريد لمعان متزامن ويا الصوت، مرّر شدّة بين صفر وواحد إلى `pulse`. المسجّل التجريبي يحاكي الشدّة وما يفتح المايك. تلقى مثال المسجّل بكامل طبقاته في [README](README.md).

المحرّك ياخذ صورة أو فيديو أو Canvas كمصدر واضح. تأثير الانكسار يحتاج WebGL2. إذا ما توفر، المختبر يعرض شفافية وتمويه مبسّطين. التحكّم بالفريمات متاح، وتصدير الفيديو يحتاج ربطه ببرنامج الرندر.
