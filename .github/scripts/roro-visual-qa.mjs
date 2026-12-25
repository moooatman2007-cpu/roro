import { chromium } from '../../.qa/node_modules/playwright/index.mjs';
import { mkdir, writeFile } from 'node:fs/promises';

const outputDir = 'artifacts/roro-views';
await mkdir(outputDir, { recursive: true });
const browser = await chromium.launch({
  headless: true,
  args: [
    '--no-sandbox',
    '--disable-dev-shm-usage',
    '--use-gl=angle',
    '--use-angle=swiftshader',
    '--enable-webgl',
    '--enable-unsafe-swiftshader',
    '--ignore-gpu-blocklist',
    '--disable-gpu-sandbox'
  ]
});
const page = await browser.newPage({
  viewport: { width: 1600, height: 1000 },
  deviceScaleFactor: 1
});
const pageErrors = [];
page.on('pageerror', error => { pageErrors.push(String(error?.message || error)); console.log('[qa] pageerror:', String(error?.message || error)); });
page.on('console', message => { if (message.type() === 'error') console.log('[qa] browser console error:', message.text()); });
page.on('response', response => { if (response.status() >= 400) console.log('[qa] HTTP', response.status(), response.url()); });

await page.route('**/clinic/index.html*', async route => {
  const response = await route.fetch();
  let html = await response.text();

  const assignment = "H[n]={name:n,root,model:m,B,base,standingBase,standingModelPosition,standingRootY,standingRootPosition:V3(root.position.x,standingRootY,root.position.z),motionQ,k,chair,seatOffset,rootBaseY:root.position.y,doctorReferenceLookApplied,poseMode:'seated',walking:null,transition:null};";
  if (!html.includes(assignment)) throw new Error('Could not locate the Roro model registration for visual QA');
  html = html.replace(assignment, assignment + `
   if(n==='roro'){
    window.__roroQaGetFocus=()=>{
     const d=H.roro;
     d.root.updateWorldMatrix(true,true);
     d.model.updateWorldMatrix(true,true);
     const anchor=d.B.Head.getObjectByName('RoroSculptedHead');
     anchor.updateWorldMatrix(true,true);
     const p=anchor.getWorldPosition(V3());
     return [p.x,p.y-0.16,p.z];
    };
    window.__roroQaOrbitSnapshot=()=>({yaw:roroOrbitYaw,pitch:roroOrbitPitch,preset:camPreset,room:buildingRoom});
    window.__roroQaSetSpeaker=actor=>{
     if(dialogueTimer!==null){clearTimeout(dialogueTimer);dialogueTimer=null;}
     dialogueToken++;dialogueQueue=[];dialogueRunning=false;
     activeSpeaker=actor;
     liveHumans(clock.elapsedTime,.05);
    };
    window.__roroQaGetRigSnapshot=()=>{
     const d=H.roro,patch=S.getObjectByName('RoroReferenceFacePatch');
     const weights=patch?.geometry?.getAttribute('skinWeight');
     let jawWeightedVertices=0;
     if(weights)for(let i=0;i<weights.count;i++)if(weights.getY(i)>.01)jawWeightedVertices++;
     const point=b=>{const p=b.getWorldPosition(V3());return [p.x,p.y,p.z];};
     return {
      poseMode:d.poseMode,
      activeSpeaker,
      jawBoneAvailable:!!d.B.MJaw,
      faceSkinned:!!patch?.isSkinnedMesh,
      jawWeightedVertices,
      headQuaternion:d.B.Head.quaternion.toArray(),
      jawQuaternion:d.B.MJaw.quaternion.toArray(),
      spineQuaternion:d.B.Spine1.quaternion.toArray(),
      rightHand:point(d.B.RHand),
      leftHand:point(d.B.LHand)
     };
    };
   }
  `);

  const cameraPosition = "C.position.set(curCamX+(calm?0:Math.sin(t*.12)*.022),curCamY,curCamZ);";
  const cameraLook = "C.lookAt(curLookX,curLookY,curLookZ);";
  if (!html.includes(cameraPosition) || !html.includes(cameraLook)) {
    throw new Error('Could not locate the render-loop camera statements for test-only view capture');
  }
  html = html.replace(cameraPosition, `if(window.__roroQaView){
   C.position.fromArray(window.__roroQaView.position);
  }else{
   C.position.set(curCamX+(calm?0:Math.sin(t*.12)*.022),curCamY,curCamZ);
  }`);
  html = html.replace(cameraLook, `if(window.__roroQaView){
   C.lookAt(window.__roroQaView.target[0],window.__roroQaView.target[1],window.__roroQaView.target[2]);
  }else{
   C.lookAt(curLookX,curLookY,curLookZ);
  }`);
  await route.fulfill({ response, body: html });
});

