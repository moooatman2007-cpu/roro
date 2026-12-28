import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const speechHtml=readFileSync(resolve(process.cwd(),"public/clinic/speech/index.html"),"utf8");
const clinicShell=readFileSync(resolve(process.cwd(),"public/clinic/index.html"),"utf8");
const clinicRuntime=readFileSync(resolve(process.cwd(),"public/clinic/runtime/clinic-main.js"),"utf8");
const clinicStyles=readFileSync(resolve(process.cwd(),"public/clinic/runtime/clinic.css"),"utf8");
const psychHtml=`${clinicShell}\n<style>${clinicStyles}</style>\n<script type="module">\n${clinicRuntime}\n</script>`;
const edgeFn=readFileSync(resolve(process.cwd(),"supabase/functions/clinic-dialogue/index.ts"),"utf8");

describe("Roro unified 3D clinic world",()=>{
  it("keeps the speech URL as a compatibility route into the shared clinic building",()=>{
    expect(speechHtml).toContain("../index.html?room=speech");
    expect(speechHtml).toContain("window.location.replace");
    expect(speechHtml).toContain('href="../index.html?room=speech"');
  });
  it("loads one shared character and Three.js runtime for every clinic wing",()=>{
    expect(clinicShell).toContain('src="./runtime/clinic-main.js"');
    expect(clinicShell).toContain('href="./runtime/clinic.css"');
    expect(psychHtml).toContain("new GLTFLoader()");
    expect(psychHtml).toContain("new URL(n+'.glb',CLINIC_ASSET_BASE).href");
    expect(psychHtml).toContain("person('roro'");
  });
  it("provides five speech-language cases, voice support, articulation zoom and SOAP notes",()=>{
    for(const id of ["expressive","articulation","fluency","receptive","voice"])expect(psychHtml).toContain(`id:'${id}'`);
    expect(psychHtml).toContain("speechRenderSOAP");
    expect(psychHtml).toContain("speechSendLiveTurn");
    expect(psychHtml).toContain("speechUseTool");
    expect(psychHtml).toContain("SpeechRecognition");
    expect(psychHtml).toContain("speechSynthesis");
    expect(psychHtml).toContain("clinic_type:'speech'");
    expect(edgeFn).toContain('response_source: "groq"');
    expect(psychHtml).toContain("data?.response_source!=='groq'");
    expect(psychHtml).toContain("وضع احتياطي محلي — الرد التالي ليس من Groq");
    expect(psychHtml).toContain("memory:{rapport:Math.round(speechTrust*100)}");
    expect(psychHtml).toContain("history:speechTurns.slice(-6)");
    expect(psychHtml).toContain("turn.next_question");
    expect(psychHtml).toContain("turn.role==='caregiver'?'ولي الأمر':item.n");
    expect(psychHtml).toContain("speechArticulationZoom");
    expect(psychHtml).toContain("🔎 تكبير الفم ومخرج الصوت");
    expect(psychHtml).toContain("speechSetHud(false)");
    expect(psychHtml).toContain("speechSetHud(true)");
  });
  it("integrates the speech wing into the continuous walkable building",()=>{
    expect(psychHtml).toContain("const speechGroup=new T.Group()");
    expect(psychHtml).toContain("speechEntryArch");
    expect(psychHtml).toContain("doctor.root.position.set(18.4+.92,0,-1.25)");
    expect(psychHtml).toContain("function speechRenderSOAP()");
    expect(psychHtml).toContain("function speechSendLiveTurn");
    expect(psychHtml).toContain("function speechUseTool");
    expect(psychHtml).toContain("speechModeActive&&speechCaseSelected");
    expect(psychHtml).toContain("enterBuildingRoom('speech')");
    expect(edgeFn).toContain('clinic_type === "speech"');
  });
  it("uses cinematic room lighting and environmental motion in the shared scene",()=>{
    const cinematic=readFileSync(resolve(process.cwd(),"public/clinic/runtime/clinic-cinematic.js"),"utf8");
    expect(psychHtml).toContain("cinematicClinic=createCinematicClinic");
    expect(psychHtml).toContain("cinematicClinic?.update(t,d)");
    expect(psychHtml).toContain("cinematicClinic?.setRoom(room)");
    expect(cinematic).toContain("RoroCinematicWorld");
    expect(cinematic).toContain("new T.PointLight");
    expect(cinematic).toContain("new T.Points");
    expect(cinematic).toContain("screens.push");
    expect(cinematic).toContain("screens.forEach");
  });
  it("reports 3D loading errors and supports reduced-motion and mobile graphics",()=>{
    expect(psychHtml).toContain("function markClinicModelFailed(name,error)");
    expect(psychHtml).toContain("Clinic character model failed:");
    expect(psychHtml).toContain("window.__clinicShow3DError");
    expect(psychHtml).toContain("scene-status-error");
    expect(psychHtml).toContain("const mobileGraphics=matchMedia('(max-width: 600px)').matches");
    expect(psychHtml).toContain("const calm=matchMedia('(prefers-reduced-motion:reduce)').matches");
  });
  it("keeps 360-degree doctor inspection inside the currently selected clinic wing",()=>{
    expect(clinicRuntime).toContain("if(!['psych','office','speech'].includes(buildingRoom))enterBuildingRoom('office');");
    expect(clinicRuntime).toContain("['psych','office','speech'].includes(buildingRoom)&&camPreset==='roro360'");
  });
  it("uses one smooth walk and camera system on desktop and touch devices",()=>{
    expect(psychHtml).toContain("const destinations={");
    expect(psychHtml).toContain("const speed=2.05*d");
    expect(psychHtml).toContain("roro360");
    expect(psychHtml).toContain("walkCycleDistance*5.6");
  });
  it("keeps dialogue server-side with Groq and clinic-specific speech context",()=>{
    expect(psychHtml).toContain("requestLiveClinicResponse");
    expect(psychHtml).toContain("https://uevccntxjchswppgasmb.supabase.co/functions/v1/clinic-dialogue");
    expect(edgeFn).toContain('Deno.env.get("GROQ_API_KEY")');
    expect(edgeFn).toContain('clinic_type === "speech"');
    expect(edgeFn).toContain("speechInstructions");
    expect(edgeFn).toContain("النطاق السريري صارم");
    expect(edgeFn).toContain("character_reply جملة واحدة أو جملتان قصيرتان");
    expect(edgeFn).toContain("لا تضف عرضًا أو مدة أو سببًا أو نتيجة فحص أو دواء");
    expect(edgeFn).toContain("evidence_quotes");
    expect(edgeFn).toContain('let groundingStatus = replyKind === "fact"');
    expect(edgeFn).toContain(': "not_applicable"');
    expect(psychHtml).toContain("grounding_status:data?.grounding_status||'not_checked'");
    expect(psychHtml).toContain("data?.response_source!=='groq'");
  });
});
