import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import * as ts from "typescript";

const html = readFileSync(resolve(process.cwd(), "public/clinic/index.html"), "utf8");

describe("Roro clinic learning game", () => {
  it("loads the original birthday photo from the same Lovable site and handles failure", () => {
    expect(html).toContain(
      "const PHOTO='/__l5e/assets-v1/da2ff9aa-8e8e-49fb-bbfb-151db84ca0e8/her-photo.jpg';",
    );
    expect(html).toContain("photoStatus.classList.add('asset-error')");
    expect(html).not.toContain("const PHOTO='';");
  });

  it("keeps the four birthday certificates explicitly honorary", () => {
    for (const wording of [
      "شهادة تقدير",
      "أحسن دكتورة أطفال",
      "شهادة حب",
      "أطيب قلب",
      "دبلومة الصبر",
      "من عيادة الهدية",
      "شهادة شرف",
      "أحسن أبلة",
    ]) {
      expect(html).toContain(wording);
    }
    expect(html).toContain("شهادات فخرية داخل اللعبة — ليست اعتمادًا مهنيًا");
  });

  it("includes observation, touch-play, follow-up planning and the 36-stage journey", () => {
    for (const wording of [
      "0 / 36 مرحلة",
      "تحدي الملاحظة",
      "ركن اللعب",
      "اختاري أداة من الغرفة",
      "لعبة ترتيب خطة المتابعة",
      "ملخص اللعبة",
      "أذن الاستماع",
      "شجاعة الإصلاح",
    ]) {
      expect(html).toContain(wording);
    }
  });

  it("contains six distinct child scenarios with six scenes and follow-ups each", () => {
    for (const name of ["سليم", "مريم", "يوسف", "آدم", "ليلى", "نور"]) {
      expect(html).toContain(`n:'${name}'`);
    }
    expect(html).toContain("FOLLOWUPS.push(...CASES.slice(3).flatMap(x=>x.scenes.map(s=>s.followup)))");
    expect(html).toContain("const totalStages=CASES.reduce((n,item)=>n+item.scenes.length,0)");
    expect(html).toContain("const CASE_PLANS=[");
    expect(html).toContain("kidKey=c?.model");
  });

  it("verifies every case is complete and self-contained", () => {
    const scriptMatch = html.match(/<script type="module">([\s\S]*?)<\/script>/);
    expect(scriptMatch).not.toBeNull();
    const script = (scriptMatch?.[1] ?? "").replace(/^import\s+.*?;\s*/gm, "");
    const start = script.indexOf("function clinicOption(");
    const end = script.indexOf("const $=id=>");
    expect(start).toBeGreaterThanOrEqual(0);
    expect(end).toBeGreaterThan(start);
    const cases = new Function(script.slice(start, end) + `
      return CASES.map(item => ({
        name: item.n,
        stages: item.scenes.length,
        options: item.scenes.every(stage => stage.options.length === 3),
        repairs: item.scenes.every(stage => Boolean(stage.repair?.text && stage.repair?.reply && stage.repair?.coach)),
        followups: item.scenes.every(stage => Boolean(stage.followup?.prompt && stage.followup?.options?.length === 3)),
        family: Boolean(item.family),
        closing: Boolean(item.closing),
        uniqueDomains: new Set(item.scenes.map(stage => stage.domain)).size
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
    expect(html).toContain("clinicGameProfileV1");
    expect(html).toContain("localStorage.setItem('clinic3'");
    expect(html).toContain("هتمسحي كل الحالات المفتوحة والشارات ونقاط اللعب من هذا الجهاز؟");
    expect(html).toContain("التقدم والشارات بيتحفظوا على الجهاز ده فقط");
  });

  it("keeps the birthday return route and the non-diagnostic safety disclaimer", () => {
    expect(html).toContain('<a class="birthday-return" href="/">ارجعي لهدية عيد ميلادك</a>');
    expect(html).toContain("المحاكاة لا تشخّص ولا تعالج ولا تقيس كفاءتك المهنية");
    expect(html).toContain("لا يمكن تشخيص طفل من مشهد قصير");
  });

  it("opens with a guided first-play tutorial and a modern floating dialogue console", () => {
    expect(html).toContain("ابدئي بحالة");
    expect(html).toContain("لاحظي واختاري");
    expect(html).toContain("كمّلي الرحلة");
    expect(html).toContain("#ui{position:absolute;z-index:10;");
    expect(html).toContain("@media(orientation:landscape){body{display:block;grid-template:none}}");
    expect(html).toContain("choice-arrive");
    expect(html).toContain("screen-enter");
    expect(html).toContain("animation-duration:.01ms!important");
  });

  it("connects free dialogue to a server-side AI function without exposing provider credentials", () => {
    const edgePath = resolve(process.cwd(), "supabase/functions/clinic-dialogue/index.ts");
    const edge = readFileSync(edgePath, "utf8");
    const migrationPath = resolve(process.cwd(), "supabase/migrations/20261224082233_clinic_rate_limit.sql");
    const migration = readFileSync(migrationPath, "utf8");
    const config = readFileSync(resolve(process.cwd(), "supabase/config.toml"), "utf8");
    expect(html).toContain("https://uevccntxjchswppgasmb.supabase.co/functions/v1/clinic-dialogue");
    expect(html).not.toContain("'Authorization':'Bearer '+CLINIC_SUPABASE_PUBLIC_KEY");
    expect(html).toContain("requestLiveClinicResponse");
    expect(html).toContain("الرد الظاهر من المحرك المحلي الاحتياطي");
    expect(edge).toContain("https://api.groq.com/openai/v1/responses");
    expect(edge).toContain('Deno.env.get("GROQ_API_KEY")');
    expect(edge).not.toContain("store: false");
    expect(edge).toContain('Deno.env.get("GROQ_MODEL") || "openai/gpt-oss-120b"');
    expect(edge).not.toContain("OPENAI_API_KEY");
    expect(edge).toContain("MAX_REQUESTS = 30");
    expect(edge).toContain("consumeDurableRateLimit");
    expect(edge).toContain("SUPABASE_PUBLISHABLE_KEYS");
    expect(edge).toContain("SUPABASE_SECRET_KEYS");
    expect(edge).toContain("PREVIEW_ORIGIN");
    expect(edge).toContain("PRODUCTION_ORIGIN");
    expect(edge).toContain("https://roro.lovable.app");
    expect(edge).toContain('["child", "caregiver", "teacher"]');
    expect(html).toContain("source:source==='school'?'teacher':source==='family'?'caregiver':'child'");
    expect(config).toContain('project_id = "uevccntxjchswppgasmb"');
    expect(config).toContain("[functions.clinic-dialogue]");
    expect(config).toContain("verify_jwt = false");
    expect(html).not.toMatch(/sk-(?:proj-)?[A-Za-z0-9_-]{20,}/);
    expect(migration).toContain("public.clinic_rate_limits");
    expect(migration).toContain("public.consume_clinic_rate_limit");
    expect(migration).toContain("enable row level security");
    expect(edge).not.toMatch(/sk-(?:proj-)?[A-Za-z0-9_-]{20,}/);
  });

  it("contains syntactically valid clinic module JavaScript", () => {
    const match = html.match(/<script type="module">([\s\S]*?)<\/script>/);
    expect(match).not.toBeNull();
    const script = (match?.[1] ?? "").replace(/^import\s+.*?;\s*/gm, "");
    expect(() => new Function(script)).not.toThrow();
  });

  it("keeps the real WebGL room and Rocketbox characters as the primary scene", () => {
    expect(html).toContain("new T.WebGLRenderer({");
    expect(html).toContain("new URL('assets/',document.baseURI).href");
    expect(html).toContain("new GLTFLoader()");
    expect(html).toContain("new URL(n+'.glb',CLINIC_ASSET_BASE).href");
    expect(html).toContain("clinicModelState.loaded");
    expect(html).toContain("requiredBones");
    expect(html).toContain("window.__clinicShow3DError");
    expect(html).not.toContain("__clinicCreateFallbackRenderer");
    expect(html).not.toContain("clinic-2d-fallback");
    expect(html).toContain("person('selim',2.05");
    expect(html).toContain("person('roro',2.65");
  });

  it("frames the executive office from inside its front wall and seats Dr. Roro at the office desk", () => {
    expect(html).toContain("tCamZ=3.05;tLookX=9.2;tLookY=1.42;tLookZ=-.45;");
    expect(html).toContain("function syncDoctorOfficePresence(room)");
    expect(html).toContain("doctor.root.position.set(9.3,0,-1.25)");
    expect(html).toContain("window.__clinicRoom=room");
    expect(html).toContain("room==='office'?'مكتب د. رورو جاهز'");
    expect(html).toContain("room==='office'?'راجعي التقارير والإنجازات أو عودي إلى غرفة الجلسات.'");
  });

  it("declares adaptiveFollowupQuestion exactly once", () => {
    expect((html.match(/function\s+adaptiveFollowupQuestion\s*\(/g) || []).length).toBe(1);
  });

  it("preserves live conversation history and uses Groq's generated follow-up", () => {
    expect(html).toContain("const recentTurns=(caseMemory?.dialogue?.turns||[]).slice(-4)");
    expect(html).toContain("دي آخر التبادلات المسجلة");
    expect(html).toContain("latest?.live&&caseMemory?.dialogue?.activeQuestion");
    expect(html).toContain("المحادثة بتحاول الاتصال بنموذج Groq عبر الخادم الآمن");
    expect(html).not.toContain("المحرك محلي داخل الصفحة");
  });

  it("returns a character affect and gesture for expressive dialogue", () => {
    const edge = readFileSync(resolve(process.cwd(), "supabase/functions/clinic-dialogue/index.ts"), "utf8");
    expect(edge).toContain('emotion: {');
    expect(edge).toContain('gesture: {');
    expect(edge).toContain('اجعل character_reply حوارًا حيًا قصيرًا بصوت الشخصية فقط');
    expect(edge).toContain('emotion: ["neutral"');
    expect(edge).toContain('gesture: ["still"');
  });

  it("shows the doctor message, a typing state, and a speaking character without clearing the exchange", () => {
    expect(html).toContain("if(!retry)bubble('د. رورو',value,'doctor')");
    expect(html).toContain("const pending=typingIndicator(sourceLabel)");
    expect(html).toContain("bubble(sourceLabel,reply,'patient')");
    expect(html).toContain("اسمعي رد '+sourceLabel");
    const liveTurn = html.slice(html.indexOf("async function runTypedDialogue("), html.indexOf("function pick(", html.indexOf("async function runTypedDialogue(")));
    expect(liveTurn).not.toContain("screen(live?");
  });

  it("animates the actual 3D character from the generated emotion and gesture", () => {
    expect(html).toContain("currentEmotion=emotion");
    expect(html).toContain("currentGesture=gesture");
    expect(html).toContain("if(isCurrentCharacter&&gesture==='fidget')");
    expect(html).toContain("if(isCurrentCharacter&&gesture==='look_away')");
    expect(html).toContain("if(isCurrentCharacter&&(emotion==='worried'||emotion==='sad'))");
    expect(html).toContain("talk=Math.max(talk,.24)");
  });

  it("shows the direct conversation action before scripted answer choices", () => {
    expect(html).toContain("💬 افتحي محادثة مباشرة مع ");
    expect(html).toContain("direct-chat-choice");
    const sceneStart=html.indexOf("function ask(){");
    const direct=html.indexOf("direct-chat-choice",sceneStart);
    const options=html.indexOf("shuffled.forEach",sceneStart);
    expect(direct).toBeGreaterThan(sceneStart);
    expect(direct).toBeLessThan(options);
  });

  it("animates the actual speaking doctor, child, and family/school adult", () => {
    expect(html).toContain("activeSpeaker==='roro'&&n==='roro'");
    expect(html).toContain("currentActor==='child'&&n===kidKey");
    expect(html).toContain("['family','school','caregiver','teacher'].includes(currentActor)&&n===adult");
    expect(html).toContain("if(isDoctorSpeaking)");
    expect(html).toContain("if(isCurrentCharacter&&gesture==='fidget')");
  });
  it("keeps reception, check-in and waiting camera positions inside the lobby walls", () => {
    expect(html).toContain("local Z=3.52");
    expect(html).toContain("curCamZ=3.05");
    expect(html).toContain("const lobbyFov=buildingRoom==='lobby3d'?58:40");
    expect(html).toContain("tCamZ=3.05");
    expect(html).toContain("tCamZ=3.1");
    expect(html).toContain("Math.min(3.15,hp.z+1.3)");
    expect(html).not.toContain("tCamZ=centerZ+frameDepth");
    expect(html).not.toContain("tCamZ=.78+frameDepth");
    expect(html).toContain("setRigStandingAt(child,V3(-12.45,0,1.65),0)");
    expect(html).toContain("setRigStandingAt(adult,V3(-13.0,0,2.05),0)");
    expect(html).toContain("clinicJourney?.phase==='arrival'||clinicJourney?.phase==='checkin'");
    expect(html).toContain("clinicJourney?.phase==='waiting'");
  });

  it("keeps the doctor in her office even when a case is selected", () => {
    expect(html).toContain("if(room==='office'){");
    expect(html).toContain("doctor.root.position.set(9.3,0,-1.25)");
    expect(html).not.toContain("if(room==='office'&&!c)");
  });

  it("releases free-walk controls on touch cancellation and window blur", () => {
    expect(html).toContain("b.addEventListener('pointercancel',()=>set(false))");
    expect(html).toContain("window.addEventListener('blur',()=>{Object.keys(walkKeys)");
  });

  it("uses a skinned photo-matched face overlay for Dr. Roro without replacing her rig", () => {
    expect(html).toContain("function createDoctorPhotoFace(model)");
    expect(html).toContain("function findDoctorSkinnedMesh(model,materialPart='head')");
    expect(html).toContain("const source=findDoctorSkinnedMesh(model,'head'),geo=source.geometry");
    expect(html).toContain("const end=index.count");
    expect(html).not.toContain("geo.groups?.find(group=>group.materialIndex===1)");
    expect(html).toContain("GLTFLoader creates one SkinnedMesh per primitive/material");
    expect(html).not.toContain("geo.groups?.find(group=>group.materialIndex===0)");
    expect(html).toContain("function bindDoctorOverlay(sourceMesh,geometry,material,name)");
    expect(html).toContain("sourceMesh.skeleton,sourceMesh.bindMatrix.clone()");
    expect(html).toContain("skinIndex.getComponent(id,slot)");
    expect(html).toContain("skinWeight.getComponent(id,slot)");
    expect(html).toContain("const minX=-.083,maxX=.083,minZ=1.375,maxZ=1.715");
    expect(html).toContain("if(cy<.045||cz<1.38||cz>1.71||Math.abs(cx)>.09||normal.y<.08)continue");
    expect(html).toContain("const cheekWidth=1.46+0.08*Math.exp");
    expect(html).toContain("RoroPhotoFaceOverlay");
    expect(html).toContain("if(n==='roro'){");
    expect(html).toContain("window.__clinicDoctorLookPending = true");
    expect(html).toContain("window.__clinicDoctorLookApplied = true;");
    expect(html).not.toContain("if(n==='roro')m.add(new T.Mesh(new T.PlaneGeometry");
  });

  it("adds a rigged navy hijab and patterned clothing only to Dr. Roro", () => {
    expect(html).toContain("function createDoctorHijab(model,B)");
    expect(html).toContain("let hiddenHairParts=0");
    expect(html).toContain("node.visible=false;hiddenHairParts++");
    expect(html).toContain("const groupEnd=index.count");
    expect(html).not.toContain("originalHair.visible=false");
    expect(html).toContain("RoroHijabCap");
    expect(html).toContain("RoroHijabFrontDrape");
    expect(html).toContain("RoroHijabBackDrape");
    expect(html).toContain("1.69-.92*v");
    expect(html).toContain("-.155-fold");
    expect(html).toContain("RoroHijabLeftFaceFrame");
    expect(html).toContain("RoroHijabRightFaceFrame");
    expect(html).toContain("RoroDeepNavyHijab");
    expect(html).toContain("n==='roro'&&part==='body'?'roro_body_custom.svg'");
    const faceAsset = readFileSync(resolve(process.cwd(), "public/clinic/assets/roro_face_reference.svg"), "utf8");
    const bodyAsset = readFileSync(resolve(process.cwd(), "public/clinic/assets/roro_body_custom.svg"), "utf8");
    expect(faceAsset).toContain("data:image/jpeg;base64,");
    expect(faceAsset).toContain('mask="url(#faceSilhouette)"');
    expect(faceAsset).toContain('viewBox="75 90 570 770"');
    expect(faceAsset).toContain("M360 145");
    expect(html).toContain("const cheekWidth=1.46+0.08*Math.exp");
    expect(html).toContain("poseRoroHandToDesk(B,'L',V3(deskCenter.x+.16,deskTop,deskBack+.035))");
    expect(bodyAsset).toContain("url(#hound)");
    expect(bodyAsset).toContain("data:image/jpeg;base64,");
    expect(bodyAsset).toContain('fill="#10192d"');
    expect(bodyAsset).toContain("#111a2d");
  });

  it("embeds reference photos inside SVG textures so Three.js can render them without external image loads", () => {
    const faceAsset = readFileSync(resolve(process.cwd(), "public/clinic/assets/roro_face_reference.svg"), "utf8");
    const bodyAsset = readFileSync(resolve(process.cwd(), "public/clinic/assets/roro_body_custom.svg"), "utf8");
    expect(faceAsset).toContain("data:image/jpeg;base64,");
    expect(bodyAsset).toContain("data:image/jpeg;base64,");
    expect(faceAsset).not.toContain("../../review-images/doctor-reference/");
    expect(bodyAsset).not.toContain("../../review-images/doctor-reference/");
  });

  it("covers the original blonde scalp with a cap sampled from the same skinned head mesh", () => {
    expect(html).toContain("function createDoctorHijab(model,B)");
    expect(html).toContain("const topScalp=cz>1.635");
    expect(html).toContain("const scalp=bindDoctorOverlay(source,capGeometry,hijabMaterial,'RoroHijabCap')");
    expect(html).toContain("RoroHijabFrontDrape");
    expect(html).toContain("RoroHijabLeftFaceFrame");
    expect(html).toContain("color:n==='roro'?new T.Color('#10192d')");
  });


  it("reports doctor-reference overlay failures visibly instead of silently leaving the blonde source model", () => {
    expect(html).toContain("window.__clinicDoctorLookError=String(referenceError?.message||referenceError)");
    expect(html).toContain("تعذر تطبيق مظهر د. رورو:");
    expect(html).toContain("window.__clinicDoctorLookPending = true");
    expect(html).toContain("window.__clinicDoctorLookApplied = true;");
  });


  it("surfaces doctor appearance attachment failures to the user instead of silently showing the generic blonde model", () => {
    expect(html).toContain("window.__clinicDoctorLookPending = true");
    expect(html).toContain("window.__clinicDoctorLookApplied = true;");
    expect(html).toContain("window.__clinicDoctorLookError=String(referenceError?.message||referenceError)");
    expect(html).toContain("تعذر تطبيق مظهر د. رورو:");
  });


  it("loads the supplied photo-derived face mesh on an enlarged chin-anchored head group", () => {
    const appearanceRoute = html.slice(html.indexOf("function applyDoctorReferenceLook(model,B)"), html.indexOf("function person("));
    expect(appearanceRoute).toContain("dressDrRoro(model,B)");
    expect(html).toContain("const headRoot = new T.Group()");
    expect(html).toContain("headRoot.name = 'RoroSculptedHead'");
    expect(html).toContain("B.Head.attach(headRoot)");
    expect(html).toContain("module.fillRoroHead(T, headRoot, B.Neck, hijabMat, CLINIC_ASSET_BASE, roroInteractiveTargets, m, B)");
    expect(html).toContain("window.__clinicDoctorLookPending = true");
    expect(html).toContain("window.__clinicDoctorLookError = String(error?.message || error)");
    const headModule = readFileSync(resolve(process.cwd(), "public/clinic/assets/roro_head.js"), "utf8");
    expect(headModule).toContain("const headScale = 1.17");
    expect(headModule).toContain("head.position.y += (1 - headScale) * chinY");
    expect(headModule).toContain("RoroReferenceFacePatch");
    expect(headModule).toContain("RoroFaceDepthBack");
    expect(headModule).toContain("RoroHairPartLeft");
    expect(headModule).toContain("RoroHairPartRight");
    expect(headModule).toContain("emissiveIntensity: 0.008");
    expect(headModule).toContain("const rx = 0.100");
    expect(headModule).toContain("const ry = 0.126");
    expect(headModule).toContain("return value * 0.94");
    expect(headModule).toContain("return value - 0.042");
    const faceData = JSON.parse(readFileSync(resolve(process.cwd(), "public/clinic/assets/roro_face3d.json"), "utf8"));
    expect(faceData.pos.length / 3).toBe(504);
    expect(faceData.idx.length / 3).toBe(926);
    expect(faceData.uv.length / 2).toBe(504);
    expect(faceData.rim.length).toBe(36);
    expect(faceData.idx.every((i:number)=>i>=0&&i<faceData.pos.length/3)).toBe(true);
  });

  it("builds one continuous matte hijab skinned across Head, Neck and Spine2 without old ring meshes", () => {
    const headModule = readFileSync(resolve(process.cwd(), "public/clinic/assets/roro_head.js"), "utf8");
    expect(headModule).toContain("new T.SkinnedMesh(fabricGeometry, hijabMat)");
    expect(headModule).toContain("sourceSkinnedMesh.skeleton");
    expect(headModule).toContain("skinIndex");
    expect(headModule).toContain("skinWeight");
    expect(headModule).toContain("headIndex, neckIndex, spineIndex");
    expect(headModule).toContain("const drapeColumns = jawSourceIndices.length");
    expect(headModule).toContain("const jawSourceIndices = data.rim.slice(5, 31).reverse()");
    expect(headModule).toContain("addScaledVector(up, -0.30)");
    expect(headModule).toContain("addScaledVector(right, s * 0.24)");
    expect(headModule).toContain("RoroContinuousHijab");
    expect(headModule).toContain("weaveTexture");
    expect(headModule).not.toContain("T.TorusGeometry");
    expect(headModule).not.toContain("T.CylinderGeometry");
    expect(html).toContain("poseRoroHandToDesk(doctor.B,'L',V3(deskCenter.x+.16,deskTop,deskBack+.035))");
    expect(html).toContain("poseRoroHandToDesk(doctor.B,'R',V3(deskCenter.x-.16,deskTop,deskBack+.035))");
    expect(html).toContain("const elbowTarget=shoulder.clone().addScaledVector(direction,along).addScaledVector(normal,height*.76)");
  });

  it("uses the same weighted 3D hijab and relaxed Roro-only hand pose in the speech clinic", () => {
    const speech = readFileSync(resolve(process.cwd(), "public/clinic/speech/index.html"), "utf8");
    expect(speech).toContain("headRoot.name = 'RoroSculptedHead'");
    expect(speech).toContain("module.fillRoroHead(T, headRoot, B.Neck, hijabMat, CLINIC_ASSET_BASE, roroInteractiveTargets, m, B)");
    expect(speech).toContain("function poseRoroHandToDesk(B,side,target)");
    expect(speech).toContain("poseRoroHandToDesk(B, 'L', V3(deskCenter.x + 0.17, deskTop, deskBack + 0.035))");
    expect(speech).toContain("poseRoroHandToDesk(B, 'R', V3(deskCenter.x - 0.17, deskTop, deskBack + 0.035))");
    expect(speech).not.toContain("new T.TorusGeometry(0.082, 0.011, 14, 32)");
    expect(speech).not.toContain("new T.CylinderGeometry(0.068, 0.018, 0.155");
    expect(html).toContain("lapel.position.set(spineP.x+side*.048,spineP.y+.065,spineP.z+.095)");
  });



  it("faces Dr. Roro using the skinned anatomical nose bone and keeps both hands on the office desk", () => {
    expect(html).toContain("h.B.MNose?.getWorldPosition(V3())");
    expect(html).toContain("const forward=feature.sub(head)");
    expect(html).toContain("faceRigTowardWorldPoint(doctor,V3(9.2,1.2,3.05))");
    expect(html).toContain("const officeDeskTop=rounded(officeGroup,2.45,1.1,.12");
    expect(html).toContain("poseRoroHandToDesk(doctor.B,'L',V3(deskCenter.x+.16,deskTop,deskBack+.035))");
    expect(html).toContain("poseRoroHandToDesk(doctor.B,'R',V3(deskCenter.x-.16,deskTop,deskBack+.035))");
    expect(html).toContain("doctor.base={};doctor.motionQ={}");
    expect(html).toContain("base:cloneRigPose(doctor.base)");
    expect(html).toContain("doctor.base=cloneRigPose(doctor.officeHome.base)");
  });

  it("provides an interactive full-body 360-degree preview using the same Dr. Roro rig and head assets", () => {
    const preview = readFileSync(resolve(process.cwd(), "public/clinic/character-preview.html"), "utf8");
    expect(preview).toContain("new URL('roro.glb', ASSET_BASE)");
    expect(preview).toContain('"three":"./assets/vendor/three.module.js"');
    expect(preview).toContain("roro_body_custom.svg");
    expect(preview).toContain("headModule.fillRoroHead(");
    expect(preview).toContain("pointermove");
    expect(preview).toContain("wheel");
    expect(preview).toContain("اسحب لتدوير الشخصية");
    const moduleScript = preview.match(/<script type="module">([\s\S]*?)<\/script>/);
    expect(moduleScript).not.toBeNull();
    const transpiled = ts.transpileModule(moduleScript?.[1] ?? "", {
      compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
      reportDiagnostics: true,
    });
    const syntaxErrors = (transpiled.diagnostics ?? []).filter(
      diagnostic => diagnostic.category === ts.DiagnosticCategory.Error,
    );
    expect(syntaxErrors).toEqual([]);
  });

});
