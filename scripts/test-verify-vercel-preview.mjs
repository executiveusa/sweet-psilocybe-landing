import assert from 'node:assert/strict';
import { REPO, CONTEXT, validatePreviewStatus, waitForPreview } from './verify-vercel-preview.mjs';
const SHA='a'.repeat(40);
const expected={context:CONTEXT,creator:{login:'vercel[bot]',id:35613825},
  url:`https://api.github.com/repos/${REPO}/statuses/${SHA}`,state:'success',
  target_url:'https://vercel.com/the-pauli-effect/sweet-psilocybe-landing/fixturePreviewId'};
function pass(name,f){f();console.log('PASS',name);}
async function reject(name,f){await assert.rejects(f);console.log('PASS',name);}
pass('exact verified integration success',()=>assert.equal(validatePreviewStatus([expected],SHA).state,'success'));
pass('other contexts cannot approve',()=>assert.throws(()=>validatePreviewStatus([{...expected,context:'CodeRabbit'}],SHA)));
pass('missing context fails',()=>assert.throws(()=>validatePreviewStatus([],SHA)));
pass('failure overrides older success',()=>assert.throws(()=>validatePreviewStatus([{...expected,state:'failure'},expected],SHA)));
pass('error fails',()=>assert.throws(()=>validatePreviewStatus([{...expected,state:'error'}],SHA)));
pass('wrong SHA fails',()=>assert.throws(()=>validatePreviewStatus([{...expected,url:expected.url.replace(SHA,'b'.repeat(40))}],SHA)));
pass('wrong creator fails',()=>assert.throws(()=>validatePreviewStatus([{...expected,creator:{login:'vercel[bot]',id:123}}],SHA)));
pass('wrong target hostname fails',()=>assert.throws(()=>validatePreviewStatus([{...expected,target_url:'https://vercel.com.evil.invalid/the-pauli-effect/sweet-psilocybe-landing/fixturePreviewId'}],SHA)));
pass('wrong project target fails',()=>assert.throws(()=>validatePreviewStatus([{...expected,target_url:'https://vercel.com/the-pauli-effect/other-project/fixturePreviewId'}],SHA)));
pass('insecure target fails',()=>assert.throws(()=>validatePreviewStatus([{...expected,target_url:expected.target_url.replace('https:','http:')}],SHA)));
let calls=0,delays=0;
const result=await waitForPreview({sha:SHA,read:async exact=>{assert.equal(exact,SHA);return ++calls===1?[{...expected,state:'pending'},expected]:[expected]},sleep:async()=>{delays++},maxAttempts:3});
assert.equal(result.state,'success');assert.equal(calls,2);assert.equal(delays,1);console.log('PASS pending then latest success');
await reject('pending times out',()=>waitForPreview({sha:SHA,read:async()=>[{...expected,state:'pending'}],sleep:async()=>{},maxAttempts:2}));
await reject('API error fails closed',()=>waitForPreview({sha:SHA,read:async()=>{throw Error('HTTP 403')}}));
console.log('13/13 synthetic preview gate tests PASS');
