// First-person session: the player sits in the doctor's place and talks freely. Fictional game content.
const scripted = [
  [/اسمك|ازيك|إزيك|عامل ايه/, 'أنا سليم.', 'سليم كويس النهارده، بس كان مكسوف في الطريق.', 'تعارف'],
  [/أول كلمة|اول كلمة|كلم|جمل|بيتكلم/, '…عربية. (بيشاور)', 'أول كلمة قالها وعنده سنة ونص، ولسه بيقول كلمتين بالعافية.', 'الكلام'],
  [/سمع|ودن|اسمه/, 'هه؟ (بيبص ناحيتك)', 'بيرد على اسمه، بس عمرنا ما عملنا له كشف سمع.', 'السمع'],
  [/تعليمات|بيفهم|هات/, '(بيجيب الكورة)', 'أيوه، لو قلتله هات الكورة بيجيبها.', 'الفهم'],
  [/حضانة|صحاب|أصحاب|اصحاب|اطفال|أطفال/, 'بلعب لوحدي.', 'المُدرّسة بتقول إنه بيلعب لوحده كتير.', 'الحضانة'],
  [/لعب|بتحب|بيحب/, 'العربية الزرقا!', 'بيحب العربيات والمكعبات جدًا.', 'اللعب'],
  [/البيت|موبايل|شاشة|تلفزيون|تليفزيون/, 'كرتون!', 'بصراحة بيقعد على الموبايل وقت طويل.', 'البيت'],
];
const topics = ['الكلام', 'السمع', 'الفهم', 'الحضانة', 'البيت'];
const css = document.createElement('style');
css.textContent = `
html body.pov #v #roomBar.room-bar,html body.pov #roomBar#roomBar,body.pov header,body.pov #roomBar,body.pov #camBar,body.pov #walkHint,body.pov #ui,body.pov #stageBubbles,body.pov #assessStart,body.pov #povStart{display:none!important}
body.pov #v{position:fixed!important;inset:0!important;width:100vw!important;height:100dvh!important;max-width:none!important;max-height:none!important;z-index:20}
#povStart{position:fixed;z-index:31;top:182px;left:12px;width:auto;min-height:40px;padding:8px 14px;border:0;border-radius:12px;background:#2c3a57;color:#fff;font:700 14px inherit;box-shadow:0 4px 14px #0004;cursor:pointer}
#pov{position:fixed;z-index:50;left:50%;bottom:0;transform:translateX(-50%);width:min(620px,100%);box-sizing:border-box;padding:10px 12px calc(12px + env(safe-area-inset-bottom));background:linear-gradient(#0000,#000c 22%);color:#fff;direction:rtl;text-align:right}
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
        source: target, user_message: message, history: turns.slice(-12), memory: {},
        case_context: { name: 'سليم', age: 4, reason: 'بيتكلم أقل من أصحابه', story: 'طفل في الحضانة جاي مع مامته. بيشاور أكتر ما بيتكلم، وبيرد على اسمه، وبيفهم التعليمات البسيطة، وعمره ما عمل كشف سمع.', current_stage: 'المقابلة الأولى', stage_intro: '', stage_prompt: '', stage_domain: 'language', case_storyline: '' },
      }),
    });
    const data = await response.json();
    return response.ok && data.character_reply ? data.character_reply : null;
  } catch { return null; }
}
async function ask(message) {
  if (busy || !message) return;
  busy = true;
  say('إنتِ', message);
  const match = scripted.find(([pattern]) => pattern.test(message));
  if (match) covered.add(match[3]);
  const child = target === 'child';
  const reply = await liveReply(message)
    ?? (match ? match[child ? 1 : 2] : child ? '(بيبص لمامته)' : 'مش فاهمة قصدك قوي، ممكن تسأليني بطريقة تانية؟');
  turns.push({ role: target, stage: 'المقابلة الأولى', clinician_message: message, character_response: reply, topic: match?.[3] ?? 'general' });
  if (document.body.classList.contains('pov')) { window.__speaking = { who: child ? 'child' : 'caregiver', until: performance.now() + 1200 + reply.length * 60 }; say(child ? 'سليم' : 'الأم', reply); speak(reply, child); }
  busy = false;
}
function finish() {
  const missed = topics.filter(t => !covered.has(t));
  log.replaceChildren(
    el('p', { className: 'line', textContent: `خلصت الجلسة يا دكتورة. سألتي ${turns.length} سؤال، وغطيتي ${topics.length - missed.length} من ${topics.length} موضوعات مهمة.` }),
    el('p', { className: 'line', textContent: missed.length ? `المرة الجاية اسألي عن: ${missed.join('، ')}.` : 'جلسة كاملة. شغل ممتاز.' }),
    el('p', { className: 'line', textContent: 'محاكاة خيالية للعب فقط.' }));
  panel.querySelectorAll('.row').forEach(row => row.remove());
  panel.append(el('div', { className: 'row' }, el('button', { type: 'button', textContent: 'رجوع للعيادة', onclick: leave })));
}
function leave() {
  window.speechSynthesis?.cancel();
  window.__pov = false;
  document.body.classList.remove('pov');
  panel.remove();
  window.dispatchEvent(new Event('resize'));
}
function enter() {
  document.querySelector('[data-room="psych"]')?.click();
  target = 'caregiver'; covered = new Set(); turns = []; busy = false;
  log = el('div', { ariaLive: 'polite' });
  const input = el('input', { placeholder: 'اكتبي سؤالك…', ariaLabel: 'سؤالك', enterKeyHint: 'send' });
  const send = () => { const text = input.value.trim(); if (!busy && text) { input.value = ''; ask(text); } };
  input.onkeydown = event => { if (event.key === 'Enter') send(); };
  const who = [['caregiver', 'أكلم الأم'], ['child', 'أكلم سليم']].map(([value, label]) =>
    el('button', { type: 'button', textContent: label, ariaPressed: String(value === target) }));
  who.forEach((button, index) => { button.onclick = () => { target = index ? 'child' : 'caregiver'; who.forEach(b => { b.ariaPressed = String(b === button); }); }; });
  panel = el('section', { id: 'pov' }, log,
    el('div', { className: 'row' }, ...who, el('button', { type: 'button', textContent: 'إنهاء الجلسة', onclick: finish })),
    el('div', { className: 'row' }, input, el('button', { type: 'button', textContent: 'اسألي', onclick: send })));
  window.__pov = true;
  document.body.classList.add('pov');
  document.body.append(panel);
  window.dispatchEvent(new Event('resize'));
  say('الأم', 'صباح الخير يا دكتورة. أنا قلقانة على سليم، بيتكلم أقل من أصحابه.');
}
document.body.append(el('button', { id: 'povStart', type: 'button', textContent: '🩺 ادخلي الجلسة', onclick: enter }));
