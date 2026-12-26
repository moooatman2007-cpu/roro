التشغيل: افتح Terminal جوه فولدر clinic واكتب: python -m http.server 8000
وبعدين افتح http://localhost:8000 (فتح index.html بالدبل كليك مش هيحمّل المجسمات).
للنشر: ارفع الفولدر كله داخل public/.

هيكل العيادات:
- index.html: غلاف العالم الموحد.
- runtime/clinic-main.js: منطق المشهد والحوار والحالات والتحكم.
- runtime/clinic.css: الواجهة المتجاوبة وطبقة العرض السينمائية.
- runtime/clinic-cinematic.js: إضاءة معمارية ولوحات بيئية وغبار متحرك وخامات إضافية.
- speech/index.html: مسار قديم يحوّل إلى نفس العالم عند جناح التخاطب باستخدام ?room=speech.

الأصول والتراخيص:
- الشخصيات: Microsoft Rocketbox (MIT) - assets/LICENSE-Rocketbox.md
- Three.js 0.160.0 (MIT) - assets/vendor/LICENSE-three.txt
- المحاكاة خيالية تعليمية وليست عيادة فعلية أو أداة تشخيص أو علاج.
