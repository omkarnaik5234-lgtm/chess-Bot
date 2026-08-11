/* =========================================================================
   AI CHESS BOT — script.js
   -------------------------------------------------------------------------
   Chess RULES (legal moves, check, checkmate, castling, en passant,
   promotion, draw detection) are handled by the chess.js library.

   Everything related to AI DECISION-MAKING — the Minimax search, the
   Alpha-Beta pruning, move ordering and the position evaluation function —
   is implemented from scratch below. No external engine (Stockfish, etc.)
   and no online API is used anywhere in this file.

   Fixed convention for this build: the human always plays White, the AI
   always plays Black. (Colour selection is listed as a future extension
   in the README.)
   ========================================================================= */

/* ---------------------------------------------------------------------
   0. CONSTANTS
   --------------------------------------------------------------------- */

const PLAYER_COLOR = 'w';
const AI_COLOR = 'b';

const PIECE_VALUES = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 20000 };

const CHECKMATE_SCORE = 100000;

const WHITE_UNICODE = { p: '♙', n: '♘', b: '♗', r: '♖', q: '♕', k: '♔' };
const BLACK_UNICODE = { p: '♟', n: '♞', b: '♝', r: '♜', q: '♛', k: '♚' };

const CENTER_SQUARES = ['d4', 'e4', 'd5', 'e5'];

const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];

// Piece-square tables (White's perspective; mirrored vertically for Black).
// Standard, widely-used values (see chessprogramming.org).
const PST = {
    p: [
        0, 0, 0, 0, 0, 0, 0, 0,
        50, 50, 50, 50, 50, 50, 50, 50,
        10, 10, 20, 30, 30, 20, 10, 10,
        5, 5, 10, 25, 25, 10, 5, 5,
        0, 0, 0, 20, 20, 0, 0, 0,
        5, -5, -10, 0, 0, -10, -5, 5,
        5, 10, 10, -20, -20, 10, 10, 5,
        0, 0, 0, 0, 0, 0, 0, 0
    ],
    n: [
        -50, -40, -30, -30, -30, -30, -40, -50,
        -40, -20, 0, 0, 0, 0, -20, -40,
        -30, 0, 10, 15, 15, 10, 0, -30,
        -30, 5, 15, 20, 20, 15, 5, -30,
        -30, 0, 15, 20, 20, 15, 0, -30,
        -30, 5, 10, 15, 15, 10, 5, -30,
        -40, -20, 0, 5, 5, 0, -20, -40,
        -50, -40, -30, -30, -30, -30, -40, -50
    ],
    b: [
        -20, -10, -10, -10, -10, -10, -10, -20,
        -10, 0, 0, 0, 0, 0, 0, -10,
        -10, 0, 5, 10, 10, 5, 0, -10,
        -10, 5, 5, 10, 10, 5, 5, -10,
        -10, 0, 10, 10, 10, 10, 0, -10,
        -10, 10, 10, 10, 10, 10, 10, -10,
        -10, 5, 0, 0, 0, 0, 5, -10,
        -20, -10, -10, -10, -10, -10, -10, -20
    ],
    r: [
        0, 0, 0, 0, 0, 0, 0, 0,
        5, 10, 10, 10, 10, 10, 10, 5,
        -5, 0, 0, 0, 0, 0, 0, -5,
        -5, 0, 0, 0, 0, 0, 0, -5,
        -5, 0, 0, 0, 0, 0, 0, -5,
        -5, 0, 0, 0, 0, 0, 0, -5,
        -5, 0, 0, 0, 0, 0, 0, -5,
        0, 0, 0, 5, 5, 0, 0, 0
    ],
    q: [
        -20, -10, -10, -5, -5, -10, -10, -20,
        -10, 0, 0, 0, 0, 0, 0, -10,
        -10, 0, 5, 5, 5, 5, 0, -10,
        -5, 0, 5, 5, 5, 5, 0, -5,
        0, 0, 5, 5, 5, 5, 0, -5,
        -10, 5, 5, 5, 5, 5, 0, -10,
        -10, 0, 5, 0, 0, 0, 0, -10,
        -20, -10, -10, -5, -5, -10, -10, -20
    ],
    k: [
        -30, -40, -40, -50, -50, -40, -40, -30,
        -30, -40, -40, -50, -50, -40, -40, -30,
        -30, -40, -40, -50, -50, -40, -40, -30,
        -30, -40, -40, -50, -50, -40, -40, -30,
        -20, -30, -30, -40, -40, -30, -30, -20,
        -10, -20, -20, -20, -20, -20, -20, -10,
        20, 20, 0, 0, 0, 0, 20, 20,
        20, 30, 10, 0, 0, 10, 30, 20
    ]
};

