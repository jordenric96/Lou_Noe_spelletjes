// SIMON.JS - KINDVRIENDELIJKE FULL-SCREEN WIZARD + FIREBASE EDITIE
console.log("Simon.js geladen (Wizard)...");

let simonState = {
    sequence: [],
    playerSequence: [],
    level: 0,
    isActive: false,
    theme: 'bluey',
    currentPlayer: null,
    currentEmoji: '🌟',
    seqInterval: null,
    roundTimeout: null,
    frequencies: [329.63, 261.63, 220.00, 164.81]
};

let simonWiz = {
    step: 1, // 1: speler, 2: thema, 3: start
    showCustomInput: false,
    busy: false
};

const getSimonThemes = () => (typeof memThemes !== 'undefined') ? memThemes : {
    'mario':   { label: 'Mario',   path: 'assets/images/memory/mario/',   extension: 'png', locked: false },
    'pokemon': { label: 'Pokémon', path: 'assets/images/memory/pokemon/', extension: 'png', locked: false }
};

const getSimonPlayers = () => (typeof memDefaultPlayers !== 'undefined') ? memDefaultPlayers : [
    { name: 'Lou', emoji: '👦🏻' }, { name: 'Noé', emoji: '👶🏼' },
    { name: 'Oliver', emoji: '👦🏼' }, { name: 'Manon', emoji: '👧🏼' },
    { name: 'Lore', emoji: '👩🏻' }, { name: 'Jorden', emoji: '🧔🏻' },
    { name: 'Bert', emoji: '👨🏻' }, { name: 'Karen', emoji: '👱🏼‍♀️' },
    { name: 'Vince', emoji: '👩🏽‍🦱' }, { name: 'Fran', emoji: '👩🏻' }
];

function simonEsc(str) {
    return String(str).replace(/[&<>"']/g, m => ({
        '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[m]));
}

function simonPlay(s) { if (typeof playSound === 'function') playSound(s); }

// --- 1. FULL-SCREEN WIZARD ---
function startSimonGame() {
    stopSimonGame();
    simonState.currentPlayer = null;
    simonState.currentEmoji = '🌟';

    const themes = getSimonThemes();
    if (!themes[simonState.theme] || themes[simonState.theme].isMix) {
        simonState.theme = Object.keys(themes).find(k => !themes[k].isMix && !themes[k].locked) || 'mario';
    }

    simonWiz = { step: 1, showCustomInput: false, busy: false };
    simonRenderWizard();
}

function simonRenderWizard() {
    const board = document.getElementById('game-board');
    if (!board) return;

    const canFs = Boolean(document.documentElement.requestFullscreen);
    const dots = [1, 2, 3].map(n =>
        `<span class="mem-wiz-dot ${n === simonWiz.step ? 'active' : (n < simonWiz.step ? 'done' : '')}"></span>`
    ).join('');

    let titleHTML = '';
    let bodyHTML = '';

    if (simonWiz.step === 1) {
        titleHTML = 'Wie speelt er Simon?';
        const cards = getSimonPlayers().map(p => `
            <button class="mem-wiz-player-btn ${simonState.currentPlayer === p.name ? 'picked' : ''}"
                    onclick="simonPickPlayer('${p.name}', '${p.emoji}')">
                <span class="mem-wiz-emoji">${p.emoji}</span>
                <span class="mem-wiz-name">${p.name}</span>
            </button>
        `).join('');

        const customArea = simonWiz.showCustomInput
            ? `<div class="mem-wiz-custom-box">
                   <input type="text" id="simon-custom-name" placeholder="Typ een naam..." maxlength="14"
                          onkeydown="if(event.key==='Enter') simonAddCustomPlayer()">
                   <button class="mem-wiz-custom-ok" onclick="simonAddCustomPlayer()">OK</button>
               </div>`
            : `<button class="mem-wiz-custom-toggle" onclick="simonToggleCustom()">➕ Andere naam</button>`;

        bodyHTML = `
            <div class="mem-wiz-player-grid">${cards}</div>
            <div class="mem-wiz-custom-wrap">${customArea}</div>
        `;
    } else if (simonWiz.step === 2) {
        titleHTML = 'Welke plaatjes wil je?';
        const themes = getSimonThemes();
        const themeCards = Object.keys(themes).filter(k => !themes[k].isMix && !themes[k].locked).map(key => {
            const t = themes[key];
            const label = t.label || (key.charAt(0).toUpperCase() + key.slice(1));
            const cover = `${t.path}cover.png`;
            const fallback = `${t.path}1.${t.extension || 'png'}`;
            return `
                <button class="mem-wiz-theme-btn ${simonState.theme === key ? 'selected' : ''}"
                        onclick="simonPickTheme('${key}', this)">
                    <div class="mem-wiz-theme-img">
                        <img src="${cover}" alt="${label}" onerror="this.src='${fallback}'">
                    </div>
                    <div class="mem-wiz-theme-label">${label}</div>
                </button>
            `;
        }).join('');

        bodyHTML = `<div class="mem-wiz-theme-grid">${themeCards}</div>`;
    } else {
        const themes = getSimonThemes();
        const t = themes[simonState.theme];
        const label = t.label || simonState.theme;
        titleHTML = 'Klaar om te spelen?';

        bodyHTML = `
            <div class="mem-wiz-ready">
                <div class="mem-wiz-ready-theme">
                    <img src="${t.path}cover.png" alt="${label}" onerror="this.src='${t.path}1.${t.extension || 'png'}'">
                    <span>${label}</span>
                </div>
                <div class="mem-wiz-ready-players">
                    <div class="mem-wiz-ready-pill" style="background:#AB47BC">
                        ${simonState.currentEmoji} ${simonEsc(simonState.currentPlayer)}
                    </div>
                </div>
                <button class="mem-wiz-start-btn" onclick="initSimon()">💡 START!</button>
            </div>
        `;
    }

    board.innerHTML = `
        <div class="mem-wiz">
            <div class="mem-wiz-top">
                <button class="mem-wiz-back" onclick="simonWizardBack()">
                    ${simonWiz.step === 1 ? '🏠 Menu' : '⬅️ Terug'}
                </button>
                <div class="mem-wiz-dots">${dots}</div>
                ${canFs
                    ? `<button class="mem-wiz-fs" onclick="if(typeof memToggleFullscreen==='function') memToggleFullscreen()">⛶</button>`
                    : `<div class="mem-wiz-spacer"></div>`}
            </div>
            <div class="mem-wiz-header"><h2>${titleHTML}</h2></div>
            <div class="mem-wiz-body">${bodyHTML}</div>
        </div>
    `;

    if (simonWiz.step === 1 && simonWiz.showCustomInput) {
        const inp = document.getElementById('simon-custom-name');
        if (inp) inp.focus();
    }
}

function simonPickPlayer(name, emoji) {
    if (simonWiz.busy) return;
    simonPlay('pop');
    simonWiz.busy = true;
    simonState.currentPlayer = name;
    simonState.currentEmoji = emoji || '🌟';
    simonWiz.showCustomInput = false;
    setTimeout(() => {
        simonWiz.step = 2;
        simonWiz.busy = false;
        simonRenderWizard();
    }, 200);
}

function simonToggleCustom() {
    simonPlay('click');
    simonWiz.showCustomInput = true;
    simonRenderWizard();
}

function simonAddCustomPlayer() {
    const inp = document.getElementById('simon-custom-name');
    if (!inp) return;
    const name = inp.value.trim();
    if (name) simonPickPlayer(name, '🌟');
}

function simonPickTheme(key, btn) {
    if (simonWiz.busy) return;
    simonPlay('pop');
    simonWiz.busy = true;
    simonState.theme = key;
    document.querySelectorAll('.mem-wiz-theme-btn').forEach(b => b.classList.remove('selected'));
    if (btn) btn.classList.add('selected');
    setTimeout(() => {
        simonWiz.step = 3;
        simonWiz.busy = false;
        simonRenderWizard();
    }, 220);
}

function simonWizardBack() {
    if (simonWiz.busy) return;
    simonPlay('click');
    if (simonWiz.step === 1) { location.reload(); return; }
    simonWiz.step--;
    simonWiz.showCustomInput = false;
    simonRenderWizard();
}

// --- 2. GAME LOGICA ---
function initSimon() {
    stopSimonGame();
    simonPlay('win');
    const board = document.getElementById('game-board');
    const themes = getSimonThemes();
    const t = themes[simonState.theme];
    const ext = t.extension || 'png';

    let buttons = '';
    for (let i = 0; i < 4; i++) {
        const imgSrc = `${t.path}${i + 1}.${ext}`;
        buttons += `
            <button class="simon-btn" id="sb-${i}" onclick="handleClick(${i})">
                <div style="position:absolute; top:10%; left:10%; width:80%; height:80%;
                            background-image:url('${imgSrc}');
                            background-size:contain; background-repeat:no-repeat; background-position:center;
                            opacity:0.85;"></div>
            </button>`;
    }

    board.innerHTML = `
        <div class="simon-container">
            <div class="simon-info">
                <div class="simon-score">Level: <span id="s-score">1</span></div>
                <div class="simon-message" id="s-msg">Let op!</div>
            </div>
            <div class="simon-board">${buttons}</div>
            <button class="tool-btn" style="margin-top:20px; width:auto;" onclick="startSimonGame()">⬅ Stoppen</button>
        </div>
    `;

    simonState.sequence = [];
    simonState.level = 0;
    simonState.roundTimeout = setTimeout(nextRound, 900);
}

function nextRound() {
    simonState.level++;
    simonState.playerSequence = [];
    simonState.isActive = false;

    const scoreEl = document.getElementById('s-score');
    const msgEl = document.getElementById('s-msg');
    if (!scoreEl || !msgEl) return;

    scoreEl.innerText = simonState.level;
    msgEl.innerText = "Kijk goed...";

    simonState.sequence.push(Math.floor(Math.random() * 4));
    playSequence();
}

function playSequence() {
    let i = 0;
    if (simonState.seqInterval) clearInterval(simonState.seqInterval);
    simonState.seqInterval = setInterval(() => {
        activateButton(simonState.sequence[i]);
        i++;
        if (i >= simonState.sequence.length) {
            clearInterval(simonState.seqInterval);
            simonState.seqInterval = null;
            simonState.isActive = true;
            const msgEl = document.getElementById('s-msg');
            if (msgEl) msgEl.innerText = "Jij!";
        }
    }, 800);
}

function activateButton(index) {
    const btn = document.getElementById(`sb-${index}`);
    if (btn) {
        btn.classList.add('lit');
        playSimonTone(index);
        setTimeout(() => btn.classList.remove('lit'), 400);
    }
}

function handleClick(index) {
    if (!simonState.isActive) return;

    activateButton(index);
    simonState.playerSequence.push(index);

    const currentStep = simonState.playerSequence.length - 1;
    if (simonState.playerSequence[currentStep] !== simonState.sequence[currentStep]) {
        gameOver();
        return;
    }

    if (simonState.playerSequence.length === simonState.sequence.length) {
        simonState.isActive = false;
        const msgEl = document.getElementById('s-msg');
        if (msgEl) msgEl.innerText = "Goed zo!";
        simonState.roundTimeout = setTimeout(nextRound, 1000);
    }
}

function gameOver() {
    stopSimonGame();
    const msgEl = document.getElementById('s-msg');
    if (msgEl) msgEl.innerText = "Fout!";

    if (typeof audioCtx !== 'undefined') {
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.connect(gain); gain.connect(audioCtx.destination);
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(150, audioCtx.currentTime);
        gain.gain.setValueAtTime(0.3, audioCtx.currentTime);
        gain.gain.linearRampToValueAtTime(0, audioCtx.currentTime + 0.3);
        osc.start(); osc.stop(audioCtx.currentTime + 0.3);
    }

    const finalScore = Math.max(0, simonState.level - 1);

    if (typeof saveSoloScore === 'function') {
        saveSoloScore('simon', simonState.currentPlayer, 'normal', null, finalScore);
    }

    setTimeout(() => {
        if (typeof showWinnerModal === 'function') {
            showWinnerModal(simonState.currentPlayer, {
                rank: null,
                time: "Level " + finalScore,
                clicks: "Simon"
            });
        }
    }, 1000);
}

function playSimonTone(index) {
    if (typeof audioCtx === 'undefined') return;
    if (audioCtx.state === 'suspended') audioCtx.resume();

    const osc = audioCtx.createOscillator();
    const gainNode = audioCtx.createGain();

    osc.connect(gainNode);
    gainNode.connect(audioCtx.destination);

    const freq = simonState.frequencies[index] || 440;
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, audioCtx.currentTime);

    gainNode.gain.setValueAtTime(0, audioCtx.currentTime);
    gainNode.gain.linearRampToValueAtTime(0.3, audioCtx.currentTime + 0.05);
    gainNode.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.4);

    osc.start(audioCtx.currentTime);
    osc.stop(audioCtx.currentTime + 0.4);
}

function stopSimonGame() {
    simonState.isActive = false;
    if (simonState.seqInterval) { clearInterval(simonState.seqInterval); simonState.seqInterval = null; }
    if (simonState.roundTimeout) { clearTimeout(simonState.roundTimeout); simonState.roundTimeout = null; }
}
