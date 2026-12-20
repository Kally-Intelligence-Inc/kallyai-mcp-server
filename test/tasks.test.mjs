import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js';
import { ElicitRequestSchema } from '@modelcontextprotocol/sdk/types.js';

import axios from 'axios';
import { registerTaskTools, requestApi } from '../dist/tools/tasks.js';

const goal = 'bb362a77-1df9-4ad9-9058-06ae19b119b9';
const conversation = '941e33ac-8f0f-40c8-9850-24445c845763';
const request = {task_type:'research',message:'Compare two quotes. Prepare a question. No outside contact.'};
const yes = {action:'accept',content:{send:true}};
const saved = {goal_id:goal, goal_type:'vendor_research', status:'waiting', description:'Compare quotes', analysis_summary:'One answer pending', steps:[], private_metadata:'not for delivery'};
const receipt = {conversation_id:conversation,message:'Draft ready',message_id:goal,goal_completed:false,credits_used:'0.5',active_goal:saved};
const invoke = (client, verb, args) => client.callTool({name:'kallyai_'+verb+'_task',arguments:args});

async function setup(t, overrides={}) {
  const calls = [], forms = [];
  let now = 1780000000000;
  let token = 'first-account';
  const client = new Client({name:'test-host',version:'1'}, {capabilities:overrides.capabilities ?? {elicitation:{form:{}}}});
  if (!overrides.capabilities) client.setRequestHandler(ElicitRequestSchema, async ({params})=>{
    forms.push(params);
    return overrides.review ? await overrides.review() : yes;
  });
  const server = new McpServer({name:'test',version:'1.2.0'});
  registerTaskTools(server,{
    now:()=>now, token:async()=>token,
    request:async a=>{calls.push(a);return overrides.api ? await overrides.api(a) : receipt;},
  });
  const [a,b]=InMemoryTransport.createLinkedPair();
  await Promise.all([server.connect(a),client.connect(b)]);
  t.after(async()=>{await client.close();await server.close();});
  return {client,calls,forms,
    switch:()=>{token = token==='first-account' ? 'second-account' : 'first-account';}, expire:()=>{now+=600000;},
    prepare:async (task=request)=> (await invoke(client,'prepare',task)).structuredContent,
    submit:async id=> invoke(client,'submit',{request_id:id})};
}

test('standalone stdio reports manifest version and exact ten tools without making a service call',async t=>{
  const transport=new StdioClientTransport({command:process.execPath,args:['dist/index.js'],env:{TRANSPORT:'stdio',HOME:'/nonexistent'},stderr:'pipe'});
  const client=new Client({name:'discovery',version:'1'});
  t.after(()=>client.close());
  await client.connect(transport);
  const manifest=JSON.parse(await readFile('manifest.json','utf8'));
  const pkg=JSON.parse(await readFile('package.json','utf8'));
  assert.equal(client.getServerVersion().version,pkg.version);
  assert.equal(pkg.version,manifest.version);
  assert.equal(pkg.license,manifest.license);
  const {tools}=await client.listTools();
  assert.equal(tools.length,10);
  assert.deepEqual(tools.map(t=>t.name).sort(),manifest.tools.map(t=>t.name).sort());
  assert.equal(tools.find(t=>t.name==='kallyai_submit_task').annotations.destructiveHint,true);
  assert.equal((await invoke(client,'prepare',request)).structuredContent.error,'connection_required');
  console.log(JSON.stringify({version:pkg.version,tools:tools.map(t=>t.name)}));
});

