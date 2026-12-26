import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const shell = readFileSync(resolve(process.cwd(), "public/clinic/index.html"), "utf8");
const runtime = readFileSync(resolve(process.cwd(), "public/clinic/runtime/clinic-main.js"), "utf8");
const styles = readFileSync(resolve(process.cwd(), "public/clinic/runtime/clinic.css"), "utf8");
const head = readFileSync(resolve(process.cwd(), "public/clinic/assets/roro_head.js"), "utf8");
const html = `${shell}\n<style>${styles}</style>\n<script type="module">\n${runtime}\n</script>`;

describe("Roro clinic learning game", () => {
  it("loads the birthday portrait from a same-origin asset and reports a missing image", () => {
    expect(runtime).toContain("const PHOTO=new URL('roro_avatar_cutout.png',CLINIC_ASSET_BASE).href");
    expect(runtime).toContain("document.body.dataset.photoLoaded='true'");
    expect(runtime).toContain("document.body.dataset.photoLoaded='error'");
    expect(runtime).not.toContain("const PHOTO='';");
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

  it("opens with the guided tutorial and responsive dialogue console", () => {
    expect(runtime).toContain("ابدئي بحالة");
    expect(runtime).toContain("لاحظي واختاري");
    expect(runtime).toContain("كمّلي الرحلة");
    expect(styles).toContain("#ui{position:absolute;z-index:10;");
    expect(styles).toContain("choice-arrive");
    expect(styles).toContain("screen-enter");
    expect(styles).toContain("animation-duration:.01ms!important");
  });

  it("connects free dialogue to the secured server-side Groq function", () => {
    const edge = readFileSync(resolve(process.cwd(), "supabase/functions/clinic-dialogue/index.ts"), "utf8");
    const migration = readFileSync(resolve(process.cwd(), "supabase/migrations/20261224082233_clinic_rate_limit.sql"), "utf8");
    const config = readFileSync(resolve(process.cwd(), "supabase/config.toml"), "utf8");
    expect(runtime).toContain("https://uevccntxjchswppgasmb.supabase.co/functions/v1/clinic-dialogue");
    expect(runtime).toContain("requestLiveClinicResponse");
    expect(runtime).toContain("الرد الظاهر من المحرك المحلي الاحتياطي");
    expect(edge).toContain("https://api.groq.com/openai/v1/responses");
    expect(edge).toContain('Deno.env.get("GROQ_API_KEY")');
    expect(edge).toContain('Deno.env.get("GROQ_MODEL") || "openai/gpt-oss-120b"');
    expect(edge).toContain("consumeDurableRateLimit");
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
    expect(runtime).toContain("tCamX=9.2;tCamY=2.48;tCamZ=3.75;tLookX=9.2;tLookY=1.34;tLookZ=-.55;");
    expect(runtime).toContain("function syncDoctorOfficePresence(room)");
    expect(runtime).toContain("doctor.root.position.set(9.3,0,-1.25)");
    expect(runtime).toContain("window.__clinicRoom=room");
    expect(runtime).toContain("room==='office'?'مكتب د. رورو جاهز'");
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
    expect(runtime).toContain("let buildingRoom='walk';window.__clinicRoom='walk';");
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
    expect(runtime).toContain("if(distance<10)walkTarget=walkTapCandidate.target;");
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
    expect(runtime).toContain("b.addEventListener('pointercancel',()=>set(false))");
    expect(runtime).toContain("window.addEventListener('blur',()=>{Object.keys(walkKeys)");
  });

  it("uses a photo-matched skinned face on Dr. Roro's original character rig", () => {
    expect(runtime).toContain("function createDoctorPhotoFace(model)");
    expect(runtime).toContain("function findDoctorSkinnedMesh(model,materialPart='head')");
    expect(runtime).toContain("function bindDoctorOverlay(sourceMesh,geometry,material,name)");
    expect(runtime).toContain("RoroPhotoFaceOverlay");
    expect(runtime).toContain("window.__clinicDoctorLookPending = true");
    expect(runtime).toContain("window.__clinicDoctorLookApplied = true;");
    expect(runtime).toContain("window.__clinicDoctorLookError = String(error?.message || error)");
  });

  it("builds the continuous 3D hijab and face mesh with the photo-derived head module", () => {
    expect(runtime).toContain("function dressDrRoro(m,B)");
    expect(runtime).toContain("module.fillRoroHead(T, headRoot, B.Neck, hijabMat, CLINIC_ASSET_BASE, roroInteractiveTargets, m, B)");
    expect(head).toContain("const headScale = 1.17");
    expect(head).toContain("RoroReferenceFacePatch");
    expect(head).toContain("geometry.morphAttributes.position = [new T.Float32BufferAttribute(mouthMorph, 3)]");
    expect(head).toContain("RoroSpeechMouth");
    expect(head).toContain("setSpeechAmount");
    expect(runtime).toContain("face?.userData?.setSpeechAmount?.(voiceMouth)");
    expect(head).toContain("RoroFaceDepthBack");
    expect(head).toContain("RoroHairPartLeft");
    expect(head).toContain("RoroHairPartRight");
    expect(head).toContain("new T.SkinnedMesh(fabricGeometry, hijabMat)");
    expect(head).toContain("const headIndex = skeleton.bones.indexOf(bones.Head)");
    expect(head).toContain("const neckIndex = skeleton.bones.indexOf(bones.Neck)");
    expect(head).toContain("const spineIndex = skeleton.bones.indexOf(bones.Spine2)");
    expect(head).toContain("clothSkinIndices.push(headIndex, neckIndex, spineIndex, headIndex)");
    expect(head).toContain("weaveTexture.repeat.set(3, 4)");
    expect(head).toContain("RoroContinuousHijab");
  });

  it("keeps Dr. Roro's hands naturally resting on the office desk", () => {
    expect(runtime).toContain("poseRoroHandToDesk(doctor.B,'L',V3(deskCenter.x+.34,deskTop+.015,deskCenter.z+.30))");
    expect(runtime).toContain("poseRoroHandToDesk(doctor.B,'R',V3(deskCenter.x-.34,deskTop+.015,deskCenter.z+.30))");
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
