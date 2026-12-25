import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const speechHtml = readFileSync(resolve(process.cwd(), "public/clinic/speech/index.html"), "utf8");
const psychHtml = readFileSync(resolve(process.cwd(), "public/clinic/index.html"), "utf8");
const edgeFn = readFileSync(resolve(process.cwd(), "supabase/functions/clinic-dialogue/index.ts"), "utf8");

describe("Roro 3D Speech Therapy Clinic", () => {
  it("shares local Three.js and Rocketbox assets without duplicating .glb files", () => {
    expect(speechHtml).toContain("../assets/vendor/three.module.js");
    expect(speechHtml).toContain("../assets/vendor/loaders/GLTFLoader.js");
    expect(speechHtml).toContain("new URL('../assets/', document.baseURI).href");
    expect(speechHtml).toContain("loadPerson('selim'");
    expect(speechHtml).toContain("loadPerson('roro'");
  });

  it("contains syntactically valid module JavaScript", () => {
    const match = speechHtml.match(/<script type="module">([\s\S]*?)<\/script>/);
    expect(match).not.toBeNull();
    const script = (match?.[1] ?? "").replace(/^import\s+.*?;\s*/gm, "");
    expect(() => new Function(script)).not.toThrow();
  });

  it("provides five realistic speech-language cases, SOAP note, voice, and articulation zoom", () => {
    for (const id of ["expressive", "articulation", "fluency", "receptive", "voice"]) {
      expect(speechHtml).toContain(`id:'${id}'`);
    }
    expect(speechHtml).toContain("renderSOAPNote");
    expect(speechHtml).toContain("zoomArticulation");
    expect(speechHtml).toContain("SpeechRecognition");
    expect(speechHtml).toContain("speechSynthesis");
    expect(speechHtml).toContain("clinic_type:'speech'");
    expect(speechHtml).not.toContain("نقاط اللعب");
    expect(speechHtml).not.toContain("XP");
    expect(speechHtml).not.toContain("add(S, new T.Mesh(");
    expect(psychHtml).not.toContain("add(S,new T.Mesh(");
  });

  it("integrates all five speech cases into the same walkable clinic building", () => {
    expect(psychHtml).not.toContain("./speech/");
    expect(psychHtml).toContain("const SPEECH_CASES = [");
    for (const id of ["expressive", "articulation", "fluency", "receptive", "voice"]) {
      expect(psychHtml).toContain(`id:'${id}'`);
    }
    expect(psychHtml).toContain("const speechGroup=new T.Group()");
    expect(psychHtml).toContain("speechEntryArch");
    expect(psychHtml).toContain("add(officeGroup,box,'#b8bcc4',4.38,2.55,-1.9,.16,5.1,3.2,wallMat)");
    expect(psychHtml).toContain("doctor.root.position.set(18.4+.92,0,-1.25)");
    expect(psychHtml).toContain("function speechRenderSOAP()");
    expect(psychHtml).toContain("function speechSendLiveTurn");
    expect(psychHtml).toContain("function speechUseTool(index)");
    expect(psychHtml).toContain("speechModeActive&&speechCaseSelected");
    expect(psychHtml).toContain("enterBuildingRoom('speech')");
    expect(speechHtml).toContain('href="../"');
    expect(edgeFn).toContain('clinic_type === "speech"');
  });

  it("includes the 3D clinic building wings, reception doors, birthday office, and head bubbles", () => {
    expect(psychHtml).toContain("lobbyGroup");
    expect(psychHtml).toContain("officeGroup");
    expect(psychHtml).toContain("portalDoors");
    expect(psychHtml).toContain("enterBuildingRoom");
    expect(psychHtml).toContain("updateFloatingHeadBubble");
    expect(speechHtml).toContain("updateFloatingHeadBubble");
  });
  it("validates speech character rigs and reports loading failures instead of leaving a silent loading state", () => {
    expect(speechHtml).toContain("const requiredBones = ['Head','Pelvis','Spine1'");
    expect(speechHtml).toContain("function markModelFailed(name, error)");
    expect(speechHtml).toContain("Speech clinic character model failed:");
    expect(speechHtml).toContain("loader.load(url, g =>");
    expect(speechHtml).toContain("error => markModelFailed(n,error)");
    expect(speechHtml).toContain("يمكن متابعة الحوار النصي");
  });

  it("keeps speech navigation controls clear of the header on narrow and landscape screens", () => {
    expect(speechHtml).toContain("top:calc(env(safe-area-inset-top) + 100px)");
    expect(speechHtml).toContain("@media(max-height:500px) and (orientation:landscape)");
    expect(speechHtml).toContain("width:100%;min-width:0;flex-wrap:nowrap;justify-content:flex-start");
  });

});
