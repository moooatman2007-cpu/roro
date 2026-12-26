// Guided assessment session: observe, ask, take notes, plan, report. Fictional game content only.
const CASE = {
  title: 'سليم · ٤ سنين',
  story: 'ماما سليم قلقانة لأنه بيتكلم أقل من أصحابه في الحضانة.',
  observe: [
    ['بيشاور على اللعبة بدل ما يطلبها بالكلام', true],
    ['بيبص لمامته لما حد يسأله', true],
    ['بيستجيب لاسمه', true],
    ['بيكسر الألعاب بعنف', false],
    ['رافض يقعد خالص', false],
  ],
  questions: [
    ['قال أول كلمة وعنده كام؟', 'الأم: حوالي سنة ونص.', true],
    ['بيكوّن جمل من كام كلمة؟', 'الأم: كلمتين بالعافية.', true],
    ['سمعه اتفحص قبل كده؟', 'الأم: لأ، عمرنا ما عملنا كشف سمع.', true],
    ['بيفهم التعليمات البسيطة؟', 'الأم: أيوه، لو قلتله هات الكورة بيجيبها.', true],
    ['بيحب ياكل إيه؟', 'الأم: المكرونة.', false],
    ['لونه المفضل إيه؟', 'سليم بيشاور على المكعب الأزرق.', false],
  ],
  plans: [
    ['كشف سمع، وتقييم تخاطب متخصص، ولعب وكلام يومي في البيت', 'اختيار متوازن: بيستبعد مشكلة السمع ويشرك الأسرة.', true],
    ['نستنى سنة ونشوف', 'الانتظار ممكن يأخر المساعدة، والأفضل التقييم دلوقتي.', false],
    ['نطلب منه يكرر كلمات كتير بالإجبار', 'الضغط بيخلي الطفل يتجنب الكلام.', false],
  ],
};

const style = document.createElement('style');
style.textContent = `
#assessStart{position:fixed;z-index:30;top:128px;left:12px;width:auto;min-height:40px;padding:8px 14px;border:0;border-radius:12px;background:#f4ede2;color:#1f2a44;font:700 14px inherit;box-shadow:0 4px 14px #0004;cursor:pointer}
#assessStart[hidden]{display:none}
#assess{position:fixed;z-index:40;inset:auto 0 0 auto;width:min(420px,100%);max-height:62dvh;overflow:auto;box-sizing:border-box;padding:14px 16px calc(16px + env(safe-area-inset-bottom));background:#fbf8f2;color:#1f2a44;border-radius:18px 18px 0 0;box-shadow:0 -6px 30px #0005;direction:rtl;text-align:right}
#assess h2{margin:0 0 6px;font-size:17px}#assess p{margin:6px 0;line-height:1.7}
#assess button{display:block;width:100%;margin:8px 0 0;padding:10px 12px;border:1px solid #c9bca8;border-radius:10px;background:#fff;color:#1f2a44;font:inherit;text-align:right;cursor:pointer}
#assess button[aria-pressed=true]{background:#e8dcc8;border-color:#8a7456}
#assess button.main{background:#2c3a57;color:#fff;text-align:center;border:0}
#assess textarea{width:100%;box-sizing:border-box;min-height:90px;border-radius:10px;border:1px solid #c9bca8;padding:10px;font:inherit}`;
document.head.append(style);

const el = (tag, text, props = {}) => Object.assign(document.createElement(tag), { textContent: text }, props);
let panel, state;

function show(title, ...nodes) {
  const close = el('button', 'إغلاق الجلسة', { type: 'button', onclick: end });
  panel.replaceChildren(el('h2', title), ...nodes, close);
  panel.scrollTop = 0;
}
function choice(label, onclick, className = '') {
  return el('button', label, { type: 'button', onclick, className });
}
function end() {
  panel.remove();
  start.hidden = false;
}

function observe() {
  const next = choice('التالي: الأسئلة', ask, 'main');
  show(`١) لاحظي ${CASE.title}`, el('p', CASE.story + ' علّمي على اللي لاحظتيه:'),
    ...CASE.observe.map(([label], i) => {
      const button = choice(label, () => {
        state.seen.has(i) ? state.seen.delete(i) : state.seen.add(i);
        button.setAttribute('aria-pressed', state.seen.has(i));
      });
      button.setAttribute('aria-pressed', 'false');
      return button;
    }), next);
}
function ask() {
  const left = 4 - state.asked.length;
  const answers = state.asked.map(i => el('p', `${CASE.questions[i][0]} — ${CASE.questions[i][1]}`));
  const options = left ? CASE.questions.flatMap(([q], i) => state.asked.includes(i) ? [] : [choice(q, () => { state.asked.push(i); ask(); })]) : [];
  show('٢) اسألي', el('p', `فاضل لك ${left} أسئلة.`), ...answers, ...options, choice('التالي: الملاحظات', notes, 'main'));
}
function notes() {
  const box = el('textarea', '', { value: state.notes, placeholder: 'اكتبي ملاحظاتك هنا…' });
  box.oninput = () => { state.notes = box.value; };
  show('٣) ملاحظاتك', box, choice('التالي: الخطة', plan, 'main'));
}
function plan() {
  show('٤) اختاري الخطة', ...CASE.plans.map((p, i) => choice(p[0], () => { state.plan = i; report(); })));
}
function report() {
  const good = list => list.filter(item => item.at(-1)).length;
  const seen = [...state.seen].filter(i => CASE.observe[i][1]).length;
  const extra = state.seen.size - seen;
  const asked = state.asked.filter(i => CASE.questions[i][2]).length;
  const missed = CASE.questions.filter((q, i) => q[2] && !state.asked.includes(i)).map(q => q[0]);
  show('٥) تقرير الجلسة',
    el('p', `الملاحظة: ${seen} من ${good(CASE.observe)} صح${extra ? `، و${extra} ما حصلتش` : ''}.`),
    el('p', `الأسئلة المهمة: ${asked} من ${good(CASE.questions)}.`),
    el('p', missed.length ? `كان ينفع تسألي: ${missed.join(' · ')}` : 'غطيتي كل الأسئلة المهمة.'),
    el('p', `الخطة: ${CASE.plans[state.plan][1]}`),
    el('p', state.notes ? `ملاحظاتك: ${state.notes}` : 'ما كتبتيش ملاحظات.'),
    el('p', 'دي محاكاة خيالية للعب فقط، مش تشخيص ولا علاج.'),
    choice('جلسة جديدة', begin, 'main'));
}
function begin() {
  state = { seen: new Set(), asked: [], notes: '', plan: 0 };
  document.querySelector('[data-room="psych"]')?.click();
  start.hidden = true;
  panel ??= el('section', '', { id: 'assess' });
  document.body.append(panel);
  observe();
}
const start = el('button', '📋 جلسة تقييم', { id: 'assessStart', type: 'button', onclick: begin });
document.body.append(start);
