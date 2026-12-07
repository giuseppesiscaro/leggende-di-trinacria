// Prova automatica delle battaglie (per lo sviluppo; richiede Playwright).
// Avvia prima "npm run anteprima", poi: node strumenti/prova-battaglia.mjs [indirizzo] [cartella-screenshot]
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const [url='http://localhost:4173', dir='test-screenshot'] = process.argv.slice(2);
mkdirSync(dir, { recursive: true });
const b = await chromium.launch();
const errori=[];
for (const [nome,w,h,q] of [['se',375,667,'battaglia=lapillo,vampata,scarrafuni'],['basso',360,600,'battaglia=pupo_stregato,lapillo'],['alto',390,844,'battaglia=turbine&boss&livello=5&aiuto=4']]) {
  const p = await b.newPage({viewport:{width:w,height:h},deviceScaleFactor:1});
  p.on('pageerror',e=>errori.push(nome+': '+e.message));
  p.on('console',m=>{if(m.type()==='error')errori.push(nome+': '+m.text())});
  await p.goto(`${url}/?${q}`); await p.waitForTimeout(2500);
  await p.screenshot({path:`${dir}/batt-${nome}-1.png`});
  // Gioca premendo Invio ripetutamente (Attacca sul primo bersaglio)
  for (let i=0;i<60;i++){ await p.keyboard.press('Enter'); await p.waitForTimeout(250); if(i===6) await p.screenshot({path:`${dir}/batt-${nome}-2.png`}); }
  await p.screenshot({path:`${dir}/batt-${nome}-3.png`});
  const scene = await p.evaluate(()=>window.__trinacria?.scene.getScenes(true).map(s=>s.scene.key));
  console.log(nome, scene);
}
console.log('ERRORI', errori);
await b.close();
