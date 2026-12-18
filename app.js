// =============================================================================
// SQL Quiz Practice — Frontend App (RontblAnc-style UI + Mistake Explainer)
// =============================================================================

let currentCase = null;
let useBrowserEngine = false;
let scores = {};       // { [qNum]: { current: number|null, best: number } }
let drafts = {};       // { [qNum]: string }
let timerSeconds = 0;
let timerRunning = true;
let timerCountdown = false; // false = stopwatch, true = 60m exam countdown
let timerInterval = null;

const MAX_QUERY_LEN = 2000;

const SQL_KEYWORDS = new Set([
  "select", "from", "where", "and", "or", "not", "as", "join", "inner", "left",
  "right", "outer", "on", "union", "all", "distinct", "order", "by", "asc",
  "desc", "group", "having", "in", "like", "between", "is", "null", "limit",
  "create", "view", "or", "replace", "alter", "table", "add", "column",
  "constraint", "check", "update", "set", "delete", "insert", "into", "values",
  "varchar", "char", "int", "integer", "date", "case", "when", "then", "else", "end"
]);

const SQL_FUNCTIONS = new Set([
  "concat", "replace", "lower", "upper", "year", "month", "day", "quarter",
  "monthname", "dayname", "datediff", "left", "right", "substring", "substr",
  "length", "char_length", "reverse", "trim", "count", "sum", "avg", "min", "max"
]);

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function formatInlineCode(text) {
  // Turn `code` and **bold** into styled HTML safely
  let safe = escapeHtml(text);
  safe = safe.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
  safe = safe.replace(/`([^`]+)`/g, "<code>$1</code>");
  return safe;
}

// Single-pass SQL syntax highlighter (glitch-free, matches RontblAnc screenshot colors)
function highlightSQL(code) {
  const tokenRe = /(--[^\n]*|'[^']*'|\b\d+(?:\.\d+)?\b|\b[A-Za-z_][A-Za-z0-9_]*\b)/g;
  let out = "";
  let lastIdx = 0;
  let m;
  while ((m = tokenRe.exec(code)) !== null) {
    out += escapeHtml(code.slice(lastIdx, m.index));
    const tok = m[0];
    if (tok.startsWith("--")) {
      out += `<span class="tok-com">${escapeHtml(tok)}</span>`;
    } else if (tok.startsWith("'")) {
      out += `<span class="tok-str">${escapeHtml(tok)}</span>`;
    } else if (/^\d/.test(tok)) {
      out += `<span class="tok-num">${escapeHtml(tok)}</span>`;
    } else {
      const low = tok.toLowerCase();
      // Distinguish function name followed by "(" vs keyword
      const nextChar = code[tokenRe.lastIndex];
      if (SQL_FUNCTIONS.has(low) && nextChar === "(") {
        out += `<span class="tok-fn">${escapeHtml(tok)}</span>`;
      } else if (SQL_KEYWORDS.has(low)) {
        out += `<span class="tok-kw">${escapeHtml(tok)}</span>`;
      } else {
        out += escapeHtml(tok);
      }
    }
    lastIdx = tokenRe.lastIndex;
  }
  out += escapeHtml(code.slice(lastIdx));
  // Ensure trailing newline renders visibly so cursor aligns with last empty line
  if (code.endsWith("\n") || code.length === 0) {
    out += " ";
  }
  return out;
}

// ==================== STORAGE HELPERS ====================
function storageKey(caseId) {
  return `sql_quiz_practice_v1_${caseId}`;
}

function loadCaseState(caseId) {
  try {
    const raw = localStorage.getItem(storageKey(caseId));
    if (raw) {
      const parsed = JSON.parse(raw);
      scores = parsed.scores || {};
      drafts = parsed.drafts || {};
      return;
    }
  } catch (_) {}
  scores = {};
  drafts = {};
}

function saveCaseState() {
  if (!currentCase) return;
  try {
    localStorage.setItem(
      storageKey(currentCase.id),
      JSON.stringify({ scores, drafts })
    );
  } catch (_) {}
}

// ==================== TIMER ====================
function formatTimer(sec) {
  const s = Math.max(0, sec);
  const hh = String(Math.floor(s / 3600)).padStart(2, "0");
  const mm = String(Math.floor((s % 3600) / 60)).padStart(2, "0");
  const ss = String(s % 60).padStart(2, "0");
  return `${hh}:${mm}:${ss}`;
}

function renderTimer() {
  const el = document.getElementById("quiz-timer");
  el.textContent = formatTimer(timerSeconds);
  el.classList.toggle("warning", timerCountdown && timerSeconds <= 300);
}

function startTimerLoop() {
  if (timerInterval) clearInterval(timerInterval);
  timerInterval = setInterval(() => {
    if (!timerRunning) return;
    if (timerCountdown) {
      if (timerSeconds > 0) timerSeconds--;
    } else {
      timerSeconds++;
    }
    renderTimer();
  }, 1000);
}

// ==================== VISUAL-PARADIGM-STYLE SVG ERD ====================
function renderERD(erd) {
  const container = document.getElementById("erd-container");
  const headerH = 26;
  const rowH = 22;
  const padBottom = 8;

  // Precompute box bounds
  const boxes = {};
  let maxX = 0;
  let maxY = 0;
  erd.tables.forEach((t) => {
    const h = headerH + t.columns.length * rowH + padBottom;
    boxes[t.name] = { ...t, h };
    maxX = Math.max(maxX, t.x + t.w + 25);
    maxY = Math.max(maxY, t.y + h + 25);
  });

  const defs = `
    <defs>
      <linearGradient id="vpHeader" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#f6bf80" />
        <stop offset="100%" stop-color="#e79e54" />
      </linearGradient>
      <linearGradient id="vpBody" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#f8cb95" />
        <stop offset="100%" stop-color="#efb26d" />
      </linearGradient>
      <filter id="vpShadow" x="-4%" y="-4%" width="108%" height="112%">
        <feDropShadow dx="1" dy="2" stdDeviation="2" flood-opacity="0.14" />
      </filter>
    </defs>
  `;

  // Connector lines + crow's foot symbols
  let relSvg = "";
  erd.relations.forEach((r) => {
    const a = boxes[r.from];
    const b = boxes[r.to];
    const dash = r.type === "dashed" ? 'stroke-dasharray="6,4"' : "";

    if (r.dir === "lr") {
      const y = b.y + 52;
      const x1 = a.x + a.w;
      const x2 = b.x;
      relSvg += `
        <line x1="${x1}" y1="${y}" x2="${x2}" y2="${y}" stroke="#2f2419" stroke-width="1.4" ${dash} />
        <line x1="${x1 + 10}" y1="${y - 6}" x2="${x1 + 10}" y2="${y + 6}" stroke="#2f2419" stroke-width="1.4" />
        <circle cx="${x2 - 14}" cy="${y}" r="4.5" fill="#ffffff" stroke="#2f2419" stroke-width="1.4" />
        <line x1="${x2 - 9}" y1="${y}" x2="${x2}" y2="${y - 6}" stroke="#2f2419" stroke-width="1.4" />
        <line x1="${x2 - 9}" y1="${y}" x2="${x2}" y2="${y + 6}" stroke="#2f2419" stroke-width="1.4" />
      `;
    } else if (r.dir === "rl") {
      const y = b.y + 52;
      const x1 = a.x;
      const x2 = b.x + b.w;
      relSvg += `
        <line x1="${x2}" y1="${y}" x2="${x1}" y2="${y}" stroke="#2f2419" stroke-width="1.4" ${dash} />
        <line x1="${x1 - 10}" y1="${y - 6}" x2="${x1 - 10}" y2="${y + 6}" stroke="#2f2419" stroke-width="1.4" />
        <circle cx="${x2 + 14}" cy="${y}" r="4.5" fill="#ffffff" stroke="#2f2419" stroke-width="1.4" />
        <line x1="${x2 + 9}" y1="${y}" x2="${x2}" y2="${y - 6}" stroke="#2f2419" stroke-width="1.4" />
        <line x1="${x2 + 9}" y1="${y}" x2="${x2}" y2="${y + 6}" stroke="#2f2419" stroke-width="1.4" />
      `;
    } else if (r.dir === "tb") {
      const x = a.x + a.w / 2;
      const y1 = a.y + a.h;
      const y2 = b.y;
      relSvg += `
        <line x1="${x}" y1="${y1}" x2="${x}" y2="${y2}" stroke="#2f2419" stroke-width="1.4" ${dash} />
        <line x1="${x - 6}" y1="${y1 + 10}" x2="${x + 6}" y2="${y1 + 10}" stroke="#2f2419" stroke-width="1.4" />
        <line x1="${x - 6}" y1="${y2 - 12}" x2="${x + 6}" y2="${y2 - 12}" stroke="#2f2419" stroke-width="1.4" />
        <line x1="${x}" y1="${y2 - 9}" x2="${x - 6}" y2="${y2}" stroke="#2f2419" stroke-width="1.4" />
        <line x1="${x}" y1="${y2 - 9}" x2="${x + 6}" y2="${y2}" stroke="#2f2419" stroke-width="1.4" />
      `;
    } else if (r.dir === "bt") {
      const x = a.x + a.w / 2;
      const y1 = a.y;
      const y2 = b.y + b.h;
      relSvg += `
        <line x1="${x}" y1="${y2}" x2="${x}" y2="${y1}" stroke="#2f2419" stroke-width="1.4" ${dash} />
        <line x1="${x - 6}" y1="${y1 - 10}" x2="${x + 6}" y2="${y1 - 10}" stroke="#2f2419" stroke-width="1.4" />
        <circle cx="${x}" cy="${y2 + 14}" r="4.5" fill="#ffffff" stroke="#2f2419" stroke-width="1.4" />
        <line x1="${x}" y1="${y2 + 9}" x2="${x - 6}" y2="${y2}" stroke="#2f2419" stroke-width="1.4" />
        <line x1="${x}" y1="${y2 + 9}" x2="${x + 6}" y2="${y2}" stroke="#2f2419" stroke-width="1.4" />
      `;
    }
  });

  // Table nodes
  let tblSvg = "";
  Object.values(boxes).forEach((t) => {
    let rowsSvg = "";
    t.columns.forEach((col, idx) => {
      const cy = t.y + headerH + idx * rowH;
      // Subtle row separator
      if (idx > 0) {
        rowsSvg += `<line x1="${t.x + 1}" y1="${cy}" x2="${t.x + t.w - 1}" y2="${cy}" stroke="#d99753" stroke-width="0.7" />`;
      }
      // Column icon (yellow key for PK, green arrow for FK, blue mini-grid for normal)
      let icon = "";
      if (col.pk && col.fk) {
        icon = `
          <circle cx="${t.x + 14}" cy="${cy + 10}" r="3" fill="#facc15" stroke="#854d0e" stroke-width="0.9" />
          <line x1="${t.x + 14}" y1="${cy + 13}" x2="${t.x + 14}" y2="${cy + 18}" stroke="#854d0e" stroke-width="1.2" />
          <path d="M${t.x + 6} ${cy + 9} Q${t.x + 9} ${cy + 5} ${t.x + 13} ${cy + 7}" fill="none" stroke="#16a34a" stroke-width="1.6" />
        `;
      } else if (col.pk) {
        icon = `
          <circle cx="${t.x + 12}" cy="${cy + 9}" r="3.2" fill="#facc15" stroke="#854d0e" stroke-width="0.9" />
          <line x1="${t.x + 12}" y1="${cy + 12}" x2="${t.x + 12}" y2="${cy + 18}" stroke="#854d0e" stroke-width="1.3" />
          <line x1="${t.x + 12}" y1="${cy + 16}" x2="${t.x + 15}" y2="${cy + 16}" stroke="#854d0e" stroke-width="1.1" />
        `;
      } else if (col.fk) {
        icon = `
          <rect x="${t.x + 9}" y="${cy + 8}" width="8" height="9" rx="1" fill="#e0f2fe" stroke="#0369a1" stroke-width="0.8" />
          <path d="M${t.x + 5} ${cy + 10} Q${t.x + 8} ${cy + 5} ${t.x + 13} ${cy + 8}" fill="none" stroke="#16a34a" stroke-width="1.8" />
        `;
      } else {
        icon = `
          <rect x="${t.x + 8}" y="${cy + 6}" width="9" height="10" rx="1" fill="#e0f2fe" stroke="#0284c7" stroke-width="0.9" />
          <rect x="${t.x + 8}" y="${cy + 6}" width="9" height="3" fill="#0284c7" />
        `;
      }

      const fontWeight = col.pk ? "700" : "400";
      const fontStyle = col.fk ? "italic" : "normal";

      rowsSvg += `
        ${icon}
        <text x="${t.x + 23}" y="${cy + 15}" font-size="12" font-weight="${fontWeight}" font-style="${fontStyle}" fill="#221911">${escapeHtml(col.name)}</text>
        <text x="${t.x + t.w - 8}" y="${cy + 15}" font-size="11.5" font-weight="${fontWeight}" font-style="${fontStyle}" fill="#3b2c1d" text-anchor="end">${escapeHtml(col.type)}</text>
      `;
    });

    tblSvg += `
      <g filter="url(#vpShadow)">
        <rect x="${t.x}" y="${t.y}" width="${t.w}" height="${t.h}" rx="9" ry="9" fill="url(#vpBody)" stroke="#5b3d21" stroke-width="1.4" />
        <path d="M${t.x} ${t.y + 9} Q${t.x} ${t.y} ${t.x + 9} ${t.y} L${t.x + t.w - 9} ${t.y} Q${t.x + t.w} ${t.y} ${t.x + t.w} ${t.y + 9} L${t.x + t.w} ${t.y + headerH} L${t.x} ${t.y + headerH} Z" fill="url(#vpHeader)" stroke="#5b3d21" stroke-width="1.4" />
        <text x="${t.x + t.w / 2}" y="${t.y + 17}" text-anchor="middle" font-size="13" font-weight="700" fill="#231910">${escapeHtml(t.name)}</text>
        ${rowsSvg}
      </g>
    `;
  });

  container.innerHTML = `
    <svg class="erd-svg" viewBox="0 0 ${maxX} ${maxY}" xmlns="http://www.w3.org/2000/svg">
      ${defs}
      ${relSvg}
      ${tblSvg}
    </svg>
  `;
}

// ==================== TABLE RENDERER ====================
function buildQuizTableHTML(tableData) {
  if (!tableData || !tableData.columns || tableData.columns.length === 0) {
    return `<div style="color:#6b7280;font-size:13.5px;padding:8px 0;">(No rows returned)</div>`;
  }
  const ths = tableData.columns.map((c) => `<th>${escapeHtml(c)}</th>`).join("");
  const trs = tableData.rows.length
    ? tableData.rows
        .map(
          (row) =>
            `<tr>${row.map((cell) => `<td>${escapeHtml(cell)}</td>`).join("")}</tr>`
        )
        .join("")
    : `<tr><td colspan="${tableData.columns.length}" style="color:#9ca3af;font-style:italic;">0 rows returned</td></tr>`;

  return `
    <div class="table-wrap">
      <table class="quiz-table">
        <thead><tr>${ths}</tr></thead>
        <tbody>${trs}</tbody>
      </table>
    </div>
  `;
}

// ==================== SIDEBAR SCORES ====================
function renderSidebar() {
  const list = document.getElementById("score-list");
  list.innerHTML = "";
  let totalBest = 0;

  currentCase.questions.forEach((q) => {
    const rec = scores[q.num] || { current: null, best: 0 };
    totalBest += rec.best;

    const curDisplay = rec.current === null ? "0/100" : `${rec.current}/100`;
    let curClass = "";
    if (rec.current === 100) curClass = "perfect";
    else if (rec.current !== null && rec.current > 0) curClass = "partial";
    else if (rec.current === 0) curClass = "zero";

    let bestClass = "";
    if (rec.best === 100) bestClass = "perfect";
    else if (rec.best > 0) bestClass = "partial";

    const li = document.createElement("li");
    li.className = "score-item";
    li.innerHTML = `
      <span class="score-num">${q.num}.</span>
      <span class="score-val ${curClass}">${curDisplay}</span>
      <span class="score-best ${bestClass}">(${rec.best})</span>
    `;
    li.addEventListener("click", () => {
      const card = document.getElementById(`question-card-${q.num}`);
      if (card) card.scrollIntoView({ behavior: "smooth", block: "start" });
    });
    list.appendChild(li);
  });

  const avg = Math.round(totalBest / currentCase.questions.length);
  document.getElementById("total-result").textContent = String(avg);
}

// ==================== RENDER QUESTIONS ====================
function renderQuestions() {
  const container = document.getElementById("questions-container");
  container.innerHTML = "";

  currentCase.questions.forEach((q) => {
    const card = document.createElement("article");
    card.className = "question-card";
    card.id = `question-card-${q.num}`;

    const expectedHtml = q.expected ? buildQuizTableHTML(q.expected) : "";

    card.innerHTML = `
      <div class="question-prompt">
        <span class="question-prompt-num">${q.num}.</span>
        <span>${escapeHtml(q.prompt)}</span>
      </div>

      <div class="question-meta-row">
        <div class="question-hints">${escapeHtml(q.hints)}</div>
        <div class="text-size-control">
          <label for="text-size-${q.num}">Text Size</label>
          <input id="text-size-${q.num}" class="text-size-input" type="number" min="10" max="28" placeholder="" />
        </div>
      </div>

      ${expectedHtml}

      <div class="editor-shell" id="editor-shell-${q.num}">
        <div class="editor-gutter" id="gutter-${q.num}">1</div>
        <div class="editor-stack">
          <pre class="editor-highlight" id="highlight-${q.num}" aria-hidden="true"></pre>
          <textarea
            id="textarea-${q.num}"
            class="editor-textarea"
            spellcheck="false"
            autocomplete="off"
            autocapitalize="off"
            maxlength="${MAX_QUERY_LEN}"
            placeholder=""
          ></textarea>
        </div>
      </div>

      <div class="editor-footer">
        <div class="query-length">
          Query Length: <strong id="qlen-${q.num}">0</strong> / ${MAX_QUERY_LEN}
        </div>
        <div class="editor-actions">
          <button type="button" class="btn-soft" id="btn-hint-${q.num}">Hint</button>
          <button type="button" class="btn-soft" id="btn-sol-${q.num}">Line-by-Line Solution</button>
          <button type="button" class="btn-cyan" id="btn-run-${q.num}">Run Query</button>
        </div>
      </div>

      <div class="result-section hidden" id="result-section-${q.num}">
        <div class="result-row">
          <div class="result-label">Result</div>
          <div class="result-table-holder" id="result-holder-${q.num}"></div>
        </div>
      </div>

      <div class="feedback-box hidden" id="feedback-${q.num}"></div>

      <div class="helper-box hidden" id="hint-box-${q.num}">
        <strong>Hint:</strong> ${formatInlineCode(q.nudge)}
      </div>

      <div class="helper-box hidden" id="sol-box-${q.num}">
        <strong>Reference SQL Solution:</strong>
        <pre>${escapeHtml(q.reference_sql)}</pre>
        <strong>Line-by-Line Explanation:</strong>
        <ul>
          ${q.explanation.map((line) => `<li>${formatInlineCode(line)}</li>`).join("")}
        </ul>
      </div>
    `;

    container.appendChild(card);

    // Wire up editor sync (line numbers + syntax highlighting + auto-grow + length)
    const ta = document.getElementById(`textarea-${q.num}`);
    const hl = document.getElementById(`highlight-${q.num}`);
    const gutter = document.getElementById(`gutter-${q.num}`);
    const qlen = document.getElementById(`qlen-${q.num}`);
    const textSizeInput = document.getElementById(`text-size-${q.num}`);

    const syncEditor = () => {
      const val = ta.value;
      drafts[q.num] = val;
      saveCaseState();
      hl.innerHTML = highlightSQL(val);
      qlen.textContent = String(val.length);

      const lines = val.split("\n").length;
      let nums = "";
      for (let i = 1; i <= Math.max(lines, 3); i++) {
        nums += i + (i < Math.max(lines, 3) ? "\n" : "");
      }
      gutter.textContent = nums;

      // Sync textarea height to highlighted content height
      ta.style.height = "auto";
      const h = Math.max(82, hl.scrollHeight);
      ta.style.height = `${h}px`;
    };

    ta.value = drafts[q.num] || "";
    syncEditor();

    ta.addEventListener("input", syncEditor);
    ta.addEventListener("keydown", (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
        e.preventDefault();
        runQuestion(q.num);
      } else if (e.key === "Tab") {
        e.preventDefault();
        const start = ta.selectionStart;
        const end = ta.selectionEnd;
        ta.value = ta.value.slice(0, start) + "    " + ta.value.slice(end);
        ta.selectionStart = ta.selectionEnd = start + 4;
        syncEditor();
      }
    });

    textSizeInput.addEventListener("input", () => {
      const n = parseInt(textSizeInput.value, 10);
      if (!isNaN(n) && n >= 10 && n <= 28) {
        const px = `${n}px`;
        ta.style.fontSize = px;
        hl.style.fontSize = px;
        gutter.style.fontSize = px;
        syncEditor();
      } else if (textSizeInput.value === "") {
        ta.style.fontSize = "14px";
        hl.style.fontSize = "14px";
        gutter.style.fontSize = "14px";
        syncEditor();
      }
    });

    document.getElementById(`btn-run-${q.num}`).addEventListener("click", () => runQuestion(q.num));
    document.getElementById(`btn-hint-${q.num}`).addEventListener("click", () => {
      document.getElementById(`hint-box-${q.num}`).classList.toggle("hidden");
    });
    document.getElementById(`btn-sol-${q.num}`).addEventListener("click", () => {
      document.getElementById(`sol-box-${q.num}`).classList.toggle("hidden");
    });
  });
}

// ==================== RUN QUERY & SHOW FEEDBACK ====================
async function runQuestion(qNum) {
  const ta = document.getElementById(`textarea-${qNum}`);
  const btn = document.getElementById(`btn-run-${qNum}`);
  const resSection = document.getElementById(`result-section-${qNum}`);
  const resHolder = document.getElementById(`result-holder-${qNum}`);
  const fbBox = document.getElementById(`feedback-${qNum}`);

  btn.disabled = true;
  btn.textContent = "Running...";

  try {
    let data;
    if (useBrowserEngine) {
      data = window.SQLEngine.evaluateQuery(currentCase.id, qNum, ta.value);
    } else {
      const resp = await fetch("/api/run", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          case_id: currentCase.id,
          question_num: qNum,
          sql: ta.value,
        }),
      });
      data = await resp.json();
    }
    const score = typeof data.score === "number" ? data.score : 0;

    // Update score tracker
    const prev = scores[qNum] || { current: null, best: 0 };
    scores[qNum] = {
      current: score,
      best: Math.max(prev.best, score),
    };
    saveCaseState();
    renderSidebar();

    // Render Result Table if any
    if (data.result) {
      resHolder.innerHTML = buildQuizTableHTML(data.result);
      resSection.classList.remove("hidden");
    } else {
      resSection.classList.add("hidden");
    }

    // Render Mistake Explainer / Success Banner
    fbBox.classList.remove("hidden", "success", "mistake", "error");

    if (score === 100) {
      fbBox.classList.add("success");
      fbBox.innerHTML = `
        <div class="feedback-header">
          <span>Perfect! Your query matches the expected output 100%.</span>
          <span class="feedback-score-pill">100 / 100</span>
        </div>
      `;
    } else if (data.error) {
      fbBox.classList.add("error");
      const items = (data.mistakes || [data.error])
        .map((m) => `<li>${formatInlineCode(m)}</li>`)
        .join("");
      fbBox.innerHTML = `
        <div class="feedback-header">
          <span>Query Error — here's what went wrong:</span>
          <span class="feedback-score-pill">${score} / 100</span>
        </div>
        <ul class="feedback-list">${items}</ul>
      `;
    } else {
      fbBox.classList.add("mistake");
      const items = (data.mistakes || ["Output doesn't match the expected table yet. Compare column headers, row count, and values."])
        .map((m) => `<li>${formatInlineCode(m)}</li>`)
        .join("");
      fbBox.innerHTML = `
        <div class="feedback-header">
          <span>Almost there! Here's what to fix:</span>
          <span class="feedback-score-pill">${score} / 100</span>
        </div>
        <ul class="feedback-list">${items}</ul>
      `;
    }
  } catch (err) {
    fbBox.classList.remove("hidden", "success", "mistake");
    fbBox.classList.add("error");
    fbBox.innerHTML = `
      <div class="feedback-header">
        <span>Could not reach local SQL server</span>
        <span class="feedback-score-pill">Error</span>
      </div>
      <p style="margin:4px 0 0 0;">Make sure <code>server.py</code> is still running.</p>
    `;
  } finally {
    btn.disabled = false;
    btn.textContent = "Run Query";
  }
}

// ==================== TABLE INSPECTOR MODAL ====================
function openTablesModal() {
  if (!currentCase) return;
  const modal = document.getElementById("tables-modal");
  const tabs = document.getElementById("modal-tabs");
  const body = document.getElementById("modal-table-body");
  document.getElementById("modal-case-name").textContent = currentCase.title;

  const tableNames = Object.keys(currentCase.raw_tables);
  tabs.innerHTML = "";

  const showTable = (name) => {
    tabs.querySelectorAll(".modal-tab").forEach((b) => {
      b.classList.toggle("active", b.dataset.tbl === name);
    });
    body.innerHTML = buildQuizTableHTML(currentCase.raw_tables[name]);
  };

  tableNames.forEach((name) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "modal-tab";
    btn.dataset.tbl = name;
    btn.textContent = name;
    btn.addEventListener("click", () => showTable(name));
    tabs.appendChild(btn);
  });

  showTable(tableNames[0]);
  modal.classList.remove("hidden");
}

// ==================== CASE LOADER ====================
async function loadCase(caseId) {
  if (useBrowserEngine) {
    currentCase = window.SQLEngine.getCasePayload(caseId);
  } else {
    const resp = await fetch(`/api/case?id=${encodeURIComponent(caseId)}`);
    currentCase = await resp.json();
  }

  document.title = `${currentCase.title} — SQL Quiz Practice`;
  document.getElementById("case-title").textContent = currentCase.title;
  document.getElementById("case-badge").textContent = currentCase.difficulty;
  document.getElementById("case-subtitle").textContent = currentCase.subtitle;

  const sel = document.getElementById("case-select");
  if (sel.options.length === 0) {
    currentCase.all_cases.forEach((c) => {
      const opt = document.createElement("option");
      opt.value = c.id;
      opt.textContent = `${c.title} (${c.difficulty})`;
      sel.appendChild(opt);
    });
  }
  sel.value = currentCase.id;

  loadCaseState(currentCase.id);
  renderERD(currentCase.erd);
  renderSidebar();
  renderQuestions();
}

// ==================== INIT ====================
document.addEventListener("DOMContentLoaded", () => {
  document.getElementById("case-select").addEventListener("change", (e) => {
    loadCase(e.target.value);
  });

  document.getElementById("btn-inspect").addEventListener("click", openTablesModal);
  document.getElementById("btn-close-modal").addEventListener("click", () => {
    document.getElementById("tables-modal").classList.add("hidden");
  });
  document.getElementById("tables-modal").addEventListener("click", (e) => {
    if (e.target.id === "tables-modal") {
      e.target.classList.add("hidden");
    }
  });

  document.getElementById("btn-reset").addEventListener("click", () => {
    if (!currentCase) return;
    scores = {};
    drafts = {};
    saveCaseState();
    timerSeconds = timerCountdown ? 3600 : 0;
    timerRunning = true;
    document.getElementById("btn-timer-toggle").textContent = "Pause";
    renderTimer();
    renderSidebar();
    renderQuestions();
  });

  const toggleBtn = document.getElementById("btn-timer-toggle");
  const toggleTimer = () => {
    timerRunning = !timerRunning;
    toggleBtn.textContent = timerRunning ? "Pause" : "Resume";
  };
  toggleBtn.addEventListener("click", toggleTimer);
  document.getElementById("quiz-timer").addEventListener("click", toggleTimer);

  const modeBtn = document.getElementById("btn-timer-mode");
  modeBtn.addEventListener("click", () => {
    timerCountdown = !timerCountdown;
    timerSeconds = timerCountdown ? 3600 : 0;
    modeBtn.textContent = timerCountdown ? "Stopwatch" : "60m Exam";
    renderTimer();
  });

  renderTimer();
  startTimerLoop();

  (async () => {
    try {
      if (window.SQLEngine) {
        useBrowserEngine = await window.SQLEngine.init();
      }
    } catch (_) {
      useBrowserEngine = false;
    }
    loadCase("brewbucks");
  })();
});
