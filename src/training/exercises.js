export const middlegames = [
  {
    id: 'knight-fork', name: 'Springergabel', side: 'w', piece: 'N', theme: 'lilac',
    description: 'Greife König und Dame mit demselben Springer an.',
    fen: 'r1q3k1/5ppp/8/3N4/8/8/5PPP/4R1K1 w - - 0 1',
    moves: [
      ['Ne7+', 'Gabel mit Schach', 'Auf e7 greift der Springer den König auf g8 und die Dame auf c8 an. Schwarz muss zuerst das Schach abwehren.'],
      ['Kf8', 'Der König weicht aus', 'Der schwarze König entkommt nach f8. Die Dame bleibt angegriffen.'],
      ['Nxc8', 'Gewinne die Dame', 'Der Springer nimmt die Dame. Selbst wenn der Turm zurückschlägt, hast du eine Dame gegen einen Springer gewonnen.'],
    ],
  },
  {
    id: 'pinned-knight', name: 'Fesselung ausnutzen', side: 'w', piece: 'B', theme: 'sage',
    description: 'Nutze die Stellung des gefesselten Springers, um Material zu gewinnen.',
    fen: 'r3k2r/ppp2ppp/2n5/1B1P4/8/8/PPP2PPP/R3K2R w KQkq - 0 1',
    moves: [
      ['dxc6', 'Schlage mit dem Bauern', 'Der Läufer auf b5 fesselt den Springer an den König. Dein d-Bauer kann den Springer für einen Bauern gewinnen.'],
      ['bxc6', 'Der b-Bauer schlägt zurück', 'Schwarz nimmt auf c6. Der Läufer auf b5 kann jetzt mit Schach zurückschlagen.'],
      ['Bxc6+', 'Schlage mit Schach', 'Der Läufer gewinnt den Bauern zurück, gibt Schach und greift zusätzlich den Turm auf a8 an.'],
    ],
  },
  {
    id: 'back-rank', name: 'Grundreihenmatt', side: 'b', piece: 'R', theme: 'clay', goal: 'mate',
    description: 'Setze mit Schwarz in einem Zug matt.',
    fen: '4r1k1/5ppp/8/8/8/8/R4PPP/6K1 b - - 0 1',
    moves: [
      ['Re1#', 'Dringe auf die erste Reihe ein', 'Der Turm gibt von e1 Schach. Die eigenen Bauern nehmen dem weißen König alle Fluchtfelder.'],
    ],
  },
  {
    id: 'queen-fork', name: 'Doppelangriff mit der Dame', side: 'w', piece: 'Q', theme: 'sand',
    description: 'Greife den König und eine ungedeckte Figur gleichzeitig an.',
    fen: '4k3/bp3ppp/8/8/8/8/5PPP/3Q2K1 w - - 0 1',
    moves: [
      ['Qa4+', 'Nutze zwei Linien', 'Die Dame greift diagonal den König auf e8 und auf der a-Linie den Läufer auf a7 an.'],
      ['Kf8', 'Schwarz beantwortet das Schach', 'Der König geht nach f8. Der Läufer kann in diesem Zug nicht gerettet werden.'],
      ['Qxa7', 'Nimm den ungedeckten Läufer', 'Die Dame schlägt auf a7. Vor einem Doppelangriff lohnt sich die Frage, ob das zweite Ziel wirklich ungedeckt ist.'],
    ],
  },
  {
    id: 'loose-bishop', name: 'Ungedeckte Figur', side: 'w', piece: 'B', theme: 'sage',
    description: 'Suche den kostenlosen Materialgewinn auf einer offenen Linie.',
    fen: '1q4k1/5ppp/8/3b4/8/8/5PPP/3R2K1 w - - 0 1',
    moves: [
      ['Rxd5', 'Greife auf der d-Linie zu', 'Dein Turm schlägt den Läufer. Kontrolliere vor jedem Schlagzug, ob eine gegnerische Figur zurückschlagen kann.'],
    ],
  },
  {
    id: 'block-check', name: 'Schach blockieren', side: 'w', piece: 'R', theme: 'clay',
    description: 'Dein König hat kein Fluchtfeld. Wehre das Schach ab.',
    fen: '6k1/5ppp/8/8/5R2/4p3/6PP/4r1K1 w - - 0 1',
    moves: [
      ['Rf1', 'Stelle den Turm dazwischen', 'Auf f1 unterbricht dein Turm die Linie zum König. Dein König deckt den Turm.'],
      ['Rxf1+', 'Schwarz tauscht die Türme', 'Schwarz schlägt auf f1 und gibt erneut Schach. Prüfe, ob dein König den Turm sicher nehmen kann.'],
      ['Kxf1', 'Schlage mit dem König zurück', 'Kein schwarzer Stein kontrolliert f1. Der König darf den Turm nehmen und das Schach ist abgewehrt.'],
    ],
  },
];

