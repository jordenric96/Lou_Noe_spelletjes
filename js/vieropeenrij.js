// VIEROPEENRIJ.JS - KINDVRIENDELIJKE FULL-SCREEN WIZARD + FIREBASE SAVE
console.log("4-op-een-rij geladen (Wizard)...");

let c4State = {
    winsNeeded: 3,
    p1: { name: '', emoji: '🌟', img: '', color: '#F44336', wins: 0 },
    p2: { name: '', emoji: '🌟', img: '', color: '#2196F3', wins: 0 },
    board: [],
    currentPlayer: 1,
    gameActive: false,
    isDropping: false
};

let c4Wiz = {
    step: 1, // 1: doel, 2: P1 naam, 3: P1 kleur, 4: P1 chip, 5: P2 naam, 6: P2 kleur, 7: P2 chip, 8: start
    showCustomInput: false,
    busy: false
};

const ROWS = 6;
const COLS = 7;
const c4Colors = ['#F44336', '#E91E63', '#9C27B0', '#2196F3', '#00BCD4', '#4CAF50', '#FFC107', '#FF9800'];

const getC4Players = () => (typeof memDefaultPlayers !== 'undefined') ? memDefaultPlayers : [
    { name: 'Lou', emoji: '👦🏻' }, { name: 'Noé', emoji: '👶🏼' },
    { name: 'Oliver', emoji: '👦🏼' }, { name: 'Manon', emoji: '👧🏼' },
    { name: 'Lore', emoji: '👩🏻' }, { name: 'Jorden', emoji: '🧔🏻' },
    { name: 'Bert', emoji: '👨🏻' }, { name: 'Karen', emoji: '👱🏼‍♀️' },
    { name: 'Vince', emoji: '👩🏽‍🦱' }, { name: 'Fran', emoji: '👩🏻' }
];

