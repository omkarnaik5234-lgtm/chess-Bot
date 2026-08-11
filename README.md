# ♛ AI Chess Bot — Minimax & Alpha-Beta Pruning

A fully playable, browser-based **Human vs AI** chess game built with plain
**HTML, CSS and vanilla JavaScript**. Chess rules are handled by the
`chess.js` library; the AI opponent — move search, pruning, and position
evaluation — is implemented entirely from scratch.

---

## 1. Project Overview

This project lets a human play a complete game of chess against a
computer opponent directly in the browser, with no backend, no build
step, and no external chess engine. The human always plays **White** and
clicks pieces/squares to move; the AI always plays **Black** and replies
automatically using a hand-written **Minimax search with Alpha-Beta
pruning**, guided by a custom position-evaluation function.

It was built to be presentable as a Computer Engineering college
project, internship portfolio piece, or GitHub repository, and to be
easy to explain in a viva/oral exam (see Section 9).

## 2. Features

- Full legal chess rules: check, checkmate, stalemate, castling
  (kingside/queenside), en passant, pawn promotion, draw detection.
- Click-to-move interface with selected-square, legal-move, last-move
  and in-check highlighting.
- AI opponent powered by Minimax + Alpha-Beta pruning, not random moves.
- Custom evaluation function: material, piece-square tables, center
  control, piece mobility, king safety, and pawn structure (doubled /
  isolated / passed pawns).
- Move ordering (checkmates → captures via MVV-LVA → promotions →
  checks → quiet moves) to make Alpha-Beta pruning far more effective.
- Three difficulty levels (Easy = depth 2, Medium = depth 3, Hard =
  depth 4).
- "AI is thinking…" status indicator; the search runs via `setTimeout`
  so the UI can repaint before the (synchronous) search blocks.
- Move ledger in standard "1. e4 e5" pairing format.
- Captured-pieces tray for both sides.
- Live evaluation bar and numeric evaluation readout (in pawns).
- New Game, Restart, Undo (undoes the human+AI move pair), and Resign.
- Responsive layout that works on desktop and mobile.

## 3. Technologies

```text
HTML
CSS
JavaScript
chess.js        (legal move generation & game-state rules only)
Minimax          (hand-written)
Alpha-Beta Pruning (hand-written)
```

No React, Angular, Vue, TypeScript, Python, Java, Node.js, Stockfish, or
backend server is used anywhere in this project.

## 4. Project Structure

```text
ai-chess-bot/
│
├── index.html   — page structure (board, side panel, controls, modal)
├── style.css    — visual design system (layout, board, panels, themes)
├── script.js    — game logic, rendering, and the AI engine
└── README.md    — this file
```

## 5. How the AI Works

```text
Board (chess.js game state)
   ↓
Legal Moves            — chess.js generates every legal move
   ↓
Move Ordering           — likely-best moves are examined first
   ↓
Minimax                 — explores future positions ply by ply
   ↓
Alpha-Beta Pruning       — skips branches that can't affect the result
   ↓
Evaluation Function      — scores each resulting position
   ↓
Best Move                — the move leading to the best guaranteed score
```

**Minimax** assumes both players play optimally: on the AI's turn it
picks the move that *maximizes* its score; it assumes the human will
then pick the move that *minimizes* the AI's score (i.e. best for the
human), and so on, alternating, down to a fixed search depth.

**Alpha-Beta pruning** is an optimization on top of Minimax. It keeps
track of the best score the maximizer can already guarantee (`alpha`)
and the best score the minimizer can already guarantee (`beta`). If, at
any point, a branch is found where `beta <= alpha`, the rest of that
branch's siblings are skipped — they are provably irrelevant to the
final decision, because one side would never allow that line to be
reached. This produces the *exact same move choice* as plain Minimax
while searching far fewer positions.

The **evaluation function** (`evaluateBoard()` in `script.js`) scores a
position in centipawns from White's perspective by combining:

| Component | What it rewards |
|---|---|
| Material | Standard piece values (P=100, N=320, B=330, R=500, Q=900) |
| Piece-square tables | Pieces on squares that are typically strong for their type |
| Center control | Physically occupying d4/e4/d5/e5 |
| Mobility | Having more available legal moves |
| King safety | An intact pawn shield and a non-open king file |
| Pawn structure | Penalizes doubled/isolated pawns, rewards passed pawns |
| Checkmate | ±100000 — dwarfs every other term |

## 6. Installation / How to Run

No build tools, package managers, or servers are required.

1. Download or clone the `ai-chess-bot/` folder.
2. Open `index.html` directly in any modern browser (double-click it),
   **or**
3. In VS Code, install the "Live Server" extension, right-click
   `index.html`, and choose "Open with Live Server".