/* ---------------------------------------------------------------------
   1. GLOBAL STATE
   --------------------------------------------------------------------- */

let game = new Chess();
let selectedSquare = null;
let legalTargets = [];       // verbose legal moves from the selected square
let isAIThinking = false;
let isGameOver = false;
let searchDepth = 3;         // Medium by default

/* ---------------------------------------------------------------------
   2. DOM REFERENCES
   --------------------------------------------------------------------- */

const boardEl = document.getElementById('board');
const rankLabelsEl = document.getElementById('rankLabels');
const fileLabelsEl = document.getElementById('fileLabels');
const turnValueEl = document.getElementById('turnValue');
const thinkingValueEl = document.getElementById('thinkingValue');
const evalFillEl = document.getElementById('evalFill');
const evalReadoutEl = document.getElementById('evalReadout');
const engineLineEl = document.getElementById('engineLine');
const difficultyLabelEl = document.getElementById('difficultyLabel');
const resultLabelEl = document.getElementById('resultLabel');
const capturedByPlayerEl = document.getElementById('capturedByPlayer');
const capturedByAIEl = document.getElementById('capturedByAI');
const moveLedgerEl = document.getElementById('moveLedger');
const gameOverModal = document.getElementById('gameOverModal');
const gameOverTitle = document.getElementById('gameOverTitle');
const gameOverSubtitle = document.getElementById('gameOverSubtitle');

/* ---------------------------------------------------------------------
   3. INITIALIZATION
   --------------------------------------------------------------------- */

function initializeGame() {
    game = new Chess();
    selectedSquare = null;
    legalTargets = [];
    isAIThinking = false;
    isGameOver = false;

    gameOverModal.classList.add('hidden');
    resultLabelEl.textContent = 'In progress';
    engineLineEl.textContent = `Depth ${searchDepth} · waiting for your move`;

    renderLabels();
    renderBoard();
    updateTurnIndicator();
    updateEvalDisplay(evaluateBoard());
    refreshDerivedUI();
}

function renderLabels() {
    rankLabelsEl.innerHTML = '';
    for (let r = 8; r >= 1; r--) {
        const span = document.createElement('span');
        span.textContent = r;
        rankLabelsEl.appendChild(span);
    }
    fileLabelsEl.innerHTML = '';
    for (const f of FILES) {
        const span = document.createElement('span');
        span.textContent = f;
        fileLabelsEl.appendChild(span);
    }
}

/* ---------------------------------------------------------------------
   4. RENDERING
   --------------------------------------------------------------------- */

function renderBoard() {
    boardEl.innerHTML = '';
    const boardArray = game.board(); // row 0 = rank 8 ... row 7 = rank 1
    const history = game.history({ verbose: true });
    const lastMove = history.length ? history[history.length - 1] : null;
    const kingInCheckSquare = getKingSquareInCheck();

    for (let row = 0; row < 8; row++) {
        for (let col = 0; col < 8; col++) {
            const file = FILES[col];
            const rank = 8 - row;
            const squareId = `${file}${rank}`;
            const piece = boardArray[row][col];

            const sq = document.createElement('div');
            sq.className = 'square ' + (((col + (7 - row)) % 2 === 0) ? 'dark' : 'light');
            sq.dataset.square = squareId;

            if (piece) {
                const glyph = piece.color === 'w' ? WHITE_UNICODE[piece.type] : BLACK_UNICODE[piece.type];
                const pieceSpan = document.createElement('span');
                pieceSpan.className = 'piece';
                pieceSpan.textContent = glyph;
                sq.appendChild(pieceSpan);
                sq.classList.add(piece.color === 'w' ? 'white-piece' : 'black-piece');
            }

            if (selectedSquare === squareId) sq.classList.add('selected');
            if (lastMove && (lastMove.from === squareId || lastMove.to === squareId)) sq.classList.add('last-move');
            if (kingInCheckSquare === squareId) sq.classList.add('in-check');

            const targetMove = legalTargets.find(m => m.to === squareId);
            if (targetMove) {
                sq.classList.add(targetMove.flags.includes('c') || targetMove.flags.includes('e') ? 'legal-capture' : 'legal-move');
            }

            sq.addEventListener('click', () => handleSquareClick(squareId));
            boardEl.appendChild(sq);
        }
    }
}