await page.route('**/clinic/speech/index.html*', async route => {
  if(route.request().resourceType() !== 'document') return route.continue();
  const response = await route.fetch();
  let html = await response.text();
  const cameraState = "let camPreset = 'auto';";
  if (!html.includes(cameraState)) throw new Error('Could not locate the speech clinic camera state for visual QA');
  html = html.replace(cameraState, cameraState + `
window.__roroSpeechQaOrbitSnapshot=()=>({yaw:roroOrbitYaw,pitch:roroOrbitPitch,preset:camPreset});
window.__roroSpeechQaGetFocus=()=>{
 const h=H.roro;
 if(!h?.B?.Head) return null;
 h.root.updateWorldMatrix(true,true);
 h.model.updateWorldMatrix(true,true);
 const anchor=h.B.Head.getObjectByName('RoroSculptedHead');
 if(!anchor) return null;
 anchor.updateWorldMatrix(true,true);
 const p=anchor.getWorldPosition(V3());
 return [p.x,p.y-0.16,p.z];
};
`);
  const cameraPosition = "C.position.set(camX + (calm ? 0 : Math.sin(t*0.12)*0.02), camY, camZ);";
  const cameraLook = "C.lookAt(lookX, lookY, lookZ);";
  if (!html.includes(cameraPosition) || !html.includes(cameraLook)) {
    throw new Error('Could not locate the speech clinic render-loop camera statements');
  }
  html = html.replace(cameraPosition, `if(window.__roroSpeechQaView){
   C.position.fromArray(window.__roroSpeechQaView.position);
  }else{
   C.position.set(camX + (calm ? 0 : Math.sin(t*0.12)*0.02), camY, camZ);
  }`);
  html = html.replace(cameraLook, `if(window.__roroSpeechQaView){
   C.lookAt(window.__roroSpeechQaView.target[0],window.__roroSpeechQaView.target[1],window.__roroSpeechQaView.target[2]);
  }else{
   C.lookAt(lookX, lookY, lookZ);
  }`);
  await route.fulfill({ response, body: html });
});

async function assertOrbitDrag(page, snapshotName, label) {
  await page.evaluate(() => {
    window.__roroQaView = null;
    window.__roroSpeechQaView = null;
  });
  const button = page.locator('.cam-btn[data-cam="roro360"]');
  if (!(await button.count())) throw new Error(label + ': 360° inspection button is missing');
  await button.evaluate(el => el.click());
  await page.waitForFunction(name => typeof window[name] === 'function' && window[name]().preset === 'roro360',
    snapshotName, { timeout: 10000 });
  const before = await page.evaluate(name => window[name](), snapshotName);
  const canvas = page.locator('#v canvas');
  const box = await canvas.boundingBox();
  if (!box) throw new Error(label + ': 3D canvas has no visible bounds');
  const startX = box.x + box.width * 0.52;
  const startY = box.y + box.height * 0.28;
  await page.mouse.move(startX, startY);
  await page.mouse.down();
  await page.mouse.move(startX + 135, startY + 36, { steps: 5 });
  await page.mouse.up();
  await page.waitForTimeout(120);
  const after = await page.evaluate(name => window[name](), snapshotName);
  if (Math.abs(after.yaw - before.yaw) < 0.2) {
    throw new Error(label + ': dragging did not rotate the 360° camera');
  }
  console.log('[qa] ' + label + ' 360° drag passed:', JSON.stringify({before, after}));
}

