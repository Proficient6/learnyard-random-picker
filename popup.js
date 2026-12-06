let allQuestions = [];
let currentTabId = null;
let lastPickedId = null;

const statsEl = document.getElementById("stats");
const wrongPageEl = document.getElementById("wrong-page");
const controlsEl = document.getElementById("controls");
const difficultySelect = document.getElementById("difficulty");
const unsolvedOnlyCheckbox = document.getElementById("unsolved-only");
const topicContainer = document.getElementById("topic-exclusions");
const pickBtn = document.getElementById("pick-btn");
const resultCard = document.getElementById("result-card");
const emptyMsg = document.getElementById("empty-msg");

const resTitle = document.getElementById("res-title");
const resDifficulty = document.getElementById("res-difficulty");
const resStatus = document.getElementById("res-status");
const openLink = document.getElementById("open-link");
const locateBtn = document.getElementById("locate-btn");

function renderTopicFilters(questions) {
  const topics = [...new Set(questions.map((q) => q.topic))].sort();
  topicContainer.innerHTML = "";

  topics.forEach((topic) => {
    const label = document.createElement("label");
    label.style.display = "flex";
    label.style.gap = "6px";
    label.style.cursor = "pointer";

    const cb = document.createElement("input");
    cb.type = "checkbox";
    cb.value = topic;
    cb.className = "exclude-topic-cb";

    label.append(cb, document.createTextNode(topic));
    topicContainer.appendChild(label);
  });
}

function getExcludedTopics() {
  return new Set(
    Array.from(document.querySelectorAll(".exclude-topic-cb:checked")).map((cb) => cb.value)
  );
}

async function init() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

  if (!tab || !tab.url || !tab.url.startsWith("https://learnyard.com/practice/dsa")) {
    statsEl.textContent = "Inactive";
    wrongPageEl.classList.remove("hidden");
    return;
  }

  currentTabId = tab.id;
  controlsEl.classList.remove("hidden");

  chrome.tabs.sendMessage(currentTabId, { type: "GET_QUESTIONS" }, (response) => {
    if (chrome.runtime.lastError || !response) {
      statsEl.textContent = "Refresh page";
      emptyMsg.textContent = "Please refresh the LearnYard tab once after installing the extension.";
      emptyMsg.classList.remove("hidden");
      return;
    }

    allQuestions = response.questions || [];
    const unsolvedCount = allQuestions.filter((q) => !q.solved).length;
    statsEl.textContent = `${allQuestions.length} found (${unsolvedCount} left)`;

    // Populate the Exclude Topics list
    renderTopicFilters(allQuestions);
  });
}

function pickRandomQuestion() {
  const selectedDiff = difficultySelect.value;
  const unsolvedOnly = unsolvedOnlyCheckbox.checked;
  const excludedTopics = getExcludedTopics();

  const filtered = allQuestions.filter((q) => {
    const matchDiff = selectedDiff === "All" || q.difficulty === selectedDiff;
    const matchStatus = !unsolvedOnly || !q.solved;
    const matchTopic = !excludedTopics.has(q.topic);
    return matchDiff && matchStatus && matchTopic;
  });

  if (filtered.length === 0) {
    resultCard.classList.add("hidden");
    emptyMsg.classList.remove("hidden");
    return;
  }

  emptyMsg.classList.add("hidden");

  let pool = filtered;
  if (filtered.length > 1 && lastPickedId !== null) {
    pool = filtered.filter((q) => q.id !== lastPickedId);
  }

  const picked = pool[Math.floor(Math.random() * pool.length)];
  lastPickedId = picked.id;

  resTitle.textContent = picked.title;
  resDifficulty.textContent = picked.difficulty;
  resDifficulty.className = `badge ${picked.difficulty}`;
  resStatus.textContent = picked.solved ? "Solved" : "Unsolved";
  openLink.href = picked.url;

  resultCard.classList.remove("hidden");
}

pickBtn.addEventListener("click", pickRandomQuestion);

locateBtn.addEventListener("click", () => {
  if (currentTabId !== null && lastPickedId !== null) {
    chrome.tabs.sendMessage(currentTabId, {
      type: "HIGHLIGHT_QUESTION",
      id: lastPickedId
    });
  }
});

init();