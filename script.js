/* =========================================================
   МОЙ БЮДЖЕТ — script.js
   Всё, что не является разметкой (HTML) или стилями (CSS),
   живёт здесь. Файл разбит на понятные блоки — читай сверху вниз.
   ========================================================= */

/* ---------------------------------------------------------
   1) СПРАВОЧНИК КАТЕГОРИЙ
   Каждая категория знает свой цвет и иконку (эмодзи).
   Так и цвет точки в списке, и цвет сегмента диаграммы,
   и иконка операции берутся из ОДНОГО места — если захочешь
   поменять цвет "Еды", меняешь его тут один раз.
--------------------------------------------------------- */
const CATEGORIES = {
  housing:   { label: "Жильё",        color: "#f2555a", icon: "🏠" },
  food:      { label: "Еда",          color: "#3d8bfd", icon: "🛒" },
  transport: { label: "Транспорт",    color: "#f0a83c", icon: "🚗" },
  shopping:  { label: "Покупки",      color: "#9b6bf2", icon: "👕" },
  connect:   { label: "Связь",        color: "#2fc7c1", icon: "📱" },
  fun:       { label: "Развлечения",  color: "#7fd13c", icon: "🎬" },
  income:    { label: "Доходы",       color: "#33d17a", icon: "💼" },
};

/* ---------------------------------------------------------
   2) СОСТОЯНИЕ (STATE)
   Все операции хранятся в одном массиве объектов.
   Каждый объект — одна строка таблицы:
   { id, date, description, category, type, amount, comment }
   type: "income" | "expense"
--------------------------------------------------------- */
let transactions = [
  { id: 1,  date: "2025-05-15", description: "Зарплата",        category: "income",    type: "income",  amount: 120000 },
  { id: 2,  date: "2025-05-14", description: "Продукты",        category: "food",       type: "expense", amount: 6120 },
  { id: 3,  date: "2025-05-13", description: "Бензин",          category: "transport",  type: "expense", amount: 2500 },
  { id: 4,  date: "2025-05-12", description: "Аренда квартиры", category: "housing",    type: "expense", amount: 20000 },
  { id: 5,  date: "2025-05-10", description: "Фриланс проект",  category: "income",     type: "income",  amount: 45000 },
  { id: 6,  date: "2025-05-09", description: "Кино",            category: "fun",        type: "expense", amount: 1200 },
  { id: 7,  date: "2025-05-08", description: "Одежда",          category: "shopping",   type: "expense", amount: 3450 },
  { id: 8,  date: "2025-05-07", description: "Мобильная связь", category: "connect",    type: "expense", amount: 650 },
  { id: 9,  date: "2025-05-05", description: "Кэшбэк",          category: "income",     type: "income",  amount: 1840 },
  { id: 10, date: "2025-05-04", description: "Кафе",            category: "food",       type: "expense", amount: 890 },
  { id: 11, date: "2025-05-02", description: "Спортзал",        category: "fun",        type: "expense", amount: 1800 },
  { id: 12, date: "2025-06-03", description: "Зарплата",        category: "income",     type: "income",  amount: 120000 },
  { id: 13, date: "2025-06-05", description: "Продукты",        category: "food",       type: "expense", amount: 5400 },
];

let nextId = transactions.length + 1;

// сколько строк таблицы уже показано (для кнопки "Показать ещё")
const PAGE_SIZE = 8;
let visibleCount = PAGE_SIZE;

// текущие фильтры
let filters = { month: "all", type: "all" };

/* ---------------------------------------------------------
   3) ССЫЛКИ НА DOM-ЭЛЕМЕНТЫ
   Один раз находим все элементы, с которыми будем работать.
--------------------------------------------------------- */
const els = {
  statBalance:      document.getElementById("statBalance"),
  statBalanceDelta: document.getElementById("statBalanceDelta"),
  statIncome:       document.getElementById("statIncome"),
  statIncomeDelta:  document.getElementById("statIncomeDelta"),
  statExpense:      document.getElementById("statExpense"),
  statExpenseDelta: document.getElementById("statExpenseDelta"),

  monthFilter: document.getElementById("monthFilter"),
  typeFilter:  document.getElementById("typeFilter"),

  txTableBody: document.getElementById("txTableBody"),
  emptyState:  document.getElementById("emptyState"),
  showMoreBtn: document.getElementById("showMoreBtn"),

  donutChart:  document.getElementById("donutChart"),
  donutTotal:  document.getElementById("donutTotal"),
  legendList:  document.getElementById("legendList"),

  txForm:     document.getElementById("txForm"),
  fType:      document.getElementById("fType"),
  fAmount:    document.getElementById("fAmount"),
  fCategory:  document.getElementById("fCategory"),
  fDate:      document.getElementById("fDate"),
  fComment:   document.getElementById("fComment"),
};

/* ---------------------------------------------------------
   4) МАЛЕНЬКИЕ ПОМОЩНИКИ (utils)
--------------------------------------------------------- */

