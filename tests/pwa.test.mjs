import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL('../dist/'+p,import.meta.url));
test('manifest provides matching PNG dimensions, standalone scope and start URL',()=>{const m=JSON.parse(read('manifest.webmanifest'));assert.equal(m.id,'/');assert.equal(m.start_url,'/');assert.equal(m.scope,'/');assert.equal(m.display,'standalone');assert.deepEqual(m.icons.map(i=>i.sizes),['192x192','512x512']);for(const i of m.icons){const png=read(i.src.slice(1));const n=Number(i.sizes.split('x')[0]);assert.equal(png.subarray(1,4).toString(),'PNG');assert.equal(png.readUInt32BE(16),n);assert.equal(png.readUInt32BE(20),n);}});
test('install integration has no service worker or persistence',()=>{const html=read('index.html').toString(),js=read('pwa.js').toString();assert.match(html,/rel="manifest" href="\/manifest.webmanifest"/);assert.match(html,/apple-touch-icon/);assert.doesNotMatch(js,/serviceWorker|localStorage|sessionStorage|indexedDB|fetch\(/);});
