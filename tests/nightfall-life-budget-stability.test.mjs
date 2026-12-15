import test from 'node:test';
import assert from 'node:assert/strict';
import { getLifeImageBudget, streamLifeImage } from '../nightfall-life-openai.mjs';

test('Life art allowance fails closed, with actionable diagnostics', async t => {
  const keys={OPENAI_API_KEY:'test-only',UPSTASH_REDIS_REST_URL:'https://example.invalid',UPSTASH_REDIS_REST_TOKEN:'test-only',TLS_IMAGE_ACCESS_CODE:'test-only-code-123456'};
  const saved=Object.fromEntries(Object.keys(keys).map(k=>[k,process.env[k]]));
  const originalFetch=globalThis.fetch;
  Object.assign(process.env,keys);
  t.after(()=>{globalThis.fetch=originalFetch;for(const [k,v] of Object.entries(saved)){if(v===undefined)delete process.env[k];else process.env[k]=v;}});
  const cases=[
    [401,{},'budget_store_auth'],[403,{},'budget_store_auth'],
    [404,{},'budget_store_missing'],[410,{},'budget_store_missing'],
    [429,{},'budget_store_rate_limited'],[500,{},'budget_store_unavailable'],
    [200,{error:'ERR'},'budget_store_command'],[200,{},'budget_store_command']
  ];
  for(const [status,body,code] of cases){
    let calls=0;
    globalThis.fetch=async url=>{calls++;assert.equal(new URL(url).hostname,'example.invalid');return new Response(JSON.stringify(body),{status});};
    await assert.rejects(getLifeImageBudget(),{status:503,code});
    await assert.rejects(streamLifeImage('An original clothed anime garden scene',{},()=>assert.fail('Unexpected image')),{status:503,code});
    assert.equal(calls,2,'No paid image request when storage fails');
  }
  globalThis.fetch=async()=>new Response(JSON.stringify({result:100}),{status:200});
  const budget=await getLifeImageBudget();
  assert.equal(budget.remainingCents,900);
  assert.equal(budget.availableRequests,90);
  globalThis.fetch=async()=>new Response(JSON.stringify({result:-1}),{status:200});
  await assert.rejects(streamLifeImage('An original clothed anime garden scene',{},()=>assert.fail('Unexpected image')),{status:429,code:'monthly_limit'});
});