// форматирует число как "20 000 ₽"
function formatMoney(value) {
  const rounded = Math.round(value);
  return rounded.toLocaleString("ru-RU") + " ₽";
}

// "2025-05-15" -> "15.05.2025"
function formatDate(isoDate) {
  const [y, m, d] = isoDate.split("-");
  return `${d}.${m}.${y}`;
}

// "2025-05-15" -> "2025-05" (ключ месяца)
function monthKey(isoDate) {
  return isoDate.slice(0, 7);
}

// "2025-05" -> "Май 2025"
const MONTH_NAMES = ["Январь","Февраль","Март","Апрель","Май","Июнь",
                      "Июль","Август","Сентябрь","Октябрь","Ноябрь","Декабрь"];
function monthLabel(key) {
  const [y, m] = key.split("-");
  return `${MONTH_NAMES[Number(m) - 1]} ${y}`;
}

/* ---------------------------------------------------------
   5) ФИЛЬТРАЦИЯ
   Возвращает только те операции, которые подходят под
   текущий выбранный месяц и тип.
--------------------------------------------------------- */
function getFilteredTransactions() {
  return transactions
    .filter(t => filters.month === "all" || monthKey(t.date) === filters.month)
    .filter(t => filters.type === "all" || t.type === filters.type)
    .sort((a, b) => b.date.localeCompare(a.date)); // сначала свежие
}

/* ---------------------------------------------------------
   6) РЕНДЕР: выпадающий список месяцев
   Список месяцев строится динамически из самих операций,
   чтобы работать с любыми данными, а не только с маем 2025.
--------------------------------------------------------- */
function renderMonthOptions() {
  const keys = [...new Set(transactions.map(t => monthKey(t.date)))].sort().reverse();

  els.monthFilter.innerHTML =
    `<option value="all">Все месяцы</option>` +
    keys.map(k => `<option value="${k}">${monthLabel(k)}</option>`).join("");

  els.monthFilter.value = filters.month;
}

/* ---------------------------------------------------------
   7) РЕНДЕР: верхние карточки (баланс / доходы / расходы)
--------------------------------------------------------- */
function renderStats() {
  const list = getFilteredTransactions();

  const income = list.filter(t => t.type === "income").reduce((sum, t) => sum + t.amount, 0);
  const expense = list.filter(t => t.type === "expense").reduce((sum, t) => sum + t.amount, 0);
  const balance = income - expense;

  els.statBalance.textContent = formatMoney(balance);
  els.statIncome.textContent  = formatMoney(income);
  els.statExpense.textContent = formatMoney(expense);

  els.statBalanceDelta.textContent = balance >= 0 ? "↑ доход выше расходов" : "↓ расходы выше дохода";
  els.statBalanceDelta.className = "stat__delta " + (balance >= 0 ? "stat__delta--up" : "stat__delta--down");

  els.statIncomeDelta.textContent  = `${list.filter(t => t.type === "income").length} операций`;
  els.statExpenseDelta.textContent = `${list.filter(t => t.type === "expense").length} операций`;
}

/* ---------------------------------------------------------
   8) РЕНДЕР: таблица операций
--------------------------------------------------------- */
function renderTable() {
  const list = getFilteredTransactions();
  const shown = list.slice(0, visibleCount);

  els.emptyState.hidden = shown.length > 0;
  els.showMoreBtn.hidden = visibleCount >= list.length;

  els.txTableBody.innerHTML = shown.map(t => {
    const cat = CATEGORIES[t.category];
    const sign = t.type === "income" ? "+" : "−";
    const amountClass = t.type === "income" ? "tx-amount--in" : "tx-amount--out";

    return `
      <tr>
        <td>${formatDate(t.date)}</td>
        <td>
          <div class="tx-desc">
            <span class="tx-icon" style="background:${cat.color}22; color:${cat.color}">${cat.icon}</span>
            ${t.description}
          </div>
        </td>
        <td>
          <span class="tx-cat">
            <span class="tx-cat__dot" style="background:${cat.color}"></span>
            ${cat.label}
          </span>
        </td>
        <td class="tx-amount ${amountClass}">${sign} ${formatMoney(t.amount)}</td>
      </tr>
    `;
  }).join("");
}

