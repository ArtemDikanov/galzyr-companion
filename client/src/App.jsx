import { useState, useEffect } from 'react';
import { io } from 'socket.io-client';
import QuizGame from './components/QuizGame';

const SERVER_URL = `http://${window.location.hostname}:3000`;
const CACHE_KEY = 'galzyr_companion_cache';

function App() {
  const [items, setItems] = useState(() => {
    const saved = localStorage.getItem(CACHE_KEY);
    return saved ? JSON.parse(saved).items : [];
  });

  const [currentSessionId, setCurrentSessionId] = useState(() => {
    const saved = localStorage.getItem(CACHE_KEY);
    return saved ? JSON.parse(saved).currentSessionId : 1;
  });

  const [isOnline, setIsOnline] = useState(false);
  const [activeTab, setActiveTab] = useState('word');
  const [onlyCurrentSession, setOnlyCurrentSession] = useState(false);

  // Режимы экрана: 'dictionary' | 'quiz'
  const [screen, setScreen] = useState('dictionary');
  const [quizInitialMode, setQuizInitialMode] = useState(null);

  function saveToCache(newItems, newSessionId) {
    localStorage.setItem(
      CACHE_KEY,
      JSON.stringify({ items: newItems, currentSessionId: newSessionId })
    );
  }

  useEffect(() => {
    fetch(`${SERVER_URL}/api/db`)
      .then((res) => res.json())
      .then((data) => {
        setItems(data.items);
        setCurrentSessionId(data.currentSessionId);
        setIsOnline(true);
        saveToCache(data.items, data.currentSessionId);
      })
      .catch(() => {
        setIsOnline(false);
      });

    const socket = io(SERVER_URL);

    socket.on('connect', () => setIsOnline(true));
    socket.on('disconnect', () => setIsOnline(false));

    socket.on('item_added', (newItem) => {
      setItems((prevItems) => {
        const updatedItems = [newItem, ...prevItems];
        setCurrentSessionId((currSession) => {
          saveToCache(updatedItems, currSession);
          return currSession;
        });
        return updatedItems;
      });
    });

    socket.on('session_changed', (newSessionId) => {
      setCurrentSessionId(newSessionId);
      setItems((currItems) => {
        saveToCache(currItems, newSessionId);
        return currItems;
      });
    });

    return () => socket.disconnect();
  }, []);

  function speakText(text) {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'en-US';
    window.speechSynthesis.speak(utterance);
  }

  async function handleNextSession() {
    if (!isOnline) return;
    const confirmEnd = window.confirm(`Завершить сессию #${currentSessionId} и начать новую?`);
    if (!confirmEnd) return;

    const hasSessionItems = items.some((i) => i.sessionId === currentSessionId);
    await fetch(`${SERVER_URL}/api/sessions/next`, { method: 'POST' });

    if (hasSessionItems && items.length >= 4) {
      setQuizInitialMode('session');
      setScreen('quiz');
    }
  }

  function openQuizMenu() {
    setQuizInitialMode(null);
    setScreen('quiz');
  }

  const filteredItems = items.filter((item) => {
    const matchesType = item.type === activeTab;
    const matchesSession = onlyCurrentSession ? item.sessionId === currentSessionId : true;
    return matchesType && matchesSession;
  });

  const wordsCount = items.filter((i) => i.type === 'word').length;
  const phrasesCount = items.filter((i) => i.type === 'phrase').length;

  return (
    <div className="app">
      <header className="header">
        <div className="header__top">
          <div>
            <h1 className="header__title">Lands of Galzyr</h1>
            <span className="header__session">Сессия #{currentSessionId}</span>
          </div>
          <div className={`status ${isOnline ? 'status--online' : 'status--offline'}`}>
            {isOnline ? '🟢 Онлайн' : '⚪ Офлайн'}
          </div>
        </div>

        <div className="header__actions">
          <button
            className="btn-quiz-open"
            onClick={screen === 'quiz' ? () => setScreen('dictionary') : openQuizMenu}
          >
            {screen === 'quiz' ? '📖 К словарю' : '🎮 Мини-игра'}
          </button>

          <button
            className="btn-session"
            onClick={handleNextSession}
            disabled={!isOnline}
          >
            Закончить #{currentSessionId}
          </button>
        </div>
      </header>

      {screen === 'quiz' ? (
        <QuizGame
          items={items}
          currentSessionId={currentSessionId}
          initialMode={quizInitialMode}
          onClose={() => setScreen('dictionary')}
        />
      ) : (
        <>
          <div className="controls">
            <div className="tabs">
              <button
                className={`tab ${activeTab === 'word' ? 'tab--active' : ''}`}
                onClick={() => setActiveTab('word')}
              >
                Слова ({wordsCount})
              </button>
              <button
                className={`tab ${activeTab === 'phrase' ? 'tab--active' : ''}`}
                onClick={() => setActiveTab('phrase')}
              >
                Фразы ({phrasesCount})
              </button>
            </div>

            <label className="filter-toggle">
              <input
                type="checkbox"
                checked={onlyCurrentSession}
                onChange={(e) => setOnlyCurrentSession(e.target.checked)}
              />
              <span>Только за сегодняшнюю сессию</span>
            </label>
          </div>

          <main className="list">
            {filteredItems.length === 0 ? (
              <div className="empty">
                {onlyCurrentSession
                  ? 'В этой сессии пока нет записей этого типа.'
                  : 'Список пуст. Выдели текст на ноутбуке, чтобы добавить!'}
              </div>
            ) : (
              filteredItems.map((item) => (
                <div key={item.id} className="card">
                  <div className="card__content">
                    <div className="card__en">{item.en}</div>
                    <div className="card__ru">{item.ru}</div>
                    <div className="card__meta">Сессия #{item.sessionId}</div>
                  </div>
                  <button
                    className="card__voice"
                    onClick={() => speakText(item.en)}
                    aria-label="Озвучить"
                  >
                    🔊
                  </button>
                </div>
              ))
            )}
          </main>
        </>
      )}
    </div>
  );
}

export default App;
