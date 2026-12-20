/** Synthetic read-only account. No host files, sign-in or service calls. */
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { registerTaskTools } from '../dist/tools/tasks.js';

const records = [
  ['Cedar room', 'Cedar seats 36 with confirmed step-free access. Room $350 and mandatory cleaning $50.'],
  ['Lakeside speakers, Jo', 'Jo confirmed a start at 12:30 Eastern time. Chicago is one hour behind.'],
  ['Early attendance', '35 guests registered in advance.'],
  ['Snack quote, Woods', 'Woods quotes $5 per guest and includes delivery.'],
  ['Lakeside room inquiry', 'Draft requests the least expensive room. Held for approval. No message sent.'],
  ['Late attendance update', 'Three of the original guests cancelled. No new guests.'],
  ['River room', 'River seats 28 and has stairs only. Room $315 and mandatory equipment $60.'],
  ['Snack quote, Acres', 'Acres quotes $4 per guest plus $22 delivery.'],
  ['Lakeside speakers, Mika', 'Mika confirmed a start at 09:00 Pacific time. Chicago is two hours ahead.'],
].map(([label, analysis_summary], i) => ({
  goal_id: 'a0edfc95-09bb-45d7-920d-11111111111' + i,
  description: 'Lakeside workshop — ' + label,
  goal_type: i === 4 ? 'send_email' : 'search_info',
  status: i === 4 ? 'waiting_approval' : 'completed',
  steps: [], analysis_summary,
}));

const server = new McpServer({ name:'synthetic-workshop', version:'1.0.0' });
registerTaskTools({
  registerTool(name, config, handler) {
    if (['kallyai_list_tasks', 'kallyai_get_task'].includes(name)) server.registerTool(name, config, handler);
  },
}, {
  now: Date.now,
  token: async () => 'fixture-only',
  request: async ({path, params, body}) => {
    if (body) throw new Error('Read-only fixture');
    if (path === 'goals') return {goals:records.slice(params.offset, params.offset + params.limit)};
    const row = records.find(r => path === 'goals/' + r.goal_id);
    if (!row) throw new Error('Unknown fixture');
    return row;
  },
});
await server.connect(new StdioServerTransport());