/* ---------------------------------------------------------
   9) РЕНДЕР: круговая диаграмма расходов по категориям
   Диаграмма нарисована средствами SVG — без библиотек.
   Идея: каждый сегмент — это <circle>, у которого через
   stroke-dasharray показан только нужный кусок окружности.
--------------------------------------------------------- */
function renderDonut() {
  const list = getFilteredTransactions().filter(t => t.type === "expense");
  const total = list.reduce((sum, t) => sum + t.amount, 0);

  // сумма расходов по каждой категории: { food: 6120, transport: 2500, ... }
  const totalsByCategory = {};
  list.forEach(t => {
    totalsByCategory[t.category] = (totalsByCategory[t.category] || 0) + t.amount;
  });

  // сортируем категории по убыванию суммы — так и на диаграмме, и в легенде
  const sortedCategories = Object.keys(totalsByCategory)
    .sort((a, b) => totalsByCategory[b] - totalsByCategory[a]);

  els.donutTotal.textContent = formatMoney(total);

  if (total === 0) {
    els.donutChart.innerHTML = `<circle cx="100" cy="100" r="80" fill="none" stroke="#1f2637" stroke-width="28"/>`;
    els.legendList.innerHTML = `<li style="color:var(--text-faint)">Нет расходов за этот период</li>`;
    return;
  }

  const radius = 80;
  const circumference = 2 * Math.PI * radius;
  let offsetSoFar = 0; // сколько окружности уже "занято" предыдущими сегментами

  const circles = sortedCategories.map(catKey => {
    const value = totalsByCategory[catKey];
    const fraction = value / total;
    const dash = fraction * circumference;
    // отступ от начала: то, что уже нарисовано + маленький зазор между сегментами
    const dashArray = `${dash} ${circumference - dash}`;
    const dashOffset = -offsetSoFar;
    offsetSoFar += dash;

    return `<circle
      cx="100" cy="100" r="${radius}"
      fill="none"
      stroke="${CATEGORIES[catKey].color}"
      stroke-width="28"
      stroke-dasharray="${dashArray}"
      stroke-dashoffset="${dashOffset}"
    />`;
  }).join("");

  els.donutChart.innerHTML = circles;

  // легенда справа от диаграммы
  els.legendList.innerHTML = sortedCategories.map(catKey => {
    const cat = CATEGORIES[catKey];
    const value = totalsByCategory[catKey];
    const pct = Math.round((value / total) * 100);
    return `
      <li>
        <span class="legend__dot" style="background:${cat.color}"></span>
        <span class="legend__name">${cat.label}</span>
        <span class="legend__sum">${formatMoney(value)}</span>
        <span class="legend__pct">${pct}%</span>
      </li>
    `;
  }).join("");
}

/* ---------------------------------------------------------
   10) РЕНДЕР: выпадающий список категорий в форме
--------------------------------------------------------- */
function renderCategoryOptions() {
  const type = els.fType.value; // "income" или "expense"
  const keys = type === "income"
    ? ["income"]
    : Object.keys(CATEGORIES).filter(k => k !== "income");

  els.fCategory.innerHTML = keys
    .map(k => `<option value="${k}">${CATEGORIES[k].label}</option>`)
    .join("");
}

/* ---------------------------------------------------------
   11) ГЛАВНАЯ ФУНКЦИЯ РЕНДЕРА
   Вызывает всё вместе — так проще не забыть что-то обновить.
--------------------------------------------------------- */
function renderAll() {
  renderStats();
  renderTable();
  renderDonut();
}

/* ---------------------------------------------------------
   12) ОБРАБОТЧИКИ СОБЫТИЙ
--------------------------------------------------------- */

// смена месяца
els.monthFilter.addEventListener("change", () => {
  filters.month = els.monthFilter.value;
  visibleCount = PAGE_SIZE; // при смене фильтра начинаем показ заново
  renderAll();
});

// смена типа (все / доходы / расходы)
els.typeFilter.addEventListener("change", () => {
  filters.type = els.typeFilter.value;
  visibleCount = PAGE_SIZE;
  renderTable();
  renderStats();
});

// "Показать ещё"
els.showMoreBtn.addEventListener("click", () => {
  visibleCount += PAGE_SIZE;
  renderTable();
});

// тип операции в форме меняет список доступных категорий
els.fType.addEventListener("change", renderCategoryOptions);

// отправка формы — добавление новой операции
els.txForm.addEventListener("submit", (event) => {
  event.preventDefault(); // не даём странице перезагрузиться

  const amount = Number(els.fAmount.value);
  if (!amount || amount <= 0) {
    els.fAmount.focus();
    return;
  }

  const newTransaction = {
    id: nextId++,
    date: els.fDate.value,
    description: els.fComment.value.trim() || CATEGORIES[els.fCategory.value].label,
    category: els.fCategory.value,
    type: els.fType.value,
    amount: amount,
  };

  transactions.push(newTransaction);

  // сбрасываем форму, но оставляем сегодняшнюю дату
  els.txForm.reset();
  els.fDate.value = todayIso();
  renderCategoryOptions();

  // обновляем список месяцев на случай, если операция попала в новый месяц
  renderMonthOptions();
  renderAll();
});

/* ---------------------------------------------------------
   13) ИНИЦИАЛИЗАЦИЯ
--------------------------------------------------------- */
function todayIso() {
  return new Date().toISOString().slice(0, 10);
}

function init() {
  els.fDate.value = todayIso();
  renderCategoryOptions();
  renderMonthOptions();
  renderAll();
}

init();