function getKingSquareInCheck() {
    if (!game.in_check()) return null;
    const boardArray = game.board();
    const turnColor = game.turn();
    for (let row = 0; row < 8; row++) {
        for (let col = 0; col < 8; col++) {
            const piece = boardArray[row][col];
            if (piece && piece.type === 'k' && piece.color === turnColor) {
                return `${FILES[col]}${8 - row}`;
            }
        }
    }
    return null;
}

function updateTurnIndicator() {
    turnValueEl.textContent = game.turn() === 'w' ? 'White (You)' : 'Black (AI)';
}

function updateEvalDisplay(score) {
    // score is centipawns from White's perspective. Clamp for the bar.
    const pawns = score / 100;
    const clamped = Math.max(-10, Math.min(10, pawns));
    const fillPercent = 50 + (clamped / 10) * 50; // 0..100, 50 = balanced
    evalFillEl.style.height = `${fillPercent}%`;
    const sign = pawns > 0 ? '+' : '';
    evalReadoutEl.textContent = Math.abs(pawns) > 90 ? (pawns > 0 ? '#+' : '#-') : `${sign}${pawns.toFixed(2)}`;
}

function refreshDerivedUI() {
    updateMoveHistory();
    updateCapturedPieces();
}

function updateMoveHistory() {
    const sanHistory = game.history();
    moveLedgerEl.innerHTML = '';
    for (let i = 0; i < sanHistory.length; i += 2) {
        const li = document.createElement('li');
        const white = sanHistory[i] || '';
        const black = sanHistory[i + 1] || '';
        li.textContent = black ? `${white}  ${black}` : white;
        moveLedgerEl.appendChild(li);
    }
    moveLedgerEl.scrollTop = moveLedgerEl.scrollHeight;
}

function updateCapturedPieces() {
    const verboseHistory = game.history({ verbose: true });
    capturedByPlayerEl.innerHTML = '';
    capturedByAIEl.innerHTML = '';
    for (const m of verboseHistory) {
        if (!m.captured) continue;
        const capturedColor = m.color === 'w' ? 'b' : 'w';
        const glyph = capturedColor === 'w' ? WHITE_UNICODE[m.captured] : BLACK_UNICODE[m.captured];
        const span = document.createElement('span');
        span.textContent = glyph;
        if (m.color === PLAYER_COLOR) {
            capturedByPlayerEl.appendChild(span);
        } else {
            capturedByAIEl.appendChild(span);
        }
    }
}

/* ---------------------------------------------------------------------
   5. PLAYER INTERACTION
   --------------------------------------------------------------------- */

function handleSquareClick(squareId) {
    if (isGameOver || isAIThinking || game.turn() !== PLAYER_COLOR) return;

    const pieceOnSquare = game.get(squareId);

    if (!selectedSquare) {
        if (pieceOnSquare && pieceOnSquare.color === PLAYER_COLOR) {
            selectedSquare = squareId;
            legalTargets = game.moves({ square: squareId, verbose: true });
            renderBoard();
        }
        return;
    }

    if (squareId === selectedSquare) {
        selectedSquare = null;
        legalTargets = [];
        renderBoard();
        return;
    }

    const chosenMove = legalTargets.find(m => m.to === squareId);
    if (chosenMove) {
        makePlayerMove(chosenMove);
        return;
    }

    // Clicked a different own piece — reselect instead of deselecting.
    if (pieceOnSquare && pieceOnSquare.color === PLAYER_COLOR) {
        selectedSquare = squareId;
        legalTargets = game.moves({ square: squareId, verbose: true });
        renderBoard();
    } else {
        selectedSquare = null;
        legalTargets = [];
        renderBoard();
    }
}

