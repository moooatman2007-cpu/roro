// First-person session: the player sits in the doctor's place and talks freely. Fictional game content.
// Each rule: pattern, child's answer, mother's answer, topic covered.
const cases = [
  { kid: 'selim', name: 'سليم', age: 4, clinic: 'speech', reason: 'بيتكلم أقل من أصحابه',
    story: 'طفل في الحضانة جاي مع مامته. بيشاور أكتر ما بيتكلم، أول كلمة قالها وعنده سنة ونص ولسه بيقول كلمتين. بيرد على اسمه وبيفهم التعليمات البسيطة، وعمره ما عمل كشف سمع. بيقعد على الموبايل كتير.',
    hello: 'صباح الخير يا دكتورة. أنا قلقانة على سليم، بيتكلم أقل من أصحابه.',
    rules: [
      [/كلم|جمل|بيتكلم/, '…عربية. (بيشاور)', 'أول كلمة قالها وعنده سنة ونص، ولسه بيقول كلمتين بالعافية.', 'الكلام'],
      [/سمع|ودن/, 'هه؟ (بيبص ناحيتك)', 'بيرد على اسمه، بس عمرنا ما عملنا له كشف سمع.', 'السمع'],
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
let panel, log, target, covered, turns, busy, activeInput, speakerButtons = [], retryControl;
let speakerMemory = { child: [], caregiver: [] };

function say(who, text) {
  log.append(el('p', { className: 'line', textContent: `${who}: ${text}` }));
  while (log.children.length > 8) log.firstChild.remove();
}
function speak(text, child) {
  const voice = window.speechSynthesis?.getVoices().find(v => v.lang.startsWith('ar'));
  if (!voice) return;
  speechSynthesis.cancel();
  speechSynthesis.speak(Object.assign(new SpeechSynthesisUtterance(text.replace(/\(.*?\)/g, '')), { voice, lang: voice.lang, pitch: child ? 1.6 : 1.05 }));
}
async function liveReply(message) {
  const live = window.__clinicLive;
  if (!live) throw new Error('إعداد الاتصال بخدمة المحادثة غير موجود.');
  let response;
  try {
    response = await fetch(live.url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', apikey: live.key },
      signal: AbortSignal.timeout(32000),
      cache: 'no-store',
      body: JSON.stringify({
        clinic_type: current.clinic,
        source: target,
        user_message: message,
        history: turns.slice(-12),
        memory: {
          child_memory: speakerMemory.child.slice(-8),
          caregiver_memory: speakerMemory.caregiver.slice(-8),
        },
        case_context: {
          name: current.name,
          age: current.age,
          reason: current.reason,
          story: current.story,
          current_stage: 'المقابلة الأولى',
          stage_intro: '',
          stage_prompt: '',
          stage_domain: current.clinic === 'speech' ? 'language' : 'emotion',
          case_storyline: '',
        },
      }),
    });
  } catch (error) {
    if (error?.name === 'TimeoutError') throw new Error('انتهت مهلة انتظار رد Groq. احتفظت بسؤالك؛ اضغطي إعادة المحاولة.');
    throw new Error('تعذر الاتصال بخادم المحادثة. احتفظت بسؤالك؛ اضغطي إعادة المحاولة.');
  }

  let data = {};
  try { data = await response.json(); } catch { /* checked below */ }
  if (!response.ok) {
    const code = String(data?.code || '');
    if (code === 'missing_groq_key') throw new Error('مفتاح GROQ_API_KEY غير موجود في أسرار Supabase.');
    if (code === 'rate_limiter_unavailable') throw new Error('خدمة تحديد الطلبات في Supabase غير متاحة.');
    if (code === 'invalid_public_key' || code === 'origin_not_allowed') throw new Error('تم رفض الاتصال بإعدادات الوصول.');
    if (code === 'provider_rate_limited' || response.status === 429) throw new Error('Groq وصل للحد المؤقت للطلبات. حاولي مرة أخرى بعد قليل.');
    if (code === 'provider_request_failed') throw new Error('Groq رفض الطلب. راجعي إعداد النموذج ومفتاح API.');
    if (code === 'model_unavailable') throw new Error('Groq غير متاح الآن أو انتهت مهلة الاتصال.');
    throw new Error('فشل الاتصال (HTTP ' + response.status + ', ' + (code || 'unknown') + ').');
  }
  if (!data?.character_reply || !data?.next_question || data?.response_source !== 'groq') {
    throw new Error('وصل رد غير مكتمل أو غير موثّق من Groq. لم أستبدله برد جاهز.');
  }
  return data;
}
function updateSpeakerButtons() {
  speakerButtons.forEach((button, index) => {
    const value = index === 0 ? 'caregiver' : 'child';
    button.ariaPressed = String(value === target);
  });
}
function offerRetry(message, error) {
  if (retryControl?.isConnected) retryControl.remove();
  const row = el('div', { className: 'row' });
  const retry = el('button', {
    type: 'button',
    textContent: 'إعادة المحاولة',
    onclick: () => { row.remove(); retryControl = null; ask(message, true); },
  });
  row.append(el('span', { className: 'line', textContent: 'لم يصل رد حي من Groq، لذلك لم أسجل ردًا بديلًا: ' + error }), retry);
  log.append(row);
  retryControl = row;
}
async function ask(message, isRetry = false) {
  if (busy || !message) return false;
  busy = true;
  if (!isRetry) say('إنتِ', message);
  else if (retryControl?.isConnected) { retryControl.remove(); retryControl = null; }

  const askedSource = target;
  const child = askedSource === 'child';
  const waiting = el('p', { className: 'line', textContent: 'الشخصية بتفكر وبترد…' });
  log.append(waiting);
  try {
    const live = await liveReply(message);
    waiting.remove();
    const reply = live.character_reply;
    const replyLabel = askedSource === 'teacher' ? 'المعلمة' : child ? current.name : 'الأم';
    if (live.grounding_status === 'evidence_found') {
      const match = current.rules.find(([pattern]) => pattern.test(message));
      if (match) covered.add(match[3]);
    }
    turns.push({
      role: askedSource,
      stage: 'المقابلة الأولى',
      clinician_message: message,
      character_response: reply,
      topic: live.topic || 'general',
      grounding_status: live.grounding_status || 'not_applicable',
      reply_kind: live.reply_kind || 'uncertain',
      next_source: live.next_source || askedSource,
    });
    if (live.memory_update && live.grounding_status === 'evidence_found') {
      speakerMemory[askedSource === 'child' ? 'child' : 'caregiver'].push(live.memory_update);
    }
    window.__speaking = {
      who: child ? 'child' : 'caregiver',
      until: performance.now() + 1200 + reply.length * 60,
    };
    say(replyLabel, live.body_language ? reply + ' (' + live.body_language + ')' : reply);
    speak(reply, child);
    say('متابعة مقترحة', live.next_question);

    target = live.next_source === 'child' ? 'child' : 'caregiver';
    updateSpeakerButtons();
    if (target !== askedSource) {
      say('توجيه الحوار', target === 'child'
        ? 'دلوقتي تقدري توجهي سؤال جديد لسليم.'
        : 'دلوقتي الأفضل نكمل مع الأم بدل تكرار السؤال على الطفل.');
    }
    if (activeInput && activeInput.value.trim() === message) activeInput.value = '';
    return true;
  } catch (error) {
    waiting.remove();
    offerRetry(message, error?.message || 'تعذر الاتصال.');
    return false;
  } finally {
    busy = false;
  }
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
  target = 'caregiver';
  covered = new Set();
  turns = [];
  busy = false;
  speakerMemory = { child: [], caregiver: [] };
  speakerButtons = [];
  retryControl = null;
  log = el('div', { ariaLive: 'polite' });
  activeInput = el('input', { placeholder: 'اكتبي سؤالك…', ariaLabel: 'سؤالك', enterKeyHint: 'send' });
  const send = () => {
    const text = activeInput.value.trim();
    if (!busy && text) ask(text);
  };
  activeInput.onkeydown = event => { if (event.key === 'Enter') send(); };
  const who = [
    el('button', { type: 'button', textContent: 'أكلم الأم', ariaPressed: 'true' }),
    el('button', { type: 'button', textContent: 'أكلم ' + current.name, ariaPressed: 'false' }),
  ];
  speakerButtons = who;
  who.forEach((button, index) => {
    button.onclick = () => {
      target = index === 0 ? 'caregiver' : 'child';
      updateSpeakerButtons();
    };
  });
  panel = el('section', { id: 'pov' }, log,
    el('div', { className: 'row' }, ...who, el('button', { type: 'button', textContent: 'إنهاء الجلسة', onclick: finish })),
    el('div', { className: 'row' }, activeInput, el('button', { type: 'button', textContent: 'اسألي', onclick: send })));
  window.__pov = true;
  document.body.classList.add('pov');
  document.body.append(panel);
  window.dispatchEvent(new Event('resize'));
  say('الأم', current.hello);
}
document.body.append(el('button', { id: 'povStart', type: 'button', textContent: '🩺 ادخلي الجلسة', onclick: reception }));
