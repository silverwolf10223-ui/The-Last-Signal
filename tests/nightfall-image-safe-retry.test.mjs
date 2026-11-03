import assert from 'node:assert/strict';
import { streamPremiumImage } from '../nightfall-image-budget.mjs';

const previousFetch=globalThis.fetch;
const oldRunware=process.env.RUNWARE_API_KEY;
const oldAccess=process.env.TLS_IMAGE_ACCESS_CODE;
process.env.RUNWARE_API_KEY='test-only-runware-key';
process.env.TLS_IMAGE_ACCESS_CODE='test-only-nightfall-access-code';
const payload='z'.repeat(180);
const safePrompt='Finished anime character illustration in the established academy location, two fully clothed adult adventurers talking, matching saved identity and clothing, clean linework and expressive faces.';
const request=(id)=>({ip:'test-filter-'+id,body:{imageIdentitySeed:91}});
const rejection=(code,status=400)=>new Response(JSON.stringify({errors:[{code}]}),{status,headers:{'Content-Type':'application/json'}});
const success=()=>new Response(JSON.stringify({data:[{taskType:'imageInference',imageBase64Data:payload,NSFWContent:false}]}),{status:200,headers:{'Content-Type':'application/json'}});
try{
  {
    const calls=[],pictures=[];
    globalThis.fetch=async(_url,options)=>{calls.push(JSON.parse(options.body)[0]);return calls.length===1?rejection('sensitiveContentDetected'):success()};
    await streamPremiumImage('Realistic visual novel image of a scene',request('safe'),part=>pictures.push(part),{safeFallbackPrompt:safePrompt});
    assert.equal(calls.length,2,'filtered scene should receive one non-explicit retry');
    assert.equal(calls[1].positivePrompt,safePrompt);
    assert.notEqual(calls[1].taskUUID,calls[0].taskUUID);
    assert.equal(pictures.length,1);
    assert.equal(pictures[0].kind,'final');
  }
  {
    let calls=0;
    globalThis.fetch=async()=>{calls++;return rejection('sensitiveContentDetected')};
    await assert.rejects(
      streamPremiumImage('Realistic visual novel image of a scene',request('twice'),()=>{},{safeFallbackPrompt:safePrompt}),
      error=>error.code==='content_filtered'
    );
    assert.equal(calls,2,'two provider content rejections must stop without a loop');
  }
  {
    let calls=0;
    globalThis.fetch=async()=>{calls++;return rejection('insufficientCredits',402)};
    await assert.rejects(
      streamPremiumImage('Realistic visual novel image of a scene',request('wallet'),()=>{},{safeFallbackPrompt:safePrompt}),
      error=>error.code==='wallet_empty'
    );
    assert.equal(calls,1,'no wallet retries or uncapped provider switches');
  }
  {
    let calls=0;
    globalThis.fetch=async()=>{calls++;return rejection('invalidPrompt')};
    await assert.rejects(
      streamPremiumImage('Realistic visual novel image of a scene',request('invalid'),()=>{},{safeFallbackPrompt:safePrompt}),
      error=>error.code==='provider_rejected'
    );
    assert.equal(calls,1,'other Runware rejections should not be retried');
  }
  console.log('NightFall filtered image retry and wallet protection: PASS');
} finally {
  globalThis.fetch=previousFetch;
  if(oldRunware===undefined)delete process.env.RUNWARE_API_KEY;else process.env.RUNWARE_API_KEY=oldRunware;
  if(oldAccess===undefined)delete process.env.TLS_IMAGE_ACCESS_CODE;else process.env.TLS_IMAGE_ACCESS_CODE=oldAccess;
}
