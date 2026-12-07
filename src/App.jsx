import React, {useMemo,useState} from "react";
import {Chess} from "chess.js";

const lessons=[
 {name:"Italienische Partie",side:"Weiß",moves:["e4","e5","Nf3","Nc6","Bc4"],notes:["Besetze das Zentrum.","Schwarz antwortet symmetrisch.","Entwickle den Springer und greife e5 an.","Schwarz deckt e5.","Der Läufer zielt auf f7."]},
 {name:"Skandinavische Verteidigung",side:"Schwarz",moves:["e4","d5","exd5","Qxd5","Nc3","Qa5"],notes:["Weiß besetzt das Zentrum.","Schwarz greift sofort e4 an.","Weiß nimmt den Bauern.","Die Dame gewinnt den Bauern zurück.","Weiß entwickelt mit Tempo.","Die Dame weicht nach a5 aus."]},
 {name:"London-System",side:"Weiß",moves:["d4","d5","Bf4","Nf6","e3","e6","Nf3"],notes:["Kontrolliere e5.","Schwarz besetzt das Zentrum.","Entwickle den Läufer vor der Bauernkette.","Schwarz entwickelt.","Öffne dem Läufer f1 den Weg.","Schwarz stabilisiert das Zentrum.","Entwickle den Springer."]},
 {name:"Damengambit abgelehnt",side:"Schwarz",moves:["d4","d5","c4","e6","Nc3","Nf6"],notes:["Weiß spielt den Damenbauern.","Schwarz hält das Zentrum.","Weiß bietet einen Flügelbauern an.","Schwarz stützt d5.","Weiß entwickelt.","Schwarz entwickelt und kontrolliert e4."]}
];
const symbols={w:{k:"♔",q:"♕",r:"♖",b:"♗",n:"♘",p:"♙"},b:{k:"♚",q:"♛",r:"♜",b:"♝",n:"♞",p:"♟"}};
function replay(moves){const game=new Chess();for(const move of moves)game.move(move);return game;}
export default function App(){
 const [lessonId,setLessonId]=useState(0),[history,setHistory]=useState([]),[selected,setSelected]=useState(null),[mode,setMode]=useState("lernen"),[feedback,setFeedback]=useState("");
 const lesson=lessons[lessonId],game=useMemo(()=>replay(history),[history]);
 const next=lesson.moves[history.length],targets=selected?game.moves({square:selected,verbose:true}).map(m=>m.to):[];
 function switchLesson(id){setLessonId(Number(id));setHistory([]);setSelected(null);setFeedback("");}
 function advance(){if(!next)return;const copy=new Chess(game.fen());try{copy.move(next);setHistory([...history,next]);setSelected(null);setFeedback(lesson.notes[history.length]);}catch{setFeedback("Ungültiger Lektionszug.");}}
 function squareClick(square){
  if(selected&&targets.includes(square)){
   const candidate=game.moves({square:selected,verbose:true}).find(m=>m.to===square);
   if(!candidate)return;
   if(next&&candidate.san!==next){setFeedback("Das ist nicht der Zug dieser Lektion. Versuche den vorgesehenen Zug.");return;}
   setHistory([...history,candidate.san]);setSelected(null);setFeedback(lesson.notes[history.length]);return;
  }
  const piece=game.get(square);setSelected(piece&&piece.color===game.turn()?square:null);
 }
 const board=game.board();
 return <main><header><h1>♞ Chesster</h1><p>Dein persönlicher Weg von 500 auf 1500 Rapid-Elo</p></header>
 <section className="panel"><div className="toolbar"><label>Eröffnung <select value={lessonId} onChange={e=>switchLesson(e.target.value)}>{lessons.map((l,i)=><option value={i} key={l.name}>{l.name} ({l.side})</option>)}</select></label><label>Modus <select value={mode} onChange={e=>{setMode(e.target.value);setFeedback("");}}><option value="lernen">Lernen</option><option value="üben">Üben</option></select></label></div>
 <div className="board" role="group" aria-label="Interaktives Schachbrett">{board.flatMap((rank,r)=>rank.map((piece,c)=>{const square="abcdefgh"[c]+(8-r);return <button key={square} aria-label={square} onClick={()=>squareClick(square)} className={["square",(r+c)%2?"dark":"light",selected===square?"selected":"",targets.includes(square)?"target":""].join(" ")}>{piece?<span className={piece.color==="w"?"white-piece":"black-piece"}>{symbols[piece.color][piece.type]}</span>:null}<small>{c===0?8-r:""}{r===7?"abcdefgh"[c]:""}</small></button>}))}</div>
 <div className="actions"><button onClick={()=>{setHistory(history.slice(0,-1));setSelected(null);setFeedback("");}} disabled={!history.length}>← Zurück</button><button onClick={advance} disabled={!next||mode==="üben"}>Nächster Zug →</button><button onClick={()=>{setHistory([]);setSelected(null);setFeedback("");}}>Neustart</button></div>
 <p className="status"><strong>{history.length}/{lesson.moves.length} Züge</strong> · {next?(mode==="lernen"?"Als Nächstes: "+next:"Finde den nächsten Zug!"):"Lektion abgeschlossen!"}</p><p aria-live="polite">{feedback||"Wähle eine Figur und dann ein markiertes Zielfeld. Im Übungsmodus findest du den Zug selbst."}</p>
 </section><footer>Chesster · Erste Version · PGN-Import und Stockfish-Analyse folgen</footer></main>;
}
