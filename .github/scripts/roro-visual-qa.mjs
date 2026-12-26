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

await page.route('**/clinic/runtime/clinic-main.js*', async route => {
  const response=await route.fetch();
  let source=await response.text();
  const assignment="H[n]={name:n,root,model:m,B,base,standingBase,standingModelPosition,standingRootY,standingRootPosition:V3(root.position.x,standingRootY,root.position.z),motionQ,k,chair,seatOffset,rootBaseY:root.position.y,doctorReferenceLookApplied,poseMode:'seated',walking:null,transition:null};";
  if(!source.includes(assignment))throw new Error('Could not locate the Roro model registration for visual QA');
  source=source.replace(assignment,assignment+`
    if(n==='roro'){
      window.__roroQaGetFocus=()=>{
        const d=H.roro;d.root.updateWorldMatrix(true,true);d.model.updateWorldMatrix(true,true);
        const anchor=d.B.Head.getObjectByName('RoroSculptedHead');anchor.updateWorldMatrix(true,true);
        const p=d.B.Pelvis.getWorldPosition(V3());p.y+=.68;return [p.x,p.y,p.z];
      };
      window.__roroQaOrbitSnapshot=()=>({yaw:roroOrbitYaw,pitch:roroOrbitPitch,preset:camPreset,room:buildingRoom});
      window.__roroQaSetSpeaker=actor=>{
        if(dialogueTimer!==null){clearTimeout(dialogueTimer);dialogueTimer=null;}
        dialogueToken++;dialogueQueue=[];dialogueRunning=false;activeSpeaker=actor;liveHumans(clock.elapsedTime,.05);
      };
      window.__roroQaGetRigSnapshot=()=>{
        const d=H.roro,patch=S.getObjectByName('RoroReferenceFacePatch');
        const point=b=>{const p=b.getWorldPosition(V3());return [p.x,p.y,p.z];};
        const hip=d.B.LThigh.getWorldPosition(V3()),knee=d.B.LCalf.getWorldPosition(V3());
        const thighLength=Math.max(.0001,hip.distanceTo(knee));
        const chairParts=[d.chair?.seat,d.chair?.back,...(d.chair?.parts||[])].filter(Boolean);
        const chairVisible=chairParts.length>0&&chairParts.every(part=>part.visible&&part.parent?.visible!==false);
        return {poseMode:d.poseMode,activeSpeaker,jawBoneAvailable:!!d.B.MJaw,faceSkinned:!!patch?.isSkinnedMesh,mouthAmount:patch?.userData?.speechAmount||0,mouthMorphWeight:patch?.morphTargetInfluences?.[0]||0,headQuaternion:d.B.Head.quaternion.toArray(),spineQuaternion:d.B.Spine1.quaternion.toArray(),rightHand:point(d.B.RHand),leftHand:point(d.B.LHand),chairVisible,leftThighVerticalRatio:Math.abs(knee.y-hip.y)/thighLength};
      };
    }
  `);
  const cameraPosition="C.position.set(curCamX+(calm?0:Math.sin(t*.12)*.022),curCamY+(buildingRoom==='walk'&&!calm?Math.sin(walkCycleDistance*5.6)*.014:0),curCamZ);";
  const cameraLook="C.lookAt(curLookX,curLookY,curLookZ);";
  if(!source.includes(cameraPosition)||!source.includes(cameraLook))throw new Error('Could not locate the render-loop camera statements');
  source=source.replace(cameraPosition,`if(window.__roroQaView){C.position.fromArray(window.__roroQaView.position);}else{C.position.set(curCamX+(calm?0:Math.sin(t*.12)*.022),curCamY+(buildingRoom==='walk'&&!calm?Math.sin(walkCycleDistance*5.6)*.014:0),curCamZ);}`);
  source=source.replace(cameraLook,`if(window.__roroQaView){C.lookAt(window.__roroQaView.target[0],window.__roroQaView.target[1],window.__roroQaView.target[2]);}else{C.lookAt(curLookX,curLookY,curLookZ);}`);
  await route.fulfill({response,body:source});
});

