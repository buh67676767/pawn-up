// Openings, lessons and endgame drills. tests/content.test.mjs checks every move and position.

export const OPENINGS = [
  { name: 'Italian Game', side: 'w', line: 'e4 e5 Nf3 Nc6 Bc4 Bc5 c3 Nf6 d3 d6 O-O O-O', idea: 'Aim the bishop at f7, build slowly with c3 and d3, and expand in the centre once castled.' },
  { name: 'Ruy Lopez', side: 'w', line: 'e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O Be7 Re1 b5 Bb3 d6 c3 O-O', idea: 'Pressure the knight that defends e5. White keeps the bishop and prepares d4.' },
  { name: 'Scotch Game', side: 'w', line: 'e4 e5 Nf3 Nc6 d4 exd4 Nxd4 Nf6 Nxc6 bxc6 e5 Qe7 Qe2 Nd5', idea: 'Open the centre early for quick, open piece play.' },
  { name: "Queen's Gambit Declined", side: 'w', line: 'd4 d5 c4 e6 Nc3 Nf6 Bg5 Be7 e3 O-O Nf3 h6 Bh4 b6', idea: 'Offer the c-pawn to pull Black away from the centre. Black declines and keeps a solid strongpoint on d5.' },
  { name: 'London System', side: 'w', line: 'd4 d5 Bf4 Nf6 e3 c5 c3 Nc6 Nd2 e6 Ngf3 Bd6 Bg3 O-O', idea: 'A setup you can play against almost anything: bishop out to f4 before e3 closes it in.' },
  { name: 'Sicilian: Najdorf', side: 'b', line: 'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6 Be3 e5 Nb3 Be6', idea: 'Black trades a side pawn for a centre pawn and uses a6 to control b5 and prepare queenside play.' },
  { name: 'French Defence', side: 'b', line: 'e4 e6 d4 d5 e5 c5 c3 Nc6 Nf3 Qb6 a3 c4', idea: "Hit White's pawn chain at its base with c5 and put pressure on d4." },
  { name: 'Caro-Kann Defence', side: 'b', line: 'e4 c6 d4 d5 Nc3 dxe4 Nxe4 Bf5 Ng3 Bg6 h4 h6 Nf3 Nd7', idea: 'Support d5 with the c-pawn and develop the light-squared bishop before playing e6.' },
  { name: "King's Indian Defence", side: 'b', line: 'd4 Nf6 c4 g6 Nc3 Bg7 e4 d6 Nf3 O-O Be2 e5 O-O Nc6', idea: 'Let White build a big centre, then strike at it with e5.' },
  { name: 'Scandinavian Defence', side: 'b', line: 'e4 d5 exd5 Qxd5 Nc3 Qa5 d4 Nf6 Nf3 c6 Bc4 Bf5', idea: 'Challenge e4 immediately; the queen retreats to a5 where it stays active and safe.' },
];

export const TIERS = [
  ['Beginner', ['How the pieces move', 'Rules of the game', 'Checkmates']],
  ['Intermediate', ['Opening play', 'Tactics', 'Checkmate patterns', 'Strategy and endgames']],
  ['Advanced', ['Strategy', 'Advanced tactics', 'Winning endgames']],
];