function c4Esc(str) {
    return String(str).replace(/[&<>"']/g, m => ({
        '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[m]));
}

function c4Play(s) { if (typeof playSound === 'function') playSound(s); }

// --- 1. FULL-SCREEN WIZARD ---
function startConnect4() {
    c4State.winsNeeded = 3;
    c4State.p1 = { name: '', emoji: '🌟', img: '', color: '#F44336', wins: 0 };
    c4State.p2 = { name: '', emoji: '🌟', img: '', color: '#2196F3', wins: 0 };
    c4Wiz = { step: 1, showCustomInput: false, busy: false };
    c4RenderWizard();
}

function c4RenderWizard() {
    const board = document.getElementById('game-board');
    if (!board) return;

    const canFs = Boolean(document.documentElement.requestFullscreen);
    const dots = [1, 2, 3, 4, 5, 6, 7, 8].map(n =>
        `<span class="mem-wiz-dot ${n === c4Wiz.step ? 'active' : (n < c4Wiz.step ? 'done' : '')}" style="width:${n === c4Wiz.step ? 24 : 10}px; height:10px;"></span>`
    ).join('');

    let titleHTML = '';
    let bodyHTML = '';

    // STAP 1: AANTAL POTJES
    if (c4Wiz.step === 1) {
        titleHTML = 'Hoeveel keer winnen?';
        bodyHTML = `
            <div class="mem-wiz-level-grid">
                <button class="mem-wiz-level-btn" style="--btn-bg:#66BB6A" onclick="c4PickGoal(1)">
                    <span class="mem-wiz-level-big">1</span>
                    <span class="mem-wiz-level-title">1 potje</span>
                    <span class="mem-wiz-level-sub">Snel spel</span>
                </button>
                <button class="mem-wiz-level-btn" style="--btn-bg:#42A5F5" onclick="c4PickGoal(3)">
                    <span class="mem-wiz-level-big">3</span>
                    <span class="mem-wiz-level-title">Tot 3</span>
                    <span class="mem-wiz-level-sub">Normaal</span>
                </button>
                <button class="mem-wiz-level-btn" style="--btn-bg:#AB47BC" onclick="c4PickGoal(5)">
                    <span class="mem-wiz-level-big">5</span>
                    <span class="mem-wiz-level-title">Tot 5</span>
                    <span class="mem-wiz-level-sub">Kampioen! 🏆</span>
                </button>
            </div>
        `;
    }
    // STAP 2 & 5: NAMEN
    else if (c4Wiz.step === 2 || c4Wiz.step === 5) {
        const isP1 = c4Wiz.step === 2;
        titleHTML = isP1 ? 'Wie is speler 1?' : 'Wie is speler 2?';

        const cards = getC4Players().map(p => {
            const takenByP1 = !isP1 && c4State.p1.name === p.name;
            return `
                <button class="mem-wiz-player-btn ${takenByP1 ? 'picked' : ''}"
                        ${takenByP1 ? 'disabled style="opacity:0.4; cursor:default;"' : `onclick="c4PickName('${p.name}', '${p.emoji}')"`}>
                    <span class="mem-wiz-emoji">${p.emoji}</span>
                    <span class="mem-wiz-name">${p.name}</span>
                    ${takenByP1 ? '<span class="mem-wiz-check">1</span>' : ''}
                </button>
            `;
        }).join('');

        const customArea = c4Wiz.showCustomInput
            ? `<div class="mem-wiz-custom-box">
                   <input type="text" id="c4-custom-name" placeholder="Typ een naam..." maxlength="14"
                          onkeydown="if(event.key==='Enter') c4AddCustomName()">
                   <button class="mem-wiz-custom-ok" onclick="c4AddCustomName()">OK</button>
               </div>`
            : `<button class="mem-wiz-custom-toggle" onclick="c4ToggleCustom()">➕ Andere naam</button>`;

        bodyHTML = `
            <div class="mem-wiz-player-grid">${cards}</div>
            <div class="mem-wiz-custom-wrap">${customArea}</div>
        `;
    }
    // STAP 3 & 6: KLEUR
    else if (c4Wiz.step === 3 || c4Wiz.step === 6) {
        const isP1 = c4Wiz.step === 3;
        const curr = isP1 ? c4State.p1 : c4State.p2;
        titleHTML = `${curr.emoji} ${c4Esc(curr.name)}, kies jouw kleur!`;

        const dotsHTML = c4Colors.map(color => {
            const takenByP1 = !isP1 && c4State.p1.color === color;
            return `
                <button class="mem-wiz-color-btn ${takenByP1 ? 'taken' : ''}"
                        style="background:${color}"
                        ${takenByP1 ? 'disabled' : `onclick="c4PickColor('${color}')"`}>
                    ${takenByP1 ? `<span class="mem-wiz-color-owner">${c4State.p1.emoji}</span>` : ''}
                </button>
            `;
        }).join('');

        bodyHTML = `<div class="mem-wiz-color-grid">${dotsHTML}</div>`;
    }
    // STAP 4 & 7: PLAATJE (CHIP)
    else if (c4Wiz.step === 4 || c4Wiz.step === 7) {
        const isP1 = c4Wiz.step === 4;
        const curr = isP1 ? c4State.p1 : c4State.p2;
        titleHTML = `${curr.emoji} ${c4Esc(curr.name)}, kies jouw plaatje!`;

        let chipsHTML = '';
        if (typeof memThemes !== 'undefined') {
            Object.values(memThemes).forEach(t => {
                if (!t.locked && !t.isMix) {
                    for (let i = 1; i <= 5; i++) {
                        const src = `${t.path}${i}.${t.extension}`;
                        if (!isP1 && src === c4State.p1.img) continue;
                        chipsHTML += `
                            <button class="mem-wiz-chip-btn" style="background:${curr.color}"
                                    onclick="c4PickChip('${src}')">
                                <img src="${src}" loading="lazy">
                            </button>
                        `;
                    }
                }
            });
        }
        bodyHTML = `<div class="mem-wiz-chip-grid">${chipsHTML}</div>`;
    }
    // STAP 8: START SCHERM
    else {
        titleHTML = 'Klaar voor 4 op een Rij?';
        bodyHTML = `
            <div class="mem-wiz-ready">
                <div class="mem-wiz-vs-row">
                    <div class="mem-wiz-vs-card" style="--p-color:${c4State.p1.color}">
                        <div class="mem-wiz-vs-chip" style="background:${c4State.p1.color}">
                            <img src="${c4State.p1.img}">
                        </div>
                        <div class="mem-wiz-vs-name">${c4State.p1.emoji} ${c4Esc(c4State.p1.name)}</div>
                    </div>
                    <div class="mem-wiz-vs-badge">VS</div>
                    <div class="mem-wiz-vs-card" style="--p-color:${c4State.p2.color}">
                        <div class="mem-wiz-vs-chip" style="background:${c4State.p2.color}">
                            <img src="${c4State.p2.img}">
                        </div>
                        <div class="mem-wiz-vs-name">${c4State.p2.emoji} ${c4Esc(c4State.p2.name)}</div>
                    </div>
                </div>
                <div class="mem-wiz-ready-pill" style="background:#FF9800">
                    🏆 Eerst tot ${c4State.winsNeeded}
                </div>
                <button class="mem-wiz-start-btn" onclick="c4InitGame()">🚀 START!</button>
            </div>
        `;
    }

    board.innerHTML = `
        <div class="mem-wiz">
            <div class="mem-wiz-top">
                <button class="mem-wiz-back" onclick="c4WizardBack()">
                    ${c4Wiz.step === 1 ? '🏠 Menu' : '⬅️ Terug'}
                </button>
                <div class="mem-wiz-dots" style="gap:6px;">${dots}</div>
                ${canFs
                    ? `<button class="mem-wiz-fs" onclick="if(typeof memToggleFullscreen==='function') memToggleFullscreen()">⛶</button>`
                    : `<div class="mem-wiz-spacer"></div>`}
            </div>
            <div class="mem-wiz-header"><h2>${titleHTML}</h2></div>
            <div class="mem-wiz-body">${bodyHTML}</div>
        </div>
    `;

    if ((c4Wiz.step === 2 || c4Wiz.step === 5) && c4Wiz.showCustomInput) {
        const inp = document.getElementById('c4-custom-name');
        if (inp) inp.focus();
    }
}

function c4Advance(nextStep) {
    c4Wiz.busy = true;
    setTimeout(() => {
        c4Wiz.step = nextStep;
        c4Wiz.showCustomInput = false;
        c4Wiz.busy = false;
        c4RenderWizard();
    }, 200);
}

function c4PickGoal(n) {
    if (c4Wiz.busy) return;
    c4Play('pop');
    c4State.winsNeeded = n;
    c4Advance(2);
}

function c4PickName(name, emoji) {
    if (c4Wiz.busy) return;
    c4Play('pop');
    if (c4Wiz.step === 2) {
        c4State.p1.name = name;
        c4State.p1.emoji = emoji || '🌟';
        c4Advance(3);
    } else {
        c4State.p2.name = name;
        c4State.p2.emoji = emoji || '🌟';
        c4Advance(6);
    }
}

function c4ToggleCustom() {
    c4Play('click');
    c4Wiz.showCustomInput = true;
    c4RenderWizard();
}

function c4AddCustomName() {
    const inp = document.getElementById('c4-custom-name');
    if (!inp) return;
    const name = inp.value.trim();
    if (!name) return;
    if (c4Wiz.step === 5 && name.toLowerCase() === c4State.p1.name.toLowerCase()) return;
    c4PickName(name, '🌟');
}

function c4PickColor(color) {
    if (c4Wiz.busy) return;
    c4Play('pop');
    if (c4Wiz.step === 3) {
        c4State.p1.color = color;
        c4Advance(4);
    } else {
        c4State.p2.color = color;
        c4Advance(7);
    }
}

function c4PickChip(src) {
    if (c4Wiz.busy) return;
    c4Play('pop');
    if (c4Wiz.step === 4) {
        c4State.p1.img = src;
        c4Advance(5);
    } else {
        c4State.p2.img = src;
        c4Advance(8);
    }
}

function c4WizardBack() {
    if (c4Wiz.busy) return;
    c4Play('click');
    if (c4Wiz.step === 1) { location.reload(); return; }
    c4Wiz.step--;
    c4Wiz.showCustomInput = false;
    c4RenderWizard();
}

// --- 2. GAME ---
function c4InitGame() {
    c4Play('win');
    c4State.board = Array(COLS).fill(null).map(() => Array(ROWS).fill(0));
    c4State.gameActive = true;
    c4State.isDropping = false;
    c4State.currentPlayer = 1;
    renderGame();
}

function renderGame() {
    const boardDiv = document.getElementById('game-board');

    const makeScore = (p) => {
        let h = '<div class="psc-chips-row">';
        for (let i = 0; i < c4State.winsNeeded; i++) {
            const cls = i < p.wins ? 'score-token earned' : 'score-token';
            h += `<div class="${cls}" style="background:${p.color}"><img src="${p.img}"></div>`;
        }
        h += '</div>';
        return h;
    };

    let chipsHTML = '';
    for (let r = ROWS - 1; r >= 0; r--) {
        for (let c = 0; c < COLS; c++) {
            const val = c4State.board[c][r];
            let content = '';
            if (val === 1) content = `<img src="${c4State.p1.img}" class="slotted-chip" style="background:${c4State.p1.color}; --chip-color:${c4State.p1.color}">`;
            if (val === 2) content = `<img src="${c4State.p2.img}" class="slotted-chip" style="background:${c4State.p2.color}; --chip-color:${c4State.p2.color}">`;
            chipsHTML += `<div id="slot-${c}-${r}" style="width:100%;height:100%;display:flex;align-items:center;justify-content:center;">${content}</div>`;
        }
    }

    let maskHTML = '';
    for (let r = ROWS - 1; r >= 0; r--) { for (let c = 0; c < COLS; c++) { maskHTML += `<div class="c4-slot"></div>`; } }
    let clicksHTML = '';
    for (let c = 0; c < COLS; c++) { const leftPct = c * 14.28; clicksHTML += `<div class="column-clicker" style="left:${leftPct}%" onclick="c4Drop(${c})"></div>`; }

    boardDiv.innerHTML = `
        <div class="c4-game-container">
            <div class="player-score-card top ${c4State.currentPlayer === 1 ? 'active-turn' : ''}" style="--p-color:${c4State.p1.color}">
                <div class="pz-name" style="color:${c4State.p1.color}">${c4State.p1.emoji} ${c4Esc(c4State.p1.name)}</div>
                ${makeScore(c4State.p1)}
            </div>

            <div class="board-area">
                <div class="board-wrapper" id="board-visual">
                    <div class="chips-layer">${chipsHTML}</div>
                    <div class="c4-grid-mask">${maskHTML}</div>
                    <div class="click-layer">${clicksHTML}</div>
                </div>
                <button class="tool-btn" style="width:auto; margin-top:10px;" onclick="startConnect4()">⬅ Stoppen</button>
            </div>

            <div class="player-score-card bottom ${c4State.currentPlayer === 2 ? 'active-turn' : ''}" style="--p-color:${c4State.p2.color}">
                ${makeScore(c4State.p2)}
                <div class="pz-name" style="color:${c4State.p2.color}">${c4State.p2.emoji} ${c4Esc(c4State.p2.name)}</div>
            </div>
        </div>
    `;
}

function c4Drop(col) {
    if (!c4State.gameActive || c4State.isDropping) return;
    let row = -1;
    for (let r = 0; r < ROWS; r++) { if (c4State.board[col][r] === 0) { row = r; break; } }
    if (row === -1) { c4Play('error'); return; }

    c4State.isDropping = true;
    const targetSlot = document.getElementById(`slot-${col}-${row}`);
    const gridRect = document.getElementById('board-visual').getBoundingClientRect();
    const slotRect = targetSlot.getBoundingClientRect();
    const endTop = slotRect.top - gridRect.top;
    const endLeft = slotRect.left - gridRect.left;

    const p = c4State.currentPlayer === 1 ? c4State.p1 : c4State.p2;
    const animChip = document.createElement('div');
    animChip.className = 'game-chip';
    animChip.style.width = slotRect.width + 'px';
    animChip.style.height = slotRect.height + 'px';
    animChip.style.left = endLeft + 'px';
    animChip.style.background = p.color;
    animChip.style.setProperty('--chip-color', p.color);
    animChip.innerHTML = `<img src="${p.img}" style="width:100%;height:100%;border-radius:50%;object-fit:cover;">`;
    const animation = animChip.animate([{ top: '-60px' }, { top: endTop + 'px' }], { duration: 400, easing: 'cubic-bezier(0.5, 0, 0.75, 0)' });
    document.getElementById('board-visual').appendChild(animChip);

    animation.onfinish = () => {
        c4Play('click');
        animChip.remove();
        c4State.board[col][row] = c4State.currentPlayer;
        const winResult = c4CheckWin(col, row);

        if (winResult) {
            renderGame();
            c4HighlightWinners(winResult);
            setTimeout(c4Win, 1000);
        } else if (c4CheckDraw()) {
            renderGame();
            alert("Gelijkspel!");
            setTimeout(c4InitGame, 1000);
        } else {
            c4State.currentPlayer = c4State.currentPlayer === 1 ? 2 : 1;
            renderGame();
            c4State.isDropping = false;
        }
    };
}

function c4CheckWin(c, r) {
    const p = c4State.board[c][r];
    const dirs = [[[0, 1]], [[1, 0]], [[1, 1]], [[1, -1]]];
    for (let d of dirs) {
        let winningCells = [{ c, r }];
        for (let side of [-1, 1]) {
            let dc = d[0][0] * side, dr = d[0][1] * side, nc = c + dc, nr = r + dr;
            while (nc >= 0 && nc < COLS && nr >= 0 && nr < ROWS && c4State.board[nc][nr] === p) {
                winningCells.push({ c: nc, r: nr });
                nc += dc; nr += dr;
            }
        }
        if (winningCells.length >= 4) return winningCells;
    }
    return null;
}

function c4HighlightWinners(cells) {
    cells.forEach(pos => {
        const slot = document.getElementById(`slot-${pos.c}-${pos.r}`);
        if (slot) {
            const img = slot.querySelector('img');
            if (img) img.classList.add('winning-chip');
        }
    });
    if (typeof memFireConfetti === 'function') memFireConfetti();
}

function c4CheckDraw() { return c4State.board.every(c => c[ROWS - 1] !== 0); }

function c4Win() {
    c4Play('victory');
    const p = c4State.currentPlayer === 1 ? c4State.p1 : c4State.p2;
    p.wins++;
    renderGame();
    c4State.isDropping = true;

    if (p.wins >= c4State.winsNeeded) {
        if (typeof saveDuelResult === 'function') {
            saveDuelResult('vieropeenrij', c4State.p1.name, c4State.p2.name, p.name, {});
        }
        setTimeout(() => { if (typeof showWinnerModal === 'function') showWinnerModal(p.name); }, 500);
    } else {
        setTimeout(() => {
            c4State.gameActive = true;
            c4State.isDropping = false;
            c4InitGame();
        }, 1500);
    }
}
