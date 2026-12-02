import test from 'node:test';
import assert from 'node:assert/strict';
import { scoreReports } from '../lib/reportMatching.js';
const lost = { ownerId:'owner', itemName:'Rubees wristwatch', category:'Accessories', brand:'Rubees', color:'black', keywords:['watch','black'], locationLost:'Computer Lab' };
const found = { finderId:'finder', itemName:'Rubees watch', category:'Accessories', brand:'Rubees', color:'black', keywords:['black','watch'], locationFound:'Computer Lab' };
test('specific watch descriptions and wristwatch synonym match at 100',()=>assert.equal(scoreReports(lost,found).score,100));
test('self reports cannot match',()=>assert.equal(scoreReports(lost,{...found,finderId:'owner'}).score,0));
test('empty fields cannot create evidence',()=>assert.equal(scoreReports({},{}).score,0));
test('category and location alone do not match',()=>assert.equal(scoreReports({...lost,itemName:'',keywords:[]},{...found,itemName:'',keywords:[]}).score,0));
test('unrelated item and conflicting brand do not match',()=>{
 assert.equal(scoreReports(lost,{...found,itemName:'Rubees wallet',keywords:['wallet','black']}).score,0);
 assert.equal(scoreReports(lost,{...found,brand:'Titan'}).score,0);
});
test('names compensate for omitted keywords',()=>assert.ok(scoreReports({...lost,keywords:[]},{...found,keywords:[]}).score>=50));
test('token order, case and punctuation do not matter',()=>assert.equal(scoreReports({...lost,locationLost:'computer-lab'}, {...found,locationFound:'LAB computer'}).score,100));
test('similarity is symmetric and does not reward keyword stuffing',()=>{
 const broad={...found,keywords:['watch','black','phone','wallet','bag','bottle','keys','charger']};
 const a=scoreReports(lost,broad).score;
 const b=scoreReports({...broad,ownerId:'finder',locationLost:broad.locationFound},{...lost,finderId:'owner',locationFound:lost.locationLost}).score;
 assert.equal(a,b); assert.ok(a<100);
});

test('date chronology allows same day and later recovery, rejects earlier finds',()=>{
 assert.equal(scoreReports({...lost,dateLost:'2026-12-02'},{...found,dateFound:'2026-12-02'}).score,100);
 assert.equal(scoreReports({...lost,dateLost:'2020-01-01'},{...found,dateFound:'2026-12-02'}).score,100);
 assert.equal(scoreReports({...lost,dateLost:'2026-12-02'},{...found,dateFound:'2020-01-01'}).score,0);
 assert.equal(scoreReports({...lost,dateLost:'2026-12-02'},{...found,dateFound:'2026-12-01'}).score,0);
});
test('missing and invalid legacy dates safely retain descriptive evidence',()=>{
 for(const date of [undefined,null,42,'bad','2026-02-30']) assert.equal(scoreReports({...lost,dateLost:date},{...found,dateFound:'2026-01-01'}).score,100);
});
