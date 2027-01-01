// Local-only browser regression for both next dev (Strict Mode) and next start.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const origin = new URL(process.argv[2] || 'http://127.0.0.1:18374/');
assert.equal(origin.hostname, '127.0.0.1', 'local loopback only');
assert.equal(origin.protocol, 'http:');
const browser = await chromium.launch({headless:true,...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE ? {executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE} : {})});
const cases=[
  ['query ES','?lang=es','en','es'],
  ['query EN','?lang=en','es','en'],
  ['saved ES','','es','es'],
  ['invalid query saved ES','?lang=xx','es','es'],
];
let passed=0;
try {
  for (const [name,query,saved,expected] of cases) {
    const context=await browser.newContext({viewport:{width:390,height:844}});
    await context.route('**/*',route=>new URL(route.request().url()).origin===origin.origin?route.continue():route.abort());
    await context.addInitScript(({saved})=>{
      const set=Storage.prototype.setItem;
      set.call(localStorage,'sp-lang',saved);
      window.__localeWrites=[];
      Storage.prototype.setItem=function(key,value){
        if(this===localStorage&&key==='sp-lang')window.__localeWrites.push(String(value));
        return set.call(this,key,value);
      };
    },{saved});
    const page=await context.newPage(),errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    const response=await page.goto(new URL('/'+query,origin).href,{waitUntil:'domcontentloaded',timeout:60000});
    assert.equal(response.status(),200);
    await page.locator('#age-gate-title').waitFor({timeout:30000});
    await page.waitForFunction(expected=>document.documentElement.lang===expected,expected);
    assert.equal(await page.locator('#age-gate-title').textContent(),expected==='es'?'Confirma que tienes 18 años o más':'Confirm You Are 18 or Older');
    assert.equal(await page.locator('[aria-labelledby=age-gate-title]').getAttribute('lang'),expected);
    const state=await page.evaluate(()=>({saved:localStorage.getItem('sp-lang'),writes:window.__localeWrites}));
    assert.equal(state.saved,expected);
    assert(state.writes.length>0,'Restored locale must actually persist');
    assert(state.writes.every(x=>x===expected),'No wrong default language writes: '+JSON.stringify(state.writes));
    assert.deepEqual(errors,[]);
    console.log(JSON.stringify({name,pass:true,status:response.status(),writes:state.writes,errors}));
    passed++;await context.close();
  }
  const context=await browser.newContext();
  await context.route('**/*',route=>new URL(route.request().url()).origin===origin.origin?route.continue():route.abort());
  const page=await context.newPage();
  await page.goto(new URL('/?lang=es',origin).href,{waitUntil:'domcontentloaded',timeout:60000});
  await page.getByRole('button',{name:'Soy mayor de 18 — Entrar'}).click({timeout:30000});
  await page.locator('#age-gate-title').waitFor({state:'hidden'});
  await page.getByRole('button',{name:'Switch language'}).click();
  await page.waitForFunction(()=>localStorage.getItem('sp-lang')==='en');
  await page.goto(new URL('/',origin).href);
  await page.waitForFunction(()=>document.documentElement.lang==='en');
  await page.getByRole('button',{name:'Switch language'}).click();
  await page.waitForFunction(()=>localStorage.getItem('sp-lang')==='es');
  await page.reload();
  await page.waitForFunction(()=>document.documentElement.lang==='es');
  assert(await page.evaluate(()=>localStorage.getItem('sp_age_verified_v2')==='true'&&localStorage.getItem('sp-lang')==='es'));
  assert.equal(await page.locator('#age-gate-title').count(),0);
  console.log(JSON.stringify({name:'age confirm, language toggle and reload',pass:true}));passed++;
  // Actual Next client navigation, not a full document reload. English landing
  // must restore the root language but retain Spanish for the gateway return.
  await page.evaluate(()=>{window.__gatewaySpaMarker=true;});
  await page.locator('header a[href="/landing"]').first().click();
  await page.waitForURL('**/landing');
  await page.waitForFunction(()=>document.documentElement.lang==='en');
  assert(await page.evaluate(()=>window.__gatewaySpaMarker===true&&localStorage.getItem('sp-lang')==='es'));
  await page.locator('header a[href="/"]').first().click();
  await page.waitForURL(origin.href);
  await page.waitForFunction(()=>document.documentElement.lang==='es');
  assert(await page.evaluate(()=>window.__gatewaySpaMarker===true&&localStorage.getItem('sp-lang')==='es'));
  console.log(JSON.stringify({name:'Spanish gateway to English landing and return (SPA navigation)',pass:true}));passed++;
  await context.close();
} finally {
  await browser.close();
}
console.log(passed+'/6 actual browser cases PASS');
assert.equal(passed,6);
