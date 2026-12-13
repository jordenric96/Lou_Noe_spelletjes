// TEKENEN.JS - KINDVRIENDELIJKE FULL-SCREEN WIZARD + SMART PALETTE
console.log("Tekenen.js geladen (Wizard)...");

let drawState = {
    isDrawing: false,
    color: '#000000', lineWidth: 5, lastX: 0, lastY: 0,
    player: null,
    playerEmoji: '🌟',
    selectedTheme: null,
    selectedImageSrc: null,
    smartPalette: []
};

let drawWiz = {
    step: 1, // 1: naam, 2: wit blad of thema, 3: plaatje, 4: start
    showCustomInput: false,
    busy: false
};

const defaultPalette = [
    '#F44336', '#2196F3', '#4CAF50', '#FFEB3B', '#FF9800',
    '#9C27B0', '#795548', '#00BCD4', '#E91E63', '#CDDC39'
];

const getDrawPlayers = () => (typeof memDefaultPlayers !== 'undefined') ? memDefaultPlayers : [
    { name: 'Lou', emoji: '👦🏻' }, { name: 'Noé', emoji: '👶🏼' },
    { name: 'Oliver', emoji: '👦🏼' }, { name: 'Manon', emoji: '👧🏼' },
    { name: 'Lore', emoji: '👩🏻' }, { name: 'Jorden', emoji: '🧔🏻' },
    { name: 'Bert', emoji: '👨🏻' }, { name: 'Karen', emoji: '👱🏼‍♀️' },
    { name: 'Vince', emoji: '👩🏽‍🦱' }, { name: 'Fran', emoji: '👩🏻' }
];

