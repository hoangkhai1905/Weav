import assert from 'node:assert/strict';
import test from 'node:test';
import { friendlyErrorAction, friendlyErrorKind } from './friendlyError.ts';

test('a step stopped mid-call is uncertain and offers no automatic fix', () => {
  assert.equal(friendlyErrorKind('OUTCOME_UNKNOWN'), 'uncertain');
  assert.equal(friendlyErrorAction('uncertain'), 'none');
});

test('interrupted and exhausted recoveries are temporary', () => {
  assert.equal(friendlyErrorKind('WORKER_INTERRUPTED'), 'temporary');
  assert.equal(friendlyErrorKind('RECOVERY_EXHAUSTED'), 'temporary');
});

test('the gateway write-timeout code stays temporary', () => {
  assert.equal(friendlyErrorKind('UPSTREAM_TIMEOUT_OUTCOME_UNKNOWN'), 'temporary');
});