function makePlayerMove(moveObj) {
    // Auto-promote to Queen for simplicity (noted as a future improvement).
    const options = { from: moveObj.from, to: moveObj.to };
    if (moveObj.flags.includes('p')) options.promotion = 'q';

    const result = game.move(options);
    if (!result) return;

    selectedSquare = null;
    legalTargets = [];

    renderBoard();
    updateTurnIndicator();
    updateEvalDisplay(evaluateBoard());
    refreshDerivedUI();

    if (checkGameOver()) return;

    scheduleAIMove();
}

/* ---------------------------------------------------------------------
   6. AI TURN ORCHESTRATION
   --------------------------------------------------------------------- */

function scheduleAIMove() {
    isAIThinking = true;
    thinkingValueEl.textContent = '🤖 AI is thinking…';
    thinkingValueEl.classList.add('thinking');
    engineLineEl.textContent = `Depth ${searchDepth} · searching…`;

    // setTimeout hands control back to the browser so the "thinking" state
    // actually paints before the (synchronous, blocking) search runs.
    setTimeout(() => {
        makeAIMove();
    }, 60);
}

function makeAIMove() {
    const t0 = performance.now();
    const { move, evaluation } = getBestMove(searchDepth);
    const elapsedMs = Math.round(performance.now() - t0);

    if (move) {
        game.move({ from: move.from, to: move.to, promotion: move.promotion || 'q' });
    }

    isAIThinking = false;
    thinkingValueEl.textContent = 'Ready';
    thinkingValueEl.classList.remove('thinking');

    renderBoard();
    updateTurnIndicator();
    updateEvalDisplay(evaluation);
    refreshDerivedUI();

    const sanPlayed = game.history().slice(-1)[0] || '—';
    const evalPawns = (evaluation / 100).toFixed(2);
    const sign = evaluation > 0 ? '+' : '';
    engineLineEl.textContent = `AI played ${sanPlayed} · Eval ${sign}${evalPawns} · Depth ${searchDepth} · ${elapsedMs}ms`;

    checkGameOver();
}

/* ---------------------------------------------------------------------
   7. AI ENGINE — MOVE SELECTION, MINIMAX, ALPHA-BETA PRUNING
   --------------------------------------------------------------------- */

// getBestMove(): the search "root". Tries every legal move for the side
// to move, recurses with minimax(), and keeps the move with the best
// score for that side (maximize if White to move, minimize if Black).
function getBestMove(depth) {
    const moves = orderMoves(game.moves({ verbose: true }));
    const maximizing = game.turn() === 'w';

    let bestMove = null;
    let bestValue = maximizing ? -Infinity : Infinity;
    let alpha = -Infinity;
    let beta = Infinity;

    for (const move of moves) {
        game.move({ from: move.from, to: move.to, promotion: move.promotion || 'q' });
        const value = minimax(depth - 1, alpha, beta, !maximizing);
        game.undo();

        if (maximizing ? value > bestValue : value < bestValue) {
            bestValue = value;
            bestMove = move;
        }
        if (maximizing) alpha = Math.max(alpha, bestValue);
        else beta = Math.min(beta, bestValue);
    }

    // Fallback safety net: if nothing was picked (shouldn't happen unless
    // there are no legal moves at all), just take the first legal move.
    if (!bestMove && moves.length) bestMove = moves[0];

    return { move: bestMove, evaluation: bestValue === Infinity || bestValue === -Infinity ? evaluateBoard() : bestValue };
}

// minimax(): classic recursive Minimax with Alpha-Beta pruning.
//   depth            — plies remaining to search
//   alpha            — best score the maximizing player can guarantee so far
//   beta             — best score the minimizing player can guarantee so far
//   maximizingPlayer — true if it is White's turn at this node (White maximizes)
//
// At each node we:
//   1. Stop and evaluate if we've hit depth 0 or the game has ended
//      (checkmate / stalemate / draw) — this is the recursion base case.
//   2. Generate & order legal moves.
//   3. Try each move, recurse one ply deeper with the roles swapped.
//   4. Track the best value for whoever is "to move" at this node.
//   5. ALPHA-BETA PRUNING: once we find a branch that is already worse
//      for the OTHER player than a branch they can get elsewhere in the
//      tree, we stop examining the remaining sibling moves — they cannot
//      change the final decision, so exploring them would be wasted work.
function minimax(depth, alpha, beta, maximizingPlayer) {
    if (depth === 0 || game.game_over()) {
        return evaluateBoard();
    }

    const moves = orderMoves(game.moves({ verbose: true }));

    if (maximizingPlayer) {
        let maxEval = -Infinity;
        for (const move of moves) {
            game.move({ from: move.from, to: move.to, promotion: move.promotion || 'q' });
            const evalScore = minimax(depth - 1, alpha, beta, false);
            game.undo();

            maxEval = Math.max(maxEval, evalScore);
            alpha = Math.max(alpha, evalScore);

            // PRUNE: beta is the minimizing player's guaranteed ceiling. If our
            // maximum so far already exceeds it, the minimizer would never let
            // this branch happen — skip the rest of the sibling moves.
            if (beta <= alpha) break;
        }
        return maxEval;
    } else {
        let minEval = Infinity;
        for (const move of moves) {
            game.move({ from: move.from, to: move.to, promotion: move.promotion || 'q' });
            const evalScore = minimax(depth - 1, alpha, beta, true);
            game.undo();

            minEval = Math.min(minEval, evalScore);
            beta = Math.min(beta, evalScore);

            // PRUNE: symmetric case — alpha is the maximizing player's
            // guaranteed floor. If our minimum so far already falls below it,
            // the maximizer would never allow this branch — stop searching it.
            if (beta <= alpha) break;
        }
        return minEval;
    }
}

// orderMoves(): improves Alpha-Beta pruning efficiency by examining the
// most promising moves first (checkmates, then captures ranked by
// MVV-LVA, then promotions, then checks, then everything else). chess.js
// computes the SAN (with '+' / '#' suffixes) at generation time, so we
// can detect checks/checkmates here without simulating each move.
function orderMoves(moves) {
    return moves.slice().sort((a, b) => scoreForOrdering(b) - scoreForOrdering(a));
}

function scoreForOrdering(move) {
    let score = 0;

    if (move.san.includes('#')) {
        score += 100000; // 1. Checkmate moves
    } else if (move.flags.includes('c') || move.flags.includes('e')) {
        // 2. Captures — MVV-LVA: prioritize capturing high-value pieces
        //    with low-value pieces.
        const victimType = move.captured || 'p'; // en passant captures a pawn
        const victimValue = PIECE_VALUES[victimType] || 0;
        const attackerValue = PIECE_VALUES[move.piece] || 0;
        score += 10000 + victimValue * 10 - attackerValue;
    }

    if (move.flags.includes('p')) {
        score += 8000 + (PIECE_VALUES[move.promotion] || 0); // promotions
    }

    if (move.san.includes('+')) {
        score += 500; // 3. Checks
    }

    if (CENTER_SQUARES.includes(move.to)) {
        score += 20; // small nudge toward central, generally "stronger" moves
    }

    return score;
}

/* ---------------------------------------------------------------------
   8. POSITION EVALUATION
   --------------------------------------------------------------------- */

// evaluateBoard(): the heart of the AI's "chess understanding". Returns a
// score in centipawns from WHITE's perspective (positive = good for
// White, negative = good for Black). This single function is what the
// Minimax search is trying to maximize/minimize at every leaf node.
function evaluateBoard() {
    if (game.in_checkmate()) {
        // The side whose turn it is has been checkmated and has lost.
        return game.turn() === 'w' ? -CHECKMATE_SCORE : CHECKMATE_SCORE;
    }
    if (game.in_draw() || game.in_stalemate() || game.in_threefold_repetition() || game.insufficient_material()) {
        return 0;
    }

    let score = 0;
    score += evaluateMaterial();
    score += evaluatePosition();      // piece-square tables + center control
    score += evaluateKingSafety();
    score += evaluatePawnStructure();
    score += evaluateMobility();
    return score;
}

// evaluateMaterial(): the classic sum of piece values. Almost always the
// single largest factor in the evaluation.
function evaluateMaterial() {
    const boardArray = game.board();
    let total = 0;
    for (let row = 0; row < 8; row++) {
        for (let col = 0; col < 8; col++) {
            const piece = boardArray[row][col];
            if (!piece) continue;
            const value = PIECE_VALUES[piece.type];
            total += piece.color === 'w' ? value : -value;
        }
    }
    return total;
}

