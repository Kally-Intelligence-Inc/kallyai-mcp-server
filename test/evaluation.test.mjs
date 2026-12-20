import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';

test('ten independent workshop answers can be checked using only the two read tools', async t => {
  const client = new Client({name:'evaluation-check',version:'1'});
  t.after(() => client.close());
  await client.connect(new StdioClientTransport({
    command:process.execPath, args:['test/evaluation-server.mjs'], env:{HOME:'/nonexistent'}, stderr:'pipe',
  }));
  const {tools} = await client.listTools();
  assert.deepEqual(tools.map(t=>t.name).sort(), ['kallyai_get_task','kallyai_list_tasks']);
  assert.ok(tools.every(t=>t.annotations.readOnlyHint));
  const rows=[];
  let offset=0;
  do {
    const {structuredContent: page}=await client.callTool({name:'kallyai_list_tasks',arguments:{limit:3,offset}});
    for (const {goal_id} of page.goals) {
      const {structuredContent: {goal}}=await client.callTool({name:'kallyai_get_task',arguments:{goal_id}});
      rows.push(goal);
    }
    offset=page.next_offset;
  } while (offset!==null);
  assert.equal(rows.length,9);
  const info=name=>rows.find(r=>r.description.endsWith(name)).analysis_summary;
  const dollars=name=>[...info(name).matchAll(/\$(\d+)/g)].map(m=>Number(m[1]));
  const total=name=>dollars(name).reduce((a,b)=>a+b);
  const number=name=>Number(info(name).match(/\d+/)[0]);
  const cedar=total('Cedar room'),river=total('River room');
  assert.match(info('Late attendance update'), /Three of the original guests cancelled/);
  const attending=number('Early attendance')-3;
  const eligible=['Cedar room','River room'].filter(name=>number(name)>=attending && info(name).includes('confirmed step-free'));
  assert.equal(eligible.length,1);
  assert.match(info('Lakeside room inquiry'),/least expensive.*No message sent/);
  assert.match(info('speakers, Jo'),/12:30 Eastern.*one hour behind/);
  assert.match(info('speakers, Mika'),/09:00 Pacific.*two hours ahead/);
  const jo=(number('speakers, Jo')-1)*60+30, mika=(number('speakers, Mika')+2)*60;
  const [perGuest, delivery]=dollars('Snack quote, Acres');
  const snacks=Math.min(attending*perGuest+delivery,attending*total('Snack quote, Woods'));
  const name=eligible[0].split(' ')[0];
  const answers=[cedar<river?'Cedar':'River',Math.abs(cedar-river),name,Math.abs(jo-mika),
    mika===660?'Mika':'Jo',attending,number('Cedar room')-attending,snacks,total(eligible[0])+snacks,name];
  const questions=await readFile('test/evaluation.xml','utf8');
  assert.equal(new Set([...questions.matchAll(/<question>([^<]+)<\/question>/g)].map(m=>m[1])).size,10);
  assert.deepEqual([...questions.matchAll(/<answer>([^<]+)<\/answer>/g)].map(m=>m[1]),answers.map(String));
});
