// PUZZEL.JS - KINDVRIENDELIJKE FULL-SCREEN WIZARD + ACHTERGROND PRELOAD
console.log("Puzzel.js geladen (Wizard)...");

let pState = {
    img: '', pieces: [], rows: 3, cols: 2, selectedPiece: null, correctCount: 0,
    difficulty: 'easy',
    hintsLeft: 5
};

let puzWiz = {
    step: 1, // 1: stukjes, 2: plaatje, 3: start
    options: [],
    loading: false,
    busy: false
};

function puzPlay(s) { if (typeof playSound === 'function') playSound(s); }

// --- FILTER FUNCTIE ---
function isFullImage(src) {
    return new Promise((resolve) => {
        const img = new Image(); img.src = src; img.crossOrigin = "Anonymous";
        img.onload = () => {
            const canvas = document.createElement('canvas'); canvas.width = img.width; canvas.height = img.height;
            const ctx = canvas.getContext('2d'); ctx.drawImage(img, 0, 0);
            try {
                const corners = [
                    ctx.getImageData(0, 0, 1, 1).data[3], ctx.getImageData(img.width - 1, 0, 1, 1).data[3],
                    ctx.getImageData(0, img.height - 1, 1, 1).data[3], ctx.getImageData(img.width - 1, img.height - 1, 1, 1).data[3]
                ];
                resolve(corners.every(alpha => alpha > 200));
            } catch (e) { resolve(true); }
        };
        img.onerror = () => resolve(false);
    });
}

async function puzLoadOptions() {
    puzWiz.loading = true;
    puzWiz.options = [];
    if (puzWiz.step === 2) puzRenderWizard();

    const config = (typeof memThemes !== 'undefined') ? memThemes : {};
    const keys = Object.keys(config).filter(k => config[k] && !config[k].locked && !config[k].isMix);
    const usedSrcs = [];

    for (let i = 0; i < 90 && usedSrcs.length < 16 && keys.length > 0; i++) {
        const t = keys[Math.floor(Math.random() * keys.length)];
        const tData = config[t];
        const nr = Math.floor(Math.random() * 15) + 1;
        const src = `${tData.path}${nr}.${tData.extension}`;
        if (!usedSrcs.includes(src)) {
            if (await isFullImage(src)) {
                usedSrcs.push(src);
                puzWiz.options.push(src);
            }
        }
    }

    puzWiz.loading = false;
    if (puzWiz.step === 2) puzRenderWizard();
}

// --- 1. FULL-SCREEN WIZARD ---
function startPuzzleGame() {
    window.removeEventListener('resize', puzUpdateSize);
    pState.img = '';
    pState.difficulty = 'easy';
    puzWiz = { step: 1, options: [], loading: false, busy: false };

    // Alvast puzzels zoeken op de achtergrond
    puzLoadOptions();
    puzRenderWizard();
}

