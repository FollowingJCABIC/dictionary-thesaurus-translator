const RECENT_WORDS_KEY = "lexiforge_recent_words_v1";
const RECENT_TRANSLATIONS_KEY = "lexiforge_recent_translations_v1";
const MAX_RECENT_WORDS = 8;
const MAX_RECENT_TRANSLATIONS = 6;

const SACRED_NAME_DRILL_ITEMS = [
  {
    prompt: "Which Hebrew name corresponds to Jesus?",
    answer: "יֵשׁוּעַ",
    options: ["יֵשׁוּעַ", "רוּחַ הַקֹּדֶשׁ", "יְהוָה", "אֱלֹהִים"],
    note: "יֵשׁוּעַ (yeh-SHOO-ah) means The Lord saves.",
  },
  {
    prompt: "Which Greek term means Holy Spirit?",
    answer: "Πνεῦμα Ἅγιον",
    options: ["Χριστός", "Πνεῦμα Ἅγιον", "Θεός", "Κύριος"],
    note: "Πνεῦμα Ἅγιον is Holy Spirit.",
  },
  {
    prompt: "Which Hebrew word is commonly rendered YHWH / Jehovah?",
    answer: "יְהוָה",
    options: ["אֱלֹהִים", "יְהוָה", "מָשִׁיחַ", "יֵשׁוּעַ"],
    note: "יְהוָה refers to the LORD.",
  },
  {
    prompt: "Which Latin term means God?",
    answer: "Deus",
    options: ["Iesus", "Messias", "Deus", "Spiritus Sanctus"],
    note: "Deus is Latin for God.",
  },
  {
    prompt: "Which Greek title means Christ / Anointed One?",
    answer: "Χριστός",
    options: ["Θεός", "Κύριος", "Χριστός", "Ἰησοῦς"],
    note: "Χριστός is Christ (Anointed One).",
  },
  {
    prompt: "Which Latin phrase means Holy Spirit?",
    answer: "Spiritus Sanctus",
    options: ["Spiritus Sanctus", "Iehova", "Dominus", "Deus"],
    note: "Spiritus Sanctus means Holy Spirit.",
  },
  {
    prompt: "Which Greek term is often used as 'Lord'?",
    answer: "Κύριος",
    options: ["Θεός", "Κύριος", "Πνεῦμα Ἅγιον", "Χριστός"],
    note: "Κύριος means Lord.",
  },
  {
    prompt: "Which Latin form corresponds to Jesus?",
    answer: "Iesus",
    options: ["Iesus", "Messias", "Deus", "Dominus"],
    note: "Iesus is the Latin form of Jesus.",
  },
  {
    prompt: "Which Hebrew term means God?",
    answer: "אֱלֹהִים",
    options: ["אֱלֹהִים", "יְהוָה", "רוּחַ הַקֹּדֶשׁ", "מָשִׁיחַ"],
    note: "אֱלֹהִים (eh-lo-HEEM) means God.",
  },
  {
    prompt: "Which Latin title means Messiah / Christ?",
    answer: "Messias / Christus",
    options: ["Iehova / Dominus", "Messias / Christus", "Iesus", "Spiritus Sanctus"],
    note: "Messias / Christus means Messiah / Christ.",
  },
];

const byId = (id) => document.getElementById(id);

const dom = {
  lookupForm: byId("lookup-form"),
  wordInput: byId("word-input"),
  lookupBtn: byId("lookup-btn"),
  lookupStatus: byId("lookup-status"),
  wordResult: byId("word-result"),
  wordTitle: byId("word-title"),
  wordPhonetic: byId("word-phonetic"),
  audioBtn: byId("audio-btn"),
  meanings: byId("meanings"),
  synonymList: byId("synonym-list"),
  antonymList: byId("antonym-list"),
  recentWords: byId("recent-words"),
  translateForm: byId("translate-form"),
  translateInput: byId("translate-input"),
  fromLang: byId("from-lang"),
  toLang: byId("to-lang"),
  translateBtn: byId("translate-btn"),
  translateStatus: byId("translate-status"),
  translationOutput: byId("translation-output"),
  recentTranslations: byId("recent-translations"),
  drillPrompt: byId("drill-prompt"),
  drillOptions: byId("drill-options"),
  drillFeedback: byId("drill-feedback"),
  drillStart: byId("drill-start"),
  drillNext: byId("drill-next"),
};

const state = {
  currentAudioUrl: null,
  drillItem: null,
  drillAnswered: false,
};

function setStatus(target, message, tone = "") {
  target.textContent = message;
  target.classList.remove("error", "success");
  if (tone === "error") target.classList.add("error");
  if (tone === "success") target.classList.add("success");
}

function setLoading(button, isLoading, idleLabel, loadingLabel) {
  button.disabled = isLoading;
  button.textContent = isLoading ? loadingLabel : idleLabel;
}