for (const task_type of ['research','email','scheduling','follow_up']) {
  test(task_type+' requires approval of the exact request and produces one receipt', async t=>{
    const f=await setup(t);
    const input={...request,task_type,conversation_id:conversation};
    const draft=await f.prepare(input);
    assert.equal(draft.state,'draft');
    assert.equal(draft.review_available,true);
    assert.equal(f.calls.length,0);
    const response=await f.submit(draft.request_id);
    assert.equal(response.structuredContent?.state,'response_received',JSON.stringify(response));
    assert.equal(response.structuredContent.goal.status,'waiting');
    assert.equal(response.structuredContent.goal_completed,false);
    assert.equal(f.forms.length,1);
    assert.ok(f.forms[0].message.includes(JSON.stringify(input.message)));
    assert.ok(f.forms[0].message.includes(conversation));
    assert.equal(f.forms[0].requestedSchema.properties.send.default,false);
    assert.deepEqual(f.calls,[{path:'message',token:'first-account',key:'chat-v1:1780000000000:'+draft.request_id,body:{message:input.message,conversation_id:conversation}}]);
    assert.doesNotMatch(JSON.stringify(response),/first-account|not for delivery/);
    assert.equal((await f.submit(draft.request_id)).isError,true);
    assert.equal(f.calls.length,1);
  });
}
for (const review of [{action:'cancel'},{action:'decline'},{action:'accept',content:{send:false}},{action:'accept',content:{}}]) {
  test('no dispatch after '+JSON.stringify(review),async t=>{
    const f=await setup(t,{review:()=>review});
    const {request_id}=await f.prepare();
    const res=await f.submit(request_id);
    if (review.action==='accept' && !('send' in review.content)) {
      // The SDK validates the required form field before passing a decision to the app.
      assert.equal(res.structuredContent?.error,'review_interrupted');
    } else assert.equal(res.structuredContent?.state,'not_sent');
    assert.equal(f.calls.length,0);
    assert.equal((await f.submit(request_id)).isError,true);
  });
}
test('a host without forms cannot self-confirm, smuggle a new body, or read a path',async t=>{
  const f=await setup(t,{capabilities:{}});
  const draft=await f.prepare();
  assert.equal(draft.review_available,false);
  assert.equal((await f.submit(draft.request_id)).structuredContent.error,'review_required');
  for(const [verb,args] of [
    ['prepare',{...request,message:'  '}],['prepare',{...request,message:'A'.repeat(4001)}],
    ['prepare',{...request,task_type:'transfer'}],['prepare',{...request,confirmed:true}],
    ['prepare',{...request,message:'a\u202eb'}],
    ['submit',{request_id:draft.request_id,message:'Something else',confirmed:true}],
    ['get',{goal_id:'../history'}],['get',{goal_id:goal,conversation_id:conversation}],['get',{}],
  ]) assert.equal((await invoke(f.client,verb,args)).isError,true);
  assert.deepEqual(f.calls,[]);
});
test('expiry and account switch are checked before and after the form',async t=>{
  for (const action of ['expire','switch']) {
    const f=await setup(t,{review:()=>{f[action]();return yes;}});
    const id=(await f.prepare()).request_id;
    assert.equal((await f.submit(id)).isError,true);
    assert.deepEqual(f.calls,[]);
    const id2=(await f.prepare()).request_id;
    f[action]();
    assert.equal((await f.submit(id2)).isError,true);
    assert.equal(f.forms.length,1);
  }
});
test('a lost response retains the request key and body even across explicit retries',async t=>{
  const f=await setup(t,{api:()=>{if(f.calls.length===1)throw Error('private upstream content');return receipt;}});
  const {request_id}=await f.prepare();
  const bad=await f.submit(request_id);
  assert.equal(bad.structuredContent.error,'outcome_unknown');
  assert.doesNotMatch(JSON.stringify(bad),/private upstream/);
  assert.equal((await f.submit(request_id)).isError,false);
  assert.deepEqual(f.calls[0],f.calls[1]);
  assert.match(f.forms[1].message,/lost/);
});
test('concurrent submission cannot open multiple forms or send twice',async t=>{
  let unlock;
  const waiting=new Promise(fn=>{unlock=fn;});
  let entered;
  const started=new Promise(fn=>{entered=fn;});
  const f=await setup(t,{review:async()=>{entered();await waiting;return yes;}});
  const {request_id}=await f.prepare();
  const first=f.submit(request_id);
  await started;
  assert.equal((await f.submit(request_id)).structuredContent.error,'already_in_progress');
  unlock();
  assert.equal((await first).isError,false);
  assert.equal(f.calls.length,1);
});
test('revoked, denied, malformed and ambiguous outcomes never count as completion',async t=>{
  for (const [status, code] of [[401,'connection_required'],[403,'account_access_unavailable'],[402,'account_access_unavailable'],[409,'outcome_unknown'],[429,'rate_limited'],[500,'outcome_unknown']]) {
    const f=await setup(t,{api:()=>{throw {isAxiosError:true,response:{status,data:{message:'do not echo'}}};}});
    const response=await f.submit((await f.prepare()).request_id);
    assert.equal(response.structuredContent.error,code);
    assert.doesNotMatch(JSON.stringify(response),/do not echo|first-account/);
  }
  const f=await setup(t,{api:()=>({...receipt,conversation_id:'',message_id:null,active_goal:null})});
  assert.equal((await f.submit((await f.prepare()).request_id)).structuredContent.error,'not_accepted');
});
test('list and detail are narrow, paginated and exclude unrelated records',async t=>{
  const f=await setup(t,{api:({path})=>path==='goals'?{goals:[saved,{...saved,goal_id:conversation}],total:2}:path==='history'?{
    conversation_id:conversation,messages:[{role:'assistant',content:'first'},{role:'user',content:'do not echo'},{role:'assistant',content:'latest'}],
  }:saved});
  const list=await f.client.callTool({name:'kallyai_list_tasks',arguments:{limit:1,offset:2}});
  assert.equal(list.structuredContent.next_offset,3);
  assert.deepEqual(f.calls[0].params,{limit:2,offset:2});
  const detail=await invoke(f.client,'get',{goal_id:goal});
  assert.equal(detail.structuredContent.goal.analysis_summary,'One answer pending');
  assert.equal(f.calls[1].path,'goals/'+goal);
  const recent=await invoke(f.client,'get',{conversation_id:conversation});
  assert.equal(recent.structuredContent.latest_reply,'latest');
  assert.deepEqual(f.calls[2].params,{conversation_id:conversation,limit:5});
  assert.doesNotMatch(JSON.stringify([list,detail,recent]),/not for delivery|do not echo/);
  assert.equal((await invoke(f.client,'get',{goal_id:conversation})).isError,true);
  assert.equal((await invoke(f.client,'get',{conversation_id:goal})).isError,true);
  for(const entry of f.calls)assert.equal(entry.body,undefined);
});

test('one lookahead row detects the last page even when total is only page length',async t=>{
  const f=await setup(t,{api:a=>({
    goals:a.params.offset===0 ? [saved,{...saved,goal_id:conversation,parent_goal_id:goal}] :
      [{...saved,goal_id:conversation,parent_goal_id:goal}],total:a.params.offset===0 ? 2 : 1,
  })});
  const get=async offset=>(await f.client.callTool({name:'kallyai_list_tasks',arguments:{limit:1,offset}})).structuredContent;
  const first=await get(0);
  assert.equal(first.next_offset,1);
  assert.equal(first.has_more,true);
  assert.equal(first.count,1);
  assert.equal(first.total,undefined);
  const last=await get(first.next_offset);
  assert.equal(last.goals[0].parent_goal_id,goal);
  assert.equal(last.has_more,false);
  assert.equal(last.next_offset,null);
});

test('a completed workflow cannot hide a failed action or leak its payload',async t=>{
  const f=await setup(t,{api:()=>({...receipt,goal_completed:true,triggered_actions:[
    {action_type:'search',success:true},{action_type:'draft',success:false,data:{note:'do not echo'}},
  ]})});
  const a=await f.submit((await f.prepare()).request_id);
  assert.equal(a.structuredContent.has_failed_actions,true);
  assert.deepEqual(a.structuredContent.actions[1],{action_type:'draft',success:false});
  assert.doesNotMatch(JSON.stringify(a),/do not echo/);
});

