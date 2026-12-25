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
  const views = [
    { name: '01-front', position: [x, y + 0.08, z + 3.15] },
    { name: '02-three-quarter-left', position: [x - 2.05, y + 0.08, z + 2.55] },
    { name: '03-three-quarter-right', position: [x + 2.05, y + 0.08, z + 2.55] },
    { name: '04-side', position: [x + 3.25, y + 0.08, z + 0.08] }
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

  // Validate the standalone full-body viewer as well as the seated clinic camera.
  const previewPage = await browser.newPage({
    viewport: { width: 1200, height: 1000 },
    deviceScaleFactor: 1
  });
  const previewErrors = [];
  previewPage.on('pageerror', error => {
    previewErrors.push(String(error?.message || error));
    console.log('[qa] full-body preview pageerror:', String(error?.message || error));
  });
  previewPage.on('console', message => {
    if (message.type() === 'error') console.log('[qa] full-body preview console error:', message.text());
  });
  previewPage.on('response', response => {
    if (response.status() >= 400) console.log('[qa] full-body preview HTTP', response.status(), response.url());
  });
  console.log('[qa] opening full-body 360 preview');
  await previewPage.goto('http://127.0.0.1:5173/clinic/character-preview.html?qa=full-body', {
    waitUntil: 'domcontentloaded',
    timeout: 30000
  });
  await previewPage.waitForFunction(
    () => Boolean(window.__roroPreview?.model && window.__roroPreview?.result),
    undefined,
    { timeout: 30000 }
  );
  const fullBody = await previewPage.evaluate(() => ({
    headScale: window.__roroPreview.result.headScale,
    faceVertices: window.__roroPreview.result.vertices,
    hijabVertices: window.__roroPreview.result.hijabVertices,
    hijabTriangles: window.__roroPreview.result.hijabTriangles,
    status: document.getElementById('status')?.textContent || ''
  }));
  if (!fullBody.faceVertices || !fullBody.hijabVertices || !fullBody.hijabTriangles) {
    throw new Error('The full-body viewer did not create the face and skinned hijab geometry');
  }
  await previewPage.waitForTimeout(500);
  await previewPage.screenshot({ path: `${outputDir}/05-full-body.png` });
  console.log('[qa] full-body preview captured:', JSON.stringify(fullBody));
  if (previewErrors.length) throw new Error('Full-body preview errors: ' + previewErrors.join(' | '));
  await previewPage.close();

  const screenshots = [...views.map(v => v.name + '.png'), '05-full-body.png'];
  console.log(JSON.stringify({ status, focus, fullBody, screenshots, pageErrors }, null, 2));
  if (pageErrors.length) throw new Error('Browser page errors: ' + pageErrors.join(' | '));
} finally {
  await browser.close();
}