// evaluatePosition(): piece-square tables reward pieces for standing on
// squares that are typically strong for their type (knights in the
// center, rooks on open files/7th rank, king tucked away, etc.), plus an
// explicit bonus for physically occupying the four central squares.
function evaluatePosition() {
    const boardArray = game.board();
    let total = 0;
    for (let row = 0; row < 8; row++) {
        for (let col = 0; col < 8; col++) {
            const piece = boardArray[row][col];
            if (!piece) continue;
            const table = PST[piece.type];
            const index = piece.color === 'w' ? row * 8 + col : (7 - row) * 8 + col;
            const pstValue = table[index];
            total += piece.color === 'w' ? pstValue : -pstValue;

            const squareId = `${FILES[col]}${8 - row}`;
            if (CENTER_SQUARES.includes(squareId)) {
                total += piece.color === 'w' ? 15 : -15;
            }
        }
    }
    return total;
}

// evaluateMobility(): rewards the side to move for having more available
// legal moves ("piece activity"). This is a light-weight, single-call
// approximation (full two-sided mobility would require reconstructing
// the position with the turn flipped at every leaf, which is far more
// expensive) — see README "Future Improvements".
function evaluateMobility() {
    const moveCount = game.moves().length;
    const weight = 2;
    return game.turn() === 'w' ? moveCount * weight : -moveCount * weight;
}

// evaluateKingSafety(): penalizes an exposed king — missing pawn shield
// directly in front of it, or standing on a file with no friendly pawns
// on it at all (open/semi-open file next to the enemy).
function evaluateKingSafety() {
    const boardArray = game.board();
    let total = 0;

    for (const color of ['w', 'b']) {
        const kingPos = findKing(boardArray, color);
        if (!kingPos) continue;
        const { row, col } = kingPos;

        const shieldRow = color === 'w' ? row - 1 : row + 1; // one rank in front
        let missingShield = 0;
        for (const dc of [-1, 0, 1]) {
            const c = col + dc;
            if (c < 0 || c > 7 || shieldRow < 0 || shieldRow > 7) continue;
            const p = boardArray[shieldRow][c];
            if (!(p && p.type === 'p' && p.color === color)) missingShield++;
        }

        let hasOwnPawnOnFile = false;
        for (let r = 0; r < 8; r++) {
            const p = boardArray[r][col];
            if (p && p.type === 'p' && p.color === color) { hasOwnPawnOnFile = true; break; }
        }

        let penalty = missingShield * 10;
        if (!hasOwnPawnOnFile) penalty += 20;

        total += color === 'w' ? -penalty : penalty;
    }

    return total;
}

function findKing(boardArray, color) {
    for (let row = 0; row < 8; row++) {
        for (let col = 0; col < 8; col++) {
            const p = boardArray[row][col];
            if (p && p.type === 'k' && p.color === color) return { row, col };
        }
    }
    return null;
}

// evaluatePawnStructure(): rewards/penalizes common pawn-structure themes.
//  - Doubled pawns: multiple own pawns sharing a file (weak, immobile).
//  - Isolated pawns: no friendly pawn on either adjacent file (hard to defend).
//  - Passed pawns: no enemy pawn ahead on its own file or the two adjacent
//    files (free path to promotion) — increasingly valuable near promotion.
function evaluatePawnStructure() {
    const boardArray = game.board();
    const whitePawnFiles = Array.from({ length: 8 }, () => []);
    const blackPawnFiles = Array.from({ length: 8 }, () => []);

    for (let row = 0; row < 8; row++) {
        for (let col = 0; col < 8; col++) {
            const p = boardArray[row][col];
            if (p && p.type === 'p') {
                (p.color === 'w' ? whitePawnFiles : blackPawnFiles)[col].push(row);
            }
        }
    }

    let total = 0;
    total += scorePawnsForColor(whitePawnFiles, blackPawnFiles, 'w');
    total -= scorePawnsForColor(blackPawnFiles, whitePawnFiles, 'b');
    return total;
}

function scorePawnsForColor(ownFiles, enemyFiles, color) {
    let score = 0;

    for (let file = 0; file < 8; file++) {
        const pawnsOnFile = ownFiles[file];
        if (pawnsOnFile.length === 0) continue;

        // Doubled pawns
        if (pawnsOnFile.length > 1) score -= (pawnsOnFile.length - 1) * 15;

        // Isolated pawns
        const leftHas = file > 0 && ownFiles[file - 1].length > 0;
        const rightHas = file < 7 && ownFiles[file + 1].length > 0;
        if (!leftHas && !rightHas) score -= 12 * pawnsOnFile.length;

        // Passed pawns
        for (const row of pawnsOnFile) {
            if (isPassedPawn(row, file, enemyFiles, color)) {
                const rank = color === 'w' ? 7 - row : row; // 0 = own back rank, 7 = promotion rank
                score += 15 + rank * 5;
            }
        }
    }

    return score;
}

