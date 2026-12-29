import { useEffect, useRef, useState } from 'react';
import { DndContext, DragOverlay, KeyboardSensor, MouseSensor, TouchSensor, closestCenter, pointerWithin, useSensor, useSensors } from '@dnd-kit/core';
import './App.css';
import Card from './components/Card';
import CardSlot from './components/CardSlot';
import Leaderboard from './pages/Leaderboard';
import About from './pages/About';
import { API_URL } from './api';
import { playShuffle } from './shuffleAnimation';
import { FaGithub, FaReddit } from "react-icons/fa";
import logo from './assets/card-logo.svg';
import logoInverted from './assets/card-logo-inverted.svg';
import cardBack from './assets/card-back.svg';
import portlogo from './assets/logo-inverted.png';


const cardCodes = [
  "AS", "2S", "3S", "4S", "5S", "6S", "7S", "8S", "9S", "0S", "JS", "QS", "KS",
  "AH", "2H", "3H", "4H", "5H", "6H", "7H", "8H", "9H", "0H", "JH", "QH", "KH",
  "AD", "2D", "3D", "4D", "5D", "6D", "7D", "8D", "9D", "0D", "JD", "QD", "KD",
  "AC", "2C", "3C", "4C", "5C", "6C", "7C", "8C", "9C", "0C", "JC", "QC", "KC"
];

const dragLimit = 5;

const fisherYatesShuffle = (deck) => {
  const shuffled = [...deck];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
};

const findDropTarget = (args) => {
  return args.pointerCoordinates ? pointerWithin(args) : closestCenter(args);
};

