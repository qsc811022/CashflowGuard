(() => {
  "use strict";

  const STORAGE_KEY = "cashflowguard.v1";
  const COLORS = ["#2563eb", "#f59e0b", "#10b981", "#ef4444", "#8b5cf6", "#06b6d4", "#ec4899", "#84cc16", "#64748b"];
  const FREQS = [
    { value: 1, label: "每月" },
    { value: 2, label: "每兩個月" },
    { value: 3, label: "每季" },
    { value: 6, label: "每半年" },
    { value: 12, label: "每年" },
  ];

  const uid = () => Math.random().toString(36).slice(2, 10);
  const item = (name, amount, freq = 1) => ({ id: uid(), name, amount, freq });

  const defaultData = () => ({
    income: [item("薪資", 50000), item("其他收入", 0)],
    groups: [
      { id: uid(), icon: "👪", name: "孝親費", items: [item("給爸媽", 10000)] },
      { id: uid(), icon: "🏠", name: "房貸", loan: true, items: [item("房貸月付", 25000)] },
      { id: uid(), icon: "🚗", name: "車貸", loan: true, items: [item("車貸月付", 12000)] },
      {
        id: uid(), icon: "💡", name: "水電瓦斯", items: [
          item("電費", 1800, 2),
          item("水費", 500, 2),
          item("瓦斯費", 600),
          item("管理費", 2000),
        ],
      },
      {
        id: uid(), icon: "🛒", name: "基本開銷", items: [
          item("伙食費", 12000),
          item("交通／油錢", 3000),
          item("手機＋網路", 1200),
          item("日用品", 2000),
        ],
      },
      insuranceGroup(),
    ],
    version: 2,
  });

  function insuranceGroup(items) {
    return {
      id: uid(), icon: "🛡️", name: "保險", insurance: true, items: items || [
        item("壽險", 24000, 12),
        item("醫療／實支實付險", 12000, 12),
        item("意外險", 3000, 12),
        item("車險", 15000, 12),
      ],
    };
  }

  // 舊版資料升級：新增「保險」類別，並把基本開銷裡的「保險」項目移過去
  function migrate(data) {
    if ((data.version || 1) < 2) {
      const hasGroup = data.groups.some((g) => g.name === "保險");
      if (!hasGroup) {
        const moved = [];
        data.groups.forEach((g) => {
          g.items = g.items.filter((it) => {
            if (it.name === "保險") { moved.push(it); return false; }
            return true;
          });
        });
        data.groups.push(insuranceGroup(moved.length ? moved : undefined));
      }
      data.version = 2;
    }
    return data;
  }

  // ---------- State ----------
  let state = load();

  function load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const data = JSON.parse(raw);
        if (validate(data)) return migrate(data);
      }
    } catch (_) { /* ignore */ }
    return defaultData();
  }

  function validate(data) {
    return data && Array.isArray(data.income) && Array.isArray(data.groups) &&
      data.groups.every((g) => Array.isArray(g.items));
  }

  function save() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }

  // ---------- Helpers ----------
  const $ = (sel) => document.querySelector(sel);
  const money = (n) => (n < 0 ? "-$" : "$") + Math.round(Math.abs(n)).toLocaleString("zh-TW");
  const monthly = (it) => (Number(it.amount) || 0) / (Number(it.freq) || 1);
  const sum = (items) => items.reduce((s, it) => s + monthly(it), 0);
  const freqLabel = (f) => (FREQS.find((x) => x.value === Number(f)) || FREQS[0]).label;

  function el(tag, attrs = {}, children = []) {
    const node = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (k === "class") node.className = v;
      else if (k === "text") node.textContent = v;
      else if (k.startsWith("on")) node.addEventListener(k.slice(2), v);
      else if (k in node) node[k] = v;
      else node.setAttribute(k, v);
    }
    for (const c of [].concat(children)) if (c) node.append(c);
    return node;
  }

  // ---------- Render inputs ----------
  function renderItemRow(list, it, opts = {}) {
    const note = el("div", { class: "monthly-note" });
    const updateNote = () => {
      note.textContent = Number(it.freq) > 1
        ? `${freqLabel(it.freq)}繳 ${money(Number(it.amount) || 0)} → 換算每月 ${money(monthly(it))}`
        : "";
      note.hidden = !note.textContent;
    };

    const amountInput = el("input", {
      type: "number", min: 0, step: 100, inputMode: "numeric", value: it.amount || "",
      placeholder: "0",
      oninput: (e) => { it.amount = Number(e.target.value) || 0; updateNote(); changed(); },
    });

    const select = el("select", {
      onchange: (e) => { it.freq = Number(e.target.value); updateNote(); changed(); },
    }, FREQS.map((f) => el("option", { value: f.value, text: f.label, selected: Number(it.freq) === f.value })));

    const actions = el("div", { class: "row-actions" }, [
      opts.loan ? el("button", {
        class: "btn calc", type: "button", text: "🧮 試算", title: "用貸款金額、利率、年限算出月付金",
        onclick: () => openLoanDialog((value) => { it.amount = value; it.freq = 1; renderAll(); changed(); }),
      }) : null,
      el("button", {
        class: "btn icon del", type: "button", text: "✕", title: "刪除這一項",
        onclick: () => { list.splice(list.indexOf(it), 1); renderAll(); changed(); },
      }),
    ]);

    const row = el("div", { class: "item" }, [
      el("input", {
        class: "name", type: "text", value: it.name, placeholder: "項目名稱",
        oninput: (e) => { it.name = e.target.value; save(); },
      }),
      el("div", { class: "money" }, amountInput),
      select,
      actions,
      note,
    ]);
    updateNote();
    return row;
  }

  function renderIncome() {
    const box = $("#incomeList");
    box.replaceChildren(...state.income.map((it) => renderItemRow(state.income, it)));
  }

  function renderGroups() {
    const box = $("#groups");
    box.replaceChildren(...state.groups.map((g, i) => {
      const list = el("div", { class: "item-list" }, g.items.map((it) => renderItemRow(g.items, it, { loan: g.loan })));
      return el("div", { class: "card", "data-group": g.id }, [
        el("div", { class: "card-head" }, [
          el("div", { class: "group-title" }, [
            el("span", { class: "group-color", style: `background:${COLORS[i % COLORS.length]}` }),
            el("span", { class: "icon", text: g.icon || "📁" }),
            el("input", {
              type: "text", value: g.name, title: "點一下可以改類別名稱",
              oninput: (e) => { g.name = e.target.value; changed(); },
            }),
          ]),
          el("span", { class: "group-subtotal", text: `每月 ${money(sum(g.items))}` }),
          el("button", {
            class: "btn icon del", type: "button", text: "🗑", title: "刪除整個類別",
            onclick: () => {
              if (confirm(`確定要刪除「${g.name}」整個類別嗎？`)) {
                state.groups.splice(state.groups.indexOf(g), 1);
                renderAll(); changed();
              }
            },
          }),
        ]),
        list,
        el("button", {
          class: "btn add", type: "button", text: "＋ 新增項目",
          onclick: () => { g.items.push(item("", 0)); renderAll(); changed(); focusLastName(g.id); },
        }),
      ]);
    }));
  }

  function focusLastName(groupId) {
    const inputs = document.querySelectorAll(`[data-group="${groupId}"] .item input.name`);
    if (inputs.length) inputs[inputs.length - 1].focus();
  }

  function renderAll() {
    renderIncome();
    renderGroups();
  }

  // ---------- Summary ----------
  function changed() {
    save();
    renderSummary();
    // update group subtotals without re-rendering inputs (keeps focus)
    state.groups.forEach((g) => {
      const node = document.querySelector(`[data-group="${g.id}"] .group-subtotal`);
      if (node) node.textContent = `每月 ${money(sum(g.items))}`;
    });
  }

  function renderSummary() {
    const income = sum(state.income);
    const groupTotals = state.groups.map((g, i) => ({
      name: g.name || "未命名", icon: g.icon || "📁", total: sum(g.items), loan: !!g.loan, insurance: !!g.insurance,
      color: COLORS[i % COLORS.length],
    }));
    const expense = groupTotals.reduce((s, g) => s + g.total, 0);
    const balance = income - expense;
    const loanTotal = groupTotals.filter((g) => g.loan).reduce((s, g) => s + g.total, 0);

    $("#totalExpense").textContent = money(expense);
    $("#totalIncome").textContent = income ? money(income) : "未填寫";
    $("#yearExpense").textContent = money(expense * 12);
    $("#emergency").textContent = money(expense * 6);

    const balEl = $("#balance");
    balEl.textContent = income ? money(balance) : "-";
    balEl.className = income ? (balance >= 0 ? "pos" : "neg") : "";

    // donut
    const donut = $("#donut");
    if (expense > 0) {
      let acc = 0;
      const stops = groupTotals.filter((g) => g.total > 0).map((g) => {
        const start = (acc / expense) * 360;
        acc += g.total;
        const end = (acc / expense) * 360;
        return `${g.color} ${start}deg ${end}deg`;
      });
      donut.style.background = `conic-gradient(${stops.join(",")})`;
    } else {
      donut.style.background = "#e5e7eb";
    }

    // breakdown list
    $("#breakdown").replaceChildren(...groupTotals.map((g) => el("li", {}, [
      el("span", { class: "dot", style: `background:${g.color}` }),
      el("span", { text: `${g.icon} ${g.name}` }),
      el("span", { class: "pct", text: expense ? `${((g.total / expense) * 100).toFixed(1)}%` : "0%" }),
      el("span", { class: "amt", text: money(g.total) }),
    ])));

    // ratio meter
    const ratio = income ? expense / income : 0;
    $("#meterBlock").hidden = !income;
    $("#ratioText").textContent = income ? `${(ratio * 100).toFixed(1)}%` : "-";
    const fill = $("#ratioFill");
    fill.style.width = `${Math.min(ratio * 100, 100)}%`;
    fill.style.background = ratio > 0.9 ? "var(--bad)" : ratio > 0.7 ? "var(--warn)" : "var(--good)";

    // tips
    const tips = [];
    if (!income) {
      tips.push(["", "💡 填入每月收入，就能看到每月結餘與支出比例。"]);
    } else {
      if (balance < 0) tips.push(["bad", `⚠️ 入不敷出！每月短缺 ${money(-balance)}，建議檢視可刪減的開銷。`]);
      else if (ratio > 0.9) tips.push(["bad", "⚠️ 支出超過收入的 90%，幾乎沒有存錢空間。"]);
      else if (ratio > 0.7) tips.push(["warn", "🟡 支出佔收入 70% 以上，建議留意，保留更多存款空間。"]);
      else tips.push(["good", "✅ 支出比例健康，記得把結餘先存起來！"]);

      if (loanTotal / income > 0.4) {
        tips.push(["warn", `🏦 房貸＋車貸佔收入 ${((loanTotal / income) * 100).toFixed(0)}%，超過一般建議的 40%。`]);
      }
      const insuranceTotal = groupTotals.filter((g) => g.insurance).reduce((s, g) => s + g.total, 0);
      if (insuranceTotal / income > 0.1) {
        tips.push(["warn", `🛡️ 保費佔收入 ${((insuranceTotal / income) * 100).toFixed(0)}%，超過一般建議的 10%，可檢視保單是否重複。`]);
      }
      if (balance > 0 && expense > 0) {
        const months = Math.ceil((expense * 6) / balance);
        tips.push(["", `🐷 每月可存 ${money(balance)}，約 ${months} 個月可存滿 6 個月緊急預備金。`]);
      }
    }
    $("#tips").replaceChildren(...tips.map(([cls, text]) => el("li", { class: cls, text })));
  }

  // ---------- Loan dialog ----------
  const dialog = $("#loanDialog");
  let loanCallback = null;
  let loanValue = 0;

  function calcLoan() {
    const P = Number($("#loanPrincipal").value) || 0;
    const rate = (Number($("#loanRate").value) || 0) / 100 / 12;
    const years = Number($("#loanYears").value) || 0;
    const grace = Math.min(Number($("#loanGrace").value) || 0, Math.max(years - 1, 0));
    const out = $("#loanResult");
    loanValue = 0;

    if (!P || !years) { out.textContent = "請輸入貸款金額與年限"; return; }

    const n = (years - grace) * 12;
    const pay = rate === 0 ? P / n : (P * rate * Math.pow(1 + rate, n)) / (Math.pow(1 + rate, n) - 1);
    const totalPaid = pay * n + P * rate * grace * 12;
    loanValue = Math.round(pay);

    out.replaceChildren(
      el("div", {}, ["每月應繳：", el("b", { text: money(pay) })]),
      grace > 0 ? el("div", { text: `寬限期內每月只繳利息：${money(P * rate)}` }) : null,
      el("div", { class: "muted", text: `總繳金額 ${money(totalPaid)}，其中利息 ${money(totalPaid - P)}` }),
    );
  }

  function openLoanDialog(cb) {
    loanCallback = cb;
    calcLoan();
    dialog.showModal();
  }

  ["#loanPrincipal", "#loanRate", "#loanYears", "#loanGrace"].forEach((s) => $(s).addEventListener("input", calcLoan));
  dialog.addEventListener("close", () => {
    if (dialog.returnValue === "apply" && loanValue > 0 && loanCallback) loanCallback(loanValue);
    loanCallback = null;
  });

  // ---------- Top actions ----------
  document.querySelector('[data-add="income"]').addEventListener("click", () => {
    state.income.push(item("", 0));
    renderAll(); changed();
    const inputs = document.querySelectorAll("#incomeList input.name");
    inputs[inputs.length - 1].focus();
  });

  $("#btnAddGroup").addEventListener("click", () => {
    const name = prompt("新類別名稱（例如：子女教育、寵物、娛樂）", "");
    if (name === null) return;
    const g = { id: uid(), icon: "📁", name: name.trim() || "自訂類別", items: [item("", 0)] };
    state.groups.push(g);
    renderAll(); changed();
    focusLastName(g.id);
  });

  $("#btnReset").addEventListener("click", () => {
    if (confirm("確定要清除目前資料，恢復成範例嗎？（建議先匯出備份）")) {
      state = defaultData();
      renderAll(); changed();
    }
  });

  $("#btnExport").addEventListener("click", () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
    const a = el("a", { href: URL.createObjectURL(blob), download: `cashflow-${new Date().toISOString().slice(0, 10)}.json` });
    a.click();
    URL.revokeObjectURL(a.href);
  });

  $("#fileImport").addEventListener("change", async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    try {
      const data = JSON.parse(await file.text());
      if (!validate(data)) throw new Error("格式不正確");
      state = migrate(data);
      renderAll(); changed();
      alert("匯入成功！");
    } catch (err) {
      alert("匯入失敗：" + err.message);
    }
    e.target.value = "";
  });

  // ---------- Init ----------
  renderAll();
  renderSummary();
})();
