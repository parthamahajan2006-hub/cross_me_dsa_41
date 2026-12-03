#!/usr/bin/env node
/**
 * Menu-Driven Console Program for Game 5: Cross Me (Bridge Crossing Challenge)
 * Demonstrates:
 *  - Array-backed Queue (FIFO) & Stack (LIFO)
 *  - Full CRUD (Create, Read, Update, Delete) on waiting travelers
 *  - Step-by-step outputs for every operation
 */

const readline = require('readline/promises');
const { stdin: input, stdout: output } = require('process');
const { CrossMeGame, createDefaultPeople } = require('./dsa.js');

function formatPerson(p) {
  const tag = p.weightType === 'heavy' ? 'HEAVY:-50%' : 'NORMAL:-5%';
  return `${p.id}(${tag})`;
}

function renderState(game) {
  const s = game.getState();
  const barLen = 20;
  const filled = Math.round((s.bridgeHealth / s.initialBridgeHealth) * barLen);
  const bar = '#'.repeat(Math.max(0, filled)) + '-'.repeat(Math.max(0, barLen - filled));

  console.log('\n' + '='.repeat(68));
  console.log(` CROSS ME (Bridge Crossing Challenge) | Status: ${s.status.toUpperCase()}`);
  console.log('='.repeat(68));
  console.log(` Bridge Health : [${bar}] ${s.bridgeHealth}% / ${s.initialBridgeHealth}%`);
  console.log(` Score         : ${s.score} pts (Bonus: ${s.bonusPoints} pts) | Moves: ${s.moves}`);
  console.log('-'.repeat(68));

  const qStr = s.queue.length
    ? s.queue.map((p, i) => (i === 0 ? `[FRONT] ${formatPerson(p)}` : formatPerson(p))).join(' -> ')
    : 'EMPTY';
  console.log(` QUEUE (FIFO)  [front=${s.queueMeta.front}, rear=${s.queueMeta.rear}, size=${s.queueMeta.size}/${s.queueMeta.capacity}]`);
  console.log(`   ${qStr}`);

  const stackDisplay = s.stack.length
    ? [...s.stack].reverse().map((p, idx) => (idx === 0 ? `[TOP] ${formatPerson(p)}` : `      ${formatPerson(p)}`)).join('\n   ')
    : 'EMPTY (heavy waits here)';
  console.log(` STACK (LIFO)  [top=${s.stackMeta.top}, size=${s.stackMeta.size}/${s.stackMeta.capacity}]`);
  console.log(`   ${stackDisplay}`);

  const rightBank = s.crossed.length ? s.crossed.map((p) => p.id).join(', ') : 'None yet';
  console.log(` RIGHT BANK    : ${rightBank} (${s.crossed.length} crossed)`);
  if (s.statusReason) {
    console.log(` NOTICE        : ${s.statusReason}`);
  }
  console.log('='.repeat(68));
}

function printResult(res) {
  if (!res.ok) {
    console.log(`\n[ERROR] ${res.error}`);
    return;
  }
  const latest = res.state.history[res.state.history.length - 1];
  if (latest) {
    console.log(`\n[${latest.op}] ${latest.message}`);
  }
}

function runDemo() {
  console.log('*** RUNNING AUTOMATED DEMONSTRATION OF CRUD + QUEUE/STACK GAMEPLAY ***');
  const game = new CrossMeGame({ heavyIndex: 2, bridgeHealth: 100 }); // P3 is Heavy
  renderState(game);

  console.log('\n--- 1. CRUD: READ person P3 ---');
  console.log('Read P3:', game.readPerson('P3'));

  console.log('\n--- 2. CRUD: CREATE person P8 (Normal) ---');
  printResult(game.createPerson({ id: 'P8', name: 'Traveler 8', weightType: 'normal' }));

  console.log('\n--- 3. CRUD: UPDATE person P8 -> Heavy ---');
  printResult(game.updatePerson('P8', { name: 'Traveler 8 Updated', weightType: 'heavy' }));

  console.log('\n--- 4. CRUD: DELETE person P8 (restore 7-person challenge) ---');
  printResult(game.deletePerson('P8'));
  renderState(game);

  console.log('\n--- 5. GAMEPLAY: P1 & P2 cross (FIFO) ---');
  printResult(game.crossBridge()); // P1
  printResult(game.crossBridge()); // P2
  renderState(game);

  console.log('\n--- 6. HEAVY PERSON AT FRONT (P3): DEQUEUE & PUSH TO STACK ---');
  printResult(game.pushToStack()); // P3 -> Stack
  renderState(game);

  console.log('\n--- 7. LET NORMAL PEOPLE (P4..P7) CROSS ---');
  printResult(game.crossBridge()); // P4
  printResult(game.crossBridge()); // P5
  printResult(game.crossBridge()); // P6
  printResult(game.crossBridge()); // P7
  renderState(game);

  console.log('\n--- 8. POP HEAVY PERSON (P3) FROM STACK -> ENQUEUE AT REAR -> CROSS ---');
  printResult(game.popFromStack()); // P3 back to Queue
  printResult(game.crossBridge());  // P3 crosses safely!
  renderState(game);

  console.log('\n--- 9. GAME OVER DEMO: Two heavy people collapse bridge ---');
  const doomGame = new CrossMeGame({
    roster: [
      { id: 'H1', name: 'Heavy 1', weightType: 'heavy' },
      { id: 'H2', name: 'Heavy 2', weightType: 'heavy' },
    ],
    bridgeHealth: 100,
  });
  printResult(doomGame.crossBridge()); // -50% -> 50%
  printResult(doomGame.crossBridge()); // -50% -> 0% -> Game Over
  renderState(doomGame);
}