function drawEsc(str) {
    return String(str).replace(/[&<>"']/g, m => ({
        '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[m]));
}

function drawPlay(s) { if (typeof playSound === 'function') playSound(s); }

// --- 1. KLEUR EXTRACTIE ---
function getHexDiff(hex1, hex2) {
    const r1 = parseInt(hex1.substring(1, 3), 16), g1 = parseInt(hex1.substring(3, 5), 16), b1 = parseInt(hex1.substring(5, 7), 16);
    const r2 = parseInt(hex2.substring(1, 3), 16), g2 = parseInt(hex2.substring(3, 5), 16), b2 = parseInt(hex2.substring(5, 7), 16);
    return Math.sqrt(Math.pow(r1 - r2, 2) + Math.pow(g1 - g2, 2) + Math.pow(b1 - b2, 2));
}

function extractColors(imgSrc) {
    return new Promise((resolve) => {
        const img = new Image(); img.src = imgSrc; img.crossOrigin = "Anonymous";
        img.onload = () => {
            const c = document.createElement('canvas'); const ctx = c.getContext('2d');
            const scale = Math.min(1, 100 / Math.max(img.width, img.height));
            c.width = img.width * scale; c.height = img.height * scale;
            ctx.drawImage(img, 0, 0, c.width, c.height);

            try {
                const data = ctx.getImageData(0, 0, c.width, c.height).data;
                const colorCounts = {};
                for (let i = 0; i < data.length; i += 4) {
                    const r = data[i], g = data[i + 1], b = data[i + 2], a = data[i + 3];
                    if (a < 128 || (r > 230 && g > 230 && b > 230)) continue;
                    const hex = "#" + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1).toUpperCase();
                    colorCounts[hex] = (colorCounts[hex] || 0) + 1;
                }

                const sortedHex = Object.keys(colorCounts).sort((a, b) => colorCounts[b] - colorCounts[a]);
                const finalPalette = ['#000000', '#FFFFFF'];

                for (let color of sortedHex) {
                    if (finalPalette.length >= 12) break;
                    if (finalPalette.every(ec => getHexDiff(color, ec) > 60)) finalPalette.push(color);
                }
                for (let defColor of defaultPalette) {
                    if (finalPalette.length >= 12) break;
                    if (finalPalette.every(ec => getHexDiff(defColor, ec) > 40)) finalPalette.push(defColor);
                }
                resolve(finalPalette);
            } catch (e) { resolve(['#000000', '#FFFFFF', ...defaultPalette]); }
        };
        img.onerror = () => resolve(['#000000', '#FFFFFF', ...defaultPalette]);
    });
}

// --- 2. FULL-SCREEN WIZARD ---
function startDrawingGame() { startDrawingSetup(); }

function startDrawingSetup() {
    drawState.player = null;
    drawState.playerEmoji = '🌟';
    drawState.selectedTheme = null;
    drawState.selectedImageSrc = null;
    drawWiz = { step: 1, showCustomInput: false, busy: false };
    drawRenderWizard();
}

function drawRenderWizard() {
    const board = document.getElementById('game-board');
    if (!board) return;

    const canFs = Boolean(document.documentElement.requestFullscreen);
    const totalSteps = drawState.selectedImageSrc === 'blank' ? 3 : 4;
    const activeDot = (drawState.selectedImageSrc === 'blank' && drawWiz.step === 4) ? 3 : drawWiz.step;
    const dots = Array.from({ length: totalSteps }, (_, idx) => {
        const n = idx + 1;
        return `<span class="mem-wiz-dot ${n === activeDot ? 'active' : (n < activeDot ? 'done' : '')}"></span>`;
    }).join('');

    let titleHTML = '';
    let bodyHTML = '';

    if (drawWiz.step === 1) {
        titleHTML = 'Wie gaat er tekenen?';
        const cards = getDrawPlayers().map(p => `
            <button class="mem-wiz-player-btn ${drawState.player === p.name ? 'picked' : ''}"
                    onclick="drawPickPlayer('${p.name}', '${p.emoji}')">
                <span class="mem-wiz-emoji">${p.emoji}</span>
                <span class="mem-wiz-name">${p.name}</span>
            </button>
        `).join('');

        const customArea = drawWiz.showCustomInput
            ? `<div class="mem-wiz-custom-box">
                   <input type="text" id="draw-custom-name" placeholder="Typ een naam..." maxlength="14"
                          onkeydown="if(event.key==='Enter') drawAddCustomPlayer()">
                   <button class="mem-wiz-custom-ok" onclick="drawAddCustomPlayer()">OK</button>
               </div>`
            : `<button class="mem-wiz-custom-toggle" onclick="drawToggleCustom()">➕ Andere naam</button>`;

        bodyHTML = `
            <div class="mem-wiz-player-grid">${cards}</div>
            <div class="mem-wiz-custom-wrap">${customArea}</div>
        `;
    } else if (drawWiz.step === 2) {
        titleHTML = 'Wat wil je tekenen?';
        let cardsHTML = `
            <button class="mem-wiz-theme-btn" onclick="drawPickBlank()">
                <div class="mem-wiz-theme-img mem-wiz-blank-icon">📄</div>
                <div class="mem-wiz-theme-label">Wit Blad</div>
            </button>
        `;

        if (typeof memThemes !== 'undefined') {
            Object.keys(memThemes).forEach(key => {
                const t = memThemes[key];
                if (!t.locked && !t.isMix) {
                    const label = t.label || (key.charAt(0).toUpperCase() + key.slice(1));
                    cardsHTML += `
                        <button class="mem-wiz-theme-btn" onclick="drawPickTheme('${key}')">
                            <div class="mem-wiz-theme-img">
                                <img src="${t.path}cover.png" alt="${label}" onerror="this.src='assets/images/icon.png'">
                            </div>
                            <div class="mem-wiz-theme-label">${label}</div>
                        </button>
                    `;
                }
            });
        }
        bodyHTML = `<div class="mem-wiz-theme-grid">${cardsHTML}</div>`;
    } else if (drawWiz.step === 3) {
        titleHTML = 'Kies een plaatje!';
        const t = memThemes[drawState.selectedTheme];
        let imgsHTML = '';
        for (let i = 1; i <= 15; i++) {
            const src = `${t.path}${i}.${t.extension}`;
            imgsHTML += `
                <button class="mem-wiz-theme-btn ${drawState.selectedImageSrc === src ? 'selected' : ''}"
                        onclick="drawPickImage('${src}', this)">
                    <div class="mem-wiz-theme-img"><img src="${src}" loading="lazy"></div>
                </button>
            `;
        }
        bodyHTML = `<div class="mem-wiz-theme-grid">${imgsHTML}</div>`;
    } else {
        titleHTML = 'Klaar om te tekenen?';
        const previewHTML = drawState.selectedImageSrc === 'blank'
            ? `<div class="mem-wiz-ready-theme">
                   <div class="mem-wiz-theme-img mem-wiz-blank-icon" style="width:150px; height:150px;">📄</div>
                   <span>Wit Blad</span>
               </div>`
            : `<div class="mem-wiz-ready-theme">
                   <img src="${drawState.selectedImageSrc}" alt="Tekening">
               </div>`;

        bodyHTML = `
            <div class="mem-wiz-ready">
                ${previewHTML}
                <div class="mem-wiz-ready-pill" style="background:#EC407A">
                    ${drawState.playerEmoji} ${drawEsc(drawState.player)}
                </div>
                <button class="mem-wiz-start-btn" onclick="initDrawing()">🎨 START!</button>
            </div>
        `;
    }

    board.innerHTML = `
        <div class="mem-wiz">
            <div class="mem-wiz-top">
                <button class="mem-wiz-back" onclick="drawWizardBack()">
                    ${drawWiz.step === 1 ? '🏠 Menu' : '⬅️ Terug'}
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

    if (drawWiz.step === 1 && drawWiz.showCustomInput) {
        const inp = document.getElementById('draw-custom-name');
        if (inp) inp.focus();
    }
}

function drawPickPlayer(name, emoji) {
    if (drawWiz.busy) return;
    drawPlay('pop');
    drawWiz.busy = true;
    drawState.player = name;
    drawState.playerEmoji = emoji || '🌟';
    drawWiz.showCustomInput = false;
    setTimeout(() => {
        drawWiz.step = 2;
        drawWiz.busy = false;
        drawRenderWizard();
    }, 200);
}

function drawToggleCustom() {
    drawPlay('click');
    drawWiz.showCustomInput = true;
    drawRenderWizard();
}

function drawAddCustomPlayer() {
    const inp = document.getElementById('draw-custom-name');
    if (!inp) return;
    const name = inp.value.trim();
    if (name) drawPickPlayer(name, '🌟');
}

function drawPickBlank() {
    if (drawWiz.busy) return;
    drawPlay('pop');
    drawWiz.busy = true;
    drawState.selectedTheme = null;
    drawState.selectedImageSrc = 'blank';
    setTimeout(() => {
        drawWiz.step = 4;
        drawWiz.busy = false;
        drawRenderWizard();
    }, 200);
}

function drawPickTheme(themeKey) {
    if (drawWiz.busy) return;
    drawPlay('pop');
    drawWiz.busy = true;
    drawState.selectedTheme = themeKey;
    drawState.selectedImageSrc = null;
    setTimeout(() => {
        drawWiz.step = 3;
        drawWiz.busy = false;
        drawRenderWizard();
    }, 200);
}

function drawPickImage(src, btn) {
    if (drawWiz.busy) return;
    drawPlay('pop');
    drawWiz.busy = true;
    drawState.selectedImageSrc = src;
    document.querySelectorAll('.mem-wiz-theme-btn').forEach(b => b.classList.remove('selected'));
    if (btn) btn.classList.add('selected');
    setTimeout(() => {
        drawWiz.step = 4;
        drawWiz.busy = false;
        drawRenderWizard();
    }, 200);
}

function drawWizardBack() {
    if (drawWiz.busy) return;
    drawPlay('click');
    if (drawWiz.step === 1) { location.reload(); return; }
    if (drawWiz.step === 4 && drawState.selectedImageSrc === 'blank') {
        drawState.selectedImageSrc = null;
        drawWiz.step = 2;
    } else {
        drawWiz.step--;
    }
    drawWiz.showCustomInput = false;
    drawRenderWizard();
}

// --- 3. INIT GAME ---
async function initDrawing() {
    drawPlay('win');
    const board = document.getElementById('game-board');
    let palette = ['#000000', '#FFFFFF', ...defaultPalette];
    let bgHTML = '';

    if (drawState.selectedImageSrc && drawState.selectedImageSrc !== 'blank') {
        board.innerHTML = `<div class="mem-wiz"><div class="mem-wiz-body"><div class="mem-wiz-loading">🎨<br>Kleuren mengen...</div></div></div>`;
        palette = await extractColors(drawState.selectedImageSrc);
        bgHTML = `<img src="${drawState.selectedImageSrc}" class="tracing-bg">`;
    }

    const paletteHTML = palette.map(c => {
        const isActive = c === '#000000' ? 'active' : '';
        return `<div class="paint-btn ${isActive}" style="background:${c}" onclick="setDrawColor('${c}', this)"></div>`;
    }).join('');

    board.innerHTML = `
        <div class="drawing-container">
            <div class="drawing-header">
                <button class="tool-btn" onclick="startDrawingSetup()">⬅ Terug</button>
                <div class="player-tag">${drawState.playerEmoji} ${drawEsc(drawState.player)}'s Kunstwerk</div>
                <button class="action-btn" onclick="saveDrawing()">💾 Opslaan</button>
            </div>

            <div class="canvas-wrapper" id="canvas-wrapper">
                ${bgHTML}
                <canvas id="draw-canvas"></canvas>
            </div>

            <div class="drawing-toolbar">
                <div class="paint-row">${paletteHTML}</div>
                <div class="tools-row">
                    <div style="display:flex; gap:5px;">
                        <button class="size-btn active" onclick="setLineWidth(5, this)"><div class="size-dot" style="width:5px; height:5px;"></div></button>
                        <button class="size-btn" onclick="setLineWidth(10, this)"><div class="size-dot" style="width:10px; height:10px;"></div></button>
                        <button class="size-btn" onclick="setLineWidth(25, this)"><div class="size-dot" style="width:18px; height:18px;"></div></button>
                    </div>
                    <div style="display:flex; gap:5px;">
                        <button class="action-btn eraser-btn" onclick="setEraser(this)">Gum</button>
                        <button class="action-btn clear-btn" onclick="clearCanvas()">Wis</button>
                    </div>
                </div>
            </div>
        </div>
    `;

    setupCanvas();
    drawState.color = '#000000'; drawState.lineWidth = 5;
}

// --- 4. CANVAS FUNCTIES ---
function setupCanvas() {
    const canvas = document.getElementById('draw-canvas');
    const wrapper = document.getElementById('canvas-wrapper');
    const ctx = canvas.getContext('2d');
    canvas.width = wrapper.clientWidth; canvas.height = wrapper.clientHeight;
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';

    canvas.addEventListener('mousedown', startPos);
    canvas.addEventListener('mouseup', endPos);
    canvas.addEventListener('mousemove', draw);
    canvas.addEventListener('touchstart', (e) => { e.preventDefault(); startPos(e.touches[0]); }, { passive: false });
    canvas.addEventListener('touchend', (e) => { e.preventDefault(); endPos(); }, { passive: false });
    canvas.addEventListener('touchmove', (e) => { e.preventDefault(); draw(e.touches[0]); }, { passive: false });

    function startPos(e) {
        drawState.isDrawing = true;
        ctx.strokeStyle = drawState.color; ctx.lineWidth = drawState.lineWidth;
        draw(e);
    }
    function endPos() { drawState.isDrawing = false; ctx.beginPath(); }
    function draw(e) {
        if (!drawState.isDrawing) return;
        const rect = canvas.getBoundingClientRect();
        ctx.lineTo(e.clientX - rect.left, e.clientY - rect.top);
        ctx.stroke(); ctx.beginPath();
        ctx.moveTo(e.clientX - rect.left, e.clientY - rect.top);
    }
}

function setDrawColor(color, btn) {
    drawPlay('click');
    drawState.color = color;
    document.querySelectorAll('.paint-btn, .eraser-btn').forEach(b => b.classList.remove('active', 'active-tool'));
    if (btn) btn.classList.add('active');
}

function setEraser(btn) {
    drawPlay('click');
    drawState.color = '#FFFFFF';
    document.querySelectorAll('.paint-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active-tool');
}

function setLineWidth(width, btn) {
    drawPlay('click');
    drawState.lineWidth = width;
    document.querySelectorAll('.size-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
}

function clearCanvas() {
    if (confirm("Wil je alles wissen?")) {
        drawPlay('error');
        const canvas = document.getElementById('draw-canvas');
        canvas.getContext('2d').clearRect(0, 0, canvas.width, canvas.height);
    }
}

function saveDrawing() {
    drawPlay('victory');
    const canvas = document.getElementById('draw-canvas');
    const link = document.createElement('a');
    link.download = `Tekening-${drawState.player || 'Kids'}.png`;

    const composite = document.createElement('canvas');
    composite.width = canvas.width; composite.height = canvas.height;
    const cCtx = composite.getContext('2d');

    cCtx.fillStyle = "#FFFFFF"; cCtx.fillRect(0, 0, composite.width, composite.height);
    const bgImg = document.querySelector('.tracing-bg');
    if (bgImg) {
        cCtx.globalAlpha = 0.3;
        const hRatio = composite.width / bgImg.naturalWidth;
        const vRatio = composite.height / bgImg.naturalHeight;
        const ratio = Math.min(hRatio, vRatio);
        const cx = (composite.width - bgImg.naturalWidth * ratio) / 2;
        const cy = (composite.height - bgImg.naturalHeight * ratio) / 2;
        cCtx.drawImage(bgImg, 0, 0, bgImg.naturalWidth, bgImg.naturalHeight, cx, cy, bgImg.naturalWidth * ratio, bgImg.naturalHeight * ratio);
        cCtx.globalAlpha = 1.0;
    }
    cCtx.drawImage(canvas, 0, 0);
    link.href = composite.toDataURL(); link.click();
}
