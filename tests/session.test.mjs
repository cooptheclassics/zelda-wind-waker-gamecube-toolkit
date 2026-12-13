// Synthetic regression tests for The Legend of Zelda: The Wind Waker co-op session adapter.
import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { createSession } from '../src/session.mjs';

describe('session lifecycle', () => {
  test('start creates an active session', () => {
    const session = createSession();
    assert.equal(session.state, 'idle');
    assert.ok(session.start('host-1'));
    assert.equal(session.state, 'active');
    assert.equal(session.playerCount, 1);
  });

  test('end terminates the session', () => {
    const session = createSession();
    session.start('host-1');
    assert.ok(session.end());
    assert.equal(session.state, 'ended');
  });
});

describe('player management', () => {
  test('players can join and leave', () => {
    const session = createSession();
    session.start('host-1');
    const result = session.join('guest-1');
    assert.ok(result.success);
    assert.equal(session.playerCount, 2);
    session.leave('guest-1');
    assert.equal(session.playerCount, 1);
  });

  test('party capacity is enforced', () => {
    const session = createSession({ capacity: 2 });
    session.start('host-1');
    session.join('guest-1');
    const result = session.join('guest-2');
    assert.ok(!result.success);
    assert.equal(result.reason, 'party-full');
  });
});

describe('host migration', () => {
  test('host leaves and first player becomes host', () => {
    const session = createSession();
    session.start('host-1');
    session.join('guest-1');
    session.leave('host-1');
    assert.equal(session.hostId, 'guest-1');
  });
});

describe('ready state', () => {
  test('all ready returns true', () => {
    const session = createSession();
    session.start('host-1');
    session.join('guest-1');
    session.setReady('host-1');
    assert.ok(session.setReady('guest-1'));
  });
});