function puzRenderWizard() {
    const board = document.getElementById('game-board');
    if (!board) return;

    const canFs = Boolean(document.documentElement.requestFullscreen);
    const dots = [1, 2, 3].map(n =>
        `<span class="mem-wiz-dot ${n === puzWiz.step ? 'active' : (n < puzWiz.step ? 'done' : '')}"></span>`
    ).join('');

    let titleHTML = '';
    let bodyHTML = '';

    if (puzWiz.step === 1) {
        titleHTML = 'Hoeveel stukjes wil je?';
        bodyHTML = `
            <div class="mem-wiz-level-grid">
                <button class="mem-wiz-level-btn" style="--btn-bg:#66BB6A" onclick="puzPickDiff('easy')">
                    <span class="mem-wiz-level-big">6</span>
                    <span class="mem-wiz-level-title">Makkelijk</span>
                    <span class="mem-wiz-level-sub">Met voorbeeld</span>
                </button>
                <button class="mem-wiz-level-btn" style="--btn-bg:#FFA726" onclick="puzPickDiff('medium')">
                    <span class="mem-wiz-level-big">20</span>
                    <span class="mem-wiz-level-title">Normaal</span>
                    <span class="mem-wiz-level-sub">Lekker puzzelen</span>
                </button>
                <button class="mem-wiz-level-btn" style="--btn-bg:#EF5350" onclick="puzPickDiff('hard')">
                    <span class="mem-wiz-level-big">30</span>
                    <span class="mem-wiz-level-title">Moeilijk</span>
                    <span class="mem-wiz-level-sub">Voor echte pro's!</span>
                </button>
            </div>
        `;
    } else if (puzWiz.step === 2) {
        titleHTML = 'Welke puzzel wil je maken?';
        if (puzWiz.loading) {
            bodyHTML = `<div class="mem-wiz-loading">🧩<br>Puzzels zoeken...</div>`;
        } else {
            const cards = puzWiz.options.map(src => `
                <button class="mem-wiz-theme-btn ${pState.img === src ? 'selected' : ''}"
                        onclick="puzPickImg('${src}', this)">
                    <div class="mem-wiz-theme-img"><img src="${src}"></div>
                </button>
            `).join('');

            bodyHTML = `
                <div class="mem-wiz-theme-grid">${cards}</div>
                <button class="mem-wiz-refresh-btn" onclick="puzRefreshOptions()">🔄 Andere plaatjes</button>
            `;
        }
    } else {
        const diffMeta = {
            easy:   { label: '🟢 6 stukjes',  color: '#66BB6A' },
            medium: { label: '🟠 20 stukjes', color: '#FFA726' },
            hard:   { label: '🔴 30 stukjes', color: '#EF5350' }
        }[pState.difficulty];

        titleHTML = 'Klaar om te puzzelen?';
        bodyHTML = `
            <div class="mem-wiz-ready">
                <div class="mem-wiz-ready-theme">
                    <img src="${pState.img}" alt="Puzzel">
                </div>
                <div class="mem-wiz-ready-pill" style="background:${diffMeta.color}">
                    🧩 ${diffMeta.label}
                </div>
                <button class="mem-wiz-start-btn" onclick="initPuzzle()">🧩 START!</button>
            </div>
        `;
    }

    board.innerHTML = `
        <div class="mem-wiz">
            <div class="mem-wiz-top">
                <button class="mem-wiz-back" onclick="puzWizardBack()">
                    ${puzWiz.step === 1 ? '🏠 Menu' : '⬅️ Terug'}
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
}

function puzPickDiff(diff) {
    if (puzWiz.busy) return;
    puzPlay('pop');
    puzWiz.busy = true;
    pState.difficulty = diff;
    setTimeout(() => {
        puzWiz.step = 2;
        puzWiz.busy = false;
        puzRenderWizard();
    }, 200);
}

function puzPickImg(src, btn) {
    if (puzWiz.busy) return;
    puzPlay('pop');
    puzWiz.busy = true;
    pState.img = src;
    document.querySelectorAll('.mem-wiz-theme-btn').forEach(b => b.classList.remove('selected'));
    if (btn) btn.classList.add('selected');
    setTimeout(() => {
        puzWiz.step = 3;
        puzWiz.busy = false;
        puzRenderWizard();
    }, 220);
}

function puzRefreshOptions() {
    if (puzWiz.loading) return;
    puzPlay('click');
    puzLoadOptions();
}

function puzWizardBack() {
    if (puzWiz.busy) return;
    puzPlay('click');
    if (puzWiz.step === 1) { location.reload(); return; }
    puzWiz.step--;
    puzRenderWizard();
}

// --- 2. GAME LOGIC ---
function puzUpdateSize() {
    const wrapper = document.querySelector('.puzzle-board-wrapper');
    const board = document.querySelector('.puzzle-board');
    if (!wrapper || !board) return;
    const availW = wrapper.clientWidth - 10;
    const availH = wrapper.clientHeight - 10;
    if (availW <= 0 || availH <= 0) return;
    const maxPieceW = availW / pState.cols;
    const maxPieceH = availH / pState.rows;
    const pieceSize = Math.floor(Math.min(maxPieceW, maxPieceH));
    board.style.setProperty('--piece-size', `${pieceSize}px`);
    board.style.width = `${pieceSize * pState.cols}px`;
    board.style.height = `${pieceSize * pState.rows}px`;
}

function initPuzzle() {
    puzPlay('win');
    const board = document.getElementById('game-board');
    board.innerHTML = `<div class="mem-wiz"><div class="mem-wiz-body"><div class="mem-wiz-loading">🧩<br>Puzzel klaarmaken...</div></div></div>`;

    const tempImg = new Image();
    tempImg.src = pState.img;
    tempImg.onload = function () {
        const isLandscape = tempImg.naturalWidth >= tempImg.naturalHeight;
        if (pState.difficulty === 'easy') {
            pState.cols = isLandscape ? 3 : 2; pState.rows = isLandscape ? 2 : 3;
        } else if (pState.difficulty === 'medium') {
            pState.cols = isLandscape ? 5 : 4; pState.rows = isLandscape ? 4 : 5;
        } else {
            pState.cols = isLandscape ? 6 : 5; pState.rows = isLandscape ? 5 : 6;
        }
        puzBuildBoard(board);
    };
}

function puzBuildBoard(board) {
    pState.correctCount = 0; pState.selectedPiece = null; pState.hintsLeft = 5;
    const totalPieces = pState.rows * pState.cols;

    let gridHTML = '';
    for (let i = 0; i < totalPieces; i++) gridHTML += `<div class="puzzle-slot" id="slot-${i}" data-index="${i}" onclick="puzPlacePiece(this)"></div>`;

    let pieces = [];
    for (let i = 0; i < totalPieces; i++) pieces.push(i);
    pieces.sort(() => Math.random() - 0.5);

    let leftPoolHTML = '', rightPoolHTML = '';
    pieces.forEach((i, index) => {
        const x = (i % pState.cols) * 100 / (pState.cols - 1);
        const y = Math.floor(i / pState.cols) * 100 / (pState.rows - 1);
        const sizeX = pState.cols * 100; const sizeY = pState.rows * 100;
        const pieceHTML = `<div class="puzzle-piece" id="piece-${i}" data-index="${i}" onclick="puzSelectPiece(this)" style="background-image: url('${pState.img}'); background-position: ${x}% ${y}%; background-size: ${sizeX}% ${sizeY}%;"></div>`;
        if (index % 2 === 0) leftPoolHTML += pieceHTML; else rightPoolHTML += pieceHTML;
    });

    const boardClass = (pState.difficulty === 'easy') ? 'ghost-mode' : '';
    const boardStyle = (pState.difficulty === 'easy') ? `background-image: url('${pState.img}');` : '';
    const previewHTML = (pState.difficulty !== 'easy') ? `<div class="preview-mini" onclick="puzShowFullPreview()"><img src="${pState.img}"></div>` : '';

    const cssVars = `style="--puz-cols: ${pState.cols}; --puz-rows: ${pState.rows}; ${boardStyle}"`;
    let bulbsHTML = ''; for (let i = 0; i < 5; i++) bulbsHTML += `<span id="bulb-${i}" class="hint-bulb">💡</span>`;

    board.innerHTML = `
        <div class="puzzle-game-container">
            <div class="puzzle-header">
                <button class="tool-btn" onclick="startPuzzleGame()">⬅</button>
                <div class="puzzle-score">🧩 <span id="puz-score-txt">0</span>/${totalPieces}</div>
                <div class="hint-container"><button class="tip-btn" onclick="puzGiveHint()">TIP</button><div class="bulb-row">${bulbsHTML}</div></div>
                ${previewHTML}
            </div>
            <div class="puzzle-main-area">
                <div class="puzzle-pool side-pool" id="pool-left">${leftPoolHTML}</div>
                <div class="puzzle-board-wrapper"><div class="puzzle-board ${boardClass}" ${cssVars}>${gridHTML}</div></div>
                <div class="puzzle-pool side-pool" id="pool-right">${rightPoolHTML}</div>
            </div>
            <div id="full-preview-overlay" class="preview-overlay" onclick="puzClosePreview()">
                <img src="${pState.img}">
                <button class="close-preview-btn">Sluiten</button>
            </div>
        </div>`;

    puzUpdateSize();
    window.removeEventListener('resize', puzUpdateSize);
    window.addEventListener('resize', puzUpdateSize);

    setTimeout(() => {
        const starterIndex = Math.floor(Math.random() * totalPieces);
        const starterPiece = document.getElementById(`piece-${starterIndex}`);
        const starterSlot = document.getElementById(`slot-${starterIndex}`);
        if (starterPiece && starterSlot) {
            starterSlot.appendChild(starterPiece);
            starterPiece.classList.add('correct');
            starterPiece.onclick = null;
            pState.correctCount = 1;
            puzUpdateScore();
        }
    }, 100);
}

function puzShowFullPreview() { document.getElementById('full-preview-overlay').classList.add('show'); }
function puzClosePreview() { document.getElementById('full-preview-overlay').classList.remove('show'); }
function puzUpdateScore() { const el = document.getElementById('puz-score-txt'); if (el) el.innerText = pState.correctCount; }
function puzSelectPiece(el) {
    if (el.parentElement.classList.contains('puzzle-slot')) return;
    puzPlay('click');
    if (pState.selectedPiece) pState.selectedPiece.classList.remove('selected');
    pState.selectedPiece = el;
    el.classList.add('selected');
}
function puzPlacePiece(slot) {
    if (!pState.selectedPiece || slot.hasChildNodes()) return;
    puzPlay('pop');
    slot.appendChild(pState.selectedPiece);
    pState.selectedPiece.classList.remove('selected');
    const slotIndex = parseInt(slot.getAttribute('data-index'));
    const pieceIndex = parseInt(pState.selectedPiece.getAttribute('data-index'));
    if (slotIndex === pieceIndex) {
        pState.selectedPiece.classList.add('correct');
        pState.selectedPiece.onclick = null;
        pState.correctCount++;
        puzUpdateScore();
        puzCheckWin();
    } else {
        const wrongPiece = pState.selectedPiece;
        wrongPiece.classList.add('wrong');
        const originPool = (Math.random() > 0.5) ? 'pool-left' : 'pool-right';
        setTimeout(() => {
            wrongPiece.classList.remove('wrong');
            const origin = document.getElementById(originPool) || document.querySelector('.puzzle-pool');
            if (origin) origin.appendChild(wrongPiece);
        }, 500);
    }
    pState.selectedPiece = null;
}
function puzGiveHint() {
    if (pState.hintsLeft <= 0) { puzPlay('error'); return; }
    const piecesInPool = Array.from(document.querySelectorAll('.puzzle-pool .puzzle-piece'));
    if (piecesInPool.length === 0) return;
    const piece = piecesInPool[0];
    const index = piece.getAttribute('data-index');
    const targetSlot = document.getElementById(`slot-${index}`);
    if (targetSlot && !targetSlot.hasChildNodes()) {
        puzPlay('win');
        targetSlot.appendChild(piece);
        piece.classList.add('correct');
        piece.onclick = null;
        pState.correctCount++;
        pState.hintsLeft--;
        for (let i = 0; i < 5; i++) {
            const bulb = document.getElementById(`bulb-${i}`);
            if (bulb) {
                if (i < pState.hintsLeft) { bulb.classList.remove('used'); bulb.style.opacity = '1'; bulb.style.filter = 'grayscale(0%)'; }
                else { bulb.classList.add('used'); bulb.style.opacity = '0.3'; bulb.style.filter = 'grayscale(100%)'; }
            }
        }
        const btn = document.querySelector('.tip-btn');
        if (pState.hintsLeft === 0 && btn) { btn.disabled = true; btn.innerText = "OP"; }
        puzUpdateScore();
        puzCheckWin();
    }
}
function puzCheckWin() {
    if (pState.correctCount === (pState.rows * pState.cols)) {
        if (typeof memFireConfetti === 'function') memFireConfetti();
        setTimeout(() => {
            if (typeof showWinnerModal === 'function') showWinnerModal("Jij");
        }, 500);
    }
}
