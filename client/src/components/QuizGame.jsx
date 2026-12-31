import { useState } from 'react';

function shuffleArray(array) {
  const copy = [...array];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function generateOptions(correctItem, allItems) {
  const sameTypeOthers = allItems.filter(
    (item) => item.id !== correctItem.id && item.type === correctItem.type
  );
  const fallbackOthers = allItems.filter((item) => item.id !== correctItem.id);
  const pool = sameTypeOthers.length >= 3 ? sameTypeOthers : fallbackOthers;

  const wrongOptions = shuffleArray(pool).slice(0, 3);
  return shuffleArray([correctItem, ...wrongOptions]);
}

function speakText(text) {
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = 'en-US';
  window.speechSynthesis.speak(utterance);
}

function QuizGame({ items, currentSessionId, initialMode = null, onClose }) {
  const [questions, setQuestions] = useState(() => {
    if (!initialMode) return [];
    const source =
      initialMode === 'session'
        ? items.filter((i) => i.sessionId === currentSessionId)
        : items;
    return shuffleArray(source).slice(0, 10);
  });

  const [currentIndex, setCurrentIndex] = useState(0);
  const [options, setOptions] = useState(() =>
    questions.length > 0 && items.length >= 4
      ? generateOptions(questions[0], items)
      : []
  );
  const [score, setScore] = useState(0);
  const [selectedId, setSelectedId] = useState(null);
  const [isFinished, setIsFinished] = useState(false);

  const sessionItems = items.filter((i) => i.sessionId === currentSessionId);

  function startQuiz(mode) {
    const source = mode === 'session' ? sessionItems : items;
    const preparedQuestions = shuffleArray(source).slice(0, 10);

    setQuestions(preparedQuestions);
    setCurrentIndex(0);
    setScore(0);
    setSelectedId(null);
    setIsFinished(false);
    setOptions(generateOptions(preparedQuestions[0], items));
  }

  function handleAnswer(option) {
    if (selectedId !== null) return; // Блокируем двойной клик

    setSelectedId(option.id);
    const currentQuestion = questions[currentIndex];
    const isCorrect = option.id === currentQuestion.id;

    if (isCorrect) {
      setScore((prev) => prev + 1);
    }

    setTimeout(() => {
      const nextIndex = currentIndex + 1;
      if (nextIndex < questions.length) {
        setCurrentIndex(nextIndex);
        setOptions(generateOptions(questions[nextIndex], items));
        setSelectedId(null);
      } else {
        setIsFinished(true);
      }
    }, 850);
  }

  // Если в базе меньше 4 слов — вариантов ответа не хватит
  if (items.length < 4) {
    return (
      <div className="quiz-box">
        <h3>Мало слов для игры</h3>
        <p className="quiz-hint">
          Добавьте хотя бы 4 слова или фразы в словарь во время игры, чтобы запустить викторину!
        </p>
        <button className="btn-primary" onClick={onClose}>
          Вернуться в словарь
        </button>
      </div>
    );
  }

  // Экран выбора режима
  if (questions.length === 0) {
    return (
      <div className="quiz-box">
        <h3 className="quiz-title">Выберите режим проверки</h3>

        <button
          className="quiz-mode-btn"
          onClick={() => startQuiz('session')}
          disabled={sessionItems.length === 0}
        >
          <span className="quiz-mode-btn__title">⚡ Итоги сессии #{currentSessionId}</span>
          <span className="quiz-mode-btn__desc">
            {sessionItems.length > 0
              ? `Проверить слова за сегодня (${Math.min(sessionItems.length, 10)} вопр.)`
              : 'В этой сессии пока нет новых слов'}
          </span>
        </button>

        <button className="quiz-mode-btn" onClick={() => startQuiz('all')}>
          <span className="quiz-mode-btn__title">🔥 Разминка перед партией</span>
          <span className="quiz-mode-btn__desc">
            Случайные слова из всей базы ({Math.min(items.length, 10)} вопр.)
          </span>
        </button>

        <button className="btn-secondary" onClick={onClose}>
          ← Назад к словарю
        </button>
      </div>
    );
  }

  // Экран результатов
  if (isFinished) {
    return (
      <div className="quiz-box quiz-result">
        <div className="quiz-result__emoji">🏆</div>
        <h3>Раунд завершен!</h3>
        <div className="quiz-result__score">
          {score} из {questions.length}
        </div>
        <p className="quiz-hint">
          Сравните счет с соперником — у кого больше, тот ходит первым!
        </p>
        <div className="quiz-result__actions">
          <button className="btn-primary" onClick={() => setQuestions([])}>
            Сыграть еще раз
          </button>
          <button className="btn-secondary" onClick={onClose}>
            В словарь
          </button>
        </div>
      </div>
    );
  }

  // Экран активного вопроса
  const currentQuestion = questions[currentIndex];

  return (
    <div className="quiz-box">
      <div className="quiz-header">
        <span>
          Вопрос {currentIndex + 1} / {questions.length}
        </span>
        <span>Счет: {score}</span>
      </div>

      <div className="quiz-question">
        <div className="quiz-question__text">{currentQuestion.en}</div>
        <button
          className="card__voice"
          onClick={() => speakText(currentQuestion.en)}
          aria-label="Озвучить"
        >
          🔊
        </button>
      </div>

      <div className="quiz-options">
        {options.map((option) => {
          let stateClass = '';
          if (selectedId !== null) {
            if (option.id === currentQuestion.id) {
              stateClass = 'quiz-option--correct';
            } else if (option.id === selectedId) {
              stateClass = 'quiz-option--wrong';
            }
          }

          return (
            <button
              key={option.id}
              className={`quiz-option ${stateClass}`}
              onClick={() => handleAnswer(option)}
              disabled={selectedId !== null}
            >
              {option.ru}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export default QuizGame;