test('incorrect receipts and expired reviews never start new work automatically',async t=>{
  for (const broken of [{...receipt,conversation_id:goal},{...receipt,message:null},{}]) {
    const f=await setup(t,{api:()=>broken});
    const {request_id}=await f.prepare({...request,conversation_id:conversation});
    assert.equal((await f.submit(request_id)).structuredContent.error,'outcome_unknown');
    f.expire();
    assert.equal((await f.submit(request_id)).structuredContent.error,'review_unavailable');
    assert.equal(f.calls.length,1);
  }
  const f=await setup(t);
  for(let i=0;i<12;i++) assert.equal((await f.prepare()).state,'draft');
  assert.equal((await f.prepare()).error,'too_many_drafts');
  f.expire();
  assert.equal((await f.prepare()).state,'draft');
});

test('changing accounts during submit suppresses the reply and consumes the review', async t=>{
  const f=await setup(t,{api:()=>{f.switch();return receipt;}});
  const {request_id}=await f.prepare();
  const response=await f.submit(request_id);
  assert.equal(response.structuredContent.error,'connection_changed');
  assert.match(response.structuredContent.instruction,/before retrying/);
  assert.doesNotMatch(JSON.stringify(response),/Draft ready|Compare quotes|bb362a77/);
  f.switch();
  assert.equal((await f.submit(request_id)).structuredContent.error,'review_unavailable');
  assert.equal(f.calls.length,1);
});

test('a replaced connection cannot expose in-flight lists, details or history', async t=>{
  const f=await setup(t,{api:({path})=>{
    f.switch();
    if (path==='goals') return {goals:[saved]};
    if (path==='history') return {conversation_id:conversation,messages:[{role:'assistant',content:'Draft ready'}]};
    return saved;
  }});
  for (const [name,args] of [['kallyai_list_tasks',{}],['kallyai_get_task',{goal_id:goal}],['kallyai_get_task',{conversation_id:conversation}]]) {
    const response=await f.client.callTool({name,arguments:args});
    assert.equal(response.structuredContent.error,'connection_changed');
    assert.doesNotMatch(JSON.stringify(response),/Draft ready|Compare quotes|bb362a77/);
  }
});

test('real Axios serialization uses the US coordination contract and no extra fields', async t=>{
  const savedAdapter=axios.defaults.adapter;
  t.after(()=>{axios.defaults.adapter=savedAdapter;});
  const requests=[];
  axios.defaults.adapter=async config=>{
    requests.push(config);
    let data=receipt;
    if(config.url==='goals') data={goals:[saved],total:1};
    if(config.url==='history') data={conversation_id:conversation,messages:[]};
    if(config.url==='goals/'+goal) data=saved;
    return {data,status:200,statusText:'OK',headers:{},config};
  };
  const f=await setup(t,{api:requestApi});
  const {request_id}=await f.prepare();
  assert.equal((await f.submit(request_id)).structuredContent.state,'response_received');
  await f.client.callTool({name:'kallyai_list_tasks',arguments:{}});
  await invoke(f.client,'get',{goal_id:goal});
  await invoke(f.client,'get',{conversation_id:conversation});
  const prefix='https://api.kallyai.com/v1/coordination/';
  assert.deepEqual(requests.map(r=>[r.method,axios.getUri(r)]),[
    ['post',prefix+'message'],['get',prefix+'goals?limit=6&offset=0'],
    ['get',prefix+'goals/'+goal],['get',prefix+'history?conversation_id='+conversation+'&limit=5'],
  ]);
  assert.deepEqual(JSON.parse(requests[0].data),{message:request.message});
  assert.equal(requests[0].headers.get('Idempotency-Key'),'chat-v1:1780000000000:'+request_id);
  for (const r of requests) {
    assert.equal(r.headers.get('Authorization'),'Bearer first-account');
    assert.equal(r.maxRedirects,0);
    if(r.method==='get'){
      assert.equal(r.data,undefined);
      assert.equal(r.headers.get('Idempotency-Key'),undefined);
    }
  }
});
