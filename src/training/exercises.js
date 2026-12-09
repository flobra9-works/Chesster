export const middlegames = [
  {
    id: 'knight-fork', name: 'Knight Fork', side: 'w', piece: 'N', theme: 'lilac',
    description: 'Attack the king and queen with the same knight.',
    fen: 'r1q3k1/5ppp/8/3N4/8/8/5PPP/4R1K1 w - - 0 1',
    moves: [
      ['Ne7+', 'Fork with check', 'From e7 the knight attacks the king on g8 and the queen on c8. Black must answer the check first.'],
      ['Kf8', 'The king moves away', 'Black escapes to f8. The queen is still under attack.'],
      ['Nxc8', 'Win the queen', 'The knight takes the queen. If the rook recaptures, you still gained a queen for a knight.'],
    ],
  },
  {
    id: 'pinned-knight', name: 'Exploit the Pin', side: 'w', piece: 'B', theme: 'sage',
    description: 'Use the pinned knight to win material.',
    fen: 'r3k2r/ppp2ppp/2n5/1B1P4/8/8/PPP2PPP/R3K2R w KQkq - 0 1',
    moves: [
      ['dxc6', 'Capture with the pawn', 'The bishop on b5 pins the knight to the king. Your d-pawn can win a knight for a pawn.'],
      ['bxc6', 'The b-pawn recaptures', 'Black captures on c6. Your bishop can now recapture with check.'],
      ['Bxc6+', 'Capture with check', 'The bishop wins the pawn back, gives check, and attacks the rook on a8.'],
    ],
  },
  {
    id: 'back-rank', name: 'Back-Rank Mate', side: 'b', piece: 'R', theme: 'clay', goal: 'mate',
    description: 'Find mate in one for Black.',
    fen: '4r1k1/5ppp/8/8/8/8/R4PPP/6K1 b - - 0 1',
    moves: [
      ['Re1#', 'Invade the first rank', 'The rook gives check from e1. White’s own pawns block all the king’s escape squares.'],
    ],
  },
  {
    id: 'queen-fork', name: 'Queen Fork', side: 'w', piece: 'Q', theme: 'sand',
    description: 'Attack the king and a loose piece at the same time.',
    fen: '4k3/bp3ppp/8/8/8/8/5PPP/3Q2K1 w - - 0 1',
    moves: [
      ['Qa4+', 'Use two lines', 'The queen attacks the king on e8 along a diagonal and the bishop on a7 along the a-file.'],
      ['Kf8', 'Black answers the check', 'The king goes to f8. The bishop remains under attack.'],
      ['Qxa7', 'Take the loose bishop', 'The queen captures on a7. Before a fork, check whether the second target is undefended.'],
    ],
  },
  {
    id: 'loose-bishop', name: 'Hanging Piece', side: 'w', piece: 'B', theme: 'sage',
    description: 'Find the free capture on an open file.',
    fen: '1q4k1/5ppp/8/3b4/8/8/5PPP/3R2K1 w - - 0 1',
    moves: [
      ['Rxd5', 'Capture along the d-file', 'Your rook takes the bishop. Before capturing, check whether an opposing piece can recapture.'],
    ],
  },
  {
    id: 'block-check', name: 'Block the Check', side: 'w', piece: 'R', theme: 'clay',
    description: 'Your king has no escape square. Find a way to answer the check.',
    fen: '6k1/5ppp/8/8/5R2/4p3/6PP/4r1K1 w - - 0 1',
    moves: [
      ['Rf1', 'Interpose the rook', 'On f1 your rook blocks the line to the king. Your king protects it.'],
      ['Rxf1+', 'Black trades rooks', 'Black captures on f1 and gives check again. Check whether your king can safely take the rook.'],
      ['Kxf1', 'Recapture with the king', 'No Black piece controls f1. Your king can take the rook and end the check.'],
    ],
  },
];

export const endgames = [
  {
    id: 'opposition', name: 'King Opposition', side: 'w', piece: 'K', theme: 'sage',
    description: 'Place your king opposite the other king with exactly one square between them.',
    fen: '8/4k3/8/8/3PK3/8/8/8 w - - 0 1',
    moves: [
      ['Ke5', 'Take the opposition', 'The kings are on the same file and it is Black’s turn. If Black steps to one side, your king can gain ground on the other.'],
    ],
  },
  {
    id: 'pawn-race', name: 'Passed Pawn Race', side: 'b', piece: 'P', theme: 'clay',
    description: 'Promote Black’s passed pawn before the White king reaches it.',
    fen: '7k/8/8/8/p3K3/8/8/8 b - - 0 1',
    moves: [
      ['a3', 'Push the passed pawn', 'After …a3, the White king is too far away to get into the pawn’s square in time.'],
      ['Kd3', 'White tries to catch up', 'The king heads toward the a-file. The passed pawn is still faster.'],
      ['a2', 'Move closer to promotion', 'The pawn reaches the second rank. It is one move away from becoming a queen.'],
      ['Kc2', 'The king is too late', 'From c2 the king cannot reach or capture on a1 in time.'],
      ['a1=Q', 'Promote to a queen', 'The new queen secures the material advantage. When promoting near a king, check whether the move causes stalemate.'],
    ],
  },
  {
    id: 'promotion', name: 'Safe Pawn Promotion', side: 'w', piece: 'P', theme: 'lilac',
    description: 'Promote White’s passed pawn to a queen.',
    fen: '8/4P1k1/2K5/8/8/8/8/8 w - - 0 1',
    moves: [
      ['e8=Q', 'Choose the queen', 'A pawn on the last rank must become a queen, rook, bishop, or knight. Here the Black king cannot take the new queen.'],
    ],
  },
  {
    id: 'queen-mate', name: 'Queen Checkmate', side: 'w', piece: 'Q', theme: 'sand', goal: 'mate',
    description: 'Mate the Black king in one. Your king helps.',
    fen: '7k/5K2/8/8/6Q1/8/8/8 w - - 0 1',
    moves: [
      ['Qg7#', 'Mate with a protected queen', 'The queen covers the escape squares. Your king on f7 protects it on g7, so Black cannot capture it.'],
    ],
  },
  {
    id: 'rook-mate', name: 'Rook Checkmate', side: 'w', piece: 'R', theme: 'sage', goal: 'mate',
    description: 'Mate in one with the rook. The kings face each other.',
    fen: '5k2/R7/5K2/8/8/8/8/8 w - - 0 1',
    moves: [
      ['Ra8#', 'Cut off the last rank', 'The rook controls the eighth rank. Your king takes away e7, f7, and g7.'],
    ],
  },
];
