import test from 'node:test';
import assert from 'node:assert/strict';
import {records,validateMatches,generateContext,makeServer} from './server.mjs';
const first={record_id:'D01',line:2,quote:records[0].lines[1]};
const valid2={record_id:'D02',line:2,quote:records[1].lines[1]};
const mock=(matches)=>async(url,options)=>{
  assert.equal(url,'https://api.openai.com/v1/responses');
  const body=JSON.parse(options.body);
  assert.equal(body.store,false);
  assert.equal(body.text.format.strict,true);
  assert.equal(body.text.format.type,'json_schema');
  assert(body.input[0].content.includes('Do not diagnose'));
  assert.equal(JSON.parse(body.input[1].content).records.length,10);
  return {ok:true,json:async()=>({status:'completed',model:'mock-model',output:[{content:[{type:'output_text',text:JSON.stringify({matches})}]}],usage:{input_tokens:100,output_tokens:40}})};
};
test('accept exact evidence; reject fabricated quote, unknown record, wrong line and duplicate',()=>{
  const out=validateMatches([first,{...first,quote:'invented text'},{...first,record_id:'D99'},{...first,line:1},first,valid2]);
  assert.deepEqual(out.matches,[first,valid2]);assert.equal(out.rejected,4);
});
test('structured request returns verified evidence and run metadata',async()=>{
  const out=await generateContext('Dizziness',{key:'FAKE_TEST_KEY',fetcher:mock([first,{...first,quote:'changed'}])});
  assert.deepEqual(out.matches,[first]);assert.equal(out.rejected,1);assert.equal(out.model,'mock-model');assert.equal(out.usage.output_tokens,40);
});
test('supports empty evidence',async()=>{assert.deepEqual((await generateContext('Unrelated',{key:'FAKE_TEST_KEY',fetcher:mock([])})).matches,[])});
test('missing key and error response fail explicitly',async()=>{
  await assert.rejects(generateContext('Dizziness',{key:'',fetcher:mock([])}),/key missing/);
  await assert.rejects(generateContext('Dizziness',{key:'FAKE_TEST_KEY',fetcher:async()=>({ok:false,status:429})}),/limit reached/);
});
test('refusal and incomplete results never appear as verified',async()=>{
  await assert.rejects(generateContext('Dizziness',{key:'FAKE_TEST_KEY',fetcher:async()=>({ok:true,json:async()=>({status:'incomplete'})})}),/incomplete/);
  await assert.rejects(generateContext('Dizziness',{key:'FAKE_TEST_KEY',fetcher:async()=>({ok:true,json:async()=>({status:'completed',output:[{content:[{type:'refusal'}]}]})})}),/did not return/);
});
test('local HTTP route serves HTML and validates request body',async()=>{
  const server=makeServer({generate:async complaint=>({matches:[first],rejected:0,model:'mock-model',elapsed_ms:1,usage:{},complaint})});
  await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',resolve)});
  try {
    const base='http://127.0.0.1:'+server.address().port;
    const html=await (await fetch(base)).text();
    assert(html.includes('Patient reports intermittent dizziness'));assert(!html.includes('__SYNTHETIC_RECORDS__'));assert(!html.includes('FAKE_TEST_KEY'));
    let r=await fetch(base+'/api/context',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({complaint:'Dizziness'})});
    assert.equal(r.status,200);assert.equal((await r.json()).matches[0].quote,first.quote);
    r=await fetch(base+'/api/context',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({complaint:''})});assert.equal(r.status,400);
  }finally{await new Promise(resolve=>server.close(resolve))}
});
