// First-person session: the player sits in the doctor's place and talks freely. Fictional game content.
// Each rule: pattern, child's answer, mother's answer, topic covered.
const cases = [
  { kid: 'selim', name: 'سليم', age: 4, clinic: 'speech', reason: 'بيتكلم أقل من أصحابه',
    story: 'طفل في الحضانة جاي مع مامته. بيشاور أكتر ما بيتكلم، أول كلمة قالها وعنده سنة ونص ولسه بيقول كلمتين. بيرد على اسمه وبيفهم التعليمات البسيطة، وعمره ما عمل كشف سمع. بيقعد على الموبايل كتير.',
    hello: 'صباح الخير يا دكتورة. أنا قلقانة على سليم، بيتكلم أقل من أصحابه.',
    rules: [
      [/كلم|جمل|بيتكلم/, '…عربية. (بيشاور)', 'أول كلمة قالها وعنده سنة ونص، ولسه بيقول كلمتين بالعافية.', 'الكلام'],
      [/سمع|ودن|اسمه/, 'هه؟ (بيبص ناحيتك)', 'بيرد على اسمه، بس عمرنا ما عملنا له كشف سمع.', 'السمع'],
      [/تعليمات|بيفهم|هات/, '(بيجيب الكورة)', 'أيوه، لو قلتله هات الكورة بيجيبها.', 'الفهم'],
      [/حضانة|صحاب|أصحاب|اصحاب/, 'بلعب لوحدي.', 'المُدرّسة بتقول إنه بيلعب لوحده كتير.', 'الحضانة'],
      [/البيت|موبايل|شاشة|تلفزيون|تليفزيون/, 'كرتون!', 'بصراحة بيقعد على الموبايل وقت طويل.', 'البيت'],
    ] },
  { kid: 'mariam', name: 'مريم', age: 7, clinic: 'psychology', reason: 'بقت ترفض تروح المدرسة',
    story: 'طفلة في سنة تانية ابتدائي. من شهر بتعيط الصبح وبتشتكي من وجع بطن قبل المدرسة. نقلت فصل جديد من شهر ونص وبعدت عن صاحبتها. نومها متقطع، وفي الإجازة بتبقى كويسة. بتحب الرسم.',
    hello: 'أهلًا يا دكتورة. مريم كل يوم الصبح تعيط ومش عايزة تروح المدرسة.',
    rules: [
      [/مدرسة|فصل|ميس|مدرس/, 'مش عايزة أروح.', 'المشكلة بدأت من شهر تقريبًا، بعد ما اتنقلت فصل جديد.', 'المدرسة'],
      [/صاحب|صحاب|أصحاب|اصحاب/, 'ملك مش معايا دلوقتي…', 'صاحبتها الوحيدة في الفصل القديم.', 'الأصحاب'],
      [/بطن|وجع|دكتور|صحة/, 'بطني بتوجعني الصبح.', 'بتشتكي من بطنها أيام المدرسة بس، ولسه ما كشفناش عليها.', 'الصحة'],
      [/نوم|بتنام|بالليل/, 'بصحى كتير.', 'بقت تصحى بالليل وتيجي تنام جنبي.', 'النوم'],
      [/حاسة|زعلان|خايف|بتحسي|مبسوط/, 'خايفة شوية.', 'في الإجازة بتبقى كويسة وبتضحك وبترسم.', 'المشاعر'],
    ] },
  { kid: 'youssef', name: 'يوسف', age: 6, clinic: 'speech', reason: 'بقى بيتهته في الكلام',
    story: 'طفل في أولى ابتدائي. من أربع شهور بدأ يكرر أول الحروف، وبيزيد لما يكون متحمس أو مستعجل. والده كان بيتهته وهو صغير. بقى أحيانًا يسكت عشان ما يتكلمش. بيفهم كويس وبيحب الكورة.',
    hello: 'صباح الخير. يوسف بقاله فترة بيتهته، وأنا خايفة يتكسف من الكلام.',
    rules: [
      [/امتى|إمتى|من كام|بدأ|بدا/, 'م… مش فاكر.', 'من حوالي أربع شهور.', 'البداية'],
      [/بيزيد|امتى بيتهته|متحمس|مستعجل/, 'ل… لما بستعجل.', 'بيزيد لما يكون متحمس أو حد بيقاطعه.', 'المواقف'],
      [/عيلة|العيلة|باباه|والده|وراث/, 'ب… بابا!', 'باباه كان بيتهته وهو صغير.', 'العيلة'],
      [/مدرسة|صحاب|أصحاب|اصحاب|بيضحكوا/, 'ساعات ب… بسكت.', 'بقى ساعات يسكت في الفصل عشان ما يتكلمش.', 'المدرسة'],
      [/حاسس|زعلان|متضايق|بتحس/, 'ب… بتضايق.', 'بيتضايق لو حد كمّل الجملة بداله.', 'المشاعر'],
    ] },
];
let current = cases[0];
const readNumber = (key, fallback) => { try { return Number(localStorage.getItem(key) ?? fallback) || 0; } catch { return fallback; } };
const writeNumber = (key, value) => { try { localStorage.setItem(key, value); } catch { /* private mode */ } };

