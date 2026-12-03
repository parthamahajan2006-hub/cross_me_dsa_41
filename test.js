/**
 * Automated Test Suite for Game 5: Cross Me (Bridge Crossing Challenge)
 * Covers:
 *  - ArrayQueue FIFO (enqueue, dequeue, peek, wrap-around, overflow/underflow)
 *  - ArrayStack LIFO (push, pop, peek, overflow/underflow)
 *  - Heavy person handling via Stack + Move to Rear
 *  - Bridge health deductions (5% normal, 50% heavy) & Game Over at 0%
 *  - Win condition, Score, and Stack Bonus Points
 *  - Full CRUD (Create, Read, Update, Delete) across Queue & Stack
 */

const assert = require('assert');
const { ArrayQueue, ArrayStack, CrossMeGame, createDefaultPeople } = require('./dsa.js');

let passed = 0;
function test(name, fn) {
  fn();
  passed += 1;
  console.log(`PASS: ${name}`);
}

test('ArrayQueue enforces FIFO order, circular wrap-around, and bounds', () => {
  const q = new ArrayQueue(3);
  assert.strictEqual(q.isEmpty(), true);
  assert.strictEqual(q.dequeue().ok, false); // underflow

  assert.strictEqual(q.enqueue('A').ok, true);
  assert.strictEqual(q.enqueue('B').ok, true);
  assert.strictEqual(q.enqueue('C').ok, true);
  assert.strictEqual(q.isFull(), true);
  assert.strictEqual(q.enqueue('D').ok, false); // overflow

  assert.strictEqual(q.dequeue().item, 'A');
  assert.strictEqual(q.enqueue('D').ok, true); // wrap-around
  assert.deepStrictEqual(q.toArray(), ['B', 'C', 'D']);
  assert.strictEqual(q.peek(), 'B');
});

test('ArrayStack enforces LIFO order and bounds', () => {
  const s = new ArrayStack(2);
  assert.strictEqual(s.isEmpty(), true);
  assert.strictEqual(s.pop().ok, false); // underflow

  assert.strictEqual(s.push('X').ok, true);
  assert.strictEqual(s.push('Y').ok, true);
  assert.strictEqual(s.isFull(), true);
  assert.strictEqual(s.push('Z').ok, false); // overflow

  assert.strictEqual(s.peek(), 'Y');
  assert.strictEqual(s.pop().item, 'Y');
  assert.strictEqual(s.pop().item, 'X');
  assert.strictEqual(s.isEmpty(), true);
});

test('Standard 7-person Cross Me: normal (-5%), heavy (-50%), Stack handling, Win & Bonus', () => {
  const game = new CrossMeGame({ heavyIndex: 2, bridgeHealth: 100 }); // P3 is heavy
  let state = game.getState();
  assert.strictEqual(state.queue.length, 7);
  assert.strictEqual(state.bridgeHealth, 100);

  // P1 & P2 cross (normal: -5% each -> 90%)
  assert.strictEqual(game.crossBridge().person.id, 'P1');
  assert.strictEqual(game.crossBridge().person.id, 'P2');
  assert.strictEqual(game.getState().bridgeHealth, 90);

  // P3 is heavy -> DEQUEUE and PUSH onto Stack
  const pushRes = game.pushToStack();
  assert.strictEqual(pushRes.ok, true);
  assert.strictEqual(pushRes.person.id, 'P3');
  assert.strictEqual(game.getState().stack.length, 1);

  // P4, P5, P6, P7 cross (normal: -5% each -> 70%)
  ['P4', 'P5', 'P6', 'P7'].forEach((expectedId) => {
    const res = game.crossBridge();
    assert.strictEqual(res.ok, true);
    assert.strictEqual(res.person.id, expectedId);
  });
  assert.strictEqual(game.getState().bridgeHealth, 70);
  assert.strictEqual(game.getState().queue.length, 0);

  // Trying to cross with empty queue while stack non-empty fails gracefully
  assert.strictEqual(game.crossBridge().ok, false);

  // POP P3 from Stack -> ENQUEUE at rear -> CROSS (-50% -> 20% health)
  const popRes = game.popFromStack();
  assert.strictEqual(popRes.ok, true);
  assert.strictEqual(popRes.person.id, 'P3');

  const finalCross = game.crossBridge();
  assert.strictEqual(finalCross.ok, true);
  assert.strictEqual(finalCross.collapsed, false);

  state = game.getState();
  assert.strictEqual(state.status, 'won');
  assert.strictEqual(state.bridgeHealth, 20);
  assert.strictEqual(state.crossed.length, 7);
  // Base score: 6*100 + 200 = 800; Stack bonus = 250; Health bonus = 20*5 = 100 -> Total 1150
  assert.strictEqual(state.bonusPoints, 350);
  assert.strictEqual(state.score, 1150);
});

