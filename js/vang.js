// VANG.JS - KINDVRIENDELIJKE FULL-SCREEN WIZARD + ACHTERGROND PRELOAD
console.log("Vang.js geladen (Wizard)...");

let whackState = {
    score: 0, lastHole: null, timeUp: false,
    scoreGoal: 10, speed: 1000, difficulty: 'easy',
    validImages: [],
    imagesLoaded: false,
    loadingPromise: null,
    peepTimer: null,
    currentPlayer: null,
    currentEmoji: '🌟',
    startTime: 0, totalClicks: 0, timerInterval: null
};

let vangWiz = {
    step: 1, // 1: naam, 2: niveau, 3: start
    showCustomInput: false,
    busy: false
};

const bombSVG = `data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><text y=".9em" font-size="90">💣</text></svg>`;
const poopSVG = `data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><text y=".9em" font-size="90">💩</text></svg>`;

const getVangPlayers = () => (typeof memDefaultPlayers !== 'undefined') ? memDefaultPlayers : [
    { name: 'Lou', emoji: '👦🏻' }, { name: 'Noé', emoji: '👶🏼' },
    { name: 'Oliver', emoji: '👦🏼' }, { name: 'Manon', emoji: '👧🏼' },
    { name: 'Lore', emoji: '👩🏻' }, { name: 'Jorden', emoji: '🧔🏻' },
    { name: 'Bert', emoji: '👨🏻' }, { name: 'Karen', emoji: '👱🏼‍♀️' },
    { name: 'Vince', emoji: '👩🏽‍🦱' }, { name: 'Fran', emoji: '👩🏻' }
];

