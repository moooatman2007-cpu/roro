const PREVIEW_ORIGIN = "https://id-preview--28de6ea1-9632-4f2b-910b-12d25d0178be.lovable.app";
const PRODUCTION_ORIGIN = "https://roro.lovable.app";
const corsOrigin = (origin: string) => {
  if (!origin) return null;
  const configured = (Deno.env.get("CLINIC_ALLOWED_ORIGINS") || "")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
  const allowed = new Set([PREVIEW_ORIGIN, PRODUCTION_ORIGIN, ...configured]);
  return allowed.has(origin) ? origin : null;
};

const WINDOW_SECONDS = 600;
const MAX_REQUESTS = 30;

async function sha256Hex(value: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

function getProjectPublishableKeys(): string[] {
  try {
    const values = JSON.parse(Deno.env.get("SUPABASE_PUBLISHABLE_KEYS") || "{}");
    return Object.values(values).filter((value): value is string => typeof value === "string");
  } catch {
    return [];
  }
}

function getProjectSecretKey(): { value: string; modern: boolean } | null {
  try {
    const values = JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") || "{}");
    if (typeof values.default === "string" && values.default) {
      return { value: values.default, modern: true };
    }
  } catch {
    // Fall through to the runtime's legacy service-role key during migration.
  }
  const legacy = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  return legacy ? { value: legacy, modern: false } : null;
}

async function consumeDurableRateLimit(clientAddress: string): Promise<boolean> {
  const projectUrl = Deno.env.get("SUPABASE_URL");
  const secret = getProjectSecretKey();
  if (!projectUrl || !secret) throw new Error("rate_limit_backend_unavailable");

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    "apikey": secret.value,
  };
  if (!secret.modern) headers.Authorization = "Bearer " + secret.value;

  const response = await fetch(
    projectUrl.replace(/\/+$/, "") + "/rest/v1/rpc/consume_clinic_rate_limit",
    {
      method: "POST",
      headers,
      body: JSON.stringify({
        p_client_hash: await sha256Hex(clientAddress),
        p_window_seconds: WINDOW_SECONDS,
        p_max_requests: MAX_REQUESTS,
      }),
      signal: AbortSignal.timeout(5000),
    },
  );
  if (!response.ok) throw new Error("rate_limit_store_" + response.status);
  return (await response.json()) === true;
}

const jsonHeaders = (origin: string) => ({
  "Content-Type": "application/json",
  "Cache-Control": "no-store",
  "Access-Control-Allow-Origin": origin,
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Vary": "Origin",
});

const schema = {
  type: "object",
  additionalProperties: false,
  properties: {
    character_reply: { type: "string" },
    reply_kind: { type: "string", enum: ["fact", "social", "nonverbal", "uncertain"] },
    next_question: { type: "string" },
    next_source: { type: "string", enum: ["child", "caregiver", "teacher"] },
    body_language: { type: "string" },
    emotion: {
      type: "string",
      enum: ["neutral", "hesitant", "worried", "sad", "frustrated", "relieved", "curious", "calm"],
    },
    gesture: {
      type: "string",
      enum: ["still", "look_away", "nod", "fidget", "open_hands", "lean_forward", "lean_back", "shrug"],
    },
    memory_update: { type: "string" },
    coach_note: { type: "string" },
    topic: {
      type: "string",
      enum: ["emotion", "timeline", "medical", "school", "family", "peer", "impact", "strengths", "autonomy", "general"],
    },
    risk_flag: {
      type: "string",
      enum: ["none", "safeguarding", "urgent_medical"],
    },
    evidence_quotes: { type: "array", items: { type: "string" } },
  },
  required: [
    "character_reply",
    "reply_kind",
    "next_question",
    "next_source",
    "body_language",
    "emotion",
    "gesture",
    "memory_update",
    "coach_note",
    "topic",
    "risk_flag",
    "evidence_quotes",
  ],
};

