async function translateWithGoogle(text) {
  const baseUrl = 'https://translate.googleapis.com/translate_a/single';
  const url = `${baseUrl}?client=gtx&sl=en&tl=ru&dt=t&q=${encodeURIComponent(text)}`;

  const res = await fetch(url);
  if (!res.ok) throw new Error('Google API error');

  const data = await res.json();
  return data[0].map((chunk) => chunk[0]).join('');
}

async function translateWithMyMemory(text) {
  const baseUrl = 'https://api.mymemory.translated.net/get';
  const url = `${baseUrl}?q=${encodeURIComponent(text)}&langpair=en|ru`;

  const res = await fetch(url);
  if (!res.ok) throw new Error('MyMemory API error');

  const data = await res.json();
  return data.responseData?.translatedText || 'Не удалось перевести';
}


chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === 'TRANSLATE') {
    translateWithGoogle(message.text)
      .catch(() => translateWithMyMemory(message.text))
      .then((translatedText) => {
        sendResponse({ success: true, translation: translatedText });
      })
      .catch(() => {
        sendResponse({ success: false, translation: 'Оба переводчика недоступны' });
      });

    return true;
  }

  if (message.type === 'SAVE_ITEM') {
    fetch('http://localhost:3000/api/items', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ en: message.en, ru: message.ru })
    })
      .then((res) => {
        if (!res.ok) throw new Error('Ошибка сервера');
        sendResponse({ success: true });
      })
      .catch(() => {
        sendResponse({ success: false });
      });

    return true;
  }
});
