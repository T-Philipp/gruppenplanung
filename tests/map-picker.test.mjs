import test from 'node:test';import assert from 'node:assert/strict';import {createMap} from '../dist/map.mjs';
test('picker click selects coordinates; panning does not; cleanup removes listeners',()=>{
 const previous={document:globalThis.document,ResizeObserver:globalThis.ResizeObserver,requestAnimationFrame:globalThis.requestAnimationFrame,cancelAnimationFrame:globalThis.cancelAnimationFrame};
 class Element{constructor(){this.children=[];this.style={};this.dataset={};this.listeners=new Map();this.clientWidth=800;this.clientHeight=600;}append(...items){this.children.push(...items);}replaceChildren(...items){this.children=items;}setAttribute(){}addEventListener(k,fn){this.listeners.set(k,fn);}removeEventListener(k){this.listeners.delete(k);}getBoundingClientRect(){return{left:0,top:0};}setPointerCapture(){}closest(){return null;}}
 const nodes=Object.fromEntries(['map','tiles','markers','layers','mapInfo'].map(k=>[k,new Element()]));let picks=[];const family={id:'test',surname:'Test',members:[],group:'',lat:48,lon:11,mapLat:'',mapLon:''};
 try{globalThis.document={getElementById:id=>nodes[id],createElement:()=>new Element(),createTextNode:t=>t};globalThis.ResizeObserver=class{observe(){}disconnect(){}};globalThis.requestAnimationFrame=()=>1;globalThis.cancelAnimationFrame=()=>{};
 const map=createMap({state:{families:[family],groups:[],groupCount:0},colors:[],onMove:()=>{},onPick:(...p)=>picks.push(p)});
 const event=(x,y)=>({target:nodes.map,button:0,pointerId:1,clientX:x,clientY:y});
 nodes.map.listeners.get('pointerdown')(event(400,300));nodes.map.listeners.get('pointerup')(event(400,300));assert.equal(picks.length,1);assert.ok(Math.abs(picks[0][0]-48)<1e-8);assert.ok(Math.abs(picks[0][1]-11)<1e-8);assert.equal(family.lat,48);
 nodes.map.listeners.get('pointerdown')(event(400,300));nodes.map.listeners.get('pointermove')(event(440,300));nodes.map.listeners.get('pointerup')(event(440,300));assert.equal(picks.length,1);
 map.destroy();assert.equal(nodes.map.listeners.size,0);
 }finally{Object.assign(globalThis,previous);}
});