test('Move to Rear rotates Queue in FIFO order', () => {
  const game = new CrossMeGame({ heavyIndex: 0, bridgeHealth: 100 });
  const r = game.moveToRear();
  assert.strictEqual(r.ok, true);
  assert.strictEqual(r.person.id, 'P1');
  assert.deepStrictEqual(
    game.getState().queue.map((p) => p.id),
    ['P2', 'P3', 'P4', 'P5', 'P6', 'P7', 'P1']
  );
});

test('Game Over triggers when bridge health reaches 0%', () => {
  const game = new CrossMeGame({
    roster: [
      { id: 'H1', name: 'Heavy 1', weightType: 'heavy' },
      { id: 'H2', name: 'Heavy 2', weightType: 'heavy' },
    ],
    bridgeHealth: 100,
  });

  const c1 = game.crossBridge();
  assert.strictEqual(c1.collapsed, false);
  assert.strictEqual(game.getState().bridgeHealth, 50);

  const c2 = game.crossBridge();
  assert.strictEqual(c2.collapsed, true);
  assert.strictEqual(game.getState().bridgeHealth, 0);
  assert.strictEqual(game.getState().status, 'gameover');
  assert.strictEqual(game.crossBridge().ok, false);
});

test('CRUD operations (Create, Read, Update, Delete) work across Queue and Stack', () => {
  const game = new CrossMeGame({ roster: createDefaultPeople(2), bridgeHealth: 100 });

  // CREATE
  const created = game.createPerson({ id: 'P8', name: 'Alice', weightType: 'normal' });
  assert.strictEqual(created.ok, true);
  assert.strictEqual(game.getState().queue.length, 8);
  // Duplicate ID rejected
  assert.strictEqual(game.createPerson({ id: 'P8', weightType: 'normal' }).ok, false);

  // READ
  const foundQ = game.readPerson('P8');
  assert.strictEqual(foundQ.location, 'queue');
  assert.strictEqual(foundQ.item.name, 'Alice');

  // Move P1 to stack to test Update & Delete in Stack as well
  assert.strictEqual(game.pushToStack().person.id, 'P1');
  assert.strictEqual(game.readPerson('P1').location, 'stack');

  // UPDATE in Queue and Stack
  assert.strictEqual(game.updatePerson('P8', { name: 'Alice Heavy', weightType: 'heavy' }).ok, true);
  assert.strictEqual(game.readPerson('P8').item.weightType, 'heavy');
  assert.strictEqual(game.updatePerson('P1', { weightType: 'heavy' }).ok, true);
  assert.strictEqual(game.readPerson('P1').item.weightType, 'heavy');

  // DELETE in Queue and Stack
  assert.strictEqual(game.deletePerson('P8').ok, true);
  assert.strictEqual(game.readPerson('P8'), null);
  assert.strictEqual(game.deletePerson('P1').ok, true);
  assert.strictEqual(game.readPerson('P1'), null);
  assert.strictEqual(game.getState().stack.length, 0);
  assert.strictEqual(game.getState().queue.length, 6);
});

console.log(`\nAll ${passed} test suites passed!`);
