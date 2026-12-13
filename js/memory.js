// MEMORY.JS - KINDVRIENDELIJKE FULL-SCREEN WIZARD + FIREBASE EDITIE
console.log("Memory.js geladen...");

let memoryState = {
    theme: 'boerderij',
    gridSize: 30,
    playerNames: [],
    currentPlayerIndex: 0,
    scores: {},
    maxStreaks: {},
    cards: [],
    flippedCards: [],
    lockBoard: false,
    matchedPairs: 0,
    currentTurnStreak: 0
};

let memWizard = {
    step: 1,              // 1: aantal, 2: namen, 3: kleuren, 4: thema, 5: start
    playerCount: 1,
    selectedPlayers: [],  // [{ name, emoji, color }]
    colorPickIndex: 0,
    showCustomInput: false,
    busy: false
};

const memDefaultPlayers = [
    { name: 'Lou',    emoji: '👦🏻' },
    { name: 'Noé',    emoji: '👶🏼' },
    { name: 'Oliver', emoji: '👦🏼' },
    { name: 'Manon',  emoji: '👧🏼' },
    { name: 'Lore',   emoji: '👩🏻' },
    { name: 'Jorden', emoji: '🧔🏻' },
    { name: 'Bert',   emoji: '👨🏻' },
    { name: 'Karen',  emoji: '👱🏼‍♀️' },
    { name: 'Vince',  emoji: '👩🏽‍🦱' },
    { name: 'Fran',   emoji: '👩🏻' }
];

const memPalette = [
    '#F44336', '#E91E63', '#9C27B0', '#673AB7',
    '#3F51B5', '#2196F3', '#00BCD4', '#009688',
    '#4CAF50', '#8BC34A', '#FFC107', '#FF9800'
];

// THEMA'S (bestaande mappenstructuur behouden)
const memThemes = {
    'boerderij':   { label: 'Boerderij',    locked: false, extension: 'png', path: 'assets/images/memory/boerderij/' },
    'mario':       { label: 'Mario',        locked: false, extension: 'png', path: 'assets/images/memory/mario/' },
    'pokemon':     { label: 'Pokémon',      locked: false, extension: 'png', path: 'assets/images/memory/pokemon/' },
    'studio100':   { label: 'Studio 100',   locked: false, extension: 'png', path: 'assets/images/memory/studio100/' },
    'marvel':      { label: 'Marvel',       locked: false, extension: 'png', path: 'assets/images/memory/marvel/' },
    'dino':        { label: 'Dino',         locked: false, extension: 'png', path: 'assets/images/memory/dino/' },
    'sonic':       { label: 'Sonic',        locked: false, extension: 'png', path: 'assets/images/memory/natuur/' },
    'cars':        { label: 'Cars',         locked: false, extension: 'png', path: 'assets/images/memory/beroepen/' },
    'toystory':    { label: 'Toy Story',    locked: false, extension: 'png', path: 'assets/images/memory/toystory/' },
    'wildedieren': { label: 'Wilde dieren', locked: false, extension: 'png', path: 'assets/images/memory/wildedieren/' },
    'ijsjes':      { label: 'IJsjes',       locked: false, extension: 'png', path: 'assets/images/memory/ijsjes/' },
    'hotwheels':   { label: 'Hot Wheels',   locked: false, extension: 'png', path: 'assets/images/memory/hotwheels/' },
      'Bluey':   { label: 'Bluey',   locked: false, extension: 'png', path: 'assets/images/memory/Bluey/' },
    'mix':         { label: 'Mix',          locked: false, extension: 'png', path: '', isMix: true }
};

const mixCoverIcon = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'%3E%3Ccircle cx='50' cy='50' r='45' fill='%23FF9800' stroke='white' stroke-width='5'/%3E%3Ctext x='50' y='70' font-family='Arial' font-size='60' font-weight='bold' fill='white' text-anchor='middle'%3E?%3C/text%3E%3C/svg%3E";

