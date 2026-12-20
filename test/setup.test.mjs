import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readSignInCallback } from '../dist/cli/setup.js';

const state = 'synthetic-state';
const target = '/?state=synthetic-state&access_token=test-a&refresh_token=test-b&expires_in=3600';

test('a complete CLI loopback return is bound to the outstanding browser visit', () => {
  assert.deepEqual(readSignInCallback('GET', target, state), {
    state, access_token: 'test-a', refresh_token: 'test-b', expires_in: 3600,
  });
  assert.equal(readSignInCallback('GET', target, 'new-visit'), null);
  assert.equal(readSignInCallback('POST', target, state), null);
  for (const path of ['/', '/favicon.ico', '/other'+target, target+'&state=another',
    target+'&access_token=other', target+'&refresh_token=other',
    target.replace('3600', '3600more'), target.replace('3600', '-1')]) {
    assert.equal(readSignInCallback('GET', path, state), null);
  }
});

test('missing credentials and denied sign-ins return only a generic failure', () => {
  for (const path of ['/?state='+state+'&access_token=test-a',target+'&error=example-private-reason']) {
    const result = readSignInCallback('GET', path, state);
    assert.ok(result.error);
    assert.equal(result.state, state);
    assert.doesNotMatch(JSON.stringify(result), /private-reason|test-a|test-b/);
  }
});
