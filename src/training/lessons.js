import { Chess } from 'chess.js';

const repertoire = [
  {
    id: 'italian', name: 'Italienische Partie', eco: 'C50', side: 'w', piece: 'B', theme: 'sage',
    description: 'Schnell entwickeln und das Zentrum kontrollieren.',
    moves: [
      ['e4', 'Besetze das Zentrum', 'Der Bauer auf e4 kontrolliert d5 und öffnet deinem Läufer und deiner Dame den Weg.'],
      ['e5', 'Schwarz hält dagegen', 'Schwarz besetzt ebenfalls das Zentrum und kontrolliert d4.'],
      ['Nf3', 'Entwickle den Springer', 'Der Springer zieht nach f3, greift den Bauern auf e5 an und macht Platz für die kurze Rochade.'],
      ['Nc6', 'Schwarz verteidigt e5', 'Der Springer auf c6 deckt den Bauern und bringt eine zweite schwarze Figur ins Spiel.'],
      ['Bc4', 'Richte den Läufer auf f7', 'Der Läufer auf c4 zielt auf f7. Dieses Feld wird anfangs nur vom schwarzen König verteidigt.'],
    ],
  },
  {
    id: 'scandinavian', name: 'Skandinavische Verteidigung', eco: 'B01', side: 'b', piece: 'Q', theme: 'sand',
    description: 'Den weißen Zentrumsbauern sofort angreifen.',
    moves: [
      ['e4', 'Weiß besetzt das Zentrum', 'Weiß nimmt mit dem e-Bauern Raum und kontrolliert d5.'],
      ['d5', 'Greife das Zentrum an', 'Dein Bauer auf d5 greift e4 direkt an. Weiß muss entscheiden, wie es auf den Druck reagiert.'],
      ['exd5', 'Weiß schlägt auf d5', 'Der weiße e-Bauer nimmt deinen d-Bauern und verlässt damit die e-Linie.'],
      ['Qxd5', 'Gewinne den Bauern zurück', 'Deine Dame schlägt auf d5. Sie steht jetzt im Zentrum und kann früh angegriffen werden.'],
      ['Nc3', 'Weiß entwickelt mit Angriff', 'Der Springer zieht nach c3 und greift deine Dame auf d5 an.'],
      ['Qa5', 'Bring die Dame aus dem Angriff', 'Auf a5 entgehst du dem Angriff des Springers. Danach kannst du deine Leichtfiguren entwickeln.'],
    ],
  },
  {
    id: 'london', name: 'London-System', eco: 'D02', side: 'w', piece: 'N', theme: 'lilac',
    description: 'Den Läufer entwickeln und das Zentrum stützen.',
    moves: [
      ['d4', 'Nimm Raum im Zentrum', 'Der Bauer auf d4 kontrolliert e5 und öffnet die Diagonale für deinen Läufer auf c1.'],
      ['d5', 'Schwarz besetzt das Zentrum', 'Der schwarze d-Bauer kontrolliert e4 und erschwert einen zweiten weißen Bauernzug ins Zentrum.'],
      ['Bf4', 'Entwickle den Läufer früh', 'Bring den Läufer nach f4, bevor der e-Bauer seine Diagonale schließt.'],
      ['Nf6', 'Schwarz entwickelt den Springer', 'Der Springer auf f6 kontrolliert die Zentrumsfelder d5 und e4.'],
      ['e3', 'Stütze den d-Bauern', 'Der Bauer auf e3 hält d4 und öffnet deinem Läufer auf f1 den Weg.'],
      ['e6', 'Schwarz stützt d5', 'Der e-Bauer stabilisiert d5 und öffnet die Diagonale für den Läufer auf f8.'],
      ['Nf3', 'Bring den Springer ins Spiel', 'Der Springer auf f3 kontrolliert e5 und hilft, den Bauern auf d4 zu decken.'],
    ],
  },
  {
    id: 'queens-gambit', name: 'Abgelehntes Damengambit', eco: 'D35', side: 'b', piece: 'P', theme: 'clay',
    description: 'Mit Schwarz ein stabiles Zentrum aufbauen.',
    moves: [
      ['d4', 'Weiß eröffnet mit dem Damenbauern', 'Der Bauer auf d4 nimmt Raum und kontrolliert e5.'],
      ['d5', 'Halte das Zentrum', 'Dein d-Bauer kontrolliert e4 und beansprucht genauso viel Raum wie der weiße.'],
      ['c4', 'Weiß setzt d5 unter Druck', 'Der c-Bauer greift deinen d-Bauern an. Das ist das Angebot im Damengambit.'],
      ['e6', 'Stütze deinen Zentrumsbauern', 'Der Bauer auf e6 deckt d5. So hältst du das Zentrum und öffnest dem Läufer auf f8 den Weg.'],
      ['Nc3', 'Weiß verstärkt den Druck', 'Der Springer auf c3 entwickelt sich und greift zusätzlich d5 an.'],
      ['Nf6', 'Entwickle und kontrolliere e4', 'Der Springer auf f6 deckt d5 mit, kontrolliert e4 und macht Platz für die kurze Rochade.'],
    ],
  },
];

export const lessons = repertoire.map(({ moves, ...lesson }) => {
  const chess = new Chess();
  const plies = moves.map(([san, title, explanation]) => ({
    ...chess.move(san),
    title,
    explanation,
  }));
  return {
    ...lesson,
    plies,
    cards: plies.flatMap((move, ply) =>
      move.color === lesson.side ? [{ id: `${lesson.id}:${ply}`, lessonId: lesson.id, ply }] : []),
  };
});

export const cards = lessons.flatMap(lesson => lesson.cards);
export const lessonsById = Object.fromEntries(lessons.map(lesson => [lesson.id, lesson]));
export const sideName = color => color === 'w' ? 'Weiß' : 'Schwarz';

export function positionAt(lesson, ply) {
  return new Chess(lesson.plies[ply]?.before ?? lesson.plies.at(-1).after);
}

const germanPieces = { B: 'L', N: 'S', R: 'T', Q: 'D', K: 'K' };

export function germanSAN(san) {
  return san.replace(/[BNRQK]/g, piece => germanPieces[piece]);
}
