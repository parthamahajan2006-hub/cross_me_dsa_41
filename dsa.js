/**
 * Game 5: Cross Me (Bridge Crossing Challenge)
 * Core Data Structures (Array-backed Queue & Stack) + Game Engine + CRUD
 *
 * Implemented using explicit fixed-capacity arrays and index pointers
 * (no Array.prototype.push / pop / shift shortcuts) to demonstrate
 * textbook FIFO Queue (circular array) and LIFO Stack operations.
 */

(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.CrossMeDSA = factory();
  }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const WEIGHT_CONFIG = {
    normal: { type: 'normal', label: 'Normal', damage: 5, points: 100, units: 1 },
    heavy: { type: 'heavy', label: 'Heavy', damage: 50, points: 200, units: 2 },
  };

  /**
   * Circular Array-backed Queue (FIFO)
   */
  class ArrayQueue {
    constructor(capacity = 16) {
      this.capacity = capacity;
      this.items = new Array(capacity).fill(null);
      this.front = 0;
      this.rear = -1;
      this.count = 0;
    }

    isEmpty() {
      return this.count === 0;
    }

    isFull() {
      return this.count === this.capacity;
    }

    size() {
      return this.count;
    }

    enqueue(item) {
      if (this.isFull()) {
        return { ok: false, error: `Queue overflow: maximum capacity (${this.capacity}) reached.` };
      }
      this.rear = (this.rear + 1) % this.capacity;
      this.items[this.rear] = item;
      this.count += 1;
      return { ok: true, item, index: this.rear };
    }

    dequeue() {
      if (this.isEmpty()) {
        return { ok: false, error: 'Queue underflow: queue is empty.' };
      }
      const index = this.front;
      const item = this.items[index];
      this.items[index] = null;
      this.front = (this.front + 1) % this.capacity;
      this.count -= 1;
      if (this.count === 0) {
        this.front = 0;
        this.rear = -1;
      }
      return { ok: true, item, index };
    }

    peek() {
      if (this.isEmpty()) return null;
      return this.items[this.front];
    }

    toArray() {
      const result = [];
      for (let i = 0; i < this.count; i++) {
        const idx = (this.front + i) % this.capacity;
        result.push(this.items[idx]);
      }
      return result;
    }

    findById(id) {
      for (let i = 0; i < this.count; i++) {
        const idx = (this.front + i) % this.capacity;
        if (this.items[idx] && this.items[idx].id === id) {
          return { item: this.items[idx], position: i, arrayIndex: idx };
        }
      }
      return null;
    }

    updateById(id, updater) {
      const found = this.findById(id);
      if (!found) return null;
      this.items[found.arrayIndex] = updater(found.item);
      return this.items[found.arrayIndex];
    }

    deleteById(id) {
      if (this.isEmpty()) return null;
      let removed = null;
      const kept = [];
      const current = this.toArray();
      for (let i = 0; i < current.length; i++) {
        if (current[i].id === id && removed === null) {
          removed = current[i];
        } else {
          kept.push(current[i]);
        }
      }
      if (!removed) return null;
      this.clear();
      for (let i = 0; i < kept.length; i++) {
        this.enqueue(kept[i]);
      }
      return removed;
    }

    clear() {
      this.items = new Array(this.capacity).fill(null);
      this.front = 0;
      this.rear = -1;
      this.count = 0;
    }
  }

  /**
   * Array-backed Stack (LIFO)
   */
  class ArrayStack {
    constructor(capacity = 16) {
      this.capacity = capacity;
      this.items = new Array(capacity).fill(null);
      this.top = -1;
    }

    isEmpty() {
      return this.top === -1;
    }

    isFull() {
      return this.top === this.capacity - 1;
    }

    size() {
      return this.top + 1;
    }

    push(item) {
      if (this.isFull()) {
        return { ok: false, error: `Stack overflow: maximum capacity (${this.capacity}) reached.` };
      }
      this.top += 1;
      this.items[this.top] = item;
      return { ok: true, item, index: this.top };
    }

    pop() {
      if (this.isEmpty()) {
        return { ok: false, error: 'Stack underflow: stack is empty.' };
      }
      const index = this.top;
      const item = this.items[index];
      this.items[index] = null;
      this.top -= 1;
      return { ok: true, item, index };
    }

    peek() {
      if (this.isEmpty()) return null;
      return this.items[this.top];
    }

    /**
     * Returns items ordered from bottom (0) to top (this.top)
     */
    toArray() {
      const result = [];
      for (let i = 0; i <= this.top; i++) {
        result.push(this.items[i]);
      }
      return result;
    }

    findById(id) {
      for (let i = 0; i <= this.top; i++) {
        if (this.items[i] && this.items[i].id === id) {
          return { item: this.items[i], arrayIndex: i };
        }
      }
      return null;
    }

    updateById(id, updater) {
      const found = this.findById(id);
      if (!found) return null;
      this.items[found.arrayIndex] = updater(found.item);
      return this.items[found.arrayIndex];
    }

    deleteById(id) {
      if (this.isEmpty()) return null;
      let removed = null;
      const kept = [];
      for (let i = 0; i <= this.top; i++) {
        if (this.items[i].id === id && removed === null) {
          removed = this.items[i];
        } else {
          kept.push(this.items[i]);
        }
      }
      if (!removed) return null;
      this.clear();
      for (let i = 0; i < kept.length; i++) {
        this.push(kept[i]);
      }
      return removed;
    }

    clear() {
      this.items = new Array(this.capacity).fill(null);
      this.top = -1;
    }
  }

  function createDefaultPeople(heavyPosition = 2) {
    // 7 people P1..P7; by default P3 (index 2) is heavy so player must decide order
    const people = [];
    for (let i = 1; i <= 7; i++) {
      const isHeavy = i - 1 === heavyPosition;
      people.push({
        id: `P${i}`,
        name: `Person ${i}`,
        weightType: isHeavy ? 'heavy' : 'normal',
      });
    }
    return people;
  }

  class CrossMeGame {
    constructor(options = {}) {
      this.capacity = options.capacity || 16;
      this.initialBridgeHealth = options.bridgeHealth ?? 100;
      this.queue = new ArrayQueue(this.capacity);
      this.stack = new ArrayStack(this.capacity);
      this.crossed = [];
      this.bridgeHealth = this.initialBridgeHealth;
      this.score = 0;
      this.bonusPoints = 0;
      this.moves = 0;
      this.heavyDeferredCount = 0;
      this.stackPushCount = 0;
      this.stackPopCount = 0;
      this.rearMoveCount = 0;
      this.status = 'playing'; // 'playing' | 'won' | 'gameover'
      this.statusReason = '';
      this.history = [];
      this.nextIdNumber = 8;

      const initialRoster = options.roster || createDefaultPeople(options.heavyIndex ?? 2);
      this.reset(initialRoster, options.bridgeHealth ?? 100);
    }

    reset(roster = createDefaultPeople(2), bridgeHealth = 100) {
      this.queue.clear();
      this.stack.clear();
      this.crossed = [];
      this.bridgeHealth = bridgeHealth;
      this.initialBridgeHealth = bridgeHealth;
      this.score = 0;
      this.bonusPoints = 0;
      this.moves = 0;
      this.heavyDeferredCount = 0;
      this.stackPushCount = 0;
      this.stackPopCount = 0;
      this.rearMoveCount = 0;
      this.status = 'playing';
      this.statusReason = '';
      this.history = [];

      let maxNum = 0;
      for (const p of roster) {
        const person = {
          id: String(p.id).trim(),
          name: p.name ? String(p.name).trim() : String(p.id).trim(),
          weightType: p.weightType === 'heavy' ? 'heavy' : 'normal',
        };
        const match = /^P(\d+)$/i.exec(person.id);
        if (match) {
          maxNum = Math.max(maxNum, parseInt(match[1], 10));
        }
        this.queue.enqueue(person);
      }
      this.nextIdNumber = Math.max(maxNum + 1, roster.length + 1);
      this._log('INIT', `Initialized bridge (${this.bridgeHealth}%) with ${this.queue.size()} people in Queue (FIFO).`);
      return this.getState();
    }

    _log(op, message, meta = {}) {
      const entry = {
        step: this.history.length + 1,
        op,
        message,
        bridgeHealth: this.bridgeHealth,
        score: this.score,
        queueSize: this.queue.size(),
        stackSize: this.stack.size(),
        crossedCount: this.crossed.length,
        ...meta,
      };
      this.history.push(entry);
      return entry;
    }

    _getWeightInfo(person) {
      return WEIGHT_CONFIG[person.weightType] || WEIGHT_CONFIG.normal;
    }

    _checkWinCondition() {
      if (this.status === 'gameover') return;
      if (this.queue.isEmpty() && this.stack.isEmpty() && this.crossed.length > 0) {
        this.status = 'won';
        // Calculate stack efficiency & bridge preservation bonus
        let stackBonus = 0;
        if (this.heavyDeferredCount > 0) {
          // Reward efficient stack handling of heavy travelers
          const redundantOps = Math.max(0, this.stackPushCount - this.heavyDeferredCount) + this.rearMoveCount;
          stackBonus = Math.max(50, 250 - redundantOps * 25);
        }
        const healthBonus = this.bridgeHealth * 5;
        this.bonusPoints = stackBonus + healthBonus;
        this.score += this.bonusPoints;
        this.statusReason = `All ${this.crossed.length} people reached the right bank safely!`;
        this._log('WIN', `${this.statusReason} Bonus: +${this.bonusPoints} pts (Stack: +${stackBonus}, Health: +${healthBonus}).`);
      }
    }

    // ------------------------------------------------------------
    // Core Game Operations (Cross, Push, Pop, Move to Rear)
    // ------------------------------------------------------------

    crossBridge() {
      if (this.status !== 'playing') {
        return { ok: false, error: `Game is already over (${this.status}). Reset to play again.` };
      }
      if (this.queue.isEmpty()) {
        if (!this.stack.isEmpty()) {
          return {
            ok: false,
            error: 'Queue is empty! Pop the waiting person from the Stack (LIFO) back into the Queue first.',
          };
        }
        return { ok: false, error: 'No one is left in the Queue to cross.' };
      }

      const deq = this.queue.dequeue();
      const person = deq.item;
      const info = this._getWeightInfo(person);
      this.moves += 1;

      const healthBefore = this.bridgeHealth;
      const healthAfter = Math.max(0, healthBefore - info.damage);
      this.bridgeHealth = healthAfter;

      if (healthAfter <= 0) {
        this.status = 'gameover';
        this.statusReason = `${person.id} (${info.label}, -${info.damage}%) collapsed the bridge! Bridge health reached 0%.`;
        this._log('GAMEOVER', this.statusReason, { person, damage: info.damage, healthBefore, healthAfter });
        return {
          ok: true,
          action: 'CROSS',
          person,
          damage: info.damage,
          healthBefore,
          healthAfter,
          collapsed: true,
          state: this.getState(),
        };
      }

      // Crossing succeeded
      this.crossed.push({ ...person, damageTaken: info.damage });
      this.score += info.points;

      // Track whether heavy person crossed after normal people (bonus eligibility)
      if (person.weightType === 'heavy') {
        const normalRemaining = this.queue.toArray().some((p) => p.weightType === 'normal')
          || this.stack.toArray().some((p) => p.weightType === 'normal');
        if (!normalRemaining && this.stackPushCount > 0) {
          this.heavyDeferredCount += 1;
        }
      }

      this._log(
        'CROSS',
        `DEQUEUE ${person.id} (${info.label}) -> Crossed bridge (-${info.damage}% health, +${info.points} pts).`,
        { person, damage: info.damage, healthBefore, healthAfter }
      );

      this._checkWinCondition();

      return {
        ok: true,
        action: 'CROSS',
        person,
        damage: info.damage,
        healthBefore,
        healthAfter,
        collapsed: false,
        state: this.getState(),
      };
    }

    pushToStack() {
      if (this.status !== 'playing') {
        return { ok: false, error: `Game is already over (${this.status}). Reset to play again.` };
      }
      if (this.queue.isEmpty()) {
        return { ok: false, error: 'Queue is empty: nobody at front to push onto the Stack.' };
      }
      if (this.stack.isFull()) {
        return { ok: false, error: 'Stack overflow: Stack is full.' };
      }

      const deq = this.queue.dequeue();
      const pushRes = this.stack.push(deq.item);
      if (!pushRes.ok) {
        // rollback
        this.queue.enqueue(deq.item);
        return pushRes;
      }

      this.moves += 1;
      this.stackPushCount += 1;
      const person = deq.item;
      const info = this._getWeightInfo(person);
      this._log('PUSH', `DEQUEUE ${person.id} (${info.label}) -> PUSH onto Stack (top = ${this.stack.top}).`, { person });

      return {
        ok: true,
        action: 'PUSH',
        person,
        state: this.getState(),
      };
    }

    popFromStack() {
      if (this.status !== 'playing') {
        return { ok: false, error: `Game is already over (${this.status}). Reset to play again.` };
      }
      if (this.stack.isEmpty()) {
        return { ok: false, error: 'Stack underflow: Stack is empty.' };
      }
      if (this.queue.isFull()) {
        return { ok: false, error: 'Queue overflow: cannot enqueue popped person.' };
      }

      const popRes = this.stack.pop();
      const enqRes = this.queue.enqueue(popRes.item);
      if (!enqRes.ok) {
        this.stack.push(popRes.item);
        return enqRes;
      }

      this.moves += 1;
      this.stackPopCount += 1;
      const person = popRes.item;
      const info = this._getWeightInfo(person);
      this._log(
        'POP',
        `POP ${person.id} (${info.label}) from Stack -> ENQUEUE at rear of Queue (rear = ${this.queue.rear}).`,
        { person }
      );

      return {
        ok: true,
        action: 'POP',
        person,
        state: this.getState(),
      };
    }

    moveToRear() {
      if (this.status !== 'playing') {
        return { ok: false, error: `Game is already over (${this.status}). Reset to play again.` };
      }
      if (this.queue.isEmpty()) {
        return { ok: false, error: 'Queue is empty: nobody at front to move to rear.' };
      }
      if (this.queue.size() === 1) {
        const sole = this.queue.peek();
        return {
          ok: false,
          error: `${sole.id} is the only person in the Queue; moving to rear has no effect.`,
        };
      }

      const deq = this.queue.dequeue();
      this.queue.enqueue(deq.item);
      this.moves += 1;
      this.rearMoveCount += 1;
      const person = deq.item;
      this._log('REAR', `DEQUEUE ${person.id} -> ENQUEUE at rear of Queue (FIFO rotation).`, { person });

      return {
        ok: true,
        action: 'REAR',
        person,
        state: this.getState(),
      };
    }

    // ------------------------------------------------------------
    // CRUD Operations on People (Queue & Stack)
    // ------------------------------------------------------------

    /** CREATE: Add a new person to the rear of the Queue (ENQUEUE) */
    createPerson(payload = {}) {
      const id = payload.id && String(payload.id).trim()
        ? String(payload.id).trim()
        : `P${this.nextIdNumber++}`;

      if (this.readPerson(id)) {
        return { ok: false, error: `Duplicate ID "${id}": a person with this ID already exists.` };
      }

      const weightType = payload.weightType === 'heavy' ? 'heavy' : 'normal';
      const person = {
        id,
        name: payload.name && String(payload.name).trim() ? String(payload.name).trim() : id,
        weightType,
      };

      const res = this.queue.enqueue(person);
      if (!res.ok) return res;

      if (this.status === 'won') {
        // Re-open game if user adds a new traveler after winning
        this.status = 'playing';
        this.statusReason = '';
      }

      this._log('CREATE', `ENQUEUE new person ${person.id} (${this._getWeightInfo(person).label}) at rear of Queue.`, {
        person,
      });
      return { ok: true, person, state: this.getState() };
    }

    /** READ: Retrieve a person by ID across Queue, Stack, or Crossed bank */
    readPerson(id) {
      const qFound = this.queue.findById(id);
      if (qFound) return { location: 'queue', ...qFound };
      const sFound = this.stack.findById(id);
      if (sFound) return { location: 'stack', ...sFound };
      const cIdx = this.crossed.findIndex((p) => p.id === id);
      if (cIdx !== -1) return { location: 'crossed', item: this.crossed[cIdx], position: cIdx };
      return null;
    }

    /** READ: Return full snapshot of Queue, Stack, Bridge, and Score */
    getState() {
      return {
        status: this.status,
        statusReason: this.statusReason,
        bridgeHealth: this.bridgeHealth,
        initialBridgeHealth: this.initialBridgeHealth,
        score: this.score,
        bonusPoints: this.bonusPoints,
        moves: this.moves,
        queue: this.queue.toArray(),
        queueMeta: {
          front: this.queue.front,
          rear: this.queue.rear,
          size: this.queue.size(),
          capacity: this.queue.capacity,
          raw: [...this.queue.items],
        },
        stack: this.stack.toArray(),
        stackMeta: {
          top: this.stack.top,
          size: this.stack.size(),
          capacity: this.stack.capacity,
          raw: [...this.stack.items],
        },
        crossed: [...this.crossed],
        history: [...this.history],
      };
    }

    /** UPDATE: Modify a waiting person's name or weightType in Queue or Stack */
    updatePerson(id, updates = {}) {
      const applyUpdate = (existing) => ({
        ...existing,
        name: updates.name !== undefined && String(updates.name).trim()
          ? String(updates.name).trim()
          : existing.name,
        weightType: updates.weightType === 'heavy' || updates.weightType === 'normal'
          ? updates.weightType
          : existing.weightType,
      });

      let updated = this.queue.updateById(id, applyUpdate);
      let location = 'queue';
      if (!updated) {
        updated = this.stack.updateById(id, applyUpdate);
        location = 'stack';
      }
      if (!updated) {
        const inCrossed = this.crossed.find((p) => p.id === id);
        if (inCrossed) {
          return { ok: false, error: `Cannot update ${id}: already crossed the bridge.` };
        }
        return { ok: false, error: `Person "${id}" not found in Queue or Stack.` };
      }

      this._log('UPDATE', `Updated ${updated.id} in ${location} -> weight=${updated.weightType}, name="${updated.name}".`, {
        person: updated,
      });
      return { ok: true, location, person: updated, state: this.getState() };
    }

    /** DELETE: Remove a waiting person from Queue or Stack */
    deletePerson(id) {
      let removed = this.queue.deleteById(id);
      let location = 'queue';
      if (!removed) {
        removed = this.stack.deleteById(id);
        location = 'stack';
      }
      if (!removed) {
        const inCrossed = this.crossed.find((p) => p.id === id);
        if (inCrossed) {
          return { ok: false, error: `Cannot delete ${id}: already crossed the bridge.` };
        }
        return { ok: false, error: `Person "${id}" not found in Queue or Stack.` };
      }

      this._log('DELETE', `Removed ${removed.id} (${removed.weightType}) from ${location}.`, { person: removed });
      this._checkWinCondition();
      return { ok: true, location, person: removed, state: this.getState() };
    }
  }

  return {
    WEIGHT_CONFIG,
    ArrayQueue,
    ArrayStack,
    CrossMeGame,
    createDefaultPeople,
  };
});