export const LESSONS = [
  { id: "rook", title: "The rook", level: "How the pieces move",
    text: ["The rook moves in straight lines, up, down or sideways, as far as the way is clear. It captures by moving onto an enemy piece."],
    exercises: [
      { fen: "7k/8/8/8/3p4/8/8/3RK3 w - - 0 1", solution: ["Rxd4"], prompt: "Capture the pawn." },
      { fen: "7k/8/8/8/R5p1/8/8/4K3 w - - 0 1", solution: ["Rxg4"], prompt: "Now sideways." },
    ] },
  { id: "bishop", title: "The bishop", level: "How the pieces move",
    text: ["The bishop moves diagonally, so it stays on one colour for the whole game."],
    exercises: [
      { fen: "7k/8/8/6p1/8/8/8/2B1K3 w - - 0 1", solution: ["Bxg5"], prompt: "Capture the pawn." },
    ] },
  { id: "queen", title: "The queen", level: "How the pieces move",
    text: ["The queen combines the rook and the bishop. It is the strongest piece, worth about nine pawns."],
    exercises: [
      { fen: "7k/8/8/8/1p6/8/8/4QK2 w - - 0 1", solution: ["Qxb4"], prompt: "Capture the pawn." },
    ] },
  { id: "knight", title: "The knight", level: "How the pieces move",
    text: ["The knight moves in an L: two squares one way and one to the side. It can jump over other pieces."],
    exercises: [
      { fen: "7k/8/8/8/8/2p5/8/1N2K3 w - - 0 1", solution: ["Nxc3"], prompt: "Capture the pawn." },
    ] },
  { id: "pawn", title: "The pawn", level: "How the pieces move",
    text: ["Pawns move forward one square (two on their first move) and capture one square diagonally forward. They never go back."],
    exercises: [
      { fen: "7k/8/8/3p4/4P3/8/8/4K3 w - - 0 1", solution: ["exd5"], prompt: "Capture the pawn." },
    ] },
  { id: "king", title: "The king", level: "How the pieces move",
    text: ["The king moves one square in any direction and may never move into check."],
    exercises: [
      { fen: "7k/8/8/8/8/8/4p3/4K3 w - - 0 1", solution: ["Kxe2"], prompt: "Capture the pawn." },
    ] },
  { id: "check", title: "Getting out of check", level: "Rules of the game",
    text: ["When your king is attacked you must move it, block the line or capture the attacker. If none is possible, it is checkmate."],
    exercises: [
      { fen: "4r2k/8/8/8/8/8/3P1P2/3RKB2 w - - 0 1", solution: ["Be2"], prompt: "Your king cannot move. Block the check." },
    ] },
  { id: "castling", title: "Castling", level: "Rules of the game",
    text: ["The king moves two squares towards a rook and the rook jumps over it. Neither may have moved, and the king cannot castle out of, through or into check."],
    exercises: [
      { fen: "4k3/8/8/8/8/8/5PPP/4K2R w K - 0 1", solution: ["O-O"], prompt: "Castle: move your king two squares." },
    ] },
  { id: "enpassant", title: "En passant", level: "Rules of the game",
    text: ["If a pawn advances two squares and lands beside your pawn, you may capture it as if it had moved one. Only on the very next move."],
    exercises: [
      { fen: "4k3/8/8/3pP3/8/8/8/4K3 w - d6 0 1", solution: ["exd6"], prompt: "Black just played d7 to d5. Take it." },
    ] },
  { id: "promotion", title: "Promotion", level: "Rules of the game",
    text: ["A pawn that reaches the far end becomes a queen, rook, bishop or knight. Nearly always choose the queen."],
    exercises: [
      { fen: "7k/P7/8/8/8/8/8/4K3 w - - 0 1", solution: ["a8=Q+"], prompt: "Make a new queen." },
    ] },
  { id: "backrank", title: "Back-rank mate", level: "Checkmates",
    text: ["A castled king with three unmoved pawns has no escape square if a rook or queen reaches the back rank.","Give your own king \"luft\" (a pawn move such as h3) when the back rank gets weak."],
    exercises: [
      { fen: "6k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1", solution: ["Rd8#"], prompt: "Mate in one." },
    ] },
  { id: "ladder", title: "Ladder mate", level: "Checkmates",
    text: ["Two rooks (or queen and rook) mate by taking turns: one blocks a rank, the other checks on the next."],
    exercises: [
      { fen: "4k3/R7/8/8/8/8/8/1R2K3 w - - 0 1", solution: ["Rb8#"], prompt: "Mate in one." },
    ] },
  { id: "rookmate", title: "Rook and king mate", level: "Checkmates",
    text: ["With the kings facing each other, a rook check on the edge is mate."],
    exercises: [
      { fen: "3k4/8/3K4/8/8/8/8/7R w - - 0 1", solution: ["Rh8#"], prompt: "Mate in one." },
    ] },
  { id: "queenmate", title: "Queen mate, not stalemate", level: "Checkmates",
    text: ["If the side to move has no legal move but is NOT in check, it is stalemate: a draw. Check before you take away the last square."],
    exercises: [
      { fen: "7k/8/5K2/8/8/8/8/6Q1 w - - 0 1", solution: ["Qg7#"], prompt: "Mate in one. Beware of stalemate." },
    ] },
  { id: "smothered", title: "Smothered mate", level: "Checkmates",
    text: ["A knight jumps over pieces, so a king boxed in by its own army can be mated by a single knight."],
    exercises: [
      { fen: "6rk/6pp/8/6N1/8/8/8/6K1 w - - 0 1", solution: ["Nf7#"], prompt: "Mate in one." },
    ] },
  { id: "scholar", title: "Scholar's mate", level: "Opening play",
    text: ["The f7 and f2 squares are only defended by the king at the start, so early attacks aim there.","Learn both halves: how the four-move mate works, and how to stop it."],
    exercises: [
      { fen: "r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 4 4", solution: ["Qxf7#"], prompt: "Black developed without looking. Finish the game.", why: "The queen is protected by the bishop, so the king cannot take it." },
      { fen: "r1bqkbnr/pppp1ppp/2n5/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR b KQkq - 3 3", solution: ["g6","Qe7"], prompt: "Now you are Black. Stop the threat on f7.", why: "f7 is safe. After g6 the queen must move again while you develop." },
    ] },
  { id: "foolsmate", title: "King safety", level: "Opening play",
    text: ["Moving the pawns in front of your king opens lines straight to it.","The quickest mate in chess takes two moves, and it happens to the player who pushes the f- and g-pawns."],
    exercises: [
      { fen: "rnbqkbnr/pppp1ppp/8/4p3/6P1/5P2/PPPPP2P/RNBQKBNR b KQkq - 0 2", solution: ["Qh4#"], prompt: "White has weakened the king badly. Punish it.", why: "Nothing can block or capture on the h4-e1 diagonal." },
    ] },
  { id: "forktrick", title: "The fork trick", level: "Opening play",
    text: ["You can sometimes give up a piece for a moment and win it straight back with a pawn fork."],
    exercises: [
      { fen: "r1bqkb1r/pppp1ppp/2n5/4p3/2B1N3/5N2/PPPP1PPP/R1BQK2R b KQkq - 0 5", solution: ["d5"], prompt: "You are a knight down. Get it back.", why: "The pawn attacks the bishop and the knight at once, and Black takes over the centre." },
    ] },
  { id: "elephant", title: "The Elephant Trap", level: "Opening play",
    text: ["A pinned knight looks as if it cannot move. It can, if moving wins back more than it loses.","This trap has caught players of the Queen's Gambit for over a century."],
    exercises: [
      { fen: "r1bqkb1r/pppn1ppp/5n2/3N2B1/3P4/8/PP2PPPP/R2QKBNR b KQkq - 0 6", solution: ["Nxd5"], prompt: "White thinks your f6 knight is pinned. Take on d5 anyway.", why: "Bb4+ forces White to give the queen back, and you finish a piece ahead.", then: ["Bxd8","Bb4+","Qd2","Bxd2+","Kxd2","Kxd8"] },
    ] },
  { id: "legal", title: "Légal's mate", level: "Opening play",
    text: ["A pin against the queen is not a pin against the king: the piece can still move, and sometimes should."],
    exercises: [
      { fen: "r2qkbnr/ppp2p1p/2np2p1/4N3/2B1P3/2N5/PPPP1PPP/R1BbK2R w KQkq - 0 6", solution: ["Bxf7+"], prompt: "Black just took your queen. You have something better.", why: "Three minor pieces cover every square around the king.", then: ["Ke7","Nd5#"] },
    ] },
  { id: "hanging", title: "Take free pieces", level: "Tactics",
    text: ["A piece is \"hanging\" when it can be captured and nothing recaptures. Most games under 1000 are decided by this.","Before every move, ask two things: what can I take, and what can my opponent take?"],
    exercises: [
      { fen: "4k3/8/8/3r4/8/8/8/3QK3 w - - 0 1", solution: ["Qxd5"], prompt: "White to move. Something is unprotected." },
    ] },
  { id: "fork", title: "Forks", level: "Tactics",
    text: ["A fork attacks two things at once. Your opponent can usually save only one.","Knights are the classic forkers, but every piece can do it, pawns included."],
    exercises: [
      { fen: "r3k3/8/8/3N4/8/8/5PPP/4K3 w - - 0 1", solution: ["Nc7+"], prompt: "Fork the king and rook." },
      { fen: "4k3/5ppp/2n1b3/8/2PP4/8/5PPP/1NB1K3 w - - 0 1", solution: ["d5"], prompt: "A pawn can fork too." },
    ] },
  { id: "pin", title: "Pins", level: "Tactics",
    text: ["A pinned piece cannot move without exposing something more valuable behind it. Against the king, it cannot legally leave the line at all.","Attack pinned pieces again, especially with pawns."],
    exercises: [
      { fen: "4k3/5ppp/4q3/8/8/8/3K1PPP/1N5R w - - 0 1", solution: ["Re1"], prompt: "Pin the queen to the king." },
    ] },
  { id: "skewer", title: "Skewers", level: "Tactics",
    text: ["A skewer is a pin in reverse: the valuable piece is in front, has to move, and leaves the piece behind it to be taken."],
    exercises: [
      { fen: "3q4/8/8/3k4/8/8/4K3/7R w - - 0 1", solution: ["Rd1+"], prompt: "Skewer the king and queen." },
    ] },
  { id: "discovered", title: "Discovered attacks", level: "Tactics",
    text: ["Move one piece out of the way and the piece behind it attacks. If the moving piece gives check, the discovered threat usually wins material."],
    exercises: [
      { fen: "3q4/6k1/8/8/3N4/8/8/3R2K1 w - - 0 1", solution: ["Ne6+","Nf5+"], prompt: "Move the knight with check and win the queen." },
    ] },
  { id: "defender", title: "Remove the defender", level: "Tactics",
    text: ["If a target is defended once, get rid of the defender first: capture it, chase it away or distract it."],
    exercises: [
      { fen: "4k3/8/2n5/1B2b3/8/8/4R3/3K4 w - - 0 1", solution: ["Bxc6+"], prompt: "The bishop on e5 has one defender." },
    ] },
  { id: "arabian", title: "Arabian mate", level: "Checkmate patterns",
    text: ["A rook next to the king, protected by a knight that also covers the escape square. It is one of the oldest patterns known."],
    exercises: [
      { fen: "7k/R7/5N2/8/8/8/8/6K1 w - - 0 1", solution: ["Rh7#"], prompt: "Mate in one.", why: "The knight guards both the rook and g8." },
      { fen: "k7/7R/2N5/8/8/8/8/6K1 w - - 0 1", solution: ["Ra7#"], prompt: "The same pattern in the other corner.", why: "The knight guards a7 and b8." },
    ] },
  { id: "anastasia", title: "Anastasia's mate", level: "Checkmate patterns",
    text: ["A knight on e7 takes away g8 and g6, and a rook or queen on the h-file does the rest."],
    exercises: [
      { fen: "5r2/4Nppk/8/8/8/4R3/5PPP/6K1 w - - 0 1", solution: ["Rh3#"], prompt: "Mate in one.", why: "The king is squeezed between the knight, the rook and its own g-pawn." },
    ] },
  { id: "boden", title: "Boden's mate", level: "Checkmate patterns",
    text: ["Two bishops on crossing diagonals can mate a king that castled long and is hemmed in by its own pieces."],
    exercises: [
      { fen: "2kr4/3p4/8/8/5B2/8/8/4KB2 w - - 0 1", solution: ["Ba6#"], prompt: "Mate with a bishop.", why: "One bishop gives check through b7, the other covers b8 and c7." },
    ] },
  { id: "epaulette", title: "Epaulette mate", level: "Checkmate patterns",
    text: ["When the king has a rook on each side, like shoulder pads, it cannot step sideways."],
    exercises: [
      { fen: "3rkr2/8/Q7/8/8/8/8/6K1 w - - 0 1", solution: ["Qe6#"], prompt: "Mate in one.", why: "The queen covers d7 and f7 from e6, and the rooks block d8 and f8." },
    ] },
  { id: "battery", title: "Queen and bishop battery", level: "Checkmate patterns",
    text: ["Line the queen up in front of a bishop, and the bishop protects the queen right up to the enemy king."],
    exercises: [
      { fen: "5rk1/5p1p/6p1/8/8/2Q5/1B6/6K1 w - - 0 1", solution: ["Qh8#"], prompt: "Mate in one.", why: "The king cannot take h8 because the bishop sees the whole diagonal." },
    ] },
  { id: "principles", title: "Opening principles", level: "Strategy and endgames",
    text: ["Control the centre, develop knights and bishops, castle early, and avoid moving the same piece twice without a reason.","Do not bring the queen out early: your opponent develops pieces while chasing it."],
    exercises: [
      { fen: "rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2", solution: ["Nf3","Nc3","Bc4"], prompt: "Develop a piece in a way that fits these principles." },
    ] },
  { id: "opposition", title: "The opposition", level: "Strategy and endgames",
    text: ["Kings facing each other with one square between have \"opposition\". The side that does NOT have to move holds it.","In king and pawn endings, a spare pawn move lets you hand the turn to your opponent."],
    exercises: [
      { fen: "8/4k3/8/4K3/8/8/4P3/8 w - - 0 1", solution: ["e3","e4"], prompt: "Make Black move their king." },
    ] },
  { id: "seventh", title: "Rooks on the seventh rank", level: "Strategy",
    text: ["A rook on your seventh rank attacks pawns from the side and traps the king on the back rank."],
    exercises: [
      { fen: "6k1/pp3pp1/7p/8/8/8/PP3PPP/3R2K1 w - - 0 1", solution: ["Rd7"], prompt: "Bring the rook to its best square.", why: "From d7 the rook hits a7, b7 and f7." },
    ] },
  { id: "outpost", title: "Outposts", level: "Strategy",
    text: ["An outpost is a square in enemy territory that no enemy pawn can attack. A knight there is often worth a rook."],
    exercises: [
      { fen: "r4rk1/pp3ppp/3p4/4p3/4P3/2N5/PPP2PPP/R4RK1 w - - 0 1", solution: ["Nd5"], prompt: "Find the outpost.", why: "No black pawn can ever chase the knight off d5." },
    ] },
  { id: "doubled", title: "Doubled rooks", level: "Advanced tactics",
    text: ["Two rooks on the same open file can break through a back rank that looks defended.","Count the attackers and the defenders of the entry square."],
    exercises: [
      { fen: "2r3k1/5ppp/8/8/8/8/4RPPP/4R1K1 w - - 0 1", solution: ["Re8+"], prompt: "Black has one defender on e8. You have two attackers.", why: "Two attackers beat one defender.", then: ["Rxe8","Rxe8#"] },
    ] },
  { id: "doublecheck", title: "Double check", level: "Advanced tactics",
    text: ["When two pieces give check at once, blocking and capturing are not enough. The king has to move."],
    exercises: [
      { fen: "3rkr2/3p1p2/8/8/4N3/8/8/4R1K1 w - - 0 1", solution: ["Nd6#","Nf6#"], prompt: "Move the knight to give two checks.", why: "The king had no square, so double check is mate." },
    ] },
  { id: "decoy", title: "Decoy: Philidor's legacy", level: "Advanced tactics",
    text: ["A decoy drags an enemy piece onto a bad square, often with a sacrifice."],
    exercises: [
      { fen: "5r1k/6pp/7N/3Q4/8/8/8/6K1 w - - 0 1", solution: ["Qg8+"], prompt: "Sacrifice your queen to set up a smothered mate.", why: "The rook had to take, and it sealed its own king in.", then: ["Rxg8","Nf7#"] },
    ] },
  { id: "trapped", title: "Trapped pieces", level: "Advanced tactics",
    text: ["A piece with no safe square can be won even if nothing attacks it yet. Bishops that grab rook pawns are a common victim."],
    exercises: [
      { fen: "4k3/8/8/8/8/8/bPP5/2K5 w - - 0 1", solution: ["b3"], prompt: "Shut the door on the bishop.", why: "Every square the bishop can reach is covered, so it is lost." },
    ] },
  { id: "pinattack", title: "Attack the pinned piece", level: "Advanced tactics",
    text: ["A pinned piece cannot run away. Hit it again with something cheap."],
    exercises: [
      { fen: "4k3/pp3ppp/2n5/1B6/3P4/8/5PPP/4K3 w - - 0 1", solution: ["d5"], prompt: "The knight on c6 is pinned. Make use of it.", why: "A pawn attacks the knight and it cannot move." },
    ] },
  { id: "underpromotion", title: "Underpromotion", level: "Advanced tactics",
    text: ["A queen is not always best. A knight can give a check that a queen cannot."],
    exercises: [
      { fen: "8/2P1k3/1q6/8/8/8/6PP/7K w - - 0 1", solution: ["c8=N+"], prompt: "Promote and win the queen.", why: "The new knight forked king and queen.", then: ["Ke6","Nxb6"] },
    ] },
  { id: "square", title: "The rule of the square", level: "Winning endgames",
    text: ["Draw a square from a passed pawn to its queening square. If the defending king can step inside, it catches the pawn.","No calculating needed."],
    exercises: [
      { fen: "8/8/8/1P5k/8/8/8/6K1 w - - 0 1", solution: ["b6"], prompt: "The black king is outside the square. Run.", why: "The king cannot get back in time." },
      { fen: "8/8/8/P7/4k3/8/8/6K1 b - - 0 1", solution: ["Kd5"], prompt: "You are Black. Step into the square.", why: "Inside the square, the king catches the pawn." },
    ] },
  { id: "keysquares", title: "Lead with your king", level: "Winning endgames",
    text: ["In king and pawn endings the king goes first and the pawn follows."],
    exercises: [
      { fen: "4k3/8/8/8/8/4K3/4P3/8 w - - 0 1", solution: ["Ke4","Kd4","Kf4"], prompt: "Do not push the pawn yet. Improve your king.", why: "With the king in front, you can win the fight for the squares ahead." },
    ] },
  { id: "bridge", title: "Building a bridge", level: "Winning endgames",
    text: ["The Lucena position wins with a method worth knowing by heart: push the king away, then prepare a shield against checks."],
    exercises: [
      { fen: "1K1k4/1P6/8/8/8/8/r7/2R5 w - - 0 1", solution: ["Rd1+"], prompt: "Drive the black king further away.", why: "With the rook on d4 you can block the checks and promote.", then: ["Ke7","Rd4"] },
    ] },
  { id: "skewerpromo", title: "The promotion skewer", level: "Winning endgames",
    text: ["With your rook in front of a passed pawn, a sudden rook move can win the other rook."],
    exercises: [
      { fen: "R7/P3k3/8/8/8/8/r7/6K1 w - - 0 1", solution: ["Rh8"], prompt: "Get the rook out of the way with a threat.", why: "You threaten to promote, and when the rook takes the pawn, a check along the seventh rank wins it.", then: ["Rxa7","Rh7+","Kd6","Rxa7"] },
    ] },
];