try {
  console.log('[qa] opening local clinic');
  await page.goto('http://127.0.0.1:5173/clinic/index.html?qa=roro-views', {
    waitUntil: 'domcontentloaded',
    timeout: 30000
  });
  console.log('[qa] clinic DOM ready; room buttons:', await page.locator('.room-btn[data-room="office"]').count());
  await page.locator('.room-btn[data-room="office"]').evaluate(el => el.click());
  console.log('[qa] office selected; doctor camera buttons:', await page.locator('.cam-btn[data-cam="roro"]').count());
  await page.locator('.cam-btn[data-cam="roro"]').evaluate(el => el.click());
  console.log('[qa] doctor camera selected; waiting for doctor appearance');
  await page.waitForFunction(
    () => window.__clinicDoctorLookApplied === true || Boolean(window.__clinicDoctorLookError),
    undefined,
    { timeout: 30000 }
  );
  console.log('[qa] appearance state settled');
  const status = await page.evaluate(() => ({
    applied: window.__clinicDoctorLookApplied === true,
    error: window.__clinicDoctorLookError || null,
    pending: window.__clinicDoctorLookPending === true,
    room: window.__clinicRoom
  }));
  if (!status.applied) throw new Error('Dr. Roro head/hijab did not finish loading: ' + (status.error || 'unknown error'));

  await page.waitForFunction(() => typeof window.__roroQaGetFocus === 'function', undefined, { timeout: 30000 });
  await page.waitForTimeout(800);
  console.log('[qa] head loaded; capturing views');
  const focus = await page.evaluate(() => window.__roroQaGetFocus());
  if (!Array.isArray(focus) || focus.length !== 3 || focus.some(v => !Number.isFinite(v))) {
    throw new Error('Could not determine the Dr. Roro head position');
  }

  const [x, y, z] = focus;
  await page.locator('.cam-btn[data-cam="roro360"]').evaluate(el=>el.click());
  await page.waitForFunction(()=>window.__roroQaOrbitSnapshot?.().preset==='roro360',undefined,{timeout:10000});
  await page.waitForTimeout(180);
  const views = [
    { name: '01-front', position: [x, y + 0.08, z + 3.15] },
    { name: '02-three-quarter-left', position: [x - 2.05, y + 0.08, z + 2.55] },
    { name: '03-three-quarter-right', position: [x + 2.05, y + 0.08, z + 2.55] },
    { name: '04-side', position: [x + 3.25, y + 0.08, z + 0.08] },
    { name: '05-back', position: [x, y + 0.08, z - 3.15] }
  ];
  const canvas = page.locator('#v canvas');
  await canvas.waitFor({ state: 'visible', timeout: 30000 });
  const cdp = await page.context().newCDPSession(page);
  for (const view of views) {
    await page.evaluate(({ position, target }) => {
      window.__roroQaView = { position, target };
    }, { position: view.position, target: [x, y, z] });
    await page.waitForTimeout(700);
    console.log('[qa] capturing ' + view.name);
    const box = await canvas.boundingBox();
    if (!box) throw new Error('The 3D canvas has no visible bounds for ' + view.name);
    const captured = await cdp.send('Page.captureScreenshot', {
      format: 'png',
      fromSurface: true,
      captureBeyondViewport: false,
      clip: { x: box.x, y: box.y, width: box.width, height: box.height, scale: 1 }
    });
    await writeFile(`${outputDir}/${view.name}.png`, Buffer.from(captured.data, 'base64'));
  }
  await page.evaluate(status => {
    window.__roroQaReport = status;
  }, status);
  const restingPose = await page.evaluate(() => window.__roroQaGetRigSnapshot());
  if (restingPose.poseMode !== 'seated') throw new Error('Dr. Roro did not load in the seated office pose');
  if (!restingPose.faceSkinned || restingPose.jawWeightedVertices < 10) {
    throw new Error('Dr. Roro facial mesh is not skinned to the jaw');
  }
  await page.evaluate(() => window.__roroQaSetSpeaker('roro'));
  await page.waitForTimeout(850);
  const speakingSamples = [];
  for(let sample=0;sample<8;sample++){
    speakingSamples.push(await page.evaluate(() => window.__roroQaGetRigSnapshot()));
    await page.waitForTimeout(60);
  }
  await page.evaluate(() => window.__roroQaSetSpeaker('none'));
  const distance = (a,b) => Math.sqrt(a.reduce((sum,value,index)=>sum+(value-b[index])**2,0));
  const jawMotion = Math.max(...speakingSamples.map(pose=>distance(restingPose.jawQuaternion,pose.jawQuaternion)));
  const handMotion = Math.max(...speakingSamples.map(pose=>distance(restingPose.rightHand,pose.rightHand)));
  if (jawMotion < 0.008) throw new Error('Dr. Roro jaw did not move while speaking; diagnostics: '+JSON.stringify({
    activeSpeaker:speakingSamples[0]?.activeSpeaker,
    jawBoneAvailable:speakingSamples[0]?.jawBoneAvailable,
    jawMotion,
    jawWeightedVertices:restingPose.jawWeightedVertices
  }));
  if (handMotion < 0.004) throw new Error('Dr. Roro right hand/arm did not move while speaking');
  console.log('[qa] seated rig, jaw skinning and doctor speech motion passed:', JSON.stringify({
    pose: restingPose.poseMode,
    jawWeightedVertices: restingPose.jawWeightedVertices,
    jawMotion,
    handMotion
  }));
  await assertOrbitDrag(page, '__roroQaOrbitSnapshot', 'psychology clinic');

  console.log('[qa] opening speech clinic');
  await page.goto('http://127.0.0.1:5173/clinic/speech/index.html?qa=roro-views', {
    waitUntil: 'domcontentloaded',
    timeout: 30000
  });
  await page.waitForFunction(
    () => window.__clinicDoctorLookApplied === true || Boolean(window.__clinicDoctorLookError),
    undefined,
    { timeout: 30000 }
  );
  const speechStatus = await page.evaluate(() => ({
    applied: window.__clinicDoctorLookApplied === true,
    error: window.__clinicDoctorLookError || null
  }));
  if (!speechStatus.applied) throw new Error('Speech clinic head/hijab failed: ' + (speechStatus.error || 'unknown error'));
  await page.waitForFunction(() => typeof window.__roroSpeechQaGetFocus === 'function', undefined, { timeout: 30000 });
  const speechFocus = await page.evaluate(() => window.__roroSpeechQaGetFocus());
  if (!Array.isArray(speechFocus) || speechFocus.length !== 3 || speechFocus.some(v => !Number.isFinite(v))) {
    throw new Error('Speech clinic: could not determine Dr. Roro head position');
  }
  const [sx, sy, sz] = speechFocus;
  await page.locator('.cam-btn[data-cam="roro360"]').evaluate(el=>el.click());
  await page.waitForFunction(()=>window.__roroSpeechQaOrbitSnapshot?.().preset==='roro360',undefined,{timeout:10000});
  await page.waitForTimeout(180);
  const speechViews = [
    { name: 'speech-01-front', position: [sx, sy + 0.08, sz + 3.15] },
    { name: 'speech-02-three-quarter-left', position: [sx - 2.05, sy + 0.08, sz + 2.55] },
    { name: 'speech-03-three-quarter-right', position: [sx + 2.05, sy + 0.08, sz + 2.55] },
    { name: 'speech-04-side', position: [sx + 3.25, sy + 0.08, sz + 0.08] },
    { name: 'speech-05-back', position: [sx, sy + 0.08, sz - 3.15] }
  ];
  const speechCanvas = page.locator('#v canvas');
  await speechCanvas.waitFor({ state: 'visible', timeout: 30000 });
  const speechCdp = await page.context().newCDPSession(page);
  for (const view of speechViews) {
    await page.evaluate(({position,target}) => { window.__roroSpeechQaView = {position,target}; },
      { position: view.position, target: [sx,sy,sz] });
    await page.waitForTimeout(700);
    const box = await speechCanvas.boundingBox();
    if (!box) throw new Error('Speech clinic: 3D canvas has no visible bounds for ' + view.name);
    const captured = await speechCdp.send('Page.captureScreenshot', {
      format: 'png',
      fromSurface: true,
      captureBeyondViewport: false,
      clip: { x: box.x, y: box.y, width: box.width, height: box.height, scale: 1 }
    });
    await writeFile(`${outputDir}/${view.name}.png`, Buffer.from(captured.data, 'base64'));
    console.log('[qa] captured ' + view.name);
  }
  await assertOrbitDrag(page, '__roroSpeechQaOrbitSnapshot', 'speech clinic');

  console.log(JSON.stringify({
    status, focus, speechFocus,
    psychologyScreenshots: views.map(v => v.name + '.png'),
    speechScreenshots: speechViews.map(v => v.name + '.png'),
    pageErrors
  }, null, 2));
  if (pageErrors.length) throw new Error('Browser page errors: ' + pageErrors.join(' | '));
} finally {
  await browser.close();
}