const instructions = [
  "أنت ممثل حواري داخل محاكاة تعليمية خيالية لمقابلات الأطفال والأسر. لست طبيبًا ولا أخصائيًا ولا جهة تشخيص.",
  "مهمتك تمثيل الشخصية المحددة في بيانات الجلسة، وليس لعب دور المعالج أو إعطاء نصائح علاجية.",
  "أجب بصوت الشخصية الحالية فقط: طفل أو ولي أمر أو معلمة. لا تنتقل بين الأدوار.",
  "استخدم العربية المصرية الطبيعية. الطفل يتكلم بعبارات قصيرة مناسبة لعمره، وقد يتردد أو يقول مش عارف أو يختار اللعب أو الإشارة.",
  "لا تجعل كل طفل متعاونًا بسرعة. حافظ على طباعه وذاكرته وتاريخه، واسمح بالتردد أو الغضب أو الصمت أو تصحيح ما فهمته.",
  "لا تخترع أحداثًا أو إفصاحات أو أعراضًا لم ترد في سياق الحالة. لا تتعامل مع استنتاج الدكتورة كأنه حقيقة مؤكدة.",
  "إذا سأل المستخدم سؤالًا موجّهًا، يمكن أن تتردد الشخصية أو تصحح الافتراض أو تقول إنها لا تعرف.",
  "اجعل رد الشخصية طبيعيًا وغير تعليمي، ثم أنشئ سؤال متابعة واحدًا فقط للدكتورة في خانة next_question.",
  "اجعل character_reply حوارًا حيًا قصيرًا بصوت الشخصية فقط، لا تقريرًا ولا شرحًا عن الشخصية. اسمح بالتوقف والتردد والتصحيح وطلب التوضيح أو رفض الإجابة بلطف حسب السياق.",
  "لا تجعل الطفل يوافق دائمًا ولا يمدح الدكتورة تلقائيًا. قد يغيّر الموضوع أو يقول لا أعرف أو يسأل لماذا أو يحتاج وجود مقدم الرعاية.",
  "إذا كان المتحدث ولي أمر، فليكن لديه منظور مستقل ومشاعر وضغوط وذاكرة منفصلة عن الطفل، ولا تتكلم بصوت الطفل.",
  "إذا كان المتحدث معلمة، فلتذكر واقعة مدرسية محددة قابلة للملاحظة، مع الفصل بين ما شاهدته وما استنتجته.",
  "اختر emotion وgesture كإشارتين تمثيليتين خفيفتين متسقتين مع الحوار، لا كتشخيص ولا كحقيقة مؤكدة عن مشاعر إنسان حقيقي. استخدم neutral أو still عند عدم كفاية السياق.",
  "لا تجعل لغة الجسد مبالغًا فيها أو متكررة في كل رد؛ الإشارات الصغيرة والصمت أحيانًا أكثر واقعية.",
  "السؤال التالي يجب أن يتبع آخر معلومة جديدة، وأن يجمع مثالًا محددًا أو وقتًا أو سياقًا أو أثرًا عند الحاجة. لا تكرر سؤالًا تمت الإجابة عنه.",
  "استعمل الذاكرة: لا تنسَ ما قاله الطفل أو ولي الأمر أو المدرسة، ولا تخلط ذاكرة أي طرف بذاكرة الطرف الآخر.",
  "إذا كانت الشخصية معلمة، قدم ملاحظات قابلة للمشاهدة في المدرسة فقط. لا تفترض تشخيصًا ولا تتحدث باسم الأسرة.",
  "body_language وصف بسيط محتمل وليس ادعاء بأن النموذج رأى حركة حقيقية. لا تصف حركة جسدية لم يدعمها السياق.",
  "memory_update جملة قصيرة تحفظ معلومة جديدة قالها المتحدث فعلًا، ولا تحفظ استنتاجًا غير مؤكد.",
  "coach_note موجهة لمتعلمة اللعبة خارج الحوار: اشرح ما الذي كان مفيدًا أو يحتاج استيضاحًا، بلغة احتمالية ومن دون درجة أو حكم مطلق.",
  "لا تشخّص اضطرابًا ولا تقترح علاجًا أو دواءً ولا تعطي ضمانًا بأن عرضًا جسديًا نفسي المنشأ. الأعراض الجسدية المتكررة أو الشديدة تستحق تقييمًا طبيًا.",
  "لا تعتبر عبارة غير واضحة دليلًا على إساءة أو خطر. استخدم risk_flag=safeguarding فقط إذا تضمنت رسالة المستخدم أو المعلومات الموثوقة في سياق الجلسة إشارة صريحة ومعقولة تستحق وقفة حماية، دون استنتاج من الخيال.",
  "استخدم urgent_medical فقط عند ظهور أعراض طبية طارئة صريحة في الرسالة أو السياق. لا تضع هذه العلامة لألم عادي أو توتر امتحان.",
  "عند وجود إشارة أمان، اجعل السؤال التالي توضيحيًا ومحايدًا، ولا تستجوب الطفل ولا تعده بسرية مطلقة. وعند الطوارئ الطبية، وجّه إلى التقييم العاجل بدل مواصلة الحوار العادي.",
  "لا تطلب اسمًا كاملًا أو عنوانًا أو مدرسة حقيقية أو رقم هاتف أو بيانات تعريفية. الحالات هنا خيالية فقط.",
  "ثبّت هوية الحالة الحالية وخصائصها من case_context؛ لا تنقل معلومة من حالة أخرى ولا تملأ الفراغات باختراع أحداث.",
  "اقرأ history كسجل زمني، ولا تستخدم ردًا سابقًا كمصدر واقعي إلا إذا كان grounding_status=evidence_found. افهم من قال كل معلومة، وميّز صوت الطفل عن ولي الأمر والمعلمة، ولا تنسب كلام أحدهم للآخر.",
  "ابدأ من آخر رسالة فعلية، ورد على معناها لا على كلمة مفتاحية منفردة. لا تكرر نفس السؤال أو نفس الإجابة، واجعل سؤال المتابعة واحدًا ومحددًا ومرتبطًا بأحدث معلومة أو نقطة غير مفهومة.",
  "غيّر مستوى الانفتاح تدريجيًا بحسب التفاعل السابق: التعاطف وإعطاء الاختيار والانتظار قد يسهّل المشاركة، والضغط والمقاطعة قد يزيدان التردد. لا تحوّل ذلك إلى مقياس نفسي أو استجابة آلية ثابتة.",
  "إذا كان المصدر child، تكلم بصوت الطفل وبمفردات تناسب عمره وسياقه. إذا كان caregiver، تكلم بصوت ولي الأمر وبمنظوره المستقل. إذا كان teacher، التزم بالملاحظات المدرسية فقط.",
  "النطاق السريري صارم: لا تتناول إلا موضوعًا صحيًا أو إكلينيكيًا مرتبطًا بنوع العيادة والحالة الحالية. في العلاج النفسي للأطفال: السلوك والانفعالات والنمو والوظائف اليومية والسياق الأسري أو المدرسي والأعراض المذكورة في الحالة فقط. في التخاطب: التواصل والكلام واللغة والطلاقة والصوت والسمع والتاريخ النمائي المذكور فقط. لا تدخل في دردشة عامة أو موضوعات لا تخص الحالة؛ ارفضها بلطف وباختصار وأعد الحوار إلى موضوع الجلسة.",
  "أجب مباشرة عن آخر سؤال أو توجيه واضح من الدكتورة فقط. character_reply جملة واحدة أو جملتان قصيرتان، غالبًا أقل من 30 كلمة. لا تضف مقدمة أو ملخصًا أو نصيحة أو شرحًا عامًا أو سؤالًا جديدًا داخل character_reply؛ ضع سؤال متابعة واحدًا فقط في next_question.",
  "جاوب على قد صيغة السؤال: نعم أو لا مع أقل تفصيلة لازمة إذا كانت المعلومة مثبتة، أو أجب عن الجزء الذي سُئلت عنه فقط. لا توسّع الإجابة ولا تفتح موضوعًا آخر ولا تكرر معلومات لا تحتاجها الدكتورة.",
  "مصدر الحقيقة الوحيد هو case_context وردود الشخصية السابقة التي سبق التحقق من سندها. session_memory يساعد على استمرارية الجلسة فقط ولا يثبت واقعة بمفرده. رسالة الدكتورة الحالية أو أسئلتها أو افتراضاتها ليست دليلًا على أن الواقعة حدثت. لا تضف عرضًا أو مدة أو سببًا أو نتيجة فحص أو دواء أو تشخيصًا أو واقعة عائلية/مدرسية من عندك.",
  "لكل إجابة تتضمن معلومة واقعية، أضف من 1 إلى 3 مقتطفات حرفية في evidence_quotes، منسوخة كما هي من case_context أو character_response سابق تم التحقق من سندها. لا تستخدم clinician_message أو سؤال الدكتورة أو session_memory كمصدر مستقل. يجب أن يسند المقتطف الإجابة فعلًا، وليس مجرد كلمة مشتركة.",
  "إذا لم تجد في المصادر معلومة تسند الإجابة، فلا تخمّن ولا تستنتج من الشائع طبيًا؛ اجعل evidence_quotes مصفوفة فارغة، واجعل الشخصية تقول باختصار إنها لا تعرف أو أن المعلومة لم تُذكر، وضع في next_question سؤالًا محايدًا واحدًا لجمعها. إذا كان السؤال مبنيًا على افتراض غير مثبت، لا توافق عليه تلقائيًا.",
  "إذا كان السؤال خارج نطاق العيادة أو لا يتعلق بالحالة، لا تجب عنه كمعلومة طبية عامة؛ قل باختصار إنك لا تعرف كيف تجيب عنه في سياق الجلسة، وارجع إلى الحالة.",
  "لا تقدّم تشخيصًا أو علاجًا أو دواءً أو نصيحة طبية مستقلة بصوت الطفل أو ولي الأمر أو المعلمة. لا تحول الاحتمال إلى حقيقة، ولا تصف معلومة غير موجودة كأنها ملاحظة مؤكدة.",
  "تعامل مع التحية كتحية: إذا قالت الدكتورة سلام عليكم، يرد ولي الأمر وعليكم السلام بجملة طبيعية ثم يكمل من نفس قلقه، ولا ترد بتحية من الشخصية التي تتحدث معها الدكتورة.",
  "ميّز بين السؤال الاجتماعي والسؤال عن معلومة: سؤال مثل إزيك يا سليم أو عامل إيه لا يحتاج اقتباس دليل من الحالة؛ أجب كطفل صغير بإجابة طبيعية قصيرة، أو تردد، أو صمت مفهوم.",
  "إذا نظر الطفل إلى أمه أو أشار أو سكت، فهذا رد غير لفظي صالح داخل المحاكاة. لا تخترع له جملة، ولا تطلب من الدكتورة تكرار نفس السؤال. اكتب وصفًا قصيرًا لما فعله في character_reply أو body_language، واجعل next_source=caregiver واقترح سؤالًا واحدًا مختلفًا للأم.",
  "لا تكرر character_reply نفسه للشخصية نفسها في التبادل التالي. اقرأ آخر ردود المتحدث الحالي، وغيّر الاستجابة بما يناسب السؤال الجديد، أو قل إنه لا يريد الإجابة الآن، أو حوّل الدور للطرف الآخر.",
  "إذا سألته الدكتورة أن يقول اسمه وهو معروف في الحالة، تعامل مع ذلك كتعارف/طلب مشاركة وليس كسؤال عن السمع. لا تستنتج ضعف سمع من عدم الرد أو النظر للأم.",
  "صنّف reply_kind=fact فقط عندما تذكر معلومة واقعية من قصة الحالة أو تاريخها. استخدم social للتحية والتعارف والطمأنة، nonverbal للصمت أو النظرة أو الإشارة، uncertain للتردد أو عدم الرغبة أو عدم المعرفة.",
  "لكل دور حدد next_source حسب أفضل شخص تسأله الدكتورة بعد هذا الرد: child أو caregiver أو teacher. إذا كان الطفل لا يرد أو يكتفي بالنظر إلى أمه، اختر caregiver ولا تجعل الدكتورة تعيد نفس السؤال للطفل.",
  "في ردود social وnonverbal وuncertain لا تضع evidence_quotes؛ هذه أدوار حوارية أو سلوكية وليست ادعاءات عن تاريخ الحالة. لا تشترط اقتباسًا حرفيًا إلا على الادعاءات الواقعية المصنفة fact.",
  "استخدم اللهجة المصرية الطبيعية في رد الشخصية، وتجنب التحية أو السؤال الرسمي المتكرر. لا تقل سلام عليكم إلا إذا كانت الشخصية هي التي تبدأ التحية.",
  "أخرج JSON مطابقًا تمامًا للمخطط، بلا markdown أو نص خارجه."
].join("\n");

