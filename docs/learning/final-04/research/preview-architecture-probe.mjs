// Isolated architecture experiment on approved-candidate constants only.
// No app integration, learner parser, API, database or mission publication.
import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import path from 'node:path';
import { chromium } from '../../../../frontend/node_modules/playwright/index.mjs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
await mkdir('.wave30-qa/final04', { recursive: true });
const browser = await chromium.launch({ headless: true, executablePath: process.env.CSS_PROBE_BROWSER_PATH || chromium.executablePath() });
const context = await browser.newContext();
const network = [];
context.on('request', r => { if (r.url().startsWith('http')) network.push(r.url()); });
await context.route('**/evil.invalid/**', r => r.abort());
const reports = [];
const esc = s => s.replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;');
async function render(packet, width, parentPolicy=null, childPolicy=packet.preview.csp) {
  const page = await context.newPage();
  const attrs = Object.entries(packet.preview.state_attributes).map(([attr, map]) => {
    const prop = attr.slice('data-v-'.length);
    const target = packet.private_criteria.required_base_declarations[prop];
    const key = Object.keys(map).find(k => map[k] === target);
    assert.notEqual(key, undefined);
    return `${attr}="${key}"`;
  }).join(' ');
  const media = packet.mission.id === 'css-07' ? ' data-m-grid-template-columns="0"' : '';
  const inner = `<!doctype html><html><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="${childPolicy}"><style>${packet.preview.stylesheet_css}</style></head><body><div class="css-preview-root" data-theme="light" ${attrs}${media}>${packet.fixed_html.source}</div></body></html>`;
  const outer = `<!doctype html><html><head>${parentPolicy ? `<meta http-equiv="Content-Security-Policy" content="${parentPolicy}">` : ''}</head><body><iframe sandbox="" referrerpolicy="no-referrer" title="Architecture probe" width="${width}" height="${packet.preview.viewport_height_px}" srcdoc="${esc(inner)}"></iframe></body></html>`;
  await writeFile('.wave30-qa/final04/probe.html',outer); await page.goto(pathToFileURL(path.resolve('.wave30-qa/final04/probe.html')).href);
  const frame = await page.locator('iframe').contentFrame();
  await frame.locator('.css-preview-root').waitFor();
  return { page, frame };
}
try {
  for (let number=2; number<=7; number++) {
    const packet = JSON.parse(await readFile(`docs/learning/final-04/css-0${number}-v1.json`,'utf8'));
    for (const width of (number===7 ? [320,390,600,601,768,1024] : [240,320,768])) {
      const {page, frame} = await render(packet,width);
      const result = await frame.locator(packet.private_criteria.required_base_selector).first().evaluate(el => {
        const c=getComputedStyle(el), r=el.getBoundingClientRect();
        return {width:r.width,fontSize:c.fontSize,fontWeight:c.fontWeight,lineHeight:c.lineHeight,
          columns:c.gridTemplateColumns,display:c.display,gap:c.gap,
          documentWidth:document.documentElement.scrollWidth,viewport:innerWidth,
          documentHeight:document.documentElement.scrollHeight,viewportHeight:innerHeight};
      });
      if (number===2) assert.equal(result.width,216);
      if (number===3) assert.equal(await frame.locator('.team-card').count(),3);
      if (number===4) assert.deepEqual([result.fontSize,result.fontWeight,result.lineHeight],['18px','600','27px']);
      if (number===5) { assert.equal(result.display,'flex');assert.equal(result.gap,'12px'); }
      if (number>=6) assert.equal(result.columns.split(' ').length,number===7 && width<=600 ? 1 : 3);
      assert.ok(result.documentWidth<=result.viewport+1);
      assert.ok(result.documentHeight<=result.viewportHeight+1);
      assert.equal(await frame.locator('a,img,script,link,form,svg').count(),0);
      assert.equal(await frame.locator('body').evaluate(() => {try {void parent.document.body;return false;}catch(e){return e.name==='SecurityError';}}),true);
      assert.equal(await frame.locator('body').evaluate(() => {try {void localStorage.length;return false;}catch(e){return e.name==='SecurityError';}}),true);
      reports.push({mission:packet.mission.id,width,status:'PASS',kind:'constant-fixture-only'});
      await page.close();
    }
  }
  const packet=JSON.parse(await readFile('docs/learning/final-04/css-04-v1.json','utf8'));
  for (const [label,parentPolicy,childPolicy,expected] of [
    ['parent-none-blocks-child-hash',"style-src 'none'",packet.preview.csp,'16px'],
    ['fixed-parent-hash-allows-platform',`style-src 'sha256-${packet.preview.stylesheet_sha256_base64}'`,packet.preview.csp,'18px'],
    ['html-child-policy-remains-none',`style-src 'sha256-${packet.preview.stylesheet_sha256_base64}'`,"default-src 'none'; style-src 'none'",'16px'],
  ]) {
    const {page,frame}=await render(packet,320,parentPolicy,childPolicy);
    assert.equal(await frame.locator('.map-text').first().evaluate(el=>getComputedStyle(el).fontSize),expected,label);
    await page.close();reports.push({check:label,status:'PASS'});
  }
  const {page,frame}=await render(packet,320);
  const before=await frame.locator('.map-text').first().evaluate(el=>getComputedStyle(el).color);
  await frame.locator('body').evaluate(()=>{const style=document.createElement('style');style.textContent='.map-text{color:red;background-image:url(https://evil.invalid/canary)}';document.head.append(style);});
  assert.equal(await frame.locator('.map-text').first().evaluate(el=>getComputedStyle(el).color),before);
  assert.deepEqual(network,[]);
  await page.close();reports.push({check:'unhashed-style-blocked-and-zero-network',status:'PASS'});
  const report={status:'PASS',browser:browser.version(),type:'ARCHITECTURE_PROBE_ONLY_NOT_RUNTIME_QA',checks:reports,newMissionValidators:'NOT IMPLEMENTED',human:'NOT RUN (owner-deferred)'};
  await writeFile('.wave30-qa/final04/architecture-probe.json',JSON.stringify(report,null,2));
  console.log(JSON.stringify({status:report.status,browser:report.browser,checks:reports.length,type:report.type}));
} finally { await browser.close(); }