function App() {
  const [cards, setCards] = useState(cardCodes);
  const [revealed, setRevealed] = useState(false);
  const [hasShuffled, setHasShuffled] = useState(false);
  const [draggedIndex, setDraggedIndex] = useState(null);
  const [dragCount, setDragCount] = useState(0);
  const [isShuffling, setIsShuffling] = useState(false);
  const [isFlying, setIsFlying] = useState(false);
  const [showLeaderboard, setShowLeaderboard] = useState(false);
  const [showAbout, setShowAbout] = useState(false);
  const [saving, setSaving] = useState(false);
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [notice, setNotice] = useState(null);
  const gridRef = useRef(null);
  const canvasRef = useRef(null);
  const backRef = useRef(null);

  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 4 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 150, tolerance: 8 } }),
    useSensor(KeyboardSensor)
  );

  useEffect(() => {
    fetch(`${API_URL}/health`).catch(() => {});
  }, []);

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(null), 9000);
    return () => clearTimeout(timer);
  }, [notice]);

  const shuffleCards = async () => {
    setIsShuffling(true);
    if (revealed) {
      setRevealed(false);
      await new Promise(resolve => setTimeout(resolve, 350));
    }

    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setIsFlying(true);
      await playShuffle(canvasRef.current, gridRef.current, backRef.current).catch(console.error);
    }

    setCards(prev => fisherYatesShuffle(prev));
    setHasShuffled(true);
    setDragCount(0);
    setDraggedIndex(null);
    setIsFlying(false);
    setIsShuffling(false);
  };

  const toggleReveal = () => {
    setRevealed(prev => !prev);
  };

  const handleSave = async (e) => {
    e.preventDefault();

    if (!hasShuffled) {
      setNotice({ type: 'error', text: 'Shuffle the cards first before saving.' });
      return;
    }

    setSaving(true);
    setNotice(null);
    try {
      const response = await fetch(`${API_URL}/save-combination`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ email: email.trim(), combination: cards, username: username.trim() })
      });

      const data = await response.json();
      if (response.ok) {
        setNotice({ type: 'success', text: `${data.message} Saving again with the same e-mail will overwrite this deck.` });
        setHasShuffled(false);
        setDragCount(0);
        setRevealed(false);
        setCards(cardCodes);
      } else {
        setNotice({ type: 'error', text: data.error });
      }
    } catch (error) {
      console.error("Error saving combination:", error);
      setNotice({ type: 'error', text: "Couldn't reach the server. Your deck is still here, so try saving again." });
    } finally {
      setSaving(false);
    }
  };

  const handleDragEnd = ({ active, over }) => {
    setDraggedIndex(null);
    if (!over || active.id === over.id || dragCount >= dragLimit) return;

    const newCards = [...cards];
    [newCards[active.id], newCards[over.id]] = [newCards[over.id], newCards[active.id]];

    setCards(newCards);
    setDragCount(prev => prev + 1);
  };

  return (
    <div className="app">
      <header className="app-header">
        <a href="https://www.randomdeckpermutation.site/" className="brand">
          <img src={logo} alt="" />
          RANDOMDECK
        </a>
        <nav className="header-nav">
          <button onClick={() => setShowAbout(true)}>About</button>
          <button onClick={() => setShowLeaderboard(true)}>Leaderboard</button>
          <a href='https://www.paulalcantara.site/'>Visit Me</a>
        </nav>
      </header>

      <main className="body">
        <div className="controls">
          <button id="shufflebtn" onClick={shuffleCards} disabled={isShuffling || saving}>SHUFFLE</button>
          <button id="flipbtn" onClick={toggleReveal} disabled={isShuffling}>
            {revealed ? 'Hide' : 'Reveal'}
          </button>
        </div>

        <DndContext
          sensors={sensors}
          collisionDetection={findDropTarget}
          onDragStart={({ active }) => setDraggedIndex(active.id)}
          onDragEnd={handleDragEnd}
          onDragCancel={() => setDraggedIndex(null)}
        >
          <div className={`table ${isFlying ? 'flying' : ''}`}>
            <div ref={gridRef} className="card-grid">
              {cards.map((code, index) => (
                <CardSlot
                  key={index}
                  index={index}
                  code={code}
                  revealed={revealed}
                  disabled={dragCount >= dragLimit || saving}
                />
              ))}
            </div>
            <canvas ref={canvasRef} className="shuffle-canvas" aria-hidden="true" />
            <div className="shuffle-logo" aria-hidden="true">
              <div><img src={logoInverted} alt="" /></div>
            </div>
            <img ref={backRef} src={cardBack} alt="" hidden />
          </div>
          <DragOverlay dropAnimation={null}>
            {draggedIndex !== null && (
              <div className="card-lifted">
                <Card code={cards[draggedIndex]} revealed={revealed} />
              </div>
            )}
          </DragOverlay>
        </DndContext>

        <p id="text-under">
          <b>Swaps used: {dragCount} / {dragLimit}</b>
          <span className="hint-mouse">Drag a card onto another to swap.</span>
          <span className="hint-touch">Hold and drag a card onto another to swap.</span>
        </p>

        <form className="email-section" onSubmit={handleSave}>
          <input type="text" aria-label="Username" placeholder="Username" autoComplete="nickname" maxLength={24} required value={username} onChange={(e) => setUsername(e.target.value)} />
          <input type="email" aria-label="Email" placeholder="Enter your email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
          <button id="savebtn" type="submit" disabled={saving}>Save</button>
        </form>
      </main>

      <footer className="app-footer">
        <div className="icons">
          <a href="https://github.com/vince-tn" target="_blank" rel="noopener noreferrer" aria-label="GitHub">
            <FaGithub size={28} />
          </a>
          <a href='https://www.paulalcantara.site/' target='_blank' rel='noopener noreferrer' aria-label="Portfolio">
            <img src={portlogo} alt='' />
          </a>
          <a href="https://www.reddit.com/user/vince_tn/" target="_blank" rel="noopener noreferrer" aria-label="Reddit">
            <FaReddit size={28} />
          </a>
        </div>
        <p className='notgamblingsite'>Not a gambling site.</p>
      </footer>

      {saving && (
        <div className="loading-overlay" role="status">
          <div className="loading-spinner"></div>
          <p>Saving... This might take up to a minute at first.</p>
        </div>
      )}

      {notice && (
        <div className={`notice ${notice.type}`} role={notice.type === 'error' ? 'alert' : 'status'}>
          <p>{notice.text}</p>
          <button aria-label="Dismiss" onClick={() => setNotice(null)}>✕</button>
        </div>
      )}

      {showLeaderboard && <Leaderboard onClose={() => setShowLeaderboard(false)} />}
      {showAbout && <About onClose={() => setShowAbout(false)} />}
    </div>
  );
}

export default App;
