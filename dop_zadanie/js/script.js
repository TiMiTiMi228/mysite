const STORAGE_KEY_PREFIX = "guessNumberBest_";

const state = {
  min: 1,
  max: 100,
  dynamicMin: 1,
  dynamicMax: 100,
  secretNumber: 0,
  attempts: [],
  isGameOver: false,
};

const elements = {
  rangeMin: document.getElementById("range-min"),
  rangeMax: document.getElementById("range-max"),
  hintRange: document.getElementById("hint-range"),
  statusBanner: document.getElementById("status-banner"),
  guessForm: document.getElementById("guess-form"),
  guessInput: document.getElementById("guess-input"),
  submitBtn: document.getElementById("submit-btn"),
  validationError: document.getElementById("validation-error"),
  attemptsCount: document.getElementById("attempts-count"),
  bestScore: document.getElementById("best-score"),
  restartBtn: document.getElementById("restart-btn"),
  clearRecordBtn: document.getElementById("clear-record-btn"),
  historyBadge: document.getElementById("history-badge"),
  historyEmpty: document.getElementById("history-empty"),
  historyList: document.getElementById("history-list"),
  difficultyButtons: document.querySelectorAll(".btn-chip"),
};

function getStorageKey() {
  return `${STORAGE_KEY_PREFIX}${state.max}`;
}

function getBestScore() {
  const saved = localStorage.getItem(getStorageKey());
  return saved ? Number(saved) : null;
}

function saveBestScore(score) {
  const currentBest = getBestScore();
  if (currentBest === null || score < currentBest) {
    localStorage.setItem(getStorageKey(), String(score));
  }
}

function generateSecretNumber(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function setStatus(message, type = "neutral") {
  elements.statusBanner.textContent = message;
  elements.statusBanner.className = `status-banner status-${type}`;
}

function renderStats() {
  elements.attemptsCount.textContent = String(state.attempts.length);
  elements.historyBadge.textContent = String(state.attempts.length);
  elements.rangeMin.textContent = String(state.min);
  elements.rangeMax.textContent = String(state.max);
  elements.hintRange.textContent = `${state.dynamicMin}–${state.dynamicMax}`;

  const best = getBestScore();
  elements.bestScore.textContent = best !== null ? String(best) : "—";
}

function renderHistory() {
  elements.historyList.innerHTML = "";

  if (state.attempts.length === 0) {
    elements.historyEmpty.hidden = false;
    return;
  }

  elements.historyEmpty.hidden = true;

  const reversed = [...state.attempts].reverse();
  reversed.forEach((entry) => {
    const li = document.createElement("li");
    li.className = `history-item history-item--${entry.result}`;

    const attemptSpan = document.createElement("span");
    attemptSpan.className = "history-attempt";
    attemptSpan.textContent = `#${entry.number}`;

    const valueSpan = document.createElement("span");
    valueSpan.className = "history-value";
    valueSpan.textContent = String(entry.value);

    const hintSpan = document.createElement("span");
    hintSpan.className = "history-hint";
    hintSpan.textContent = entry.label;

    li.append(attemptSpan, valueSpan, hintSpan);
    elements.historyList.appendChild(li);
  });
}

function startNewGame(newMax = state.max) {
  state.max = newMax;
  state.dynamicMin = state.min;
  state.dynamicMax = state.max;
  state.secretNumber = generateSecretNumber(state.min, state.max);
  state.attempts = [];
  state.isGameOver = false;

  elements.guessInput.min = String(state.min);
  elements.guessInput.max = String(state.max);
  elements.guessInput.value = "";
  elements.guessInput.disabled = false;
  elements.submitBtn.disabled = false;
  elements.validationError.textContent = "";

  setStatus(`Введи число от ${state.min} до ${state.max}`, "neutral");
  renderStats();
  renderHistory();
  elements.guessInput.focus();
}

function handleGuessSubmit(event) {
  event.preventDefault();

  if (state.isGameOver) {
    return;
  }

  const rawValue = elements.guessInput.value.trim();
  const value = Number(rawValue);

  if (!rawValue || !Number.isInteger(value)) {
    elements.validationError.textContent = "Пожалуйста, введите целое число.";
    return;
  }

  if (value < state.min || value > state.max) {
    elements.validationError.textContent = `Число должно быть в диапазоне от ${state.min} до ${state.max}.`;
    return;
  }

  const alreadyTried = state.attempts.some((item) => item.value === value);
  if (alreadyTried) {
    elements.validationError.textContent = `Число ${value} вы уже пробовали.`;
    return;
  }

  elements.validationError.textContent = "";

  const attemptNumber = state.attempts.length + 1;
  let result = "win";
  let label = "Угадано! 🎉";

  if (value < state.secretNumber) {
    result = "higher";
    label = "Больше ↑";
    if (value + 1 > state.dynamicMin) {
      state.dynamicMin = value + 1;
    }
    setStatus(`Загаданное число больше, чем ${value}.`, "higher");
  } else if (value > state.secretNumber) {
    result = "lower";
    label = "Меньше ↓";
    if (value - 1 < state.dynamicMax) {
      state.dynamicMax = value - 1;
    }
    setStatus(`Загаданное число меньше, чем ${value}.`, "lower");
  } else {
    state.isGameOver = true;
    saveBestScore(attemptNumber);
    elements.guessInput.disabled = true;
    elements.submitBtn.disabled = true;
    setStatus(`Победа! Вы угадали число ${state.secretNumber} за ${attemptNumber} попыток.`, "win");
  }

  state.attempts.push({
    number: attemptNumber,
    value,
    result,
    label,
  });

  elements.guessInput.value = "";
  renderStats();
  renderHistory();

  if (!state.isGameOver) {
    elements.guessInput.focus();
  }
}

function handleDifficultyClick(event) {
  const button = event.currentTarget;
  const max = Number(button.dataset.max);

  elements.difficultyButtons.forEach((btn) => btn.classList.remove("active"));
  button.classList.add("active");

  startNewGame(max);
}

function handleClearRecord() {
  localStorage.removeItem(getStorageKey());
  renderStats();
  setStatus("Рекорд для этого уровня сброшен.", "neutral");
}

elements.guessForm.addEventListener("submit", handleGuessSubmit);
elements.restartBtn.addEventListener("click", () => startNewGame(state.max));
elements.clearRecordBtn.addEventListener("click", handleClearRecord);
elements.difficultyButtons.forEach((btn) => {
  btn.addEventListener("click", handleDifficultyClick);
});

startNewGame(state.max);
