import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const shell = readFileSync(resolve(process.cwd(), "public/clinic/index.html"), "utf8");
const runtime = readFileSync(resolve(process.cwd(), "public/clinic/runtime/clinic-main.js"), "utf8");
const styles = readFileSync(resolve(process.cwd(), "public/clinic/runtime/clinic.css"), "utf8");
const cinematic = readFileSync(resolve(process.cwd(), "public/clinic/runtime/clinic-cinematic.js"), "utf8");
const furniture = readFileSync(resolve(process.cwd(), "public/clinic/runtime/furniture.js"), "utf8");
const session = readFileSync(resolve(process.cwd(), "public/clinic/runtime/session.js"), "utf8");
const eyes = readFileSync(resolve(process.cwd(), "public/clinic/runtime/eyes.js"), "utf8");
const html = `${shell}\n<style>${styles}</style>\n<script type="module">\n${runtime}\n</script>`;

describe("Roro clinic learning game", () => {
  it("loads the birthday portrait from a same-origin asset and reports a missing image", () => {
    expect(runtime).toContain("const PHOTO=new URL('roro_avatar_cutout.png',CLINIC_ASSET_BASE).href");
    expect(runtime).toContain("document.body.dataset.photoLoaded='true'");
    expect(runtime).toContain("document.body.dataset.photoLoaded='error'");
    expect(runtime).not.toContain("const PHOTO='';");
  });

  it("mounts clinical displays on clear wall sections and keeps the reception sign restrained", () => {
    expect(cinematic).toContain('displayX:.80,displayWidth:1.04,displayHeight:.64');
    expect(cinematic).toContain('displayX:19.10,displayWidth:1.18,displayHeight:.72');
    expect(cinematic).toContain('frame.position.set(room.displayX??room.x+2.35,2.45,-3.325)');
    expect(cinematic).toContain('display.position.set(room.displayX??room.x+2.35,2.45,-3.282)');
    expect(runtime).toContain("roundedPanel(lobbyGroup,3.72,1.08,.06,'#b89d76',0,3.75,-3.36,.04,brass)");
    expect(runtime).toContain('new T.PlaneGeometry(3.6,.96)');
    expect(runtime).toContain('lobbyGroup.add(signMesh)');
  });

  it("keeps Dr. Roro's eye texture open between short, synchronized blinks", () => {
    expect(eyes).toContain("const [open, left, right, closed] = await Promise.all(['head_look_center', 'head_look_left', 'head_look_right', 'head_blink'].map(load))");
    expect(eyes).toContain('if (now > nextBlink) { blinkUntil = now + 130;');
    expect(eyes).toContain('const next = now < blinkUntil ? closed : now < gazeUntil ? gaze : open');
    expect(eyes).toContain('if (material.map !== next) material.map = next');
  });

  it("keeps the four birthday certificates explicitly honorary", () => {
    for (const wording of ["شهادة تقدير","أحسن دكتورة أطفال","شهادة حب","أطيب قلب","دبلومة الصبر","من عيادة الهدية","شهادة شرف","أحسن أبلة"]) {
      expect(html).toContain(wording);
    }
    expect(html).toContain("شهادات فخرية داخل اللعبة — ليست اعتمادًا مهنيًا");
  });

  it("includes observation, touch-play, follow-up planning and the 36-stage journey", () => {
    for (const wording of ["0 / 36 مرحلة","تحدي الملاحظة","ركن اللعب","اختاري أداة من الغرفة","لعبة ترتيب خطة المتابعة","ملخص اللعبة","أذن الاستماع","شجاعة الإصلاح"]) {
      expect(html).toContain(wording);
    }
  });

  it("contains six distinct child scenarios with six scenes and follow-ups each", () => {
    for (const name of ["سليم","مريم","يوسف","آدم","ليلى","نور"]) expect(runtime).toContain(`n:'${name}'`);
    expect(runtime).toContain("FOLLOWUPS.push(...CASES.slice(3).flatMap(x=>x.scenes.map(s=>s.followup)))");
    expect(runtime).toContain("const totalStages=CASES.reduce((n,item)=>n+item.scenes.length,0)");
    expect(runtime).toContain("const CASE_PLANS=[");
  });

  it("verifies every case is complete and self-contained", () => {
    const script = runtime.replace(/^import\s+.*?;\s*/gm, "");
    const start = script.indexOf("function clinicOption(");
    const end = script.indexOf("const $=id=>");
    expect(start).toBeGreaterThanOrEqual(0);
    expect(end).toBeGreaterThan(start);
    const cases = new Function(script.slice(start, end) + `
      return CASES.map(item => ({
        name:item.n,stages:item.scenes.length,
        options:item.scenes.every(stage=>stage.options.length===3),
        repairs:item.scenes.every(stage=>Boolean(stage.repair?.text&&stage.repair?.reply&&stage.repair?.coach)),
        followups:item.scenes.every(stage=>Boolean(stage.followup?.prompt&&stage.followup?.options?.length===3)),
        family:Boolean(item.family),closing:Boolean(item.closing),
        uniqueDomains:new Set(item.scenes.map(stage=>stage.domain)).size
      }));
    `)();
    expect(cases).toHaveLength(6);
    for (const item of cases) {
      expect(item.stages).toBe(6);
      expect(item.options).toBe(true);
      expect(item.repairs).toBe(true);
      expect(item.followups).toBe(true);
      expect(item.family).toBe(true);
      expect(item.closing).toBe(true);
      expect(item.uniqueDomains).toBe(6);
    }
  });

  it("stores only game progression locally and provides a confirmed reset", () => {
    expect(runtime).toContain("clinicGameProfileV1");
    expect(runtime).toContain("localStorage.setItem('clinic3'");
    expect(runtime).toContain("هتمسحي كل الحالات المفتوحة والشارات ونقاط اللعب من هذا الجهاز؟");
    expect(runtime).toContain("التقدم والشارات بيتحفظوا على الجهاز ده فقط");
  });

  it("keeps the birthday return route and the non-diagnostic safety disclaimer", () => {
    expect(shell).toContain('<a class="birthday-return" href="/">ارجعي لهدية عيد ميلادك</a>');
    expect(runtime).toContain("المحاكاة لا تشخّص ولا تعالج ولا تقيس كفاءتك المهنية");
    expect(runtime).toContain("لا يمكن تشخيص طفل من مشهد قصير");
  });

  it("opens directly at reception and keeps the mobile scene controls uncluttered", () => {
    expect(runtime).toContain("ابدئي بحالة");
    expect(runtime).toContain("لاحظي واختاري");
    expect(runtime).toContain("let buildingRoom='lobby3d';window.__clinicRoom='lobby3d'");
    expect(runtime).toContain("else requestAnimationFrame(()=>lobby())");
    expect(runtime).toContain("screen('🏛️ استقبال مركز د. رورو — اختاري الحالة'");
    expect(runtime).not.toContain("intro();");
    expect(shell).toContain('id="camToggle"');
    expect(styles).toContain("#v #camBar.is-open{display:flex!important}");
    expect(styles).toContain("#v #streetStart{display:none!important}");
    expect(styles).toContain("grid-template-rows:56px minmax(0,48dvh) minmax(0,1fr)");
    expect(runtime).toContain("clinicGameProfileV1");
    expect(runtime).toContain("localStorage.setItem('clinic3'");
    expect(runtime).toContain("كمّلي الرحلة");
    expect(styles).toContain("#ui{position:absolute;z-index:10;");
    expect(styles).toContain("choice-arrive");
    expect(styles).toContain("screen-enter");
    expect(styles).toContain("animation-duration:.01ms!important");
  });

  it("separates camera drags from taps across characters, toys and the whole scene", () => {
    expect(runtime).toContain("let camPointerId=null,camDragActive=false,camDragMoved=false");
    expect(runtime).toContain("const cameraGestureSurface=document.getElementById('v')||R.domElement");
    expect(runtime).toContain("cameraGestureSurface.addEventListener('pointerdown'");
    expect(runtime).toContain("cameraGestureSurface.setPointerCapture?.(event.pointerId)");
    expect(runtime).toContain("if(!camDragMoved&&Math.hypot(event.clientX-camDragOriginX,event.clientY-camDragOriginY)<6)return");
    expect(runtime).toContain("function handleClinicSceneTap(event)");
    expect(runtime).toContain("if(wasTap)handleClinicSceneTap(event)");
    expect(runtime).toContain("function applyClinicCameraDrag(dx,dy)");
    expect(runtime).toContain("roomLookYaw-=dx*.0085");
    expect(runtime).toContain("roomLookPitch=T.MathUtils.clamp(roomLookPitch+dy*.0075,-.72,.72)");
    expect(runtime).toContain("roroOrbitYaw-=dx*.0075");
    expect(runtime).toContain("walkYaw-=dx*.0045");
    expect(runtime).toContain("const viewOrigin=V3(tCamX,tCamY,tCamZ)");
    expect(runtime).toContain("const viewDirection=V3(tLookX-tCamX,tLookY-tCamY,tLookZ-tCamZ)");
    expect(runtime).toContain("tLookX=viewOrigin.x+Math.sin(viewYaw)*horizontalViewDistance");
    expect(runtime).toContain("tLookZ=viewOrigin.z+Math.cos(viewYaw)*horizontalViewDistance");
    expect(runtime).toContain("window.addEventListener('pointercancel'");
    expect(runtime).not.toContain("R.domElement.style.touchAction='manipulation'");
    expect(runtime).not.toContain("tCamX=orbitTarget.x+Math.sin(orbitYaw)*horizontalRadius");
    expect(styles).toContain("touch-action:none");
    expect(shell).toContain("اسحبي يمين/شمال لتلفّي، واسحبي لتحت عشان تشوفي صور الحيطة ورا د. رورو");
  });

  it("declares the camera bar once so the clinic module can initialize on mobile", () => {
    expect((runtime.match(/const camBarEl=document\.getElementById/g)||[]).length).toBe(1);
    expect(runtime).toContain("camBarEl.querySelectorAll('.cam-btn')");
  });

  it("connects free dialogue to the secured server-side Groq function", () => {
    const edge = readFileSync(resolve(process.cwd(), "supabase/functions/clinic-dialogue/index.ts"), "utf8");
    const migration = readFileSync(resolve(process.cwd(), "supabase/migrations/20261224082233_clinic_rate_limit.sql"), "utf8");
    const config = readFileSync(resolve(process.cwd(), "supabase/config.toml"), "utf8");
    expect(runtime).toContain("https://uevccntxjchswppgasmb.supabase.co/functions/v1/clinic-dialogue");
    expect(runtime).toContain("window.__clinicLive={url:CLINIC_AI_ENDPOINT,key:CLINIC_SUPABASE_PUBLIC_KEY}");
    expect(runtime).toContain("async function requestLiveClinicResponse(userMessage,source)");
    expect(runtime).toContain("الرد الظاهر من المحرك المحلي الاحتياطي");
    expect(edge).toContain("https://api.groq.com/openai/v1/responses");
    expect(edge).toContain('Deno.env.get("GROQ_API_KEY")');
    expect(edge).toContain('model: "qwen/qwen3.8-27b"');
    expect(edge).toContain("consumeDurableRateLimit");
    expect(edge).toContain('response_source: "groq"');
    expect(runtime).toContain("data.response_source!=='groq'");
    expect(runtime).toContain("signal:AbortSignal.timeout(28000)");
    expect(edge).toContain("لا تستخدم ردًا سابقًا كمصدر واقعي إلا إذا كان grounding_status=evidence_found");
    expect(edge).toContain("لا تنسب كلام أحدهم للآخر");
    expect(edge).toContain("أجب مباشرة عن آخر سؤال أو توجيه واضح من الدكتورة فقط");
    expect(edge).toContain("مصدر الحقيقة الوحيد هو case_context وردود الشخصية السابقة");
    expect(edge).toContain("evidence_quotes");
    expect(edge).toContain("evidenceSource.includes(quote.trim())");
    expect(edge).toContain('record.grounding_status !== "evidence_found"');
    expect(runtime).toContain("caseMemory.dialogue.turns.push(turn)");
    expect(runtime).toContain("caseMemory.dialogue.activeQuestion=nextQuestion");
    expect(edge).toContain("insufficient_evidence");
    expect(edge).toContain("مش عارف أقول المعلومة دي دلوقتي يا دكتورة.");
    expect(edge).toContain('let characterReply = replyKind === "fact" && !factGrounded ? safeUnknownReply : candidateReply');
    expect(runtime).toContain("وظيفة المحادثة الحية لم تُنشر في Lovable Cloud بعد.");
    expect(edge).toContain("SUPABASE_SECRET_KEYS");
    expect(config).toContain('project_id = "uevccntxjchswppgasmb"');
    expect(config).toContain("[functions.clinic-dialogue]");
    expect(migration).toContain("public.clinic_rate_limits");
    expect(runtime).not.toMatch(/sk-(?:proj-)?[A-Za-z0-9_-]{20,}/);
    expect(edge).not.toMatch(/sk-(?:proj-)?[A-Za-z0-9_-]{20,}/);
  });

  it("keeps the Three.js renderer and Rocketbox rigged characters as the primary scene", () => {
    expect(runtime).toContain("new T.WebGLRenderer({");
    expect(runtime).toContain("new URL('assets/',document.baseURI).href");
    expect(runtime).toContain("new GLTFLoader()");
    expect(runtime).toContain("new URL(n+'.glb',CLINIC_ASSET_BASE).href");
    expect(runtime).toContain("clinicModelState.loaded");
    expect(runtime).toContain("requiredBones");
    expect(runtime).toContain("window.__clinicShow3DError");
    expect(runtime).not.toContain("__clinicCreateFallbackRenderer");
    expect(runtime).not.toContain("clinic-2d-fallback");
    expect(runtime).toContain("person('selim',2.05");
    expect(runtime).toContain("person('roro',2.65");
  });

  it("frames the executive office and seats Dr. Roro behind her desk", () => {
    expect(runtime).toContain("tCamX=9.2;tCamY=2.48;tCamZ=3.2;tLookX=9.2;tLookY=1.34;tLookZ=-.55;");
    expect(runtime).toContain("function syncDoctorOfficePresence(room)");
    expect(runtime).toContain("doctor.root.position.set(9.3,0,-1.25)");
    expect(runtime).toContain("window.__clinicRoom=room");
    expect(runtime).toContain("room==='office'?'مكتب د. رورو جاهز'");
  });

  it("keeps the office wall uncluttered so Dr. Roro's photographs stay prominent", () => {
    expect(runtime).toContain("// Executive Bookcase & Floor Plant");
    expect(runtime).not.toContain("مكتب د. رورو — الإدارة والتشخيص");
    expect(runtime).not.toContain("const gratitudeTx=makeSignPlate(3.1,1.45");
    expect(runtime).not.toContain("const gratitudeMesh=new T.Mesh");
    expect(runtime).not.toContain("const officeCorridorTx=makeSignPlate(1.65,.55");
    expect(runtime).not.toContain("const officeCorridorPlate=new T.Mesh");
    expect(furniture).not.toContain("place('shelves'");
    expect(furniture).toContain("side: T.DoubleSide");
    expect(furniture).toContain("group.position.set(x, y, -3.335)");
    expect(furniture).toContain("group.rotation.set(0, 0, 0)");
    expect(furniture).toContain("hang('1', 1.18, 7.8, 2.42)");
    expect(furniture).toContain("hang('2', 1.18, 8.95, 2.42)");
    expect(furniture).toContain("standing.rotation.set(0, 0, 0)");
  });

  it("uses live role-aware POV dialogue without fixed repeated fallback replies", () => {
    expect(session).toContain("signal: AbortSignal.timeout(32000)");
    expect(session).toContain("child_memory: speakerMemory.child.slice(-8)");
    expect(session).toContain("caregiver_memory: speakerMemory.caregiver.slice(-8)");
    expect(session).toContain("grounding_status: live.grounding_status");
    expect(session).toContain("next_source");
    expect(session).toContain("offerRetry(message");
    expect(session).not.toContain("مش فاهمة قصدك قوي، ممكن تسأليني بطريقة تانية؟");
    expect(session).not.toContain("?? (match ? current.rules");
    expect(session).not.toContain("[/سمع|ودن|اسمه/");
  });

  it("keeps non-factual conversation turns in history while routing the next speaker", () => {
    expect(runtime).toContain("caseMemory.dialogue.turns.push(turn)");
    expect(runtime).toContain("caseMemory.dialogue.activeQuestion=nextQuestion");
    expect(runtime).toContain("recentTurns.forEach(turn=>");
    expect(session).toContain("grounding_status: live.grounding_status || 'not_applicable'");
    expect(session).toContain("target = live.next_source === 'child' ? 'child' : 'caregiver'");
  });

  it("fixes Supabase preflight and uses Qwen 3.8 structured dialogue responses", () => {
    const edge = readFileSync(resolve(process.cwd(), "supabase/functions/clinic-dialogue/index.ts"), "utf8");
    expect(edge).toContain('new Response(null, { status: 204, headers })');
    expect(edge).not.toContain('new Response("ok", { status: 204, headers })');
    expect(edge).toContain('model: "qwen/qwen3.8-27b"');
    expect(edge).toContain('reasoning: { effort: "none" }');
    expect(edge).toContain("strict: true");
    expect(edge).toContain('reply_kind: { type: "string", enum: ["fact", "social", "nonverbal", "uncertain"] }');
    expect(edge).toContain('next_source: { type: "string", enum: ["child", "caregiver", "teacher"] }');
    expect(edge).toContain('let groundingStatus = replyKind === "fact"');
    expect(edge).toContain("const repeatedReply =");
    expect(edge).toContain('"Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info"');
  });

  it("declares adaptiveFollowupQuestion exactly once", () => {
    expect((runtime.match(/function\s+adaptiveFollowupQuestion\s*\(/g)||[]).length).toBe(1);
  });

  it("preserves live conversation history and uses Groq's generated follow-up", () => {
    expect(runtime).toContain("const recentTurns=(caseMemory?.dialogue?.turns||[]).slice(-4)");
    expect(runtime).toContain("دي آخر التبادلات المسجلة");
    expect(runtime).toContain("latest?.live&&caseMemory?.dialogue?.activeQuestion");
    expect(runtime).toContain("المحادثة بتحاول الاتصال بنموذج Groq عبر الخادم الآمن");
    expect(runtime).not.toContain("المحرك محلي داخل الصفحة");
  });

  it("animates generated affect and the currently speaking character", () => {
    expect(runtime).toContain("currentEmotion=emotion");
    expect(runtime).toContain("currentGesture=gesture");
    expect(runtime).toContain("if(isCurrentCharacter&&gesture==='fidget')");
    expect(runtime).toContain("if(isCurrentCharacter&&gesture==='look_away')");
    expect(runtime).toContain("if(isCurrentCharacter&&(emotion==='worried'||emotion==='sad'))");
    expect(runtime).toContain("activeSpeaker==='roro'&&n==='roro'");
    expect(runtime).toContain("currentActor==='child'&&n===kidKey");
    expect(runtime).toContain("if(isDoctorSpeaking)");
  });

  it("keeps reception, therapy, office and speech in one continuous walkable building", () => {
    expect(runtime).toContain("let buildingRoom='lobby3d';window.__clinicRoom='lobby3d';");
    expect(runtime).toContain("Street-facing reception facade with a real double-glass main entrance.");
    expect(runtime).toContain("One continuous circulation spine links all three wings without scene swaps.");
    expect(runtime).toContain("Keep one physical building; let the camera travel to the selected room anchor.");
    expect(runtime).toContain("const destinations={");
    expect(runtime).toContain("speech:V3(18.4,1.72,1.55)");
    expect(runtime).toContain("const speed=2.05*d");
    expect(runtime).toContain("throughMainEntrance=nextWalkX>=-10.55&&nextWalkX<=-7.85");
    expect(runtime).toContain("const partitionCross=[-4.42,4.42,13.98,22.82]");
    expect(runtime).toContain("partitionCross===13.98");
    expect(runtime).toContain("partitionCross===22.82?false:nextWalkZ>=-.28");
    expect(runtime).toContain("walkTapCandidate={x:e.clientX,y:e.clientY,target:V3(");
    expect(runtime).toContain("walkTarget=V3(doorHit.point.x,1.72,doorHit.point.z)");
    expect(runtime).not.toContain('data-room="lobby3d"');
    expect(runtime).not.toContain("const doorSpecs=[");
  });

  it("keeps the doctor in her office when a new case is selected", () => {
    expect(runtime).toContain("if(room==='office'){");
    expect(runtime).toContain("doctor.root.position.set(9.3,0,-1.25)");
    expect(runtime).not.toContain("if(room==='office'&&!c)");
  });

  it("releases free-walk controls on touch cancellation and window blur", () => {
    expect(runtime).toContain("window.addEventListener('blur',()=>{Object.keys(walkKeys)");
  });

  it("keeps the doctor GLB materials without procedural overlays", () => {
    expect(runtime).toContain("if(n==='roro')return sourceMaterial;");
    expect(runtime).not.toContain("roro_head.js");
  });

  it("keeps Dr. Roro's hands naturally resting on the office desk", () => {
    expect(runtime).toContain("poseRoroHandToDesk(doctor.B,'L',V3(deskCenter.x+.23,deskTop+.012,deskCenter.z-.40))");
    expect(runtime).toContain("poseRoroHandToDesk(doctor.B,'R',V3(deskCenter.x-.23,deskTop+.012,deskCenter.z-.40))");
    expect(runtime).toContain("faceRigTowardWorldPoint(doctor,V3(9.2,1.2,3.05))");
    expect(runtime).toContain("doctor.base=cloneRigPose(doctor.officeHome.base)");
  });

  it("retains both editable birthday and clinic styles in separate files", () => {
    expect(shell).toContain('href="./runtime/clinic.css"');
    expect(shell).toContain('src="./runtime/clinic-main.js"');
    expect(styles).toContain("world-live-pulse");
    expect(styles).toContain("prefers-reduced-motion");
  });
});
