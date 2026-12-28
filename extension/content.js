const unlockStyle = document.createElement('style');
unlockStyle.textContent = `
  * {
    user-select: text !important;
    -webkit-user-select: text !important;
  }
`;
document.head.appendChild(unlockStyle);


document.addEventListener('mouseup', (e) => {
  if (e.target.id === 'galzyr-popup-host') return;

  const selection = window.getSelection();
  const text = selection.toString().trim();

  if (!text) {
    document.getElementById('galzyr-popup-host')?.remove();
    return;
  }

  const rect = selection.getRangeAt(0).getBoundingClientRect();
  showPopup(text, rect);
});


function speakText(text) {
    window.speechSynthesis.cancel(); 
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'en-US';
    window.speechSynthesis.speak(utterance);
}

function showPopup(text, rect) {
  const oldPopup = document.getElementById('galzyr-popup-host');
  if (oldPopup) oldPopup.remove();

  const host = document.createElement('div');
  host.id = 'galzyr-popup-host';

  host.style.position = 'absolute';
  host.style.top = `${rect.bottom + window.scrollY + 8}px`;
  host.style.left = `${rect.left + window.scrollX}px`;
  host.style.zIndex = '999999';

  document.body.appendChild(host);

  let currentTranslation = '';

  const shadow = host.attachShadow({ mode: 'open' })
  shadow.innerHTML = `
    <style>
        .popupCard {
            background: #1e2028;
            color: #f3f4f6;
            border: 1px solid #374151;
            border-radius: 12px;
            padding: 12px 14px;
            min-width: 220px;
            max-width: 320px;
            font-family: system-ui, -apple-system, sans-serif;
            box-shadow: 0 10px 25px rgba(0, 0, 0, 0.45);
            line-height: 1.4;
        }

        .textOrigin {
            margin: 0 0 4px 0;
            font-size: 13px;
            color: #9ca3af;
            word-break: break-word;
        }

        .textTranslate {
            margin: 0 0 12px 0;
            font-size: 16px;
            font-weight: 600;
            color: #fbbf24;
            word-break: break-word;
        }

        .actions {
            display: flex;
            gap: 8px;
        }

        button {
            flex: 1;
            cursor: pointer;
            border: none;
            border-radius: 8px;
            padding: 7px 10px;
            font-size: 13px;
            font-weight: 500;
            transition: background 0.15s ease, transform 0.1s ease;
        }

        button:active {
            transform: scale(0.97);
        }

        .voiceButton {
            background: #374151;
            color: #f9fafb;
        }

        .voiceButton:hover {
            background: #4b5563;
        }

        .addButton {
            background: #c72813;
            color: #000000;
            font-weight: 600;
        }

        .addButton:hover {
            background: #941010;
             color: #ffffff;
        }

        .addButton:disabled {
            background: #5f0906;
            color: #ffffff;
            cursor: default;
        }
    </style>
    <div class="popupCard">
        <p class="textOrigin">${text}</p> 
        <p class="textTranslate">Переводим...</p>
        <div class="actions">
            <button class="voiceButton">🔊 Озвучить</button>
            <button class="addButton">💾 В словарь</button>
        </div>
    </div>
  `
  chrome.runtime.sendMessage({ type: 'TRANSLATE', text }, (response) => {
    const translateEl = shadow.querySelector('.textTranslate');
    if (response && response.success) {
        currentTranslation = response.translation;
        translateEl.textContent = currentTranslation;
    } else {
        translateEl.textContent = response?.translation || 'Ошибка перевода';
    }
  });
  
  shadow.querySelector(".voiceButton").addEventListener('click', () => speakText(text));
  const addButton = shadow.querySelector(".addButton");
  addButton.addEventListener('click', () => {
    if (!currentTranslation) return;
    chrome.runtime.sendMessage({ type: 'SAVE_ITEM', en: text, ru: currentTranslation }, (response) => {
        if (response && response.success) {
            addButton.textContent = "Сохранено";
            addButton.disabled = true;
        } 
    })
  })  
}