const css = document.createElement('style');
css.textContent = `
html body.pov #v #roomBar.room-bar,html body.pov #roomBar#roomBar,body.pov header,body.pov #roomBar,body.pov #camBar,body.pov #walkHint,body.pov #ui,body.pov #stageBubbles,body.pov #assessStart,body.pov #povStart{display:none!important}
body.pov #v{position:fixed!important;inset:0!important;width:100vw!important;height:100dvh!important;max-width:none!important;max-height:none!important;z-index:20}
#povStart{position:fixed;z-index:31;top:182px;left:12px;width:auto;min-height:40px;padding:8px 14px;border:0;border-radius:12px;background:#2c3a57;color:#fff;font:700 14px inherit;box-shadow:0 4px 14px #0004;cursor:pointer}
#pov{position:fixed;z-index:50;left:50%;bottom:0;transform:translateX(-50%);width:min(620px,100%);box-sizing:border-box;padding:10px 12px calc(12px + env(safe-area-inset-bottom));background:linear-gradient(#0000,#000c 22%);color:#fff;direction:rtl;text-align:right}
#pov.desk{background:#1c2338f2;border-radius:18px 18px 0 0}
#pov.desk span{align-self:center}
#pov.desk .row button{flex:1}
#pov .line{margin:6px 0;line-height:1.6;text-shadow:0 1px 3px #000}
#pov .row{display:flex;gap:6px;margin-top:8px}
#pov input{flex:1;min-width:0;padding:11px;border-radius:12px;border:0;font:16px inherit}
#pov button{width:auto;margin:0;min-height:40px;padding:8px 12px;border:0;border-radius:12px;background:#f4ede2;color:#1f2a44;font:700 14px inherit;cursor:pointer}
#pov button[aria-pressed=true]{background:#e0b98a}`;
document.head.append(css);

const el = (tag, props = {}, ...kids) => { const node = Object.assign(document.createElement(tag), props); node.append(...kids); return node; };
let panel, log, target, covered, turns, busy;

function say(who, text) {
  log.append(el('p', { className: 'line', textContent: `${who}: ${text}` }));
  while (log.children.length > 3) log.firstChild.remove();
}
function speak(text, child) {
  const voice = window.speechSynthesis?.getVoices().find(v => v.lang.startsWith('ar'));
  if (!voice) return;
  speechSynthesis.cancel();
  speechSynthesis.speak(Object.assign(new SpeechSynthesisUtterance(text.replace(/\(.*?\)/g, '')), { voice, lang: voice.lang, pitch: child ? 1.6 : 1.05 }));
}
async function liveReply(message) {
  const live = window.__clinicLive;
  if (!live) return null;
  try {
    const response = await fetch(live.url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', apikey: live.key },
      signal: AbortSignal.timeout(9000),
      body: JSON.stringify({
        clinic_type: current.clinic,
        source: target, user_message: message, history: turns.slice(-12), memory: {},
        case_context: { name: current.name, age: current.age, reason: current.reason, story: current.story, current_stage: 'المقابلة الأولى', stage_intro: '', stage_prompt: '', stage_domain: current.clinic === 'speech' ? 'language' : 'emotion', case_storyline: '' },
      }),
    });
    const data = await response.json();
    return response.ok && data.character_reply ? data : null;
  } catch { return null; }
}
async function ask(message) {
  if (busy || !message) return;
  busy = true;
  say('إنتِ', message);
  const match = current.rules.find(([pattern]) => pattern.test(message));
  if (match) covered.add(match[3]);
  const child = target === 'child';
  const live = await liveReply(message);
  const reply = live?.character_reply
    ?? (match ? match[child ? 1 : 2] : child ? '(بيبص لمامته)' : 'مش فاهمة قصدك قوي، ممكن تسأليني بطريقة تانية؟');
  turns.push({ role: target, stage: 'المقابلة الأولى', clinician_message: message, character_response: reply, topic: match?.[3] ?? 'general' });
  if (document.body.classList.contains('pov')) { window.__speaking = { who: child ? 'child' : 'caregiver', until: performance.now() + 1200 + reply.length * 60 }; say(child ? current.name : 'الأم', live?.body_language ? `${reply} (${live.body_language})` : reply); speak(reply, child); }
  busy = false;
}
function finish() {
  const all = current.rules.map(rule => rule[3]);
  const missed = all.filter(t => !covered.has(t));
  const fee = readNumber('roro_fee', 300);
  const paid = turns.length >= 3;
  if (paid) writeNumber('roro_earnings', readNumber('roro_earnings', 0) + fee);
  log.replaceChildren(
    el('p', { className: 'line', textContent: `خلصت جلسة ${current.name} يا دكتورة. سألتي ${turns.length} سؤال، وغطيتي ${all.length - missed.length} من ${all.length} موضوعات مهمة.` }),
    el('p', { className: 'line', textContent: missed.length ? `المرة الجاية اسألي عن: ${missed.join('، ')}.` : 'جلسة كاملة. شغل ممتاز.' }),
    el('p', { className: 'line', textContent: paid ? `الكشف: ${fee} ج.م ✅ إجمالي العيادة: ${readNumber('roro_earnings', 0)} ج.م` : 'الكشف بيتحسب بعد 3 أسئلة على الأقل.' }),
    el('p', { className: 'line', textContent: 'محاكاة خيالية للعب فقط.' }));
  panel.querySelectorAll('.row').forEach(row => row.remove());
  panel.append(el('div', { className: 'row' }, el('button', { type: 'button', textContent: 'رجوع للعيادة', onclick: leave })));
}
function leave() {
  window.speechSynthesis?.cancel();
  window.__pov = false;
  window.__sessionKid = null;
  document.body.classList.remove('pov');
  panel.remove();
  window.dispatchEvent(new Event('resize'));
}
function reception() {
  if (document.getElementById('pov')) return;
  const fee = el('input', { type: 'number', min: 0, step: 50, value: readNumber('roro_fee', 300), ariaLabel: 'سعر الكشف بالجنيه', inputMode: 'numeric' });
  fee.onchange = () => writeNumber('roro_fee', Math.max(0, Number(fee.value) || 0));
  panel = el('section', { id: 'pov', className: 'desk' },
    el('p', { className: 'line', textContent: `الاستقبال · إجمالي العيادة: ${readNumber('roro_earnings', 0)} ج.م` }),
    el('div', { className: 'row' }, el('span', { textContent: 'سعر الكشف (ج.م)' }), fee),
    ...cases.map(item => el('div', { className: 'row' }, el('button', { type: 'button', textContent: `${item.name} · ${item.age} سنين · ${item.reason}`, onclick: () => { panel.remove(); enter(item); } }))),
    el('div', { className: 'row' }, el('button', { type: 'button', textContent: 'إلغاء', onclick: () => panel.remove() })));
  document.body.append(panel);
}
function enter(chosen) {
  current = chosen;
  window.__sessionKid = current.kid;
  document.querySelector('[data-room="psych"]')?.click();
  target = 'caregiver'; covered = new Set(); turns = []; busy = false;
  log = el('div', { ariaLive: 'polite' });
  const input = el('input', { placeholder: 'اكتبي سؤالك…', ariaLabel: 'سؤالك', enterKeyHint: 'send' });
  const send = () => { const text = input.value.trim(); if (!busy && text) { input.value = ''; ask(text); } };
  input.onkeydown = event => { if (event.key === 'Enter') send(); };
  const who = [['caregiver', 'أكلم الأم'], ['child', 'أكلم سليم']].map(([value, label]) =>
    el('button', { type: 'button', textContent: label.replace('سليم', current.name), ariaPressed: String(value === target) }));
  who.forEach((button, index) => { button.onclick = () => { target = index ? 'child' : 'caregiver'; who.forEach(b => { b.ariaPressed = String(b === button); }); }; });
  panel = el('section', { id: 'pov' }, log,
    el('div', { className: 'row' }, ...who, el('button', { type: 'button', textContent: 'إنهاء الجلسة', onclick: finish })),
    el('div', { className: 'row' }, input, el('button', { type: 'button', textContent: 'اسألي', onclick: send })));
  window.__pov = true;
  document.body.classList.add('pov');
  document.body.append(panel);
  window.dispatchEvent(new Event('resize'));
  say('الأم', current.hello);
}
document.body.append(el('button', { id: 'povStart', type: 'button', textContent: '🩺 ادخلي الجلسة', onclick: reception }));