export const endgames = [
  {
    id: 'opposition', name: 'Königsopposition', side: 'w', piece: 'K', theme: 'sage',
    description: 'Stelle deinen König dem Gegner mit genau einem freien Feld dazwischen gegenüber.',
    fen: '8/4k3/8/8/3PK3/8/8/8 w - - 0 1',
    moves: [
      ['Ke5', 'Nimm die Opposition ein', 'Die Könige stehen auf derselben Linie. Schwarz ist am Zug und muss den aktuellen Platz räumen. Weicht der König zur Seite aus, kannst du mit deinem König auf der anderen Seite Raum gewinnen.'],
    ],
  },
  {
    id: 'pawn-race', name: 'Freibauer im Rennen', side: 'b', piece: 'P', theme: 'clay',
    description: 'Bring den schwarzen Freibauern zur Umwandlung, bevor ihn der weiße König erreicht.',
    fen: '7k/8/8/8/p3K3/8/8/8 b - - 0 1',
    moves: [
      ['a3', 'Lauf mit dem Freibauern', 'Der weiße König kann das Quadrat des Bauern nach a3 nicht mehr rechtzeitig erreichen.'],
      ['Kd3', 'Weiß versucht aufzuholen', 'Der König geht Richtung a-Linie. Der Freibauer bleibt schneller.'],
      ['a2', 'Komm der Umwandlung näher', 'Der Bauer erreicht die zweite Reihe. Er braucht nur noch einen Zug bis zur Dame.'],
      ['Kc2', 'Der König kommt zu spät', 'Von c2 aus kann der König das Umwandlungsfeld a1 im nächsten Zug nicht erreichen.'],
      ['a1=Q', 'Wandle zur Dame um', 'Die Dame sichert den Materialvorteil. Prüfe bei Umwandlungen in Königsnähe auch, ob dabei Patt entsteht.'],
    ],
  },
  {
    id: 'promotion', name: 'Sichere Bauernumwandlung', side: 'w', piece: 'P', theme: 'lilac',
    description: 'Wandle den weißen Freibauern in eine Dame um.',
    fen: '8/4P1k1/2K5/8/8/8/8/8 w - - 0 1',
    moves: [
      ['e8=Q', 'Wähle die Dame', 'Auf der letzten Reihe muss ein Bauer in eine Dame, einen Turm, einen Läufer oder einen Springer umgewandelt werden. Hier kann der schwarze König die Dame nicht schlagen.'],
    ],
  },
  {
    id: 'queen-mate', name: 'Matt mit der Dame', side: 'w', piece: 'Q', theme: 'sand', goal: 'mate',
    description: 'Setze den schwarzen König in einem Zug matt. Dein König hilft mit.',
    fen: '7k/5K2/8/8/6Q1/8/8/8 w - - 0 1',
    moves: [
      ['Qg7#', 'Setze mit gedeckter Dame matt', 'Die Dame kontrolliert die Fluchtfelder. Dein König auf f7 deckt sie auf g7, sodass Schwarz sie nicht schlagen kann.'],
    ],
  },
  {
    id: 'rook-mate', name: 'Matt mit dem Turm', side: 'w', piece: 'R', theme: 'sage', goal: 'mate',
    description: 'Setze mit dem Turm in einem Zug matt. Die Könige stehen sich gegenüber.',
    fen: '5k2/R7/5K2/8/8/8/8/8 w - - 0 1',
    moves: [
      ['Ra8#', 'Schließe die letzte Reihe', 'Der Turm kontrolliert die achte Reihe. Dein König nimmt Schwarz die Fluchtfelder e7, f7 und g7.'],
    ],
  },
];
