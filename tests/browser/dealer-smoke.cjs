const { chromium } = require('playwright');
const assert = require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({headless:true});
 try{
 const page=await browser.newPage({viewport:{width:320,height:800}});
 // No production requests. External modules are intentionally blocked.
 await page.route('**/*',route=>new URL(route.request().url()).origin==='http://127.0.0.1:8765'?route.continue():route.abort());
 await page.goto('http://127.0.0.1:8765/dealer.html');
 assert.equal(await page.locator('html').getAttribute('lang'),'en');
 assert.equal(await page.locator('h1').count(),1);
 assert.equal(await page.locator('#signup').isVisible(),true);
 assert.equal(await page.locator('#inventory').isVisible(),false);
 assert.equal(await page.locator('#signup-email').evaluate(e=>e.labels.length),1);
 assert.equal(await page.locator('#signup-password').getAttribute('minlength'),'12');
 await page.keyboard.press('Tab');
 assert.equal(await page.evaluate(()=>document.activeElement.getAttribute('href')),'#main');
 await page.keyboard.press('Enter');
 assert.equal(await page.evaluate(()=>document.activeElement.id),'main');
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true,'320px horizontal overflow');
 await page.setViewportSize({width:1280,height:800});
 await page.goto('http://127.0.0.1:8765/index.html');
 assert.equal(await page.locator('h1').count(),1);
 for(const id of ['discover','how','dealers','faq','contact']){
  assert.equal(await page.locator('#'+id).count(),1,'Missing marketplace section '+id);
 }
 await page.locator('a[href="dealer.html"]').first().click();
 assert.equal(new URL(page.url()).pathname,'/dealer.html');
 assert.equal(await page.locator('#signup').isVisible(),true);
 assert.equal(await page.locator('#login').isVisible(),false);
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true,'Desktop horizontal overflow');
 console.log('PASS: isolated dealer markup, keyboard skip link and narrow viewport smoke checks');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