function isPassedPawn(row, file, enemyFiles, color) {
    for (const df of [-1, 0, 1]) {
        const f = file + df;
        if (f < 0 || f > 7) continue;
        for (const enemyRow of enemyFiles[f]) {
            if (color === 'w' && enemyRow < row) return false; // enemy pawn ahead (toward rank 1)
            if (color === 'b' && enemyRow > row) return false; // enemy pawn ahead (toward rank 8)
        }
    }
    return true;
}

/* ---------------------------------------------------------------------
   9. GAME LIFECYCLE (undo, restart, resign, game over)
   --------------------------------------------------------------------- */

function checkGameOver() {
    if (!game.game_over()) return false;

    isGameOver = true;
    let title = 'Game Over';
    let subtitle = '';

    if (game.in_checkmate()) {
        const winnerIsAI = game.turn() === 'w'; // side to move is the one checkmated
        title = 'Checkmate!';
        subtitle = winnerIsAI ? 'AI Wins!' : 'You Win!';
        resultLabelEl.textContent = winnerIsAI ? 'AI wins by checkmate' : 'You win by checkmate';
    } else if (game.in_stalemate()) {
        title = 'Stalemate!';
        subtitle = 'Draw!';
        resultLabelEl.textContent = 'Draw by stalemate';
    } else if (game.in_threefold_repetition()) {
        title = 'Draw!';
        subtitle = 'Threefold repetition.';
        resultLabelEl.textContent = 'Draw by repetition';
    } else if (game.insufficient_material()) {
        title = 'Draw!';
        subtitle = 'Insufficient material.';
        resultLabelEl.textContent = 'Draw — insufficient material';
    } else {
        title = 'Draw!';
        subtitle = 'The game is drawn.';
        resultLabelEl.textContent = 'Draw';
    }

    gameOverTitle.textContent = title;
    gameOverSubtitle.textContent = subtitle;
    gameOverModal.classList.remove('hidden');
    return true;
}

function undoLastPair() {
    if (isAIThinking) return;
    // Undo the AI's reply and the player's move that triggered it.
    const undone1 = game.undo();
    if (undone1 && undone1.color === AI_COLOR) {
        game.undo();
    }
    isGameOver = false;
    gameOverModal.classList.add('hidden');
    resultLabelEl.textContent = 'In progress';
    selectedSquare = null;
    legalTargets = [];
    renderBoard();
    updateTurnIndicator();
    updateEvalDisplay(evaluateBoard());
    refreshDerivedUI();
    engineLineEl.textContent = `Depth ${searchDepth} · waiting for your move`;
}

function resignGame() {
    if (isGameOver || isAIThinking) return;
    isGameOver = true;
    gameOverTitle.textContent = 'Game Over';
    gameOverSubtitle.textContent = 'AI Wins! You resigned.';
    resultLabelEl.textContent = 'You resigned';
    gameOverModal.classList.remove('hidden');
}

/* ---------------------------------------------------------------------
   10. UI EVENT WIRING
   --------------------------------------------------------------------- */

document.getElementById('newGameBtn').addEventListener('click', initializeGame);
document.getElementById('restartBtn').addEventListener('click', initializeGame);
document.getElementById('modalNewGameBtn').addEventListener('click', initializeGame);
document.getElementById('undoBtn').addEventListener('click', undoLastPair);
document.getElementById('resignBtn').addEventListener('click', resignGame);

document.querySelectorAll('.diff-btn').forEach(btn => {
    btn.addEventListener('click', () => {
        document.querySelectorAll('.diff-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        searchDepth = parseInt(btn.dataset.depth, 10);
        const label = btn.textContent.trim();
        difficultyLabelEl.textContent = `${label} (depth ${searchDepth})`;
        engineLineEl.textContent = `Depth ${searchDepth} · waiting for your move`;
    });
});

/* ---------------------------------------------------------------------
   11. START
   --------------------------------------------------------------------- */

initializeGame();