async function runInteractive() {
  const rl = readline.createInterface({ input, output });
  const game = new CrossMeGame({ heavyIndex: 2, bridgeHealth: 100 });

  console.log('\nWelcome to Game 5: Cross Me (Bridge Crossing Challenge) — DSA CLI');
  renderState(game);

  let running = true;
  while (running) {
    console.log('\nMAIN MENU:');
    console.log('  1. Cross Bridge (DEQUEUE front -> cross)');
    console.log('  2. Push to Stack (DEQUEUE front -> PUSH onto Stack)');
    console.log('  3. Pop from Stack (POP top -> ENQUEUE at rear)');
    console.log('  4. Move to Rear (DEQUEUE front -> ENQUEUE at rear)');
    console.log('  5. CRUD Menu (Create / Read / Update / Delete Person)');
    console.log('  6. View Internal Arrays & Operation History');
    console.log('  7. Reset Game (choose heavy person position)');
    console.log('  0. Exit');

    const choice = (await rl.question('\nEnter choice: ')).trim();

    switch (choice) {
      case '1':
        printResult(game.crossBridge());
        renderState(game);
        break;
      case '2':
        printResult(game.pushToStack());
        renderState(game);
        break;
      case '3':
        printResult(game.popFromStack());
        renderState(game);
        break;
      case '4':
        printResult(game.moveToRear());
        renderState(game);
        break;
      case '5': {
        console.log('\nCRUD SUBMENU:');
        console.log('  a. CREATE - Enqueue new person');
        console.log('  b. READ   - Search person by ID / view all');
        console.log('  c. UPDATE - Edit person name or weight (normal/heavy)');
        console.log('  d. DELETE - Remove person from Queue or Stack');
        const sub = (await rl.question('Select CRUD action (a/b/c/d): ')).trim().toLowerCase();

        if (sub === 'a') {
          const id = (await rl.question('Enter ID (leave blank for auto e.g. P8): ')).trim();
          const name = (await rl.question('Enter Name (optional): ')).trim();
          const wt = (await rl.question('Weight (normal / heavy) [normal]: ')).trim().toLowerCase();
          printResult(game.createPerson({ id: id || undefined, name: name || undefined, weightType: wt === 'heavy' ? 'heavy' : 'normal' }));
          renderState(game);
        } else if (sub === 'b') {
          const id = (await rl.question('Enter Person ID to inspect (or blank for full state): ')).trim();
          if (id) {
            const found = game.readPerson(id);
            console.log(found ? found : `Person "${id}" not found.`);
          } else {
            renderState(game);
          }
        } else if (sub === 'c') {
          const id = (await rl.question('Enter Person ID to update: ')).trim();
          const name = (await rl.question('New Name (leave blank to keep): ')).trim();
          const wt = (await rl.question('New Weight (normal / heavy, blank to keep): ')).trim().toLowerCase();
          printResult(
            game.updatePerson(id, {
              name: name || undefined,
              weightType: wt === 'heavy' || wt === 'normal' ? wt : undefined,
            })
          );
          renderState(game);
        } else if (sub === 'd') {
          const id = (await rl.question('Enter Person ID to delete: ')).trim();
          printResult(game.deletePerson(id));
          renderState(game);
        } else {
          console.log('Invalid CRUD option.');
        }
        break;
      }
      case '6': {
        const s = game.getState();
        console.log('\nInternal Queue Array:', JSON.stringify(s.queueMeta.raw.map((x) => (x ? x.id : null))));
        console.log('Internal Stack Array:', JSON.stringify(s.stackMeta.raw.map((x) => (x ? x.id : null))));
        console.log('\nOperation History:');
        s.history.forEach((h) => console.log(`  #${h.step} [${h.op}] ${h.message}`));
        break;
      }
      case '7': {
        const posStr = (await rl.question('Which person (1-7) should be HEAVY? [3]: ')).trim();
        const pos = Math.min(7, Math.max(1, parseInt(posStr || '3', 10) || 3));
        game.reset(createDefaultPeople(pos - 1), 100);
        console.log(`\nGame reset with P${pos} as HEAVY.`);
        renderState(game);
        break;
      }
      case '0':
        running = false;
        console.log('Exiting Cross Me CLI. Goodbye!');
        break;
      default:
        console.log('Invalid menu choice. Please choose 0-7.');
    }
  }

  rl.close();
}

if (process.argv.includes('--demo')) {
  runDemo();
} else {
  runInteractive().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
