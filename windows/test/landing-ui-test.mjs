// Real Chromium QA. Run after npm run web:build. Optional executable/module
// override lets a CI image use an installed Chromium without vendoring it.
// Never uses a production URL, wallet, network or real user consent state.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { TERMS_VERSION } from '../renderer/ui/terms-text.js';

const WIN=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const { chromium }=await import(process.env.NEUROFLY_PLAYWRIGHT_MODULE ? pathToFileURL(process.env.NEUROFLY_PLAYWRIGHT_MODULE).href : 'playwright-core');
const appOnly=process.argv.includes('--app');
const out=path.resolve(process.env.NEUROFLY_SCREENSHOTS || path.join(WIN,'test-artifacts','landing'));
fs.mkdirSync(out,{recursive:true});
const port=appOnly?8794:8793;
const base='http://127.0.0.1:'+port;
const server=spawn(process.execPath,[path.join(WIN,'tools/serve-web.mjs'),String(port)],{stdio:['ignore','pipe','inherit']});
let browser;
function captureErrors(page){
  const issues=[], requests=[];
  page.on('pageerror',e=>issues.push('pageerror: '+e.message));
  page.on('console',m=>{if(m.type()==='error')issues.push('console: '+m.text());});
  page.on('requestfailed',r=>issues.push('failed: '+r.url()+' '+r.failure()?.errorText));
  page.on('response',r=>{if(r.status()>=400)issues.push('HTTP '+r.status()+': '+r.url());});
  page.on('request',r=>requests.push(r.url()));
  return {issues,requests};
}
async function loadPage(page,url='/'){
  await page.goto(base+url,{waitUntil:'domcontentloaded'});
  await page.waitForSelector('body.enhanced',{timeout:15000});
}
async function scrollPage(page){
  const height=await page.evaluate(()=>document.documentElement.scrollHeight);
  for(let y=0;y<height;y+=Math.max(180,Math.floor((await page.viewportSize()).height*.75))){
    await page.evaluate(y=>window.scrollTo({top:y,behavior:'instant'}),y);
    await page.waitForTimeout(100);
  }
  await page.evaluate(()=>window.scrollTo({top:document.documentElement.scrollHeight,behavior:'instant'}));
  await page.waitForFunction(()=>[...document.images].every(i=>i.complete&&i.naturalWidth>0),{},{timeout:20000});
  await page.evaluate(()=>window.scrollTo({top:0,behavior:'instant'}));
  await page.waitForTimeout(250);
}
try{
  await new Promise((resolve,reject)=>{
    const t=setTimeout(()=>reject(new Error('Preview server unavailable')),5000);
    server.stdout.once('data',()=>{clearTimeout(t);resolve();});
    server.once('error',reject);server.once('exit',c=>{clearTimeout(t);reject(new Error('Server exited '+c));});
  });
  const args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'];
  browser=await chromium.launch({executablePath:process.env.NEUROFLY_BROWSER_EXECUTABLE||undefined,headless:true,args});
  console.log('Chromium', browser.version());
  if(!appOnly){
    const sizes=[[360,800],[390,844],[430,932],[768,1024],[1280,720],[1440,900],[1920,1080],[2560,1440],[3840,2160]];
    const report=[];
    for(const [w,h] of sizes){
      const ctx=await browser.newContext({viewport:{width:w,height:h},deviceScaleFactor:1,reducedMotion:'reduce',isMobile:w<=900,hasTouch:w<=900});
      const p=await ctx.newPage();const {issues,requests}=captureErrors(p);
      await loadPage(p);await scrollPage(p);
      const measured=await p.evaluate(()=>{
        const r=e=>{const box=e.getBoundingClientRect();return {x:Math.round(box.x),y:Math.round(box.y),w:Math.round(box.width),h:Math.round(box.height)}};
        return {width:innerWidth,scrollWidth:document.documentElement.scrollWidth,height:document.documentElement.scrollHeight,
          hero:r(document.querySelector('.hero')),header:r(document.querySelector('.site-header')),
          textOverflow:[...document.querySelectorAll('h1,h2,h3,.metric strong,.metric>span,.contract,.hero-actions a,.card-copy,.timeline-item p')]
          .filter(e=>e.clientWidth>0&&e.scrollWidth>e.clientWidth+3).map(e=>e.textContent.trim().slice(0,100)),
          images:[...document.images].map(e=>({url:e.currentSrc,loaded:e.complete&&e.naturalWidth>0})),
          values:[...document.querySelectorAll('[data-count]')].map(e=>e.textContent),
        };
      });
      assert.equal(measured.width,w,'viewport '+w);assert.equal(measured.scrollWidth,w,'horizontal overflow '+w);
      assert.deepEqual(measured.textOverflow,[],'text overflow '+w);
      assert.ok(measured.images.every(x=>x.loaded),'all lazy images loaded '+w);
      assert.deepEqual(measured.values,['7,270','784,219','3','10']);
      assert.ok(!requests.some(r=>r.includes('/app/data/')||r.includes('/app/renderer/')||r.includes('three.module.js')),'landing loads no studio modules');
      assert.ok(await p.locator('.copy-ca').isDisabled());assert.ok(await p.locator('.buy-in').isDisabled());
      assert.equal(await p.locator('#ca-value').textContent(),'CA: NOT ANNOUNCED');
      if(w>=1280) assert.ok(Math.abs((measured.hero.h+measured.header.h)-h)<=3,'desktop hero viewport '+w+'×'+h+': '+(measured.hero.h+measured.header.h));
      if(w===390){
        const menu=p.locator('.menu-toggle');await menu.click();assert.equal(await menu.getAttribute('aria-expanded'),'true');
        await p.locator('#site-nav a[href="/#research"]').click();await p.waitForURL('**/#research');
        assert.equal(await menu.getAttribute('aria-expanded'),'false');await menu.click();await p.keyboard.press('Escape');
        assert.equal(await menu.getAttribute('aria-expanded'),'false');assert.ok(await menu.evaluate(e=>document.activeElement===e));
        await p.evaluate(()=>{history.replaceState(null,'','/');document.activeElement?.blur();window.scrollTo({top:0,behavior:'instant'})});
      }
      if(w===1440){
        await p.locator('.hero-actions a[href="/#roadmap"]').click();await p.waitForURL('**/#roadmap');
        assert.ok(await p.locator('#roadmap-title').isVisible());
        await p.locator('details.revenue summary').click();assert.ok(await p.locator('details.revenue').evaluate(e=>e.open));
        await p.locator('details.revenue summary').click();
        await p.evaluate(()=>{history.replaceState(null,'','/');document.activeElement?.blur();window.scrollTo({top:0,behavior:'instant'})});
      }
      if([390,1440,3840].includes(w)){
        await p.screenshot({path:path.join(out,'landing-'+w+'x'+h+'-viewport.jpg'),quality:83,animations:'disabled',timeout:90000});
        if(w!==3840)await p.screenshot({path:path.join(out,'landing-'+w+'x'+h+'-full.jpg'),quality:86,fullPage:true,animations:'disabled',timeout:90000});
      }
      assert.deepEqual(issues,[],'browser errors '+w);
      report.push({width:w,height:h,pageHeight:measured.height,heroHeight:measured.hero.h,scrollWidth:measured.scrollWidth,images:measured.images.length,failed:issues.length,appRequests:0,textOverflow:measured.textOverflow.length});
      console.log('PASS',w+'×'+h,'page',measured.height,'px, images',measured.images.length,'no errors');
      fs.writeFileSync(path.join(out,'responsive-report.json'),JSON.stringify(report,null,2));
      await ctx.close();
    }
    const motion=await browser.newContext({viewport:{width:1440,height:900},reducedMotion:'no-preference'});
    const p=await motion.newPage();await loadPage(p);
    assert.ok(await p.locator('.neural-pulse').evaluate(e=>getComputedStyle(e).animationName!=='none'));
    await p.mouse.move(900,400);
    await p.waitForFunction(()=>document.querySelector('.hero').style.getPropertyValue('--nf-x')!=='');
    assert.ok(await p.locator('.wing-slice').count());
    // Launch from the real CTA; fresh app is protected by the original terms.
    await p.locator('.hero-actions a[href="/app"]').click();
    await p.waitForURL('**/app');await p.locator('#terms').waitFor({state:'visible',timeout:30000});
    assert.ok(await p.locator('#termsAccept').isDisabled());
    await motion.close();
    console.log('PASS motion, parallax, launch CTA and untouched fresh-session terms gate');
  }else{
    // Test actual app start/reload with a disposable LOCAL consent fixture.
    // No production browser, user preference, stored account, or live consent
    // is accessed or altered. The actual consent dialog was tested above.
    const ctx=await browser.newContext({viewport:{width:1440,height:900}});
    await ctx.addInitScript(version=>{if(location.hostname==='127.0.0.1')localStorage.setItem('neurocause.termsAccepted',JSON.stringify({version,acceptedAt:'local-test-fixture'}));},TERMS_VERSION);
    const p=await ctx.newPage();const {issues,requests}=captureErrors(p);
    async function ready(){
      await p.waitForFunction(()=>!document.getElementById('boot')||document.getElementById('boot')?.classList.contains('failed'),{},{timeout:180000});
      const fail=await p.locator('#boot.failed').count();
      if(fail)throw new Error('Studio failed: '+await p.locator('#bootLine').textContent());
      await p.locator('#rail [role=tab]').first().waitFor({state:'visible',timeout:20000});
      assert.ok(await p.locator('#terrarium canvas').count(),'terrarium canvas');
      assert.ok(await p.locator('#brain canvas').count(),'brain canvas');
      assert.ok((await p.locator('#rail [role=tab]').count())>=8,'original panels');
      assert.ok(await p.locator('.landing-home').isVisible());
      const state=await p.evaluate(()=>({data:window.__nf?.data?.circuit?.neurons?.length,edges:window.__nf?.data?.circuit?.edges?.length,model:window.__nf?.data?.provenance?.flyModel,bootTimings:window.__nf?.bootTimings}));
      assert.equal(state.data,7270);assert.equal(state.edges,784219);assert.equal(state.model,'mixed');
      console.log('PASS real simulator rendered',state);
      return state;
    }
    await p.goto(base+'/app?debug=1',{waitUntil:'domcontentloaded'});
    const first=await ready();
    const guide=p.getByRole('button',{name:'Start exploring'});
    if(await guide.isVisible())await guide.click();
    await p.screenshot({path:path.join(out,'app-1440x900.jpg'),quality:82,animations:'disabled',timeout:90000});
    await p.reload({waitUntil:'domcontentloaded'});
    const reload=await ready();
    await p.locator('.landing-home').click();await p.waitForURL(base+'/');await p.locator('h1').waitFor();
    assert.ok(requests.some(r=>r.includes('/app/data/manifest.json')),'real connectome manifest downloaded');
    assert.deepEqual(issues,[],'app browser errors');
    fs.writeFileSync(path.join(out,'app-report.json'),JSON.stringify({first,reload,issues,connectomeManifestRequested:true,homeNavigation:true},null,2));
    await ctx.close();console.log('PASS /app real model, reload, back-to-landing, no console or request errors');
  }
}finally{await browser?.close();server.kill();}
