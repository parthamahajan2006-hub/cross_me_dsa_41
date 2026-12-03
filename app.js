(function () {
  'use strict';

  const { CrossMeGame, createDefaultPeople, WEIGHT_CONFIG } = window.CrossMeDSA;

  const game = new CrossMeGame({ heavyIndex: 2, bridgeHealth: 100 });
  let isAnimating = false;
  let toastTimer = null;

  // Screens
  const homeScreen = document.getElementById('home-screen');
  const gameScreen = document.getElementById('game-screen');
  const heavySelect = document.getElementById('heavy-select');

  // HUD
  const healthValue = document.getElementById('health-value');
  const healthFill = document.getElementById('health-fill');
  const scoreValue = document.getElementById('score-value');
  const movesValue = document.getElementById('moves-value');

  // Arena
  const leftBankCrowd = document.getElementById('left-bank-crowd');
  const rightBankCrowd = document.getElementById('right-bank-crowd');
  const waitingCount = document.getElementById('waiting-count');
  const crossedCount = document.getElementById('crossed-count');
  const bridgeSpan = document.getElementById('bridge-span');
  const bridgeDamageTag = document.getElementById('bridge-damage-tag');
  const walker = document.getElementById('walker');
  const walkerAvatar = walker.querySelector('.walker-avatar');
  const walkerBadge = walker.querySelector('.walker-badge');

  // DSA panels
  const stackMeta = document.getElementById('stack-meta');
  const stackContainer = document.getElementById('stack-container');
  const queueMeta = document.getElementById('queue-meta');
  const queueContainer = document.getElementById('queue-container');
  const operationLog = document.getElementById('operation-log');

  // Action buttons
  const btnCross = document.getElementById('btn-cross');
  const btnPush = document.getElementById('btn-push');
  const btnPop = document.getElementById('btn-pop');
  const btnRear = document.getElementById('btn-rear');

  // Modals & CRUD
  const crudModal = document.getElementById('crud-modal');
  const crudCreateForm = document.getElementById('crud-create-form');
  const createIdInput = document.getElementById('create-id');
  const createNameInput = document.getElementById('create-name');
  const createWeightSelect = document.getElementById('create-weight');
  const rawQueueArray = document.getElementById('raw-queue-array');
  const rawStackArray = document.getElementById('raw-stack-array');
  const readIdInput = document.getElementById('read-id');
  const readSearchBtn = document.getElementById('read-search-btn');
  const readResult = document.getElementById('read-result');
  const crudTableBody = document.getElementById('crud-table-body');

  const resultModal = document.getElementById('result-modal');
  const resultBadge = document.getElementById('result-badge');
  const resultTitle = document.getElementById('result-title');
  const resultMessage = document.getElementById('result-message');
  const finalScore = document.getElementById('final-score');
  const finalBonus = document.getElementById('final-bonus');
  const finalHealth = document.getElementById('final-health');
  const finalMoves = document.getElementById('final-moves');
  const toastEl = document.getElementById('toast');

  function showToast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.remove('hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.add('hidden'), 2800);
  }

  function showScreen(target) {
    homeScreen.classList.toggle('active', target === 'home');
    gameScreen.classList.toggle('active', target === 'game');
  }

  function startNewGame() {
    const heavyIdx = parseInt(heavySelect.value, 10) || 2;
    game.reset(createDefaultPeople(heavyIdx), 100);
    bridgeSpan.classList.remove('collapsed', 'shake-light', 'shake-heavy');
    resultModal.classList.add('hidden');
    showScreen('game');
    render();
  }

  function render() {
    const state = game.getState();

    // Health bar
    const pct = Math.max(0, Math.min(100, Math.round((state.bridgeHealth / state.initialBridgeHealth) * 100)));
    healthValue.textContent = `${state.bridgeHealth}%`;
    healthFill.style.width = `${pct}%`;
    healthFill.classList.remove('warn', 'danger');
    if (state.bridgeHealth <= 30) {
      healthFill.classList.add('danger');
    } else if (state.bridgeHealth <= 60) {
      healthFill.classList.add('warn');
    }

    scoreValue.textContent = state.score;
    movesValue.textContent = state.moves;

    // Left bank (Queue + Stack waiting on left bank)
    const waiting = [...state.queue, ...state.stack];
    waitingCount.textContent = waiting.length;
    leftBankCrowd.innerHTML = '';
    if (waiting.length === 0) {
      leftBankCrowd.innerHTML = '<span class="meta-text">Everyone left the bank</span>';
    } else {
      waiting.forEach((p) => {
        const chip = document.createElement('div');
        chip.className = `person-chip ${p.weightType}`;
        chip.textContent = `${p.id} (${p.weightType === 'heavy' ? '50%' : '5%'})`;
        leftBankCrowd.appendChild(chip);
      });
    }

    // Right bank (Crossed)
    crossedCount.textContent = state.crossed.length;
    rightBankCrowd.innerHTML = '';
    if (state.crossed.length === 0) {
      rightBankCrowd.innerHTML = '<span class="meta-text">Waiting for arrivals...</span>';
    } else {
      state.crossed.forEach((p) => {
        const chip = document.createElement('div');
        chip.className = 'person-chip crossed';
        chip.textContent = `${p.id} ✓`;
        rightBankCrowd.appendChild(chip);
      });
    }

    // Stack (LIFO)
    stackMeta.textContent = `top = ${state.stackMeta.top} | size = ${state.stackMeta.size}/${state.stackMeta.capacity}`;
    stackContainer.innerHTML = '';
    if (state.stack.length === 0) {
      stackContainer.innerHTML = '<div class="empty-placeholder">EMPTY<br /><small>heavy waits here</small></div>';
    } else {
      state.stack.forEach((p, idx) => {
        const item = document.createElement('div');
        item.className = `stack-item ${p.weightType}`;
        const isTop = idx === state.stack.length - 1;
        const dmg = WEIGHT_CONFIG[p.weightType].damage;
        item.innerHTML = `
          <span><strong>${p.id}</strong> (${p.weightType.toUpperCase()} -${dmg}%)</span>
          ${isTop ? '<span class="pointer-badge">TOP</span>' : `<span class="pointer-badge">[${idx}]</span>`}
        `;
        stackContainer.appendChild(item);
      });
    }

    // Queue (FIFO)
    queueMeta.textContent = `front = ${state.queueMeta.front} | rear = ${state.queueMeta.rear} | size = ${state.queueMeta.size}/${state.queueMeta.capacity}`;
    queueContainer.innerHTML = '';
    if (state.queue.length === 0) {
      queueContainer.innerHTML = '<div class="empty-placeholder">QUEUE EMPTY</div>';
    } else {
      state.queue.forEach((p, idx) => {
        const node = document.createElement('div');
        const isFront = idx === 0;
        const isRear = idx === state.queue.length - 1;
        node.className = `queue-node ${p.weightType} ${isFront ? 'front-node' : ''}`;
        const dmg = WEIGHT_CONFIG[p.weightType].damage;
        node.innerHTML = `
          <div class="node-id">${p.id}</div>
          <div class="node-weight">${p.weightType === 'heavy' ? 'HEAVY 50%' : 'NORMAL 5%'}</div>
          <div class="node-ptr-row">
            ${isFront ? '<span class="pointer-badge">FRONT</span>' : ''}
            ${isRear ? '<span class="pointer-badge">REAR</span>' : ''}
          </div>
        `;
        queueContainer.appendChild(node);
      });
    }

    // Action button states
    const disabledAll = isAnimating || state.status !== 'playing';
    btnCross.disabled = disabledAll || state.queue.length === 0;
    btnPush.disabled = disabledAll || state.queue.length === 0;
    btnPop.disabled = disabledAll || state.stack.length === 0;
    btnRear.disabled = disabledAll || state.queue.length <= 1;

    // Operation Log (newest first)
    operationLog.innerHTML = '';
    [...state.history].reverse().forEach((entry) => {
      const row = document.createElement('div');
      row.className = `log-entry ${entry.op}`;
      row.innerHTML = `<span class="log-op">#${entry.step} [${entry.op}]</span>${entry.message}`;
      operationLog.appendChild(row);
    });

    // CRUD Modal live refresh if open
    if (!crudModal.classList.contains('hidden')) {
      renderCrudModal(state);
    }
  }

  function animateBridgeCrossing(res) {
    isAnimating = true;
    render();

    const { person, damage, collapsed } = res;
    walker.className = `walker ${person.weightType}`;
    walkerAvatar.textContent = person.id;
    walkerBadge.textContent = `-${damage}%`;
    walker.classList.remove('hidden');

    bridgeSpan.classList.remove('shake-light', 'shake-heavy');
    void bridgeSpan.offsetWidth; // trigger reflow for animation restart
    bridgeSpan.classList.add(person.weightType === 'heavy' ? 'shake-heavy' : 'shake-light');

    bridgeDamageTag.textContent = `-${damage}% Bridge Health`;
    bridgeDamageTag.classList.remove('show');
    void bridgeDamageTag.offsetWidth;
    bridgeDamageTag.classList.add('show');

    walker.classList.add(collapsed ? 'walking-fall' : 'walking');

    setTimeout(() => {
      walker.classList.add('hidden');
      walker.classList.remove('walking', 'walking-fall');
      if (collapsed) {
        bridgeSpan.classList.add('collapsed');
      }
      isAnimating = false;
      render();
      checkEndModal(res.state);
    }, 760);
  }

  function checkEndModal(state) {
    if (state.status === 'won') {
      resultBadge.textContent = 'VICTORY';
      resultBadge.classList.remove('lose');
      resultTitle.textContent = 'Everyone Reached the Right Bank!';
      resultMessage.textContent = state.statusReason;
      finalScore.textContent = state.score;
      finalBonus.textContent = `+${state.bonusPoints}`;
      finalHealth.textContent = `${state.bridgeHealth}%`;
      finalMoves.textContent = state.moves;
      resultModal.classList.remove('hidden');
    } else if (state.status === 'gameover') {
      resultBadge.textContent = 'GAME OVER';
      resultBadge.classList.add('lose');
      resultTitle.textContent = 'The Bridge Collapsed!';
      resultMessage.textContent = state.statusReason;
      finalScore.textContent = state.score;
      finalBonus.textContent = '0';
      finalHealth.textContent = '0%';
      finalMoves.textContent = state.moves;
      resultModal.classList.remove('hidden');
    }
  }

  function renderCrudModal(state) {
    rawQueueArray.textContent = JSON.stringify(state.queueMeta.raw.map((x) => (x ? x.id : null)));
    rawStackArray.textContent = JSON.stringify(state.stackMeta.raw.map((x) => (x ? x.id : null)));

    const waitingRows = [
      ...state.queue.map((p) => ({ ...p, location: 'Queue (FIFO)' })),
      ...state.stack.map((p) => ({ ...p, location: 'Stack (LIFO)' })),
    ];

    crudTableBody.innerHTML = '';
    if (waitingRows.length === 0) {
      crudTableBody.innerHTML = '<tr><td colspan="5" class="meta-text">No waiting travelers in Queue or Stack.</td></tr>';
      return;
    }

    waitingRows.forEach((p) => {
      const tr = document.createElement('tr');

      const tdId = document.createElement('td');
      const strongId = document.createElement('strong');
      strongId.textContent = p.id;
      tdId.appendChild(strongId);

      const tdLoc = document.createElement('td');
      tdLoc.textContent = p.location;

      const tdName = document.createElement('td');
      const nameInput = document.createElement('input');
      nameInput.type = 'text';
      nameInput.className = 'edit-name';
      nameInput.value = p.name;
      tdName.appendChild(nameInput);

      const tdWeight = document.createElement('td');
      const weightSelect = document.createElement('select');
      weightSelect.className = 'edit-weight';
      const optNorm = document.createElement('option');
      optNorm.value = 'normal';
      optNorm.textContent = 'Normal (-5%)';
      const optHeavy = document.createElement('option');
      optHeavy.value = 'heavy';
      optHeavy.textContent = 'Heavy (-50%)';
      weightSelect.append(optNorm, optHeavy);
      weightSelect.value = p.weightType;
      tdWeight.appendChild(weightSelect);

      const tdActions = document.createElement('td');
      const saveBtn = document.createElement('button');
      saveBtn.type = 'button';
      saveBtn.className = 'btn btn-secondary save-row-btn';
      saveBtn.textContent = 'Save';
      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'btn btn-danger del-row-btn';
      delBtn.textContent = 'Delete';
      tdActions.append(saveBtn, ' ', delBtn);

      tr.append(tdId, tdLoc, tdName, tdWeight, tdActions);

      saveBtn.addEventListener('click', () => {
        const res = game.updatePerson(p.id, { name: nameInput.value, weightType: weightSelect.value });
        if (!res.ok) return showToast(res.error);
        showToast(`Updated ${p.id} (${weightSelect.value})`);
        render();
      });

      delBtn.addEventListener('click', () => {
        const res = game.deletePerson(p.id);
        if (!res.ok) return showToast(res.error);
        showToast(`Deleted ${p.id} from ${res.location}`);
        render();
        checkEndModal(res.state);
      });

      crudTableBody.appendChild(tr);
    });
  }

  // Event Listeners
  document.getElementById('start-game-btn').addEventListener('click', startNewGame);
  document.getElementById('home-crud-btn').addEventListener('click', () => {
    startNewGame();
    crudModal.classList.remove('hidden');
    renderCrudModal(game.getState());
  });
  document.getElementById('back-home-btn').addEventListener('click', () => showScreen('home'));
  document.getElementById('reset-game-btn').addEventListener('click', startNewGame);
  document.getElementById('play-again-btn').addEventListener('click', startNewGame);
  document.getElementById('result-home-btn').addEventListener('click', () => {
    resultModal.classList.add('hidden');
    showScreen('home');
  });

  btnCross.addEventListener('click', () => {
    const res = game.crossBridge();
    if (!res.ok) return showToast(res.error);
    animateBridgeCrossing(res);
  });

  btnPush.addEventListener('click', () => {
    const res = game.pushToStack();
    if (!res.ok) return showToast(res.error);
    render();
  });

  btnPop.addEventListener('click', () => {
    const res = game.popFromStack();
    if (!res.ok) return showToast(res.error);
    render();
  });

  btnRear.addEventListener('click', () => {
    const res = game.moveToRear();
    if (!res.ok) return showToast(res.error);
    render();
  });

  document.getElementById('toggle-crud-btn').addEventListener('click', () => {
    crudModal.classList.remove('hidden');
    renderCrudModal(game.getState());
  });

  document.getElementById('close-crud-btn').addEventListener('click', () => {
    crudModal.classList.add('hidden');
  });

  crudCreateForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const res = game.createPerson({
      id: createIdInput.value,
      name: createNameInput.value,
      weightType: createWeightSelect.value,
    });
    if (!res.ok) return showToast(res.error);
    createIdInput.value = '';
    createNameInput.value = '';
    showToast(`Enqueued ${res.person.id} (${res.person.weightType})`);
    render();
  });

  readSearchBtn.addEventListener('click', () => {
    const id = readIdInput.value.trim();
    if (!id) {
      readResult.textContent = 'Enter a Person ID to look up.';
      return;
    }
    const found = game.readPerson(id);
    if (!found) {
      readResult.textContent = `No traveler found with ID "${id}".`;
      return;
    }
    readResult.textContent = `Found ${found.item.id} ("${found.item.name}", ${found.item.weightType}) in ${found.location.toUpperCase()} at position ${found.position ?? found.arrayIndex}.`;
  });

  // Initial render
  render();
})();
