import { test } from 'node:test';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { readFile } from 'node:fs/promises';
import { createInterface } from 'node:readline';
import assert from 'node:assert/strict';

test('HTTP legacy transport has six tools and cannot submit stdio drafts', {timeout:15000}, async t=>{
  const child=spawn(process.execPath,['dist/index.js'],{
    env:{TRANSPORT:'http',KALLYAI_HTTP_HOST:'127.0.0.1',PORT:'0',HOME:'/nonexistent'},
    stdio:['ignore','ignore','pipe'],
  });
  t.after(async()=>{
    if(child.exitCode===null && !child.signalCode){
      const ended=once(child,'exit');
      child.kill();
      await ended;
    }
  });
  const errors=createInterface({input:child.stderr});
  const [line]=await once(errors,'line');
  const port=Number(line.match(/localhost:(\d+)\/mcp/)?.[1]);
  assert.ok(port>0,line);
  const post=async(id,method,params)=>{
    const res=await fetch('http://127.0.0.1:'+port+'/mcp',{
      method:'POST',signal:AbortSignal.timeout(3000),
      headers:{'Content-Type':'application/json',Accept:'application/json, text/event-stream'},
      body:JSON.stringify({jsonrpc:'2.0',id,method,params}),
    });
    assert.equal(res.status,200);
    return res.json();
  };
  const manifest=JSON.parse(await readFile('manifest.json','utf8'));
  const init=await post(1,'initialize',{
    protocolVersion:'2025-11-25',capabilities:{elicitation:{form:{}}},clientInfo:{name:'loopback',version:'1'},
  });
  assert.equal(init.result.serverInfo.version,manifest.version);
  const list=await post(2,'tools/list',{});
  assert.deepEqual(list.result.tools.map(tool=>tool.name).sort(),[
    'kallyai_create_call','kallyai_get_call','kallyai_get_statistics',
    'kallyai_get_subscription','kallyai_get_transcript','kallyai_list_calls',
  ]);
  const denied=await post(3,'tools/call',{name:'kallyai_submit_task',arguments:{}});
  assert.ok(denied.error || denied.result?.isError);
  assert.match(JSON.stringify(denied),/not found|unknown tool/i);
});