`chess.js` is loaded from a CDN (`cdnjs.cloudflare.com`), so an internet
connection is needed the first time the page loads.

## 7. Algorithm Complexity

Plain Minimax explores every possible line to the search depth, giving
a time complexity of:

```text
O(b^d)
```

where `b` is the branching factor (roughly 30–35 legal moves in a
typical chess position) and `d` is the search depth in plies. This
grows extremely fast — at depth 4 that's on the order of a million
positions in the worst case.

**Alpha-Beta pruning** doesn't change the worst-case complexity, but
with good move ordering it dramatically reduces the *practical* number
of positions searched — in the best case down to roughly `O(b^(d/2))`,
which is the same result reachable at *double* the depth for the same
amount of work. That's why move ordering (Section on the engine above)
matters: the better the early guesses, the more branches get pruned.

## 8. Future Improvements

- Opening book (avoid re-deriving well-known opening theory)
- Transposition table (cache previously evaluated positions)
- Iterative deepening (search depth 1, then 2, then 3… reusing results)
- Quiescence search (keep searching captures beyond the depth limit to
  avoid the "horizon effect")
- Better evaluation (tapered piece-square tables for the endgame, true
  two-sided mobility, bishop-pair bonus, rook on open file, etc.)
- Run the search inside a **Web Worker** so the UI never blocks, even
  at high depth
- Stronger AI (deeper search, better heuristics)
- Online multiplayer (human vs human over a network)
- Selectable AI color / player color

---

## 9. How to Explain This Project in Viva

**1. What is Minimax?**
An algorithm for two-player, turn-based games where one player tries to
maximize a score and the other tries to minimize it. It looks ahead
several moves, assuming both sides always play their best possible
move, and works backward to decide the best move right now.

**2. Why is Minimax used?**
Chess is a zero-sum, perfect-information game — what's good for one
side is exactly as bad for the other. Minimax models that adversarial
relationship directly: "if I do this, what's the worst my opponent can
do to me in response?"

**3. What is Alpha-Beta pruning?**
An optimization of Minimax that skips exploring branches of the search
tree that cannot possibly influence the final decision, because one of
the two players would never allow that line to be reached.

**4. Why is Alpha-Beta pruning required?**
Because plain Minimax is too slow — it explores every single
possibility. Chess has roughly 30+ legal moves per position, so the
tree grows exponentially with depth. Pruning lets the engine search
noticeably deeper in the same amount of time.

**5. What is an evaluation function?**
Since the AI can't search to the end of the game, it needs a way to
judge "how good" a position looks at the point where it stops
searching. The evaluation function assigns a numeric score to a board
position based on material, piece activity, king safety, pawn
structure, and so on.

**6. How does the AI select a move?**
It generates all legal moves, tries each one, uses Minimax with
Alpha-Beta pruning to look several moves ahead assuming best play from
both sides, and then plays the move that leads to the best guaranteed
evaluation score.

**7. What is chess.js used for?**
Purely for the *rules* of chess: generating legal moves, detecting
check/checkmate/stalemate, handling castling, en passant, promotion,
and tracking the game state (FEN/PGN). It contains no AI or move
selection logic — all decision-making is our own code.

**8. Why didn't you use Stockfish?**
The goal of this project was to design and implement the AI's
decision-making ourselves — Minimax, Alpha-Beta pruning, and the
evaluation function — to demonstrate understanding of these algorithms,
rather than plugging in an existing, already-superhuman engine.

**9. What is the time complexity?**
Plain Minimax is `O(b^d)`. With effective Alpha-Beta pruning and good
move ordering, the practical number of positions searched can shrink
toward `O(b^(d/2))`.

**10. How can the AI be improved?**
Deeper search via faster pruning (transposition tables, iterative
deepening), a more refined evaluation function (tapered endgame tables,
true mobility for both sides), quiescence search to avoid misjudging
positions mid-capture, and moving the search off the main thread with a
Web Worker so it never blocks the page.

**11. What is recursion?**
A function that calls itself to solve smaller sub-problems. Minimax is
recursive: to evaluate "how good is this move", it calls itself to
evaluate "how good is the opponent's best reply", which calls itself
again for the reply after that, and so on until the depth limit.

**12. What is move ordering?**
Sorting the list of candidate moves before searching them so the
strongest-looking moves (checkmates, then captures, then checks) are
tried first. Because Alpha-Beta pruning's effectiveness depends on how
quickly it finds strong bounds, examining good moves early causes far
more branches to be pruned later.

**13. What happens when search depth increases?**
The AI can see further into the future and play more accurately — but
because the tree grows exponentially (`b^d`), each extra ply is
significantly slower to search. That's the direct reason the project
offers Easy/Medium/Hard depth settings instead of always searching as
deep as possible.