export const ENDGAMES = [
  { id: 'queen', name: 'King and queen vs king', goal: 'win', fen: '4k3/8/8/8/8/8/8/3QK3 w - - 0 1', tip: 'Shrink the box with the queen, bring your king up, and watch for stalemate.' },
  { id: 'tworooks', name: 'Two rooks vs king', goal: 'win', fen: '4k3/8/8/8/8/8/8/R3K2R w - - 0 1', tip: 'Take away one rank at a time, alternating rooks (the ladder).' },
  { id: 'rook', name: 'King and rook vs king', goal: 'win', fen: '4k3/8/8/8/8/8/8/R3K3 w - - 0 1', tip: 'Cut the king off, then check it when the kings face each other.' },
  { id: 'pawn', name: 'King and pawn: convert', goal: 'win', fen: '4k3/8/4K3/4P3/8/8/8/8 w - - 0 1', tip: 'Your king leads, the pawn follows.' },
  { id: 'lucena', name: 'Lucena position', goal: 'win', fen: '1K1k4/1P6/8/8/8/8/r7/2R5 w - - 0 1', tip: 'Build a bridge: put your rook on the fourth rank to block the checks.' },
  { id: 'bishops', name: 'Two bishops vs king', goal: 'win', fen: '4k3/8/8/8/8/8/8/2B1KB2 w - - 0 1', tip: 'Keep the bishops side by side and drive the king into a corner.' },
  { id: 'holdpawn', name: 'Defend against a pawn', goal: 'draw', fen: '4k3/8/8/4P3/4K3/8/8/8 b - - 0 1', tip: 'Stay in front of the pawn and take the opposition when their king advances.' },
  { id: 'philidor', name: 'Philidor position', goal: 'draw', fen: '4k3/7R/r7/4P3/4K3/8/8/8 b - - 0 1', tip: 'Keep your rook on your third rank until the pawn moves there, then check from behind.' },
];
