import cardBack from '../assets/card-back.svg';

const suits = {
  S: { symbol: '\u2660\uFE0E', name: 'spades' },
  H: { symbol: '\u2665\uFE0E', name: 'hearts' },
  D: { symbol: '\u2666\uFE0E', name: 'diamonds' },
  C: { symbol: '\u2663\uFE0E', name: 'clubs' }
};

const Card = ({ code, revealed }) => {
  const rank = code[0] === '0' ? '10' : code[0];
  const suit = suits[code[1]];

  return (
    <div className={`card ${revealed ? 'revealed' : ''}`}>
      <div className="card-inner">
        <div className={`card-front ${suit.name}`} aria-hidden={!revealed}>
          <span className="card-corner">{rank}<i>{suit.symbol}</i></span>
          <span className="card-suit">{suit.symbol}</span>
        </div>
        <div className="card-back">
          <img src={cardBack} alt="" draggable="false" />
        </div>
      </div>
    </div>
  );
};

export default Card;
