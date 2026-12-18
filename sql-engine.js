// =============================================================================
// Browser-Side MySQL-Compatible SQL Engine (sql.js / SQLite WASM)
// Works 100% client-side on GitHub Pages (phone & laptop), zero backend needed!
// =============================================================================

(function () {
  let SQL = null;

  const MONTH_NAMES = [
    "", "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December",
  ];
  const DAY_NAMES = [
    "Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday",
  ];

  async function init() {
    if (SQL) return true;
    if (typeof window.initSqlJs !== "function") return false;
    SQL = await window.initSqlJs({
      locateFile: (file) => `https://cdn.jsdelivr.net/npm/sql.js@1.12.0/dist/${file}`,
    });
    return true;
  }

  function parseDate(val) {
    if (val === null || val === undefined) return null;
    const m = String(val).trim().match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})/);
    if (!m) return null;
    const y = parseInt(m[1], 10);
    const mo = parseInt(m[2], 10);
    const d = parseInt(m[3], 10);
    return { y, mo, d, date: new Date(Date.UTC(y, mo - 1, d)) };
  }

  function createDb(caseObj) {
    const db = new SQL.Database();

    // Register MySQL-compatible functions with exact arity
    db.create_function("YEAR", (d) => {
      const p = parseDate(d);
      return p ? p.y : null;
    });
    db.create_function("MONTH", (d) => {
      const p = parseDate(d);
      return p ? p.mo : null;
    });
    db.create_function("DAY", (d) => {
      const p = parseDate(d);
      return p ? p.d : null;
    });
    db.create_function("QUARTER", (d) => {
      const p = parseDate(d);
      return p ? Math.floor((p.mo - 1) / 3) + 1 : null;
    });
    db.create_function("MONTHNAME", (d) => {
      const p = parseDate(d);
      return p ? MONTH_NAMES[p.mo] : null;
    });
    db.create_function("DAYNAME", (d) => {
      const p = parseDate(d);
      return p ? DAY_NAMES[p.date.getUTCDay()] : null;
    });
    db.create_function("DATEDIFF", (d1, d2) => {
      const p1 = parseDate(d1);
      const p2 = parseDate(d2);
      if (!p1 || !p2) return null;
      return Math.round((p1.date - p2.date) / 86400000);
    });
    db.create_function("LEFT", (s, n) => {
      if (s === null || s === undefined || n === null || n === undefined) return null;
      return String(s).slice(0, parseInt(n, 10));
    });
    db.create_function("RIGHT", (s, n) => {
      if (s === null || s === undefined || n === null || n === undefined) return null;
      const k = parseInt(n, 10);
      return k <= 0 ? "" : String(s).slice(-k);
    });
    db.create_function("REVERSE", (s) => {
      if (s === null || s === undefined) return null;
      return String(s).split("").reverse().join("");
    });
    db.create_function("LOCATE", (sub, s) => {
      if (sub === null || sub === undefined || s === null || s === undefined) return null;
      const idx = String(s).toLowerCase().indexOf(String(sub).toLowerCase());
      return idx >= 0 ? idx + 1 : 0;
    });
    db.create_function("CHAR_LENGTH", (s) => {
      return s === null || s === undefined ? null : String(s).length;
    });

    // Check if native CONCAT exists (SQLite 3.44+ has variadic CONCAT built in)
    try {
      db.exec("SELECT CONCAT('a', 'b')");
    } catch (_) {
      db.create_function("CONCAT", (a, b) => {
        if (a === null || b === null) return null;
        return String(a) + String(b);
      });
    }

    db.run(caseObj.schema_sql);
    db.run(caseObj.seed_sql);
    return db;
  }

  function stripSqlComments(sql) {
    return String(sql || "")
      .replace(/--[^\n]*/g, "")
      .replace(/\/\*[\s\S]*?\*\//g, "")
      .trim();
  }

  function splitStatements(sql) {
    const stmts = [];
    let cur = "";
    let inSingle = false;
    let inDouble = false;
    for (let i = 0; i < sql.length; i++) {
      const ch = sql[i];
      if (ch === "'" && !inDouble) {
        inSingle = !inSingle;
        cur += ch;
      } else if (ch === '"' && !inSingle) {
        inDouble = !inDouble;
        cur += ch;
      } else if (ch === ";" && !inSingle && !inDouble) {
        if (cur.trim()) stmts.push(cur.trim());
        cur = "";
      } else {
        cur += ch;
      }
    }
    if (cur.trim()) stmts.push(cur.trim());
    return stmts;
  }

  function extractTableAliases(fromJoinClause) {
    const re =
      /\b(?:FROM|JOIN)\s+([A-Za-z_][A-Za-z0-9_]*)(?:\s+(?:AS\s+)?(?!ON\b|JOIN\b|INNER\b|LEFT\b|RIGHT\b|SET\b|WHERE\b|ORDER\b|GROUP\b|UNION\b)([A-Za-z_][A-Za-z0-9_]*))?/gi;
    const found = [];
    let m;
    while ((m = re.exec(fromJoinClause)) !== null) {
      found.push({ tbl: m[1], alias: m[2] || m[1] });
    }
    return found;
  }

  function rewriteMysqlDml(stmt) {
    const s = stmt.trim();

    // Common mistake: DELETE FROM table alias JOIN ... (missing alias right after DELETE)
    if (/^DELETE\s+FROM\s+/i.test(s) && /\bJOIN\b/i.test(s)) {
      const beforeWhere = s.split(/\bWHERE\b/i)[0];
      if (/\bJOIN\b/i.test(beforeWhere)) {
        return {
          rewritten: null,
          targetedTable: null,
          error:
            "When using DELETE with JOIN, you must put the table nickname right after DELETE! Example: DELETE th FROM TransactionHeader th JOIN ...",
        };
      }
    }

    // MySQL multi-table DELETE: DELETE <alias> FROM <from_join> [WHERE <cond>]
    const mDel = s.match(/^DELETE\s+([A-Za-z_][A-Za-z0-9_]*)\s+FROM\s+([\s\S]+)$/i);
    if (mDel) {
      const targetRef = mDel[1];
      const rest = mDel[2].trim();
      const whereIdx = rest.search(/\bWHERE\b/i);
      const fromJoin = (whereIdx >= 0 ? rest.slice(0, whereIdx) : rest).trim();
      const wherePart = whereIdx >= 0 ? rest.slice(whereIdx).replace(/^WHERE\b/i, "").trim() : "";
      const tables = extractTableAliases("FROM " + fromJoin);
      const match = tables.find(
        (t) =>
          t.alias.toLowerCase() === targetRef.toLowerCase() ||
          t.tbl.toLowerCase() === targetRef.toLowerCase()
      );
      if (!match) {
        return {
          rewritten: null,
          targetedTable: null,
          error: `In 'DELETE ${targetRef} FROM ...', '${targetRef}' doesn't match any table or nickname in your FROM / JOIN clause.`,
        };
      }
      const subWhere = wherePart ? ` WHERE ${wherePart}` : "";
      return {
        rewritten: `DELETE FROM ${match.tbl} WHERE rowid IN (SELECT ${match.alias}.rowid FROM ${fromJoin}${subWhere})`,
        targetedTable: match.tbl,
        error: null,
      };
    }

    // MySQL multi-table UPDATE: UPDATE <tables_with_join> SET <set_clause> [WHERE <cond>]
    const mUpd = s.match(/^UPDATE\s+([\s\S]+?)\s+SET\s+([\s\S]+)$/i);
    if (mUpd) {
      const tablesPart = mUpd[1].trim();
      const setAndWhere = mUpd[2].trim();
      if (/\bJOIN\b/i.test(tablesPart)) {
        const whereIdx = setAndWhere.search(/\bWHERE\b/i);
        const setPart = (whereIdx >= 0 ? setAndWhere.slice(0, whereIdx) : setAndWhere).trim();
        const wherePart =
          whereIdx >= 0 ? setAndWhere.slice(whereIdx).replace(/^WHERE\b/i, "").trim() : "";
        const tables = extractTableAliases("FROM " + tablesPart);
        if (!tables.length) {
          return { rewritten: null, targetedTable: null, error: "Could not identify the table to update." };
        }
        const { tbl, alias } = tables[0];
        const esc = (x) => x.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        const cleanSet = setPart.replace(
          new RegExp(`\\b(?:${esc(alias)}|${esc(tbl)})\\.`, "gi"),
          ""
        );
        const subWhere = wherePart ? ` WHERE ${wherePart}` : "";
        return {
          rewritten: `UPDATE ${tbl} SET ${cleanSet} WHERE rowid IN (SELECT ${alias}.rowid FROM ${tablesPart}${subWhere})`,
          targetedTable: tbl,
          error: null,
        };
      }
    }

    return { rewritten: s, targetedTable: null, error: null };
  }

  function translateSqliteError(errMsg, userSql) {
    const low = errMsg.toLowerCase();

    let m = errMsg.match(/no such column:\s*(.+)/i);
    if (m) {
      const col = m[1].trim();
      return `Column \`${col}\` was not found. Double-check the exact spelling in the ERD diagram, or make sure you \`JOIN\`ed the table that owns \`${col}\`!`;
    }
    m = errMsg.match(/ambiguous column name:\s*(.+)/i);
    if (m) {
      const col = m[1].trim();
      return `Ambiguous column \`${col}\`! More than one joined table has a column named \`${col}\`. Put the table nickname in front of it (for example \`td.${col}\` or \`th.${col}\`).`;
    }
    m = errMsg.match(/no such table:\s*(.+)/i);
    if (m) {
      const tbl = m[1].trim();
      return `Table \`${tbl}\` does not exist. Check the orange table headers in the ERD diagram for exact spelling (for example \`MsCustomer\`, \`TransactionHeader\`, \`TransactionDetail\`).`;
    }
    m = errMsg.match(/no such function:\s*(.+)/i);
    if (m) {
      const fn = m[1].trim();
      return `Function \`${fn}\` is not recognized. Check the hint keywords in parentheses for the exact function name!`;
    }
    if (low.includes("do not have the same number of result columns")) {
      return "Your `UNION` queries have a different number of columns! Golden rule of `UNION`: both `SELECT` queries MUST select the exact same number of columns.";
    }
    if (/,\s*FROM\b/i.test(userSql)) {
      return "Extra comma right before `FROM`! Remove the comma after the last column in your `SELECT` list.";
    }
    if (/;\s*UNION\b/i.test(userSql)) {
      return "Don't put a semicolon `;` before `UNION`! A semicolon ends the first query instead of combining them.";
    }
    if (low.includes('near "set"') && /\bUPDATE\b/i.test(userSql)) {
      return "Syntax error near `SET`. Remember in MySQL: `JOIN` goes BEFORE `SET` — `UPDATE Table1 a JOIN Table2 b ON ... SET ... WHERE ...`.";
    }
    if (low.includes("syntax error")) {
      return `SQL syntax error (${errMsg}). Check for missing commas between columns, unclosed quotes \`'...'\`, missing \`ON\` after \`JOIN\`, or clauses out of order (\`SELECT\` -> \`FROM\` -> \`JOIN\` -> \`WHERE\` -> \`ORDER BY\`).`;
    }
    return `SQL Error: ${errMsg}`;
  }

  function execToTable(db, sql) {
    const res = db.exec(sql);
    if (!res || res.length === 0) {
      // Query returned 0 rows — inspect column names using prepare()
      const stmt = db.prepare(sql);
      const cols = stmt.getColumnNames();
      stmt.free();
      return { columns: cols, rows: [] };
    }
    const first = res[0];
    return {
      columns: first.columns,
      rows: first.values.map((r) => r.map((v) => (v === null || v === undefined ? "" : v))),
    };
  }

  function getExpectedTable(caseObj, q) {
    if (q.type === "alter") return null;
    const db = createDb(caseObj);
    try {
      if (q.type === "select") {
        return execToTable(db, q.reference_sql);
      } else if (q.type === "view") {
        db.run(q.reference_sql);
        return execToTable(db, `SELECT * FROM ${q.view_name}`);
      } else if (q.type === "update" || q.type === "delete") {
        const { rewritten, error } = rewriteMysqlDml(q.reference_sql);
        if (error) throw new Error(error);
        db.run(rewritten);
        return execToTable(db, `SELECT * FROM ${q.target_table}`);
      }
      return null;
    } finally {
      db.close();
    }
  }

  function rowKey(r) {
    return JSON.stringify(r);
  }

  function compareTables(expected, actual, orderSensitive, q) {
    const mistakes = [];
    const expCols = expected.columns;
    const actCols = actual.columns;
    const expRows = expected.rows.map((r) => r.map((c) => String(c)));
    const actRows = actual.rows.map((r) => r.map((c) => String(c)));

    let colScore = 0;
    if (actCols.length !== expCols.length) {
      mistakes.push(
        `Wrong number of columns: expected ${expCols.length} (${expCols.join(", ")}), but your query returned ${actCols.length} (${actCols.join(", ")}).`
      );
      if (q && q.num === 4 && actCols.length > expCols.length) {
        mistakes.push("Tip: You can sort by a column in `ORDER BY` WITHOUT listing it in `SELECT`!");
      }
      return { score: 0, mistakes };
    }

    let exactColMatches = 0;
    let ciColMatches = 0;
    for (let i = 0; i < expCols.length; i++) {
      const e = expCols[i];
      const a = actCols[i];
      if (e === a) {
        exactColMatches++;
        ciColMatches++;
      } else {
        if (e.toLowerCase() === a.toLowerCase()) {
          ciColMatches++;
          mistakes.push(
            `Column #${i + 1} header capitalization mismatch: expected \`${e}\`, got \`${a}\`. Use \`AS ${e}\`.`
          );
        } else if (a.includes("(") || a.includes(")")) {
          mistakes.push(
            `Column #${i + 1} is missing an alias! Your header came out as \`${a}\` instead of \`${e}\`. Add \`AS ${e}\` right after the function.`
          );
        } else {
          mistakes.push(`Column #${i + 1} header should be \`${e}\`, but got \`${a}\`. Add or fix \`AS ${e}\`.`);
        }
      }
    }
    colScore = Math.round((20 * exactColMatches) / expCols.length);
    if (exactColMatches < expCols.length && ciColMatches === expCols.length) {
      colScore = Math.max(colScore, 12);
    }

    const expKeys = expRows.map(rowKey);
    const actKeys = actRows.map(rowKey);
    const expKeysSorted = [...expKeys].sort();
    const actKeysSorted = [...actKeys].sort();

    // Exact match
    if (orderSensitive) {
      if (JSON.stringify(expKeys) === JSON.stringify(actKeys) && colScore === 20) {
        return { score: 100, mistakes: [] };
      }
    } else {
      if (JSON.stringify(expKeysSorted) === JSON.stringify(actKeysSorted) && colScore === 20) {
        return { score: 100, mistakes: [] };
      }
    }

    // Wrong sort order only
    if (orderSensitive && JSON.stringify(expKeysSorted) === JSON.stringify(actKeysSorted)) {
      mistakes.push(
        "You got the exact right rows, just in the wrong order! Check your `ORDER BY` column and direction (`ASC` = ascending / smallest first, `DESC` = descending / largest first)."
      );
      return { score: Math.min(99, colScore + 68), mistakes };
    }

    // Duplicate rows (missing DISTINCT)
    if (actKeys.length > expKeys.length) {
      const dedupSorted = Array.from(new Set(actKeys)).sort();
      if (JSON.stringify(dedupSorted) === JSON.stringify(expKeysSorted)) {
        mistakes.push(
          `Duplicate rows found! Expected ${expKeys.length} unique rows, got ${actKeys.length}. Add \`DISTINCT\` right after \`SELECT\` (\`SELECT DISTINCT ...\`).`
        );
        return { score: Math.min(99, colScore + 55), mistakes };
      }
    }

    // Same row count -> check capitalization or spacing mismatch
    if (actRows.length === expRows.length && expRows.length > 0) {
      const sortCi = (rows) =>
        [...rows].sort((a, b) =>
          JSON.stringify(a.map((x) => x.toLowerCase())).localeCompare(
            JSON.stringify(b.map((x) => x.toLowerCase()))
          )
        );
      const expCmp = orderSensitive ? expRows : sortCi(expRows);
      const actCmp = orderSensitive ? actRows : sortCi(actRows);

      const expCi = JSON.stringify(expCmp.map((r) => r.map((c) => c.toLowerCase())));
      const actCi = JSON.stringify(actCmp.map((r) => r.map((c) => c.toLowerCase())));
      if (expCi === actCi) {
        outer: for (let i = 0; i < expCmp.length; i++) {
          for (let j = 0; j < expCols.length; j++) {
            if (expCmp[i][j] !== actCmp[i][j]) {
              mistakes.push(
                `Capitalization mismatch in \`${expCols[j]}\`! Your query produced \`'${actCmp[i][j]}'\` instead of \`'${expCmp[i][j]}'\`. Remember: text inside single quotes \`'...'\` is output literally (or check \`LOWER()\` / \`UPPER()\`).`
              );
              break outer;
            }
          }
        }
        const totalCells = expCmp.length * expCols.length;
        let exactCells = 0;
        for (let i = 0; i < expCmp.length; i++) {
          for (let j = 0; j < expCols.length; j++) {
            if (expCmp[i][j] === actCmp[i][j]) exactCells++;
          }
        }
        const rowScore = Math.round(50 + 30 * (exactCells / totalCells));
        return { score: Math.min(95, colScore + rowScore), mistakes };
      }

      const expNs = JSON.stringify(expCmp.map((r) => r.map((c) => c.replace(/\s+/g, "").toLowerCase())));
      const actNs = JSON.stringify(actCmp.map((r) => r.map((c) => c.replace(/\s+/g, "").toLowerCase())));
      if (expNs === actNs) {
        outer2: for (let i = 0; i < expCmp.length; i++) {
          for (let j = 0; j < expCols.length; j++) {
            if (expCmp[i][j] !== actCmp[i][j]) {
              mistakes.push(
                `Spacing mismatch in \`${expCols[j]}\`! Your query produced \`'${actCmp[i][j]}'\` instead of \`'${expCmp[i][j]}'\`. Check for a missing or extra space inside your quotes (e.g. \`'Mr. '\` needs a trailing space!).`
              );
              break outer2;
            }
          }
        }
        return { score: Math.min(90, colScore + 56), mistakes };
      }
    }

    // General row overlap
    const remaining = [...expKeys];
    let matched = 0;
    for (const k of actKeys) {
      const idx = remaining.indexOf(k);
      if (idx >= 0) {
        matched++;
        remaining.splice(idx, 1);
      }
    }

    if (actRows.length === 0 && expRows.length > 0) {
      mistakes.push(
        `Your query returned 0 rows, but expected ${expRows.length} rows. Check your \`WHERE\` condition (for example: wrong column value, \`LIKE\` missing \`%\`, or wrong comparison sign).`
      );
      return { score: colScore, mistakes };
    }

    if (actRows.length !== expRows.length) {
      mistakes.push(`Row count mismatch: expected ${expRows.length} rows, but got ${actRows.length} rows.`);
      if (q && q.type === "delete" && actRows.length === 0) {
        mistakes.push("Careful! It looks like ALL rows were deleted—did you forget your `WHERE` clause?");
      } else if (q && q.type === "select" && (q.hints || "").includes("LIKE")) {
        mistakes.push("Double-check your `LIKE` wildcards: `'abc%'` = starts with, `'%abc'` = ends with, `'%abc%'` = contains.");
      } else if (q && q.num === 1) {
        mistakes.push("Double-check your date/gender filter: watch `<` vs `<=` and `>` vs `>=`, and check `CustomerGender` / `StaffGender`.");
      }
    } else {
      for (let i = 0; i < expRows.length; i++) {
        if (expKeys[i] !== actKeys[i]) {
          const diffs = [];
          for (let j = 0; j < expCols.length; j++) {
            if (expRows[i][j] !== actRows[i][j]) {
              diffs.push(`\`${expCols[j]}\`: got \`${actRows[i][j]}\`, expected \`${expRows[i][j]}\``);
            }
          }
          if (diffs.length) {
            mistakes.push("Value mismatch — e.g. " + diffs.slice(0, 2).join("; ") + ".");
            break;
          }
        }
      }
      if (q && q.type === "update") {
        mistakes.push("Check your `SET` formula (e.g. `Price = Price + 500`, NOT `Price = 500`) and make sure your `WHERE` condition targets the exact right `Quantity`!");
      }
    }

    const denom = Math.max(expRows.length, actRows.length, 1);
    let rowScore = Math.round(80 * (matched / denom));
    if (orderSensitive && matched === expRows.length && actRows.length === expRows.length) {
      rowScore = Math.min(rowScore, 70);
    }
    return { score: Math.max(0, Math.min(99, colScore + rowScore)), mistakes };
  }

  function gradeAlterQuestion(caseObj, q, userSql) {
    const spec = q.alter_spec;
    const cleaned = stripSqlComments(userSql);
    let stmts = splitStatements(cleaned);
    const mistakes = [];

    if (!stmts.length) {
      return { score: 0, mistakes: ["Please write an `ALTER TABLE` statement first!"] };
    }

    const expanded = [];
    for (const st of stmts) {
      const parts = st.split(/(?=\bALTER\s+TABLE\b)/i);
      for (const p of parts) {
        if (p.trim()) expanded.push(p.trim());
      }
    }
    stmts = expanded;

    const foundTables = [];
    let addedCol = null;
    let addedType = null;
    let constraintName = null;
    let checkExpr = null;

    for (const st of stmts) {
      const mTbl = st.match(/^ALTER\s+TABLE\s+([A-Za-z_][A-Za-z0-9_]*)\s+([\s\S]+)$/i);
      if (!mTbl) {
        mistakes.push(`Expected \`ALTER TABLE ${spec.table} ...\`, but got: \`${st.slice(0, 60)}\`.`);
        continue;
      }
      foundTables.push(mTbl[1]);
      const body = mTbl[2].trim();

      const mChk = body.match(/(?:ADD\s+)?CONSTRAINT\s+([A-Za-z_][A-Za-z0-9_]*)\s+CHECK\s*\(([\s\S]+)\)\s*$/i);
      if (mChk) {
        constraintName = mChk[1];
        checkExpr = mChk[2].trim();
        const beforeChk = body.slice(0, mChk.index).trim().replace(/,$/, "").trim();
        if (beforeChk) {
          const mCol = beforeChk.match(
            /^ADD\s+(?:COLUMN\s+)?([A-Za-z_][A-Za-z0-9_]*)\s+([A-Za-z0-9_]+\s*(?:\(\s*\d+\s*\))?)$/i
          );
          if (mCol) {
            addedCol = mCol[1];
            addedType = mCol[2].trim();
          }
        }
        continue;
      }

      const mUnchk = body.match(/CHECK\s*\(([\s\S]+)\)\s*$/i);
      if (mUnchk) {
        checkExpr = mUnchk[1].trim();
        mistakes.push(
          `You wrote \`CHECK (...)\` without naming the constraint! Add \`CONSTRAINT ${spec.constraint_name}\` before \`CHECK\`.`
        );
        continue;
      }

      const mCol = body.match(
        /^ADD\s+(?:COLUMN\s+)?([A-Za-z_][A-Za-z0-9_]*)\s+([A-Za-z0-9_]+\s*(?:\(\s*\d+\s*\))?)$/i
      );
      if (mCol) {
        addedCol = mCol[1];
        addedType = mCol[2].trim();
      } else {
        mistakes.push(
          `Could not understand \`ALTER TABLE\` clause: \`${body.slice(0, 80)}\`. Use \`ADD ${spec.column} ${spec.expected_type}\` and \`ADD CONSTRAINT ${spec.constraint_name} CHECK (...)\`.`
        );
      }
    }

    let score = 0;

    if (foundTables.length && foundTables.every((t) => t.toLowerCase() === spec.table.toLowerCase())) {
      score += 20;
    } else if (foundTables.length) {
      const wrong = foundTables.find((t) => t.toLowerCase() !== spec.table.toLowerCase());
      mistakes.push(`Wrong table name \`${wrong}\` — this question asks to alter **\`${spec.table}\`**.`);
    }

    if (addedCol) {
      if (addedCol === spec.column) {
        score += 15;
      } else if (addedCol.toLowerCase() === spec.column.toLowerCase()) {
        score += 10;
        mistakes.push(
          `Column name capitalization mismatch: got \`${addedCol}\`, expected exact casing \`${spec.column}\`.`
        );
      } else {
        mistakes.push(`Wrong column name \`${addedCol}\` — expected \`${spec.column}\`.`);
      }

      const typeRe = new RegExp(spec.type_pattern, "i");
      if (addedType && typeRe.test(addedType)) {
        score += 15;
      } else {
        mistakes.push(`Wrong data type \`${addedType}\` — the question specifies **\`${spec.expected_type}\`**.`);
      }
    } else {
      mistakes.push(`Missing the new column! Add \`ALTER TABLE ${spec.table} ADD ${spec.column} ${spec.expected_type};\`.`);
    }

    if (constraintName) {
      if (constraintName === spec.constraint_name) {
        score += 20;
      } else if (constraintName.toLowerCase() === spec.constraint_name.toLowerCase()) {
        score += 12;
        mistakes.push(
          `Constraint name capitalization mismatch: got \`${constraintName}\`, expected exact casing \`${spec.constraint_name}\`.`
        );
      } else {
        mistakes.push(`Wrong constraint name \`${constraintName}\` — expected **\`${spec.constraint_name}\`**.`);
      }
    } else {
      mistakes.push(
        `Missing the constraint \`${spec.constraint_name}\`! Add \`ALTER TABLE ${spec.table} ADD CONSTRAINT ${spec.constraint_name} CHECK (...)\`.`
      );
    }

    if (checkExpr) {
      const db = createDb(caseObj);
      try {
        const colIdent = addedCol || spec.column;
        let validOk = true;
        let invalidOk = true;
        for (const val of spec.valid_tests) {
          const stmt = db.prepare(
            `SELECT CASE WHEN (${checkExpr}) THEN 1 ELSE 0 END FROM (SELECT ? AS ${colIdent})`
          );
          stmt.bind([val]);
          stmt.step();
          const resVal = stmt.get()[0];
          stmt.free();
          if (resVal !== 1) {
            validOk = false;
            mistakes.push(`Your CHECK rule rejected a VALID value \`'${val}'\`! ${spec.like_tip}`);
            break;
          }
        }
        for (const val of spec.invalid_tests) {
          const stmt = db.prepare(
            `SELECT CASE WHEN (${checkExpr}) THEN 1 ELSE 0 END FROM (SELECT ? AS ${colIdent})`
          );
          stmt.bind([val]);
          stmt.step();
          const resVal = stmt.get()[0];
          stmt.free();
          if (resVal === 1) {
            invalidOk = false;
            mistakes.push(`Your CHECK rule wrongly ALLOWED an INVALID value \`'${val}'\`! ${spec.like_tip}`);
            break;
          }
        }
        if (validOk && invalidOk) score += 30;
        else if (validOk || invalidOk) score += 12;
      } catch (e) {
        mistakes.push(`Error inside your CHECK expression: ${translateSqliteError(e.message, userSql)}`);
      } finally {
        db.close();
      }
    } else {
      mistakes.push(`Missing \`CHECK (...)\` rule. ${spec.like_tip}`);
    }

    return { score, mistakes: score === 100 ? [] : mistakes };
  }

  function getCasePayload(caseId) {
    const cases = window.QUIZ_CASES || [];
    const caseObj = cases.find((c) => c.id === caseId) || cases[0];
    const db = createDb(caseObj);
    const rawTables = {};
    try {
      for (const t of caseObj.erd.tables) {
        rawTables[t.name] = execToTable(db, `SELECT * FROM ${t.name}`);
      }
    } finally {
      db.close();
    }

    return {
      id: caseObj.id,
      title: caseObj.title,
      subtitle: caseObj.subtitle,
      difficulty: caseObj.difficulty,
      erd: caseObj.erd,
      questions: caseObj.questions.map((q) => ({
        num: q.num,
        type: q.type,
        prompt: q.prompt,
        hints: q.hints,
        expected: getExpectedTable(caseObj, q),
        nudge: q.nudge,
        reference_sql: q.reference_sql,
        explanation: q.explanation,
      })),
      raw_tables: rawTables,
      all_cases: cases.map((c) => ({
        id: c.id,
        title: c.title,
        subtitle: c.subtitle,
        difficulty: c.difficulty,
      })),
    };
  }

  function evaluateQuery(caseId, qNum, userSql) {
    const cases = window.QUIZ_CASES || [];
    const caseObj = cases.find((c) => c.id === caseId);
    if (!caseObj) return { score: 0, error: "Unknown case ID.", mistakes: ["Unknown case ID."] };
    const q = caseObj.questions.find((x) => x.num === qNum);
    if (!q) return { score: 0, error: "Unknown question.", mistakes: ["Unknown question."] };

    const cleaned = stripSqlComments(userSql);
    if (!cleaned) {
      return {
        score: 0,
        result: null,
        error: null,
        mistakes: ["Your query box is empty! Type your SQL query and click Run Query."],
      };
    }

    if (q.type === "alter") {
      const { score, mistakes } = gradeAlterQuestion(caseObj, q, userSql);
      return {
        score,
        result: {
          columns: ["Check", "Status"],
          rows: [["ALTER TABLE & Constraint", score === 100 ? "Passed (100/100)" : `Needs Fix (${score}/100)`]],
        },
        error: null,
        mistakes,
      };
    }

    const expected = getExpectedTable(caseObj, q);
    const db = createDb(caseObj);
    try {
      const stmts = splitStatements(cleaned);
      if (!stmts.length) {
        return { score: 0, result: null, error: null, mistakes: ["Please enter a valid SQL statement."] };
      }

      if (q.type === "select") {
        if (stmts.length > 1 && /\bUNION\b/i.test(cleaned)) {
          return {
            score: 0,
            result: null,
            error: "Semicolon before UNION",
            mistakes: [
              "Don't put a semicolon `;` between the two `SELECT` statements in a `UNION`! Remove the middle `;`.",
            ],
          };
        }
        const actual = execToTable(db, stmts[0]);
        const { score, mistakes } = compareTables(expected, actual, !!q.order_sensitive, q);
        return { score, result: actual, error: null, mistakes };
      }

      if (q.type === "view") {
        const mView = stmts[0].match(/^CREATE\s+(?:OR\s+REPLACE\s+)?VIEW\s+([A-Za-z_][A-Za-z0-9_]*)\s+AS\s+/i);
        if (!mView) {
          return {
            score: 0,
            result: null,
            error: "Missing CREATE VIEW",
            mistakes: [
              `This question asks you to create a view! Start your query with \`CREATE VIEW ${q.view_name} AS SELECT ...\``,
            ],
          };
        }
        const actualViewName = mView[1];
        const sqlToRun = stmts[0].replace(/^CREATE\s+OR\s+REPLACE\s+VIEW\b/i, "CREATE VIEW");
        db.run(sqlToRun);
        const actual = execToTable(db, `SELECT * FROM ${actualViewName}`);
        let { score, mistakes } = compareTables(expected, actual, !!q.order_sensitive, q);
        if (actualViewName !== q.view_name) {
          mistakes.unshift(
            `View name mismatch: you named it \`${actualViewName}\`, but the question asks for **\`${q.view_name}\`** (exact capitalization!).`
          );
          score = Math.min(score, 75);
        }
        return { score, result: actual, error: null, mistakes };
      }

      if (q.type === "update" || q.type === "delete") {
        if (q.type === "update" && !/^UPDATE\b/i.test(stmts[0])) {
          return {
            score: 0,
            result: null,
            error: "Expected UPDATE statement",
            mistakes: [`This question asks you to update data. Start with \`UPDATE ${q.target_table} ...\`.`],
          };
        }
        if (q.type === "delete" && !/^DELETE\b/i.test(stmts[0])) {
          return {
            score: 0,
            result: null,
            error: "Expected DELETE statement",
            mistakes: [`This question asks you to delete data. Start with \`DELETE th FROM ${q.target_table} th ...\`.`],
          };
        }
        const { rewritten, targetedTable, error } = rewriteMysqlDml(stmts[0]);
        if (error) {
          return { score: 0, result: null, error: "Syntax Error", mistakes: [error] };
        }
        db.run(rewritten);
        const actual = execToTable(db, `SELECT * FROM ${q.target_table}`);
        let { score, mistakes } = compareTables(expected, actual, false, q);
        if (targetedTable && targetedTable.toLowerCase() !== q.target_table.toLowerCase()) {
          mistakes.unshift(
            `You targeted \`${targetedTable}\` instead of **\`${q.target_table}\`**! Make sure your \`DELETE\` / \`UPDATE\` modifies \`${q.target_table}\`.`
          );
          score = Math.min(score, 20);
        }
        return { score, result: actual, error: null, mistakes };
      }
    } catch (e) {
      return {
        score: 0,
        result: null,
        error: e.message,
        mistakes: [translateSqliteError(e.message, userSql)],
      };
    } finally {
      db.close();
    }
  }

  window.SQLEngine = {
    init,
    getCasePayload,
    evaluateQuery,
  };
})();