async function assertOrbitDrag(page, snapshotName, label, expectedRoom) {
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
  if (before.room !== expectedRoom) {
    throw new Error(label + ': 360° inspection changed the active room; expected ' + expectedRoom + ', received ' + before.room);
  }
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
  if (after.room !== expectedRoom) {
    throw new Error(label + ': 360° drag moved the scene out of ' + expectedRoom + ' into ' + after.room);
  }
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
    { name: '01-front', position: [x, y + 0.08, z + 4.8] },
    { name: '02-three-quarter-left', position: [x - 3.1, y + 0.08, z + 3.8] },
    { name: '03-three-quarter-right', position: [x + 3.1, y + 0.08, z + 3.8] },
    { name: '04-side', position: [x + 4.8, y + 0.08, z + 0.08] },
    { name: '05-back', position: [x, y + 0.08, z - 4.8] }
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
  if (!restingPose.chairVisible) throw new Error('Dr. Roro office chair is hidden or missing in inspection mode');
  if (restingPose.leftThighVerticalRatio > 0.72) throw new Error('Dr. Roro legs are still in a standing pose; thigh vertical ratio: '+restingPose.leftThighVerticalRatio.toFixed(3));
  if (!restingPose.faceSkinned) {
    throw new Error('Dr. Roro photo-matched facial surface did not load as a skinned mesh');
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
  const mouthMotion = Math.max(...speakingSamples.map(pose=>Math.abs(pose.mouthAmount-restingPose.mouthAmount)));
  const headMotion = Math.max(...speakingSamples.map(pose=>distance(restingPose.headQuaternion,pose.headQuaternion)));
  const handMotion = Math.max(...speakingSamples.map(pose=>distance(restingPose.rightHand,pose.rightHand)));
  if (mouthMotion < 0.10) throw new Error('Dr. Roro procedural lip morph did not animate while speaking; diagnostics: '+JSON.stringify({
    activeSpeaker:speakingSamples[0]?.activeSpeaker,
    jawBoneAvailable:speakingSamples[0]?.jawBoneAvailable,
    mouthAmount:restingPose.mouthAmount,
    mouthSamples:speakingSamples.map(pose=>pose.mouthAmount)
  }));
  if (headMotion < 0.003) throw new Error('Dr. Roro head did not respond while speaking');
  if (handMotion < 0.004) throw new Error('Dr. Roro right hand/arm did not move while speaking');
  console.log('[qa] seated rig, procedural lip morph and doctor speech motion passed:', JSON.stringify({
    pose:restingPose.poseMode,
    jawBoneAvailable:restingPose.jawBoneAvailable,
    mouthMotion,
    headMotion,
    handMotion
  }));
  await assertOrbitDrag(page, '__roroQaOrbitSnapshot', 'psychology clinic', 'office');

  console.log('[qa] opening the shared speech wing through its legacy URL');
  await page.goto('http://127.0.0.1:5173/clinic/speech/index.html?qa=roro-views',{waitUntil:'domcontentloaded',timeout:30000});
  await page.waitForFunction(()=>window.__clinicRoom==='speech'&&window.__clinicCinematicReady===true,undefined,{timeout:30000});
  await page.waitForFunction(()=>window.__clinicDoctorLookApplied===true||Boolean(window.__clinicDoctorLookError),undefined,{timeout:30000});
  const speechStatus=await page.evaluate(()=>({applied:window.__clinicDoctorLookApplied===true,error:window.__clinicDoctorLookError||null,room:window.__clinicRoom,cinematic:window.__clinicCinematicReady===true}));
  if(!speechStatus.applied)throw new Error('Speech wing Dr. Roro appearance failed: '+(speechStatus.error||'unknown error'));
  if(speechStatus.room!=='speech'||!speechStatus.cinematic)throw new Error('Speech wing did not load inside the shared cinematic building');
  await page.waitForFunction(()=>typeof window.__roroQaGetFocus==='function',undefined,{timeout:30000});
  const speechFocus=await page.evaluate(()=>window.__roroQaGetFocus());
  if(!Array.isArray(speechFocus)||speechFocus.length!==3||speechFocus.some(v=>!Number.isFinite(v)))throw new Error('Speech wing: could not determine Dr. Roro position');
  const [sx,sy,sz]=speechFocus;
  await page.locator('.cam-btn[data-cam="roro360"]').evaluate(el=>el.click());
  await page.waitForFunction(()=>window.__roroQaOrbitSnapshot?.().preset==='roro360',undefined,{timeout:10000});
  await page.waitForTimeout(180);
  const speechViews=[
    {name:'speech-01-front',position:[sx,sy+.08,sz+4.8]},
    {name:'speech-02-three-quarter-left',position:[sx-3.1,sy+.08,sz+3.8]},
    {name:'speech-03-three-quarter-right',position:[sx+3.1,sy+.08,sz+3.8]},
    {name:'speech-04-side',position:[sx+4.8,sy+.08,sz+.08]},
    {name:'speech-05-back',position:[sx,sy+.08,sz-4.8]}
  ];
  const speechCanvas=page.locator('#v canvas');await speechCanvas.waitFor({state:'visible',timeout:30000});
  const speechCdp=await page.context().newCDPSession(page);
  for(const view of speechViews){
    await page.evaluate(({position,target})=>{window.__roroQaView={position,target};},{position:view.position,target:[sx,sy,sz]});
    await page.waitForTimeout(700);
    const box=await speechCanvas.boundingBox();if(!box)throw new Error('Speech wing: 3D canvas has no visible bounds for '+view.name);
    const captured=await speechCdp.send('Page.captureScreenshot',{format:'png',fromSurface:true,captureBeyondViewport:false,clip:{x:box.x,y:box.y,width:box.width,height:box.height,scale:1}});
    await writeFile(`${outputDir}/${view.name}.png`,Buffer.from(captured.data,'base64'));
    console.log('[qa] captured '+view.name);
  }
  await assertOrbitDrag(page,'__roroQaOrbitSnapshot','speech wing in shared building','speech');

  console.log(JSON.stringify({
    status, focus, speechFocus, sharedWorld:speechStatus,
    psychologyScreenshots: views.map(v => v.name + '.png'),
    speechScreenshots: speechViews.map(v => v.name + '.png'),
    pageErrors
  }, null, 2));
  if (pageErrors.length) throw new Error('Browser page errors: ' + pageErrors.join(' | '));
} finally {
  await browser.close();
}