function vangEsc(str) {
    return String(str).replace(/[&<>"']/g, m => ({
        '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[m]));
}

function vangPlay(s) { if (typeof playSound === 'function') playSound(s); }

// --- 1. SLIM FILTER VOOR UITKNIPSELS (OP ACHTERGROND) ---
function isCutout(src) {
    return new Promise((resolve) => {
        const img = new Image();
        img.src = src;
        img.crossOrigin = "Anonymous";
        img.onload = () => {
            const canvas = document.createElement('canvas');
            canvas.width = img.width; canvas.height = img.height;
            const ctx = canvas.getContext('2d');
            ctx.drawImage(img, 0, 0);

            const isTransparent = (x, y) => {
                try { return ctx.getImageData(x, y, 1, 1).data[3] < 200; } catch (e) { return true; }
            };

            const w = img.width - 1; const h = img.height - 1;
            const corners = [
                isTransparent(0, 0), isTransparent(w, 0), isTransparent(0, h), isTransparent(w, h),
                isTransparent(5, 5), isTransparent(w - 5, 5), isTransparent(5, h - 5), isTransparent(w - 5, h - 5)
            ];
            resolve(corners.some(Boolean));
        };
        img.onerror = () => resolve(false);
    });
}

async function preloadWhackImages() {
    if (whackState.imagesLoaded && whackState.validImages.length > 0) return;
    if (whackState.loadingPromise) return whackState.loadingPromise;

    whackState.loadingPromise = (async () => {
        const found = [];
        if (typeof memThemes !== 'undefined') {
            let allPool = [];
            Object.values(memThemes).forEach(t => {
                if (!t.locked && !t.isMix) {
                    for (let i = 1; i <= 15; i++) allPool.push(`${t.path}${i}.${t.extension}`);
                }
            });
            allPool.sort(() => 0.5 - Math.random());

            for (let src of allPool) {
                if (found.length >= 20) break;
                if (await isCutout(src)) found.push(src);
            }
        }
        whackState.validImages = found.length > 0 ? found : ['assets/images/icon.png'];
        whackState.imagesLoaded = true;
    })();

    return whackState.loadingPromise;
}

// --- 2. FULL-SCREEN WIZARD ---
function startWhackGame() {
    whackState.timeUp = true;
    if (whackState.peepTimer) clearTimeout(whackState.peepTimer);
    if (whackState.timerInterval) clearInterval(whackState.timerInterval);

    whackState.currentPlayer = null;
    whackState.currentEmoji = '🌟';
    whackState.difficulty = 'easy';

    vangWiz = { step: 1, showCustomInput: false, busy: false };

    // Start op de achtergrond meteen met laden
    preloadWhackImages();
    vangRenderWizard();
}

function vangRenderWizard() {
    const board = document.getElementById('game-board');
    if (!board) return;

    const canFs = Boolean(document.documentElement.requestFullscreen);
    const dots = [1, 2, 3].map(n =>
        `<span class="mem-wiz-dot ${n === vangWiz.step ? 'active' : (n < vangWiz.step ? 'done' : '')}"></span>`
    ).join('');

    let titleHTML = '';
    let bodyHTML = '';

    if (vangWiz.step === 1) {
        titleHTML = 'Wie gaat er meppen?';
        const cards = getVangPlayers().map(p => `
            <button class="mem-wiz-player-btn ${whackState.currentPlayer === p.name ? 'picked' : ''}"
                    onclick="vangPickPlayer('${p.name}', '${p.emoji}')">
                <span class="mem-wiz-emoji">${p.emoji}</span>
                <span class="mem-wiz-name">${p.name}</span>
            </button>
        `).join('');

        const customArea = vangWiz.showCustomInput
            ? `<div class="mem-wiz-custom-box">
                   <input type="text" id="vang-custom-name" placeholder="Typ een naam..." maxlength="14"
                          onkeydown="if(event.key==='Enter') vangAddCustomPlayer()">
                   <button class="mem-wiz-custom-ok" onclick="vangAddCustomPlayer()">OK</button>
               </div>`
            : `<button class="mem-wiz-custom-toggle" onclick="vangToggleCustom()">➕ Andere naam</button>`;

        bodyHTML = `
            <div class="mem-wiz-player-grid">${cards}</div>
            <div class="mem-wiz-custom-wrap">${customArea}</div>
        `;
    } else if (vangWiz.step === 2) {
        titleHTML = 'Hoe moeilijk wil je het?';
        bodyHTML = `
            <div class="mem-wiz-level-grid">
                <button class="mem-wiz-level-btn" style="--btn-bg:#66BB6A" onclick="vangPickDiff('easy')">
                    <span class="mem-wiz-level-big">🟢</span>
                    <span class="mem-wiz-level-title">Makkelijk</span>
                    <span class="mem-wiz-level-sub">4 gaten • geen 💣</span>
                </button>
                <button class="mem-wiz-level-btn" style="--btn-bg:#FFA726" onclick="vangPickDiff('medium')">
                    <span class="mem-wiz-level-big">🟠</span>
                    <span class="mem-wiz-level-title">Normaal</span>
                    <span class="mem-wiz-level-sub">9 gaten • pas op 💣</span>
                </button>
                <button class="mem-wiz-level-btn" style="--btn-bg:#EF5350" onclick="vangPickDiff('hard')">
                    <span class="mem-wiz-level-big">🔴</span>
                    <span class="mem-wiz-level-title">Moeilijk</span>
                    <span class="mem-wiz-level-sub">12 gaten • supersnel!</span>
                </button>
            </div>
        `;
    } else {
        const diffMeta = {
            easy:   { label: '🟢 Makkelijk (4 gaten)', color: '#66BB6A' },
            medium: { label: '🟠 Normaal (9 gaten)',   color: '#FFA726' },
            hard:   { label: '🔴 Moeilijk (12 gaten)', color: '#EF5350' }
        }[whackState.difficulty];

        titleHTML = 'Klaar om te meppen?';
        bodyHTML = `
            <div class="mem-wiz-ready">
                <div class="mem-wiz-ready-players">
                    <div class="mem-wiz-ready-pill" style="background:#42A5F5">
                        ${whackState.currentEmoji} ${vangEsc(whackState.currentPlayer)}
                    </div>
                    <div class="mem-wiz-ready-pill" style="background:${diffMeta.color}">
                        ${diffMeta.label}
                    </div>
                </div>
                <button id="vang-go-btn" class="mem-wiz-start-btn" onclick="vangFinishSetup()">🔨 START!</button>
            </div>
        `;
    }

    board.innerHTML = `
        <div class="mem-wiz">
            <div class="mem-wiz-top">
                <button class="mem-wiz-back" onclick="vangWizardBack()">
                    ${vangWiz.step === 1 ? '🏠 Menu' : '⬅️ Terug'}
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

    if (vangWiz.step === 1 && vangWiz.showCustomInput) {
        const inp = document.getElementById('vang-custom-name');
        if (inp) inp.focus();
    }
}

function vangPickPlayer(name, emoji) {
    if (vangWiz.busy) return;
    vangPlay('pop');
    vangWiz.busy = true;
    whackState.currentPlayer = name;
    whackState.currentEmoji = emoji || '🌟';
    vangWiz.showCustomInput = false;
    setTimeout(() => {
        vangWiz.step = 2;
        vangWiz.busy = false;
        vangRenderWizard();
    }, 200);
}

function vangToggleCustom() {
    vangPlay('click');
    vangWiz.showCustomInput = true;
    vangRenderWizard();
}

function vangAddCustomPlayer() {
    const inp = document.getElementById('vang-custom-name');
    if (!inp) return;
    const name = inp.value.trim();
    if (name) vangPickPlayer(name, '🌟');
}

function vangPickDiff(diff) {
    if (vangWiz.busy) return;
    vangPlay('pop');
    vangWiz.busy = true;
    whackState.difficulty = diff;
    setTimeout(() => {
        vangWiz.step = 3;
        vangWiz.busy = false;
        vangRenderWizard();
    }, 200);
}

function vangWizardBack() {
    if (vangWiz.busy) return;
    vangPlay('click');
    if (vangWiz.step === 1) { location.reload(); return; }
    vangWiz.step--;
    vangWiz.showCustomInput = false;
    vangRenderWizard();
}

async function vangFinishSetup() {
    if (vangWiz.busy) return;
    vangWiz.busy = true;
    if (!whackState.imagesLoaded) {
        const btn = document.getElementById('vang-go-btn');
        if (btn) btn.innerText = 'Even laden... 🕵️‍♂️';
        await preloadWhackImages();
    }
    vangWiz.busy = false;
    initWhackGame();
}

// --- 3. HET SPEL ---
function initWhackGame() {
    vangPlay('win');
    if (whackState.peepTimer) clearTimeout(whackState.peepTimer);
    if (whackState.timerInterval) clearInterval(whackState.timerInterval);

    const board = document.getElementById('game-board');
    whackState.score = 0; whackState.timeUp = false; whackState.totalClicks = 0;
    whackState.startTime = Date.now();

    let holesCount = 9; let gridClass = 'medium';
    if (whackState.difficulty === 'easy') { holesCount = 4; gridClass = 'easy'; whackState.speed = 1500; }
    else if (whackState.difficulty === 'hard') { holesCount = 12; gridClass = 'hard'; whackState.speed = 700; }
    else { whackState.speed = 1000; }

    let holesHTML = '';
    for (let i = 0; i < holesCount; i++) {
        holesHTML += `<div class="hole" id="hole-${i}" onclick="bonk(this)"><img src="" class="mole-img" id="img-${i}"></div>`;
    }

    let starsHTML = '';
    for (let i = 1; i <= 10; i++) starsHTML += `<span id="star-${i}" class="star-icon">★</span>`;

    board.innerHTML = `
        <div class="whack-game-container">
            <div class="whack-header">
                <div class="header-top">
                    <button class="tool-btn" style="width:auto; padding:5px 10px;" onclick="startWhackGame()">⬅ Stop</button>
                    <div style="text-align:center;">
                        <div style="font-size:0.85rem; color:#555;">${whackState.currentEmoji} ${vangEsc(whackState.currentPlayer)}</div>
                        <div id="vang-timer" style="font-weight:bold; font-size:1.2rem; color:#333;">0.0s</div>
                    </div>
                    <div style="font-size:0.9rem;">Kliks: <span id="vang-clicks">0</span></div>
                </div>
                <div class="star-tracker">${starsHTML}</div>
            </div>
            <div class="whack-grid ${gridClass}">${holesHTML}</div>
        </div>`;

    whackState.timerInterval = setInterval(() => {
        const delta = (Date.now() - whackState.startTime) / 1000;
        const timerEl = document.getElementById('vang-timer');
        if (timerEl) timerEl.innerText = delta.toFixed(1) + 's';
    }, 100);

    peep();
}

function updateVangStars() {
    for (let i = 1; i <= 10; i++) {
        const star = document.getElementById(`star-${i}`);
        if (star) {
            if (i <= whackState.score) star.classList.add('active');
            else star.classList.remove('active');
        }
    }
}

function randomHole(holes) {
    const idx = Math.floor(Math.random() * holes.length);
    const hole = holes[idx];
    if (hole === whackState.lastHole) return randomHole(holes);
    whackState.lastHole = hole;
    return hole;
}

function peep() {
    if (whackState.timeUp || whackState.score >= whackState.scoreGoal) return;

    const holes = document.querySelectorAll('.hole');
    if (holes.length === 0) return;
    const hole = randomHole(holes);
    const imgEl = hole.querySelector('.mole-img');

    let isBad = false;
    if (whackState.difficulty !== 'easy') isBad = Math.random() < 0.3;

    let nextSrc = "";
    let type = "good";

    if (isBad) {
        if (Math.random() > 0.5) { nextSrc = bombSVG; type = "bomb"; }
        else { nextSrc = poopSVG; type = "poop"; }
    } else {
        nextSrc = whackState.validImages[Math.floor(Math.random() * whackState.validImages.length)];
        type = "good";
    }

    const tempImg = new Image();
    tempImg.onload = () => {
        if (whackState.timeUp) return;
        imgEl.src = nextSrc;
        imgEl.dataset.type = type;
        hole.classList.add('up');
        const time = whackState.speed * (0.8 + Math.random() * 0.4);
        whackState.peepTimer = setTimeout(() => {
            hole.classList.remove('up');
            if (!whackState.timeUp && whackState.score < whackState.scoreGoal) peep();
        }, time);
    };
    tempImg.src = nextSrc;
}

function bonk(hole) {
    whackState.totalClicks++;
    const clicksEl = document.getElementById('vang-clicks');
    if (clicksEl) clicksEl.innerText = whackState.totalClicks;

    if (!hole.classList.contains('up')) return;

    const imgEl = hole.querySelector('.mole-img');
    const type = imgEl.dataset.type;

    if (type === "bomb" || type === "poop") {
        vangPlay('error');
        hole.classList.remove('up');
        whackState.score = Math.max(0, whackState.score - 1);
        const container = document.querySelector('.whack-game-container');
        if (container) {
            container.style.backgroundColor = "#F44336";
            setTimeout(() => container.style.backgroundColor = "", 200);
        }
    } else {
        vangPlay('pop');
        hole.classList.remove('up');
        whackState.score++;
        whackState.speed = Math.max(400, whackState.speed - 20);

        if (whackState.score >= whackState.scoreGoal) {
            endWhackGame();
            return;
        }
    }
    updateVangStars();
}

async function endWhackGame() {
    whackState.timeUp = true;
    clearInterval(whackState.timerInterval);
    clearTimeout(whackState.peepTimer);
    updateVangStars();

    if (typeof memFireConfetti === 'function') memFireConfetti();

    const finalTime = parseFloat(((Date.now() - whackState.startTime) / 1000).toFixed(2));
    let rank = null;
    if (typeof saveSoloScore === 'function') {
        rank = await saveSoloScore('vang', whackState.currentPlayer, whackState.difficulty, finalTime, whackState.totalClicks);
    }

    setTimeout(() => {
        if (typeof showWinnerModal === 'function') {
            showWinnerModal(whackState.currentPlayer + " wint!", {
                time: finalTime,
                clicks: whackState.totalClicks,
                rank: rank
            });
        }
    }, 500);
}