function normalizeWord(word) {
  return String(word || "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z\-\s']/g, "")
    .replace(/\s+/g, " ");
}

function uniqueWords(items, blockedWord = "") {
  const blocked = blockedWord.toLowerCase();
  const seen = new Set();
  const out = [];

  items.forEach((item) => {
    const value = String(item || "").trim();
    const lower = value.toLowerCase();
    if (!value || lower === blocked || seen.has(lower)) return;
    seen.add(lower);
    out.push(value);
  });

  return out;
}

function shuffleArray(items) {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function loadStorageArray(key) {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveStorageArray(key, value) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Skip persistence if localStorage is unavailable.
  }
}

function saveRecentWord(word) {
  const normalized = normalizeWord(word);
  if (!normalized) return;

  const next = [
    normalized,
    ...loadStorageArray(RECENT_WORDS_KEY).filter((entry) => entry !== normalized),
  ].slice(0, MAX_RECENT_WORDS);

  saveStorageArray(RECENT_WORDS_KEY, next);
  renderRecentWords();
}

function saveRecentTranslation(item) {
  const next = [item, ...loadStorageArray(RECENT_TRANSLATIONS_KEY)]
    .slice(0, MAX_RECENT_TRANSLATIONS)
    .filter((entry) => entry && typeof entry === "object");

  saveStorageArray(RECENT_TRANSLATIONS_KEY, next);
  renderRecentTranslations();
}

function renderRecentWords() {
  const words = loadStorageArray(RECENT_WORDS_KEY);
  dom.recentWords.innerHTML = "";

  if (!words.length) {
    const empty = document.createElement("li");
    empty.className = "empty";
    empty.textContent = "No recent words yet.";
    dom.recentWords.appendChild(empty);
    return;
  }

  words.forEach((word) => {
    const li = document.createElement("li");
    li.className = "history-item";

    const text = document.createElement("span");
    text.textContent = word;

    const btn = document.createElement("button");
    btn.type = "button";
    btn.dataset.word = word;
    btn.textContent = "Use";

    li.append(text, btn);
    dom.recentWords.appendChild(li);
  });
}

function renderRecentTranslations() {
  const rows = loadStorageArray(RECENT_TRANSLATIONS_KEY);
  dom.recentTranslations.innerHTML = "";

  if (!rows.length) {
    const empty = document.createElement("li");
    empty.className = "empty";
    empty.textContent = "No translation history yet.";
    dom.recentTranslations.appendChild(empty);
    return;
  }

  rows.forEach((row) => {
    const li = document.createElement("li");
    li.className = "history-item";

    const text = document.createElement("span");
    const inputPreview = String(row.input || "").slice(0, 34);
    const outputPreview = String(row.output || "").slice(0, 34);
    text.textContent = `${row.from}->${row.to}: ${inputPreview} => ${outputPreview}`;

    const btn = document.createElement("button");
    btn.type = "button";
    btn.dataset.translation = JSON.stringify(row);
    btn.textContent = "Reuse";

    li.append(text, btn);
    dom.recentTranslations.appendChild(li);
  });
}

function renderChips(container, words, kind) {
  container.innerHTML = "";
  const chips = uniqueWords(words);

  if (!chips.length) {
    container.className = "chip-cloud empty";
    container.textContent = kind === "syn" ? "No synonyms found." : "No antonyms found.";
    return;
  }

  container.className = "chip-cloud";
  chips.forEach((word) => {
    const chip = document.createElement("span");
    chip.className = `chip ${kind}`;
    chip.textContent = word;
    container.appendChild(chip);
  });
}

function renderWordResult(entry) {
  dom.wordResult.classList.remove("hidden");
  dom.wordTitle.textContent = entry.word;
  dom.wordPhonetic.textContent = entry.phonetic || "No phonetic available.";
  dom.meanings.innerHTML = "";

  dom.audioBtn.disabled = !entry.audioUrl;
  state.currentAudioUrl = entry.audioUrl || null;

  if (!entry.meanings.length) {
    const fallback = document.createElement("p");
    fallback.className = "empty";
    fallback.textContent = "Definition details are limited for this term.";
    dom.meanings.appendChild(fallback);
    return;
  }

  entry.meanings.forEach((meaning) => {
    const box = document.createElement("article");
    box.className = "meaning";

    const part = document.createElement("p");
    part.className = "part";
    part.textContent = meaning.partOfSpeech || "word";

    box.appendChild(part);

    meaning.definitions.forEach((detail) => {
      const def = document.createElement("p");
      def.className = "definition";
      def.textContent = `• ${detail.definition}`;
      box.appendChild(def);

      if (detail.example) {
        const ex = document.createElement("p");
        ex.className = "example";
        ex.textContent = `Example: ${detail.example}`;
        box.appendChild(ex);
      }
    });

    dom.meanings.appendChild(box);
  });
}

async function fetchDictionaryEntry(word) {
  const url = `https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(word)}`;
  const response = await fetch(url);
  const data = await response.json();

  if (!response.ok) {
    throw new Error(data?.message || "Word lookup failed.");
  }

  if (!Array.isArray(data) || !data.length) {
    throw new Error("No dictionary entry returned.");
  }

  const first = data[0] || {};
  const phonetic =
    first.phonetic ||
    (Array.isArray(first.phonetics)
      ? first.phonetics.find((item) => item?.text)?.text || ""
      : "");

  const audioUrl = Array.isArray(first.phonetics)
    ? first.phonetics.find((item) => item?.audio)?.audio || ""
    : "";

  const meanings = [];
  const rawSynonyms = [];
  const rawAntonyms = [];

  data.forEach((entry) => {
    const entryMeanings = Array.isArray(entry?.meanings) ? entry.meanings : [];
    entryMeanings.forEach((meaning) => {
      const defs = Array.isArray(meaning?.definitions) ? meaning.definitions : [];
      const trimmedDefs = defs.slice(0, 2).map((d) => ({
        definition: d?.definition || "",
        example: d?.example || "",
      }));

      if (trimmedDefs.length) {
        meanings.push({
          partOfSpeech: meaning?.partOfSpeech || "",
          definitions: trimmedDefs,
        });
      }

      if (Array.isArray(meaning?.synonyms)) rawSynonyms.push(...meaning.synonyms);
      if (Array.isArray(meaning?.antonyms)) rawAntonyms.push(...meaning.antonyms);

      defs.forEach((d) => {
        if (Array.isArray(d?.synonyms)) rawSynonyms.push(...d.synonyms);
        if (Array.isArray(d?.antonyms)) rawAntonyms.push(...d.antonyms);
      });
    });
  });

  return {
    word: String(first.word || word),
    phonetic,
    audioUrl,
    meanings: meanings.slice(0, 8),
    rawSynonyms,
    rawAntonyms,
  };
}

async function fetchDatamuseWords(word, relation) {
  const url = `https://api.datamuse.com/words?${relation}=${encodeURIComponent(word)}&max=24`;
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error("Datamuse request failed.");
  }

  const data = await response.json();
  if (!Array.isArray(data)) return [];
  return data.map((item) => item?.word).filter(Boolean);
}

