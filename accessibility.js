/* ============================================================
   accessibility.js — скринридер и режим для слабовидящих
   Слушатель: Навигатор по кнопкам в панели доступности.
   ============================================================ */
(function () {
  'use strict';

  const body = document.body;
  const viToggle = document.getElementById('vi-toggle');
  const srToggle = document.getElementById('sr-toggle');
  const readPageBtn = document.getElementById('sr-read-page');
  const live = document.getElementById('a11y-live');

  /* ---------- Озвучивание событий для скринридера ---------- */
  function announce(text) {
    if (!live) return;
    live.textContent = '';
    // Небольшая пауза нужна, чтобы браузер «услышал» изменение текста
    setTimeout(function () { live.textContent = text; }, 100);
  }

  /* ================= 1. РЕЖИМ ДЛЯ СЛАБОВИДЯЩИХ ================= */

  const VI_KEY = 'low-vision';

  function setLowVision(on) {
    body.classList.toggle('low-vision', on);
    if (viToggle) viToggle.setAttribute('aria-pressed', on ? 'true' : 'false');
    try { localStorage.setItem(VI_KEY, on ? '1' : '0'); } catch (e) { /* нет доступа к хранилищу */ }
    announce(on ? 'Режим для слабовидящих включён' : 'Обычный режим включён');
    speak(on ? 'Режим для слабовидящих включён' : 'Обычный режим включён');
  }

  if (viToggle) {
    viToggle.addEventListener('click', function () {
      setLowVision(!body.classList.contains('low-vision'));
    });
  }

  // Восстановление выбранного режима при повторном визите
  try {
    if (localStorage.getItem(VI_KEY) === '1') {
      body.classList.add('low-vision');
      if (viToggle) viToggle.setAttribute('aria-pressed', 'true');
    }
  } catch (e) { /* нет доступа к хранилищу */ }

  /* ================= 2. СКРИНРИДЕР (озвучивание текста) ================= */

  const SR_KEY = 'screen-reader';
  let srOn = false;

  // Проверка поддержки синтеза речи в браузере
  const speechSupported = 'speechSynthesis' in window && typeof SpeechSynthesisUtterance !== 'undefined';

  function speak(text, onEnd) {
    if (!speechSupported || !text) return;
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'ru-RU';
    utterance.rate = 1;      // скорость: 0.5 — медленно, 2 — быстро
    utterance.pitch = 1;
    if (onEnd) utterance.onend = onEnd;
    speechSynthesis.speak(utterance);
  }

  function stopSpeaking() {
    if (speechSupported) speechSynthesis.cancel();
  }

  function setScreenReader(on) {
    srOn = on;
    if (srToggle) {
      srToggle.setAttribute('aria-pressed', on ? 'true' : 'false');
      srToggle.textContent = on ? 'Скринридер: вкл' : 'Скринридер: выкл';
    }
    if (!on) stopSpeaking();
    const msg = on
      ? (speechSupported ? 'Скринридер включён. Наведите курсор на текст, чтобы прочитать его вслух.'
                         : 'Скринридер не поддерживается этим браузером.')
      : 'Скринридер выключен';
    announce(msg);
    speak(msg);
  }

  if (srToggle) {
    srToggle.addEventListener('click', function () {
      setScreenReader(!srOn);
    });
  }

  try {
    if (localStorage.getItem(SR_KEY) === '1') setScreenReader(true);
  } catch (e) { /* нет доступа к хранилищу */ }

  /* ---- Чтение блока при наведении (с задержкой, чтобы не «пилить») ---- */

  let hoverTimer = null;
  let lastSpoken = null;

  function readableText(element) {
    // Не читаем служебные и пустые элементы
    if (!element || element.closest('.a11y-bar') || element.closest('.visually-hidden')) return '';
    const text = (element.innerText || element.textContent || '').trim();
    return text;
  }

  document.addEventListener('mouseover', function (event) {
    if (!srOn) return;
    const target = event.target;
    if (!target) return;

    // Берём ближайший осмысленный блок: абзац, заголовок, пункт списка, ссылку, кнопку
    const block = target.closest('h1, h2, h3, p, li, label, a, button, article, footer');
    if (!block) return;

    const text = readableText(block);
    if (!text || block === lastSpoken) return;

    clearTimeout(hoverTimer);
    hoverTimer = setTimeout(function () {
      lastSpoken = block;
      stopSpeaking();
      speak(text);
      announce(text);
    }, 350); // задержка, чтобы случайное движение мыши не запускало чтение
  });

  /* ---- Чтение блока при фокусе с клавиатуры (Tab-навигация) ---- */

  document.addEventListener('focusin', function (event) {
    if (!srOn) return;
    const text = readableText(event.target);
    if (text) {
      stopSpeaking();
      speak(text);
      announce(text);
    }
  });

  /* ---- «Прочитать страницу»: чтение по секциям подряд ---- */

  function collectPageBlocks() {
    const blocks = [];
    const header = document.querySelector('header');
    if (header) blocks.push(header);

    document.querySelectorAll('main section').forEach(function (section) {
      blocks.push(section);
    });

    const footer = document.querySelector('footer');
    if (footer) blocks.push(footer);
    return blocks;
  }

  if (readPageBtn) {
    readPageBtn.addEventListener('click', function () {
      if (!speechSupported) {
        announce('Скринридер не поддерживается этим браузером.');
        return;
      }
      stopSpeaking();
      const blocks = collectPageBlocks();
      let index = 0;

      function readNext() {
        if (index >= blocks.length) {
          announce('Чтение страницы завершено');
          speak('Чтение страницы завершено');
          return;
        }
        const text = readableText(blocks[index]);
        index += 1;
        if (text) {
          speak(text, readNext);
        } else {
          readNext();
        }
      }
      announce('Начинаю чтение страницы');
      readNext();
    });
  }

  /* ---- Горячие клавиши ---- */
  // Alt + V — режим для слабовидящих
  // Alt + R — скринридер
  // Alt + P — прочитать страницу
  document.addEventListener('keydown', function (event) {
    if (!event.altKey) return;

    const key = event.key.toLowerCase();
    if (key === 'v') {
      event.preventDefault();
      setLowVision(!body.classList.contains('low-vision'));
    } else if (key === 'r') {
      event.preventDefault();
      setScreenReader(!srOn);
    } else if (key === 'p') {
      event.preventDefault();
      if (readPageBtn) readPageBtn.click();
    }
  });

  /* ---- Остановка чтения по Escape ---- */
  document.addEventListener('keydown', function (event) {
    if (event.key === 'Escape' && speechSupported) {
      speechSynthesis.cancel();
    }
  });
})();