// --- HULPFUNCTIES ---
function memEscapeHtml(str) {
    return String(str).replace(/[&<>"']/g, m => ({
        '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[m]));
}

function memShuffle(array) {
    const arr = array.slice();
    for (let i = arr.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
}

function memPlay(sound) {
    if (typeof playSound === 'function') playSound(sound);
}

function memToggleFullscreen() {
    if (!document.fullscreenElement && document.documentElement.requestFullscreen) {
        document.documentElement.requestFullscreen().catch(() => {});
    } else if (document.fullscreenElement && document.exitFullscreen) {
        document.exitFullscreen().catch(() => {});
    }
}

function memFireConfetti() {
    const colors = ['#FF5252', '#4CAF50', '#2196F3', '#FFD740', '#E040FB', '#00E5FF'];
    for (let i = 0; i < 90; i++) {
        const conf = document.createElement('div');
        conf.style.position = 'fixed';
        conf.style.width = '12px';
        conf.style.height = '12px';
        conf.style.backgroundColor = colors[Math.floor(Math.random() * colors.length)];
        conf.style.left = Math.random() * 100 + 'vw';
        conf.style.top = '-15px';
        conf.style.zIndex = '9999';
        conf.style.borderRadius = '50%';
        conf.style.pointerEvents = 'none';
        conf.style.transform = `rotate(${Math.random() * 360}deg)`;
        const duration = Math.random() * 2 + 1.2;
        conf.style.transition = `top ${duration}s linear, transform ${duration}s linear`;
        document.body.appendChild(conf);
        setTimeout(() => {
            conf.style.top = '110vh';
            conf.style.transform = `rotate(${Math.random() * 720}deg)`;
        }, 50);
        setTimeout(() => conf.remove(), duration * 1000 + 100);
    }
}

// --- 1. FULL-SCREEN STAPPENPLAN (WIZARD) ---
function startMemorySetup() {
    window.removeEventListener('resize', memHandleResize);

    memWizard = {
        step: 1,
        playerCount: 1,
        selectedPlayers: [],
        colorPickIndex: 0,
        showCustomInput: false,
        busy: false
    };

    memRenderWizard();
}

function memRenderWizard() {
    const board = document.getElementById('game-board');
    if (!board) return;

    const canFullscreen = Boolean(document.documentElement.requestFullscreen);
    const stepDots = [1, 2, 3, 4, 5].map(n => {
        const cls = n === memWizard.step ? 'active' : (n < memWizard.step ? 'done' : '');
        return `<span class="mem-wiz-dot ${cls}"></span>`;
    }).join('');

    let titleHTML = '';
    let subHTML = '';
    let bodyHTML = '';

    // STAP 1: AANTAL SPELERS
    if (memWizard.step === 1) {
        titleHTML = 'Met hoeveel spelen we?';
        const options = [
            { count: 1, icons: '🧒',         label: '1 speler',  bg: '#42A5F5' },
            { count: 2, icons: '🧒🧒',       label: '2 spelers', bg: '#66BB6A' },
            { count: 3, icons: '🧒🧒🧒',     label: '3 spelers', bg: '#FFA726' },
            { count: 4, icons: '🧒🧒🧒🧒',   label: '4 spelers', bg: '#AB47BC' }
        ];

        bodyHTML = `
            <div class="mem-wiz-count-grid">
                ${options.map(o => `
                    <button class="mem-wiz-count-btn" style="--btn-bg:${o.bg}" onclick="memPickPlayerCount(${o.count})">
                        <span class="mem-wiz-count-num">${o.count}</span>
                        <span class="mem-wiz-count-icons">${o.icons}</span>
                        <span class="mem-wiz-count-label">${o.label}</span>
                    </button>
                `).join('')}
            </div>
        `;
    }

    // STAP 2: NAMEN KIEZEN
    else if (memWizard.step === 2) {
        const currentNum = Math.min(memWizard.selectedPlayers.length + 1, memWizard.playerCount);
        titleHTML = memWizard.playerCount === 1
            ? 'Wie gaat er spelen?'
            : `Wie is speler ${currentNum}?`;

        // Toon slots bovenaan als er meerdere spelers zijn
        if (memWizard.playerCount > 1) {
            let slots = [];
            for (let i = 0; i < memWizard.playerCount; i++) {
                const p = memWizard.selectedPlayers[i];
                if (p) {
                    slots.push(`<div class="mem-wiz-slot filled">${p.emoji} ${memEscapeHtml(p.name)}</div>`);
                } else {
                    slots.push(`<div class="mem-wiz-slot ${i === memWizard.selectedPlayers.length ? 'current' : ''}">?</div>`);
                }
            }
            subHTML = `<div class="mem-wiz-slots">${slots.join('')}</div>`;
        }

        const cards = memDefaultPlayers.map(p => {
            const picked = memWizard.selectedPlayers.some(sp => sp.name === p.name);
            return `
                <button class="mem-wiz-player-btn ${picked ? 'picked' : ''}" onclick="memPickPlayerName('${p.name}', '${p.emoji}')">
                    <span class="mem-wiz-emoji">${p.emoji}</span>
                    <span class="mem-wiz-name">${p.name}</span>
                    ${picked ? '<span class="mem-wiz-check">✓</span>' : ''}
                </button>
            `;
        }).join('');

        const customArea = memWizard.showCustomInput
            ? `
                <div class="mem-wiz-custom-box">
                    <input type="text" id="mem-custom-name" placeholder="Typ een naam..." maxlength="14"
                           onkeydown="if(event.key==='Enter') memAddCustomPerson()">
                    <button class="mem-wiz-custom-ok" onclick="memAddCustomPerson()">OK</button>
                </div>
            `
            : `<button class="mem-wiz-custom-toggle" onclick="memToggleCustomInput()">➕ Andere naam</button>`;

        bodyHTML = `
            <div class="mem-wiz-player-grid">${cards}</div>
            <div class="mem-wiz-custom-wrap">${customArea}</div>
        `;
    }

    // STAP 3: KLEUREN KIEZEN (1 speler tegelijk)
    else if (memWizard.step === 3) {
        const currentPlayer = memWizard.selectedPlayers[memWizard.colorPickIndex];
        titleHTML = `${currentPlayer.emoji} ${memEscapeHtml(currentPlayer.name)}, kies jouw kleur!`;

        if (memWizard.playerCount > 1) {
            subHTML = `
                <div class="mem-wiz-slots">
                    ${memWizard.selectedPlayers.map((p, idx) => `
                        <div class="mem-wiz-slot ${p.color ? 'filled' : (idx === memWizard.colorPickIndex ? 'current' : '')}"
                             style="${p.color ? `background:${p.color}; color:#fff; border-color:${p.color};` : ''}">
                            ${p.emoji} ${memEscapeHtml(p.name)}
                        </div>
                    `).join('')}
                </div>
            `;
        }

        const dots = memPalette.map(color => {
            const owner = memWizard.selectedPlayers.find(p => p.color === color);
            return `
                <button class="mem-wiz-color-btn ${owner ? 'taken' : ''}"
                        style="background:${color}"
                        ${owner ? 'disabled' : `onclick="memPickPlayerColor('${color}')"`}>
                    ${owner ? `<span class="mem-wiz-color-owner">${owner.emoji}</span>` : ''}
                </button>
            `;
        }).join('');

        bodyHTML = `<div class="mem-wiz-color-grid">${dots}</div>`;
    }

    // STAP 4: THEMA KIEZEN
    else if (memWizard.step === 4) {
        titleHTML = 'Welke kaartjes wil je?';

        const themeCards = Object.keys(memThemes).map(key => {
            const t = memThemes[key];
            const imgSrc = t.isMix ? mixCoverIcon : `${t.path}cover.png`;
            const selected = memoryState.theme === key ? 'selected' : '';
            return `
                <button class="mem-wiz-theme-btn ${t.locked ? 'locked' : ''} ${selected}"
                        onclick="memPickTheme('${key}', this)">
                    <div class="mem-wiz-theme-img">
                        <img src="${imgSrc}" alt="${t.label}" onerror="this.src='assets/images/icon.png'">
                    </div>
                    <div class="mem-wiz-theme-label">${t.label}</div>
                </button>
            `;
        }).join('');

        bodyHTML = `<div class="mem-wiz-theme-grid">${themeCards}</div>`;
    }

    // STAP 5: START SCHERM
    else if (memWizard.step === 5) {
        const t = memThemes[memoryState.theme];
        const imgSrc = t.isMix ? mixCoverIcon : `${t.path}cover.png`;
        titleHTML = 'Klaar om te spelen?';

        bodyHTML = `
            <div class="mem-wiz-ready">
                <div class="mem-wiz-ready-theme">
                    <img src="${imgSrc}" alt="${t.label}" onerror="this.src='assets/images/icon.png'">
                    <span>${t.label}</span>
                </div>

                <div class="mem-wiz-ready-players">
                    ${memWizard.selectedPlayers.map(p => `
                        <div class="mem-wiz-ready-pill" style="background:${p.color}">
                            ${p.emoji} ${memEscapeHtml(p.name)}
                        </div>
                    `).join('')}
                </div>

                <button class="mem-wiz-start-btn" onclick="memFinishSetupAndStart()">
                    ▶️ START!
                </button>
            </div>
        `;
    }

    board.innerHTML = `
        <div class="mem-wiz mem-wiz-step-${memWizard.step}">
            <div class="mem-wiz-top">
                <button class="mem-wiz-back" onclick="memWizardBack()">
                    ${memWizard.step === 1 ? '🏠 Menu' : '⬅️ Terug'}
                </button>
                <div class="mem-wiz-dots">${stepDots}</div>
                ${canFullscreen
                    ? `<button class="mem-wiz-fs" onclick="memToggleFullscreen()" title="Volledig scherm">⛶</button>`
                    : `<div class="mem-wiz-spacer"></div>`}
            </div>

            <div class="mem-wiz-header">
                <h2>${titleHTML}</h2>
                ${subHTML}
            </div>

            <div class="mem-wiz-body">
                ${bodyHTML}
            </div>
        </div>
    `;

    if (memWizard.step === 2 && memWizard.showCustomInput) {
        const inp = document.getElementById('mem-custom-name');
        if (inp) inp.focus();
    }
}

// --- WIZARD ACTIES ---
function memPickPlayerCount(count) {
    if (memWizard.busy) return;
    memPlay('pop');
    memWizard.busy = true;
    memWizard.playerCount = count;
    memWizard.selectedPlayers = [];
    memWizard.colorPickIndex = 0;
    memWizard.showCustomInput = false;

    setTimeout(() => {
        memWizard.step = 2;
        memWizard.busy = false;
        memRenderWizard();
    }, 200);
}

function memPickPlayerName(name, emoji) {
    if (memWizard.busy) return;

    // Opnieuw tikken op gekozen speler = ongedaan maken
    const existingIdx = memWizard.selectedPlayers.findIndex(p => p.name === name);
    if (existingIdx !== -1) {
        memPlay('click');
        memWizard.selectedPlayers.splice(existingIdx, 1);
        memRenderWizard();
        return;
    }

    memPlay('pop');
    memWizard.selectedPlayers.push({ name, emoji, color: null });
    memWizard.showCustomInput = false;

    if (memWizard.selectedPlayers.length >= memWizard.playerCount) {
        memWizard.busy = true;
        memRenderWizard();
        setTimeout(() => {
            memWizard.step = 3;
            memWizard.colorPickIndex = 0;
            memWizard.busy = false;
            memRenderWizard();
        }, 260);
    } else {
        memRenderWizard();
    }
}

function memToggleCustomInput() {
    memPlay('click');
    memWizard.showCustomInput = true;
    memRenderWizard();
}

function memAddCustomPerson() {
    const inp = document.getElementById('mem-custom-name');
    if (!inp) return;
    const name = inp.value.trim();
    if (!name) return;
    memPickPlayerName(name, '🌟');
}

function memPickPlayerColor(color) {
    if (memWizard.busy) return;
    if (memWizard.selectedPlayers.some(p => p.color === color)) return;

    memPlay('pop');
    memWizard.busy = true;
    memWizard.selectedPlayers[memWizard.colorPickIndex].color = color;
    memRenderWizard();

    setTimeout(() => {
        if (memWizard.colorPickIndex + 1 < memWizard.playerCount) {
            memWizard.colorPickIndex++;
        } else {
            memWizard.step = 4;
        }
        memWizard.busy = false;
        memRenderWizard();
    }, 240);
}

function memPickTheme(themeKey, btn) {
    if (memWizard.busy || memThemes[themeKey].locked) return;
    memPlay('pop');
    memWizard.busy = true;
    memoryState.theme = themeKey;

    document.querySelectorAll('.mem-wiz-theme-btn').forEach(b => b.classList.remove('selected'));
    if (btn) btn.classList.add('selected');

    setTimeout(() => {
        memWizard.step = 5;
        memWizard.busy = false;
        memRenderWizard();
    }, 240);
}

function memWizardBack() {
    if (memWizard.busy) return;
    memPlay('click');

    if (memWizard.step === 1) {
        location.reload();
        return;
    }

    if (memWizard.step === 2) {
        if (memWizard.selectedPlayers.length > 0) {
            memWizard.selectedPlayers.pop();
        } else {
            memWizard.step = 1;
        }
        memWizard.showCustomInput = false;
    } else if (memWizard.step === 3) {
        if (memWizard.colorPickIndex > 0) {
            memWizard.colorPickIndex--;
            memWizard.selectedPlayers[memWizard.colorPickIndex].color = null;
        } else {
            memWizard.selectedPlayers.pop();
            memWizard.step = 2;
        }
    } else if (memWizard.step === 4) {
        memWizard.step = 3;
        memWizard.colorPickIndex = memWizard.playerCount - 1;
        memWizard.selectedPlayers[memWizard.colorPickIndex].color = null;
    } else if (memWizard.step === 5) {
        memWizard.step = 4;
    }

    memRenderWizard();
}

function memFinishSetupAndStart() {
    if (memWizard.busy) return;
    memoryState.playerNames = memWizard.selectedPlayers.map(p => ({
        name: p.name,
        emoji: p.emoji,
        color: p.color
    }));
    startMemoryGame();
}

// --- 2. GAME START ---
let memResizeTimer = null;
function memHandleResize() {
    clearTimeout(memResizeTimer);
    memResizeTimer = setTimeout(memUpdateCardSize, 100);
}

function startMemoryGame() {
    memPlay('win');
    const board = document.getElementById('game-board');
    if (!board) return;

    memoryState.gridSize = 30;
    memoryState.scores = {};
    memoryState.maxStreaks = {};
    memoryState.playerNames.forEach(p => {
        memoryState.scores[p.name] = 0;
        memoryState.maxStreaks[p.name] = 0;
    });

    memoryState.currentTurnStreak = 0;
    memoryState.matchedPairs = 0;
    memoryState.flippedCards = [];
    memoryState.lockBoard = false;
    memoryState.currentPlayerIndex = 0;

    const headerHTML = `
        <div class="memory-header-row">
            <div class="score-board">
                ${memoryState.playerNames.map((p, i) => `
                    <div class="player-badge" id="badge-${i}" style="border-color:${p.color}">
                        <span style="color:${p.color}">${p.emoji || ''} ${memEscapeHtml(p.name)}: <span id="score-${i}">0</span></span>
                    </div>
                `).join('')}
            </div>
        </div>
    `;

    const footerHTML = `
        <div class="memory-footer">
            <button class="mini-back-btn" onclick="startMemorySetup()">⬅ Terug</button>
        </div>
    `;

    board.innerHTML = `
        <div class="memory-game-container mem-fullscreen-game">
            ${headerHTML}
            <div class="memory-grid" id="memory-grid"></div>
            ${footerHTML}
        </div>
    `;

    setTimeout(memUpdateCardSize, 20);
    memUpdateActiveBadgeColor();
    memGenerateCards(memoryState.gridSize);

    window.removeEventListener('resize', memHandleResize);
    window.addEventListener('resize', memHandleResize);
}

function memUpdateCardSize() {
    const board = document.getElementById('game-board');
    const grid = document.getElementById('memory-grid');
    const header = document.querySelector('.memory-header-row');
    if (!board || !grid) return;

    const windowH = window.innerHeight;
    const windowW = window.innerWidth;
    const headerH = header ? header.offsetHeight : 55;
    const footerH = 44;
    const availableH = windowH - headerH - footerH - 20;
    const availableW = windowW - 20;
    const gap = 6;

    const sizeA_W = (availableW - (5 * gap)) / 6;
    const sizeA_H = (availableH - (4 * gap)) / 5;
    const sizeA = Math.floor(Math.min(sizeA_W, sizeA_H));

    const sizeB_W = (availableW - (4 * gap)) / 5;
    const sizeB_H = (availableH - (5 * gap)) / 6;
    const sizeB = Math.floor(Math.min(sizeB_W, sizeB_H));

    let finalSize, finalCols;
    if (sizeA >= sizeB) {
        finalSize = sizeA;
        finalCols = 6;
    } else {
        finalSize = sizeB;
        finalCols = 5;
    }

    grid.style.setProperty('--card-size', `${Math.max(40, finalSize)}px`);
    grid.style.setProperty('--grid-cols', finalCols);
}

function memGenerateCards(totalCards) {
    const grid = document.getElementById('memory-grid');
    if (!grid) return;

    const pairsNeeded = totalCards / 2;
    let selectedImages = [];
    const themeObj = memThemes[memoryState.theme];

    if (themeObj.isMix) {
        let allPool = [];
        Object.keys(memThemes).forEach(tName => {
            const tData = memThemes[tName];
            if (!tData.locked && !tData.isMix) {
                for (let i = 1; i <= 15; i++) {
                    allPool.push({ src: `${tData.path}${i}.${tData.extension}`, cover: mixCoverIcon });
                }
            }
        });
        selectedImages = memShuffle(allPool).slice(0, pairsNeeded);
    } else {
        for (let i = 1; i <= pairsNeeded; i++) {
            selectedImages.push({
                src: `${themeObj.path}${i}.${themeObj.extension}`,
                cover: `${themeObj.path}cover.png`
            });
        }
        selectedImages = memShuffle(selectedImages);
    }

    let deck = [];
    selectedImages.forEach((imgObj, index) => {
        deck.push({ id: index, img: imgObj.src, cover: imgObj.cover });
        deck.push({ id: index, img: imgObj.src, cover: imgObj.cover });
    });
    deck = memShuffle(deck);

    grid.innerHTML = '';
    deck.forEach(cardData => {
        const card = document.createElement('div');
        card.className = 'memory-card';
        card.dataset.value = cardData.id;
        card.innerHTML = `
            <div class="memory-card-inner">
                <div class="card-front"><img src="${cardData.cover}" alt="cover"></div>
                <div class="card-back"><img src="${cardData.img}" alt="card"></div>
            </div>
        `;
        card.addEventListener('click', memFlipCard);
        grid.appendChild(card);
    });
}

// --- 3. SPEL LOGICA ---
function memFlipCard() {
    if (memoryState.lockBoard || this.classList.contains('flipped')) return;
    memPlay('pop');

    this.classList.add('flipped');
    memoryState.flippedCards.push(this);

    if (memoryState.flippedCards.length === 2) {
        memoryState.lockBoard = true;
        const [c1, c2] = memoryState.flippedCards;

        if (c1.dataset.value === c2.dataset.value) {
            // MATCH!
            const p = memoryState.playerNames[memoryState.currentPlayerIndex];
            memoryState.scores[p.name]++;

            // Streak per speler bijhouden (gefixt)
            memoryState.currentTurnStreak++;
            if (memoryState.currentTurnStreak > (memoryState.maxStreaks[p.name] || 0)) {
                memoryState.maxStreaks[p.name] = memoryState.currentTurnStreak;
            }

            const scoreEl = document.getElementById(`score-${memoryState.currentPlayerIndex}`);
            if (scoreEl) {
                scoreEl.innerText = memoryState.scores[p.name];
                scoreEl.parentElement.style.transform = "scale(1.3)";
                setTimeout(() => scoreEl.parentElement.style.transform = "scale(1)", 220);
            }

            memoryState.matchedPairs++;
            c1.classList.add('matched');
            c2.classList.add('matched');
            c1.querySelector('.card-back').style.borderColor = p.color;
            c2.querySelector('.card-back').style.borderColor = p.color;

            memoryState.flippedCards = [];
            memoryState.lockBoard = false;

            memPlay('win');

            if (memoryState.matchedPairs === memoryState.gridSize / 2) {
                memFireConfetti();
                setTimeout(() => {
                    const leaderboardData = memoryState.playerNames.map(pn => ({
                        name: pn.name,
                        score: memoryState.scores[pn.name]
                    }));
                    leaderboardData.sort((a, b) => b.score - a.score);

                    if (memoryState.playerNames.length === 2 && typeof saveDuelResult === 'function') {
                        const p1 = leaderboardData[0].name;
                        const p2 = leaderboardData[1].name;
                        const s1 = leaderboardData[0].score;
                        const s2 = leaderboardData[1].score;
                        const winner = s1 > s2 ? p1 : (s2 > s1 ? p2 : 'draw');

                        const extraStats = {
                            p1MaxStreak: memoryState.maxStreaks[p1] || 0,
                            p2MaxStreak: memoryState.maxStreaks[p2] || 0
                        };
                        saveDuelResult('memory', p1, p2, winner, s1, s2, extraStats);
                    }

                    if (typeof showWinnerModal === 'function') {
                        showWinnerModal(leaderboardData[0].name, leaderboardData);
                    }
                }, 900);
            }
        } else {
            // GEEN MATCH
            memoryState.currentTurnStreak = 0;
            setTimeout(() => {
                c1.classList.remove('flipped');
                c2.classList.remove('flipped');
                memoryState.flippedCards = [];
                memoryState.lockBoard = false;
                memSwitchPlayer();
            }, 1200);
        }
    }
}

function memSwitchPlayer() {
    memoryState.currentPlayerIndex = (memoryState.currentPlayerIndex + 1) % memoryState.playerNames.length;
    memUpdateActiveBadgeColor();
}

function memUpdateActiveBadgeColor() {
    memoryState.playerNames.forEach((p, i) => {
        const b = document.getElementById(`badge-${i}`);
        if (b) {
            const active = i === memoryState.currentPlayerIndex;
            b.classList.toggle('active', active);
            if (active) {
                b.style.borderColor = p.color;
                b.style.boxShadow = `0 0 15px ${p.color}`;
            } else {
                b.style.borderColor = 'transparent';
                b.style.boxShadow = 'none';
            }
        }
    });
}

/* =========================================================
   3. EXTRA WIZARD-STIJLEN VOOR OVERIGE SPELLETJES
   ========================================================= */

/* Voorkom afknippen bovenaan bij veel tegels op kleinere schermen */
.mem-wiz-body {
    justify-content: flex-start;
}
.mem-wiz-body > *:first-child {
    margin-top: auto;
}
.mem-wiz-body > *:last-child {
    margin-bottom: auto;
}

/* 3 grote gekleurde niveau- / doelkaarten (Vang ze, Puzzel, 4 op een Rij) */
.mem-wiz-level-grid {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 16px;
    width: 100%;
    max-width: 820px;
}

@media (max-width: 600px) {
    .mem-wiz-level-grid {
        grid-template-columns: 1fr;
        max-width: 380px;
        gap: 14px;
    }
}

.mem-wiz-level-btn {
    background: var(--btn-bg, #42A5F5);
    color: #ffffff;
    border: 5px solid #ffffff;
    border-radius: 28px;
    padding: 24px 14px;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 8px;
    cursor: pointer;
    font-family: inherit;
    box-shadow: 0 8px 0 rgba(0, 0, 0, 0.16);
    transition: transform 0.12s;
}

.mem-wiz-level-btn:active {
    transform: scale(0.95);
}

.mem-wiz-level-big {
    font-size: clamp(2.6rem, 8vw, 4.2rem);
    line-height: 1;
}

.mem-wiz-level-title {
    font-size: clamp(1.3rem, 3.8vw, 1.8rem);
}

.mem-wiz-level-sub {
    font-size: clamp(0.95rem, 2.5vw, 1.1rem);
    opacity: 0.92;
}

/* Ronde gekleurde chips voor 4 op een Rij */
.mem-wiz-chip-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(84px, 1fr));
    gap: 14px;
    width: 100%;
    padding-bottom: 16px;
    place-items: center;
}

.mem-wiz-chip-btn {
    width: 82px;
    height: 82px;
    border-radius: 50%;
    border: 5px solid #ffffff;
    padding: 6px;
    box-sizing: border-box;
    cursor: pointer;
    box-shadow: 0 6px 0 rgba(0, 0, 0, 0.18);
    transition: transform 0.12s;
    overflow: hidden;
    display: flex;
    align-items: center;
    justify-content: center;
}

.mem-wiz-chip-btn:active {
    transform: scale(0.9);
}

.mem-wiz-chip-btn img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    border-radius: 50%;
    pointer-events: none;
}

/* VS-overzicht voor 4 op een Rij startscherm */
.mem-wiz-vs-row {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: clamp(12px, 4vw, 32px);
    flex-wrap: wrap;
}

.mem-wiz-vs-card {
    background: #ffffff;
    border: 5px solid var(--p-color, #42A5F5);
    border-radius: 26px;
    padding: 14px 20px;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 8px;
    min-width: 120px;
    box-shadow: 0 8px 18px rgba(0, 0, 0, 0.1);
}

.mem-wiz-vs-chip {
    width: 84px;
    height: 84px;
    border-radius: 50%;
    padding: 5px;
    border: 4px solid #ffffff;
    box-shadow: 0 4px 10px rgba(0, 0, 0, 0.18);
    overflow: hidden;
}

.mem-wiz-vs-chip img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    border-radius: 50%;
}

.mem-wiz-vs-name {
    font-size: 1.35rem;
    color: var(--p-color, #263238);
}

.mem-wiz-vs-badge {
    font-size: clamp(1.6rem, 5vw, 2.4rem);
    color: #FF9800;
    text-shadow: 0 2px 0 #ffffff;
}

/* Wit blad kaart (Tekenen) & laadstatus */
.mem-wiz-blank-icon {
    font-size: 3.4rem;
    background: #ffffff;
    border: 3px dashed #CFD8DC;
}

.mem-wiz-loading {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 12px;
    font-size: 1.5rem;
    color: #37474F;
    text-align: center;
    padding: 24px;
}

.mem-wiz-refresh-btn {
    margin-top: 14px;
    background: #ffffff;
    border: 3px solid #FF9800;
    border-radius: 999px;
    padding: 10px 22px;
    font-family: inherit;
    font-size: 1.05rem;
    color: #E65100;
    cursor: pointer;
    box-shadow: 0 4px 0 #FFE0B2;
}

.mem-wiz-refresh-btn:active {
    transform: translateY(2px);
}