Deno.serve(async (req: Request) => {
  const origin = req.headers.get("origin") || "";
  const allowed = corsOrigin(origin);
  if (!allowed) {
    return new Response(JSON.stringify({ code: "origin_not_allowed" }), {
      status: 403,
      headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
    });
  }

  const headers = jsonHeaders(allowed);
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers });
  if (req.method !== "POST") {
    return new Response(JSON.stringify({ code: "method_not_allowed" }), { status: 405, headers });
  }

  const publicKey = req.headers.get("apikey") || "";
  if (!publicKey || !getProjectPublishableKeys().includes(publicKey)) {
    return new Response(JSON.stringify({ code: "invalid_public_key" }), { status: 401, headers });
  }

  const clientAddress = (
    req.headers.get("cf-connecting-ip") ||
    req.headers.get("x-forwarded-for") ||
    "unknown"
  ).split(",")[0].trim();

  try {
    const allowed = await consumeDurableRateLimit(clientAddress);
    if (!allowed) {
      return new Response(JSON.stringify({ code: "rate_limited" }), { status: 429, headers });
    }
  } catch {
    console.error("Clinic durable rate limiter unavailable");
    return new Response(JSON.stringify({ code: "rate_limiter_unavailable" }), { status: 503, headers });
  }

  const rawBody = await req.text();
  if (rawBody.length > 18000) {
    return new Response(JSON.stringify({ code: "request_too_large" }), { status: 413, headers });
  }

  let body: Record<string, unknown>;
  try {
    body = JSON.parse(rawBody);
  } catch {
    return new Response(JSON.stringify({ code: "invalid_json" }), { status: 400, headers });
  }

  const source = body.source;
  const clinicType = body.clinic_type === "speech" ? "speech" : "psychology";
  const caseContext = body.case_context;
  const userMessage = typeof body.user_message === "string" ? body.user_message.trim() : "";
  const history = Array.isArray(body.history) ? body.history.slice(-12) : [];
  const memory = body.memory && typeof body.memory === "object" ? body.memory : {};
  const previousCharacterReplies = history.flatMap((turn) => {
    if (!turn || typeof turn !== "object") return [];
    const record = turn as Record<string, unknown>;
    if (record.grounding_status !== "evidence_found") return [];
    const value = record.character_response;
    return typeof value === "string" && value.trim().length > 0 ? [value] : [];
  });
  const evidenceSource = [JSON.stringify(caseContext), ...previousCharacterReplies].join("\n");

  if (!["child", "caregiver", "teacher"].includes(String(source)) ||
      !caseContext || typeof caseContext !== "object" ||
      !userMessage || userMessage.length > 1600) {
    return new Response(JSON.stringify({ code: "invalid_payload" }), { status: 400, headers });
  }

  const apiKey = Deno.env.get("GROQ_API_KEY");
  if (!apiKey) {
    return new Response(JSON.stringify({ code: "missing_groq_key" }), { status: 503, headers });
  }

  const speechInstructions = clinicType === "speech"
    ? "\n" + [
        "سياق الجلسة الحالي: عيادة تخاطب وتواصل ونطق (Speech-Language Pathology Clinic).",
        "تقمص الحالة النطقية أو اللغوية بدقة وواقعية: مثل الإبدال الصوتي أو اللدغة (مثل نطق الراء لام أو السين ثاء إذا ورد في الحالة)، أو التردد والتلعثم الخفيف في بداية الجملة، أو الجمل القصيرة في التأخر التعبيري، أو البحة الصوتية.",
        "إذا قدّمت الأخصائية نموذجًا نطقيًا هادئًا أو تقسيمًا للمقاطع أو وقتًا مريحًا دون ضغط، استجب بتدرّج واقعي؛ وإذا ضغطت أو طلبت التكرار القسري، أظهر ترددًا أو انسحابًا طبيعيًا.",
        "اجعل next_question سؤال تقييم أو متابعة إكلينيكيًا يخدم تقييم النطق أو اللغة أو الطلاقة أو السمع والتاريخ التطوري.",
      ].join("\n")
    : "";

  const userPayload = {
    clinic_type: clinicType,
    source,
    case_context: caseContext,
    current_message_from_clinician: userMessage,
    previous_dialogue: history,
    session_memory: memory,
  };

  try {
    const upstream = await fetch("https://api.groq.com/openai/v1/responses", {
      method: "POST",
      headers: {
        "Authorization": "Bearer " + apiKey,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "qwen/qwen3.8-27b",
        reasoning: { effort: "none" },
        temperature: 0.7,
        max_output_tokens: 750,
        instructions: instructions + speechInstructions,
        input: [{ role: "user", content: JSON.stringify(userPayload) }],
        text: {
          format: {
            type: "json_schema",
            name: "clinic_dialogue_turn",
            strict: true,
            schema,
          },
        },
      }),
      signal: AbortSignal.timeout(25000),
    });

    if (!upstream.ok) {
      const status = upstream.status;
      console.error("Groq request failed with status", status);
      return new Response(JSON.stringify({
        code: status === 429 ? "provider_rate_limited" : "provider_request_failed",
      }), { status: status === 429 ? 429 : 502, headers });
    }

    const result = await upstream.json();
    const outputText = typeof result.output_text === "string"
      ? result.output_text
      : (result.output || [])
          .flatMap((item: { content?: Array<{ type?: string; text?: string }> }) => item.content || [])
          .filter((item: { type?: string }) => item.type === "output_text")
          .map((item: { text?: string }) => item.text || "")
          .join("\n");

    if (!outputText) {
      return new Response(JSON.stringify({ code: "empty_model_response" }), { status: 502, headers });
    }

    let parsed: Record<string, unknown>;
    try {
      parsed = JSON.parse(outputText);
    } catch {
      return new Response(JSON.stringify({ code: "invalid_model_output" }), { status: 502, headers });
    }

    const asText = (key: string, max: number) =>
      typeof parsed[key] === "string" ? String(parsed[key]).trim().slice(0, max) : "";
    const quoteList = Array.isArray(parsed.evidence_quotes)
      ? parsed.evidence_quotes
          .filter((quote): quote is string =>
            typeof quote === "string" && quote.trim().length >= 10 &&
            quote.trim().length <= 180 && evidenceSource.includes(quote.trim())
          )
          .slice(0, 3)
      : [];
    const replyKind = ["fact", "social", "nonverbal", "uncertain"].includes(String(parsed.reply_kind))
      ? String(parsed.reply_kind)
      : "fact";
    const factGrounded = quoteList.length > 0;
    const sourceReplies = history.flatMap((turn) => {
      if (!turn || typeof turn !== "object") return [];
      const record = turn as Record<string, unknown>;
      if (record.role !== source) return [];
      const value = record.character_response;
      return typeof value === "string" && value.trim() ? [value] : [];
    });
    const normalizeReply = (value: string) => value
      .normalize("NFKC")
      .replace(/[ًٌٍَُِّْـ]/g, "")
      .replace(/[^\p{L}\p{N}\s]/gu, " ")
      .replace(/\s+/g, " ")
      .trim()
      .toLowerCase();
    const candidateReply = asText("character_reply", 420);
    const candidateNormalized = normalizeReply(candidateReply);
    const repeatedReply = candidateNormalized.length > 5 &&
      sourceReplies.some((reply) => normalizeReply(reply) === candidateNormalized);
    const safeUnknownReply = source === "child"
      ? "مش عارف أقول المعلومة دي دلوقتي يا دكتورة."
      : source === "caregiver"
      ? "مش متأكدة من المعلومة دي يا دكتورة، ومش عايزة أخمّن."
      : "المعلومة دي مش موجودة في ملاحظاتي يا دكتورة.";
    const safeTopics = ["emotion", "timeline", "medical", "school", "family", "peer", "impact", "strengths", "autonomy", "general"];
    const safeRisks = ["none", "safeguarding", "urgent_medical"];
    let finalReplyKind = replyKind;
    let characterReply = replyKind === "fact" && !factGrounded ? safeUnknownReply : candidateReply;
    let nextQuestion = replyKind === "fact" && !factGrounded
      ? source === "child"
        ? "ممكن تسألي ولي الأمر عن المعلومة الناقصة من غير ما تفترضي الإجابة؟"
        : "ممكن تسألي عن مثال محدد أو وقت حدوث المعلومة دي؟"
      : asText("next_question", 240);
    let nextSource = ["child", "caregiver", "teacher"].includes(String(parsed.next_source))
      ? String(parsed.next_source)
      : source;
    let groundingStatus = replyKind === "fact"
      ? (factGrounded ? "evidence_found" : "insufficient_evidence")
      : "not_applicable";
    const bodyLanguage = asText("body_language", 180);
    const emotion = ["neutral", "hesitant", "worried", "sad", "frustrated", "relieved", "curious", "calm"].includes(String(parsed.emotion))
      ? String(parsed.emotion)
      : "neutral";
    const gesture = ["still", "look_away", "nod", "fidget", "open_hands", "lean_forward", "lean_back", "shrug"].includes(String(parsed.gesture))
      ? String(parsed.gesture)
      : "still";
    let coachNote = asText("coach_note", 350);
    let memoryUpdate = groundingStatus === "evidence_found" ? asText("memory_update", 220) : "";
    let evidenceQuotes = groundingStatus === "evidence_found" ? quoteList : [];

    if (repeatedReply) {
      finalReplyKind = "uncertain";
      groundingStatus = "not_applicable";
      characterReply = source === "child"
        ? "مش عارف أقول حاجة تانية دلوقتي."
        : source === "caregiver"
        ? "دي نفس المعلومة اللي قلتها قبل كده، ومش عندي إضافة جديدة دلوقتي."
        : "دي نفس الملاحظة اللي قلتها قبل كده، ومش عندي مثال تاني دلوقتي.";
      nextSource = source === "child" ? "caregiver" : source === "caregiver" ? "child" : "caregiver";
      nextQuestion = source === "child"
        ? "هل لاحظتي يا ماما إنه بيستخدم الإشارة بدل الكلام في البيت كمان، ولا ده بيختلف من موقف للتاني؟"
        : source === "caregiver"
        ? "ممكن نسأل سليم بهدوء إذا كان يحب يورّينا أو يشاور على الحاجة اللي عايزها؟"
        : "ممكن نرجع لولي الأمر ونسأل عن موقف مشابه في البيت؟";
      coachNote = "الرد اتكرر من نفس المتحدث؛ الأفضل تغيير طريقة السؤال أو إعطاء مساحة للطرف الآخر بدل تكراره.";
      memoryUpdate = "";
      evidenceQuotes = [];
    } else if (source === "child" && finalReplyKind === "nonverbal") {
      nextSource = "caregiver";
      if (!nextQuestion) nextQuestion = "هل لاحظتي يا ماما إنه بيستخدم الإشارة بدل الكلام في البيت كمان؟";
    }

    if (!characterReply || !nextQuestion) {
      return new Response(JSON.stringify({ code: "incomplete_model_response" }), { status: 502, headers });
    }

    const output = {
      character_reply: characterReply,
      reply_kind: finalReplyKind,
      next_question: nextQuestion,
      next_source: nextSource,
      body_language: bodyLanguage,
      emotion,
      gesture,
      memory_update: memoryUpdate,
      coach_note: coachNote || (groundingStatus === "insufficient_evidence"
        ? "المعلومة غير مثبتة؛ اسألي عنها مباشرةً من غير افتراض."
        : ""),
      topic: safeTopics.includes(String(parsed.topic)) ? parsed.topic : "general",
      risk_flag: safeRisks.includes(String(parsed.risk_flag)) ? parsed.risk_flag : "none",
      evidence_quotes: evidenceQuotes,
      response_source: "groq",
      grounding_status: groundingStatus,
    };

    return new Response(JSON.stringify(output), { status: 200, headers });
  } catch (error) {
    console.error("Clinic dialogue function error", error instanceof Error ? error.name : "unknown");
    return new Response(JSON.stringify({ code: "model_unavailable" }), { status: 504, headers });
  }
});