async function fetchThesaurus(word) {
  const [synonyms, antonyms] = await Promise.all([
    fetchDatamuseWords(word, "rel_syn"),
    fetchDatamuseWords(word, "rel_ant"),
  ]);

  return { synonyms, antonyms };
}

async function performWordLookup(inputWord) {
  const word = normalizeWord(inputWord);
  if (!word) {
    setStatus(dom.lookupStatus, "Enter a word first.", "error");
    return;
  }

  setLoading(dom.lookupBtn, true, "Search Word", "Searching...");
  setStatus(dom.lookupStatus, `Looking up "${word}"...`);

  const [dictResult, thesaurusResult] = await Promise.allSettled([
    fetchDictionaryEntry(word),
    fetchThesaurus(word),
  ]);

  let dictEntry = null;
  let synonyms = [];
  let antonyms = [];

  if (dictResult.status === "fulfilled") {
    dictEntry = dictResult.value;
    renderWordResult(dictEntry);
    saveRecentWord(word);
  }

  if (thesaurusResult.status === "fulfilled") {
    synonyms = thesaurusResult.value.synonyms;
    antonyms = thesaurusResult.value.antonyms;
  }

  if (dictEntry) {
    synonyms = uniqueWords([...(dictEntry.rawSynonyms || []), ...synonyms], word).slice(0, 28);
    antonyms = uniqueWords([...(dictEntry.rawAntonyms || []), ...antonyms], word).slice(0, 28);
  }

  renderChips(dom.synonymList, synonyms, "syn");
  renderChips(dom.antonymList, antonyms, "ant");

  if (dictResult.status === "rejected" && thesaurusResult.status === "rejected") {
    dom.wordResult.classList.add("hidden");
    setStatus(dom.lookupStatus, dictResult.reason?.message || "Unable to find this word right now.", "error");
  } else if (dictResult.status === "rejected") {
    dom.wordResult.classList.add("hidden");
    setStatus(dom.lookupStatus, "Dictionary details unavailable, but thesaurus results loaded.", "error");
  } else {
    setStatus(dom.lookupStatus, `Loaded entry for "${word}".`, "success");
  }

  setLoading(dom.lookupBtn, false, "Search Word", "Searching...");
}

async function fetchTranslation(text, from, to) {
  const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(text)}&langpair=${encodeURIComponent(
    `${from}|${to}`
  )}`;

  const response = await fetch(url);
  const data = await response.json();

  if (!response.ok) {
    throw new Error("Translation request failed.");
  }

  const translatedText = data?.responseData?.translatedText;
  if (!translatedText) {
    throw new Error(data?.responseDetails || "No translation returned.");
  }

  return translatedText;
}

function renderDrillQuestion() {
  const candidates = SACRED_NAME_DRILL_ITEMS.filter((item) => item !== state.drillItem);
  const pool = candidates.length ? candidates : SACRED_NAME_DRILL_ITEMS;
  const next = pool[Math.floor(Math.random() * pool.length)];

  state.drillItem = next;
  state.drillAnswered = false;
  dom.drillPrompt.textContent = next.prompt;
  dom.drillFeedback.textContent = "";
  dom.drillNext.disabled = true;
  dom.drillOptions.innerHTML = "";

  shuffleArray(next.options).forEach((option) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "drill-option";
    button.dataset.option = option;
    button.textContent = option;
    dom.drillOptions.appendChild(button);
  });
}

function evaluateDrillOption(selectedOption) {
  if (!state.drillItem || state.drillAnswered) return;

  state.drillAnswered = true;
  const isCorrect = selectedOption === state.drillItem.answer;
  const optionButtons = Array.from(dom.drillOptions.querySelectorAll("button.drill-option"));

  optionButtons.forEach((button) => {
    const value = button.dataset.option;
    button.disabled = true;
    if (value === state.drillItem.answer) button.classList.add("correct");
    if (value === selectedOption && !isCorrect) button.classList.add("wrong");
  });

  dom.drillFeedback.textContent = isCorrect
    ? `Correct. ${state.drillItem.note}`
    : `Not quite. ${state.drillItem.note}`;
  dom.drillNext.disabled = false;
}

async function performTranslation() {
  const text = String(dom.translateInput.value || "").trim();
  const from = dom.fromLang.value;
  const to = dom.toLang.value;

  if (!text) {
    setStatus(dom.translateStatus, "Enter text first.", "error");
    return;
  }

  if (from === to) {
    setStatus(dom.translateStatus, "Choose different source and target languages.", "error");
    return;
  }

  setLoading(dom.translateBtn, true, "Translate", "Translating...");
  setStatus(dom.translateStatus, "Translating...");

  try {
    const translated = await fetchTranslation(text, from, to);
    dom.translationOutput.textContent = translated;
    setStatus(dom.translateStatus, "Translation complete.", "success");

    saveRecentTranslation({
      from,
      to,
      input: text,
      output: translated,
    });
  } catch (error) {
    setStatus(dom.translateStatus, error?.message || "Unable to translate right now.", "error");
  } finally {
    setLoading(dom.translateBtn, false, "Translate", "Translating...");
  }
}

function bindEvents() {
  dom.lookupForm.addEventListener("submit", (event) => {
    event.preventDefault();
    performWordLookup(dom.wordInput.value);
  });

  dom.audioBtn.addEventListener("click", () => {
    if (!state.currentAudioUrl) return;
    const audio = new Audio(state.currentAudioUrl);
    audio.play().catch(() => {
      setStatus(dom.lookupStatus, "Audio playback is blocked by the browser.", "error");
    });
  });

  dom.recentWords.addEventListener("click", (event) => {
    const button = event.target.closest("button[data-word]");
    if (!button) return;

    const word = button.dataset.word;
    dom.wordInput.value = word;
    performWordLookup(word);
  });

  dom.translateForm.addEventListener("submit", (event) => {
    event.preventDefault();
    performTranslation();
  });

  dom.recentTranslations.addEventListener("click", (event) => {
    const button = event.target.closest("button[data-translation]");
    if (!button) return;

    try {
      const row = JSON.parse(button.dataset.translation || "{}");
      dom.translateInput.value = row.input || "";
      if (row.from) dom.fromLang.value = row.from;
      if (row.to) dom.toLang.value = row.to;
      dom.translationOutput.textContent = row.output || "Translation will appear here.";
      setStatus(dom.translateStatus, "Loaded translation from history.", "success");
    } catch {
      setStatus(dom.translateStatus, "Could not load translation history item.", "error");
    }
  });

  if (dom.drillStart && dom.drillNext && dom.drillOptions) {
    dom.drillStart.addEventListener("click", () => {
      renderDrillQuestion();
    });

    dom.drillNext.addEventListener("click", () => {
      renderDrillQuestion();
    });

    dom.drillOptions.addEventListener("click", (event) => {
      const button = event.target.closest("button.drill-option");
      if (!button) return;
      evaluateDrillOption(button.dataset.option || "");
    });
  }
}

function init() {
  renderRecentWords();
  renderRecentTranslations();
  bindEvents();
  setStatus(dom.lookupStatus, "Ready for word lookup.");
  setStatus(dom.translateStatus, "Ready for translation.");
}

init();
