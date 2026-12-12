"use strict";

const CATEGORIES = [
    "Food",
    "Travel",
    "Education",
    "Shopping",
    "Entertainment",
    "Other",
];

const CATEGORY_META = {
    Food: { color: "var(--cat-food)", soft: "var(--cat-food-soft)" },
    Travel: { color: "var(--cat-travel)", soft: "var(--cat-travel-soft)" },
    Education: { color: "var(--cat-education)", soft: "var(--cat-education-soft)" },
    Shopping: { color: "var(--cat-shopping)", soft: "var(--cat-shopping-soft)" },
    Entertainment: { color: "var(--cat-entertainment)", soft: "var(--cat-entertainment-soft)" },
    Other: { color: "var(--cat-other)", soft: "var(--cat-other-soft)" },
};

const STORAGE_KEYS = {
    EXPENSES: "pocket_money_expenses_v1",
    BUDGET: "pocket_money_budget_v1",
    THEME: "pocket_money_theme_v1",
    ALERT_THRESHOLD: "pocket_money_alert_threshold_v1",
};

const DEFAULT_ALERT_THRESHOLD = 80;

const state = {
    expenses: [],
    monthlyBudget: 0,
    alertThreshold: DEFAULT_ALERT_THRESHOLD,
    theme: "light",
    selectedCategory: "All",
    selectedMonth: "all",
    pendingConfirmAction: null,
    dismissedAlertKey: null,
    currentAlertKey: null,
};

// DOM References
const dom = {
    themeToggleBtn: document.getElementById("theme-toggle-btn"),
    themeToggleIcon: document.getElementById("theme-toggle-icon"),
    themeToggleLabel: document.getElementById("theme-toggle-label"),

    expenseAlertBanner: document.getElementById("expense-alert-banner"),
    expenseAlertIcon: document.getElementById("expense-alert-icon"),
    expenseAlertTitle: document.getElementById("expense-alert-title"),
    expenseAlertMessage: document.getElementById("expense-alert-message"),
    dismissAlertBtn: document.getElementById("dismiss-alert-btn"),

    sidebar: document.getElementById("sidebar"),
    sidebarBackdrop: document.getElementById("sidebar-backdrop"),
    openSidebarBtn: document.getElementById("open-sidebar-btn"),
    closeSidebarBtn: document.getElementById("close-sidebar-btn"),
    navLinks: Array.from(document.querySelectorAll(".nav-link")),

    budgetForm: document.getElementById("budget-form"),
    budgetInput: document.getElementById("budget-input"),
    alertThresholdInput: document.getElementById("alert-threshold-input"),
    sidebarBudgetDisplay: document.getElementById("sidebar-budget-display"),
    budgetFeedback: document.getElementById("budget-feedback"),

    statTotalExpenses: document.getElementById("stat-total-expenses"),
    statPeriodNote: document.getElementById("stat-period-note"),
    statRemainingPill: document.getElementById("stat-remaining-pill"),
    statRemainingMoney: document.getElementById("stat-remaining-money"),
    statBudgetNote: document.getElementById("stat-budget-note"),
    statTransactionCount: document.getElementById("stat-transaction-count"),
    statAverageNote: document.getElementById("stat-average-note"),
    statHighestCategory: document.getElementById("stat-highest-category"),
    statHighestAmount: document.getElementById("stat-highest-amount"),

    analyticsPeriodLabel: document.getElementById("analytics-period-label"),
    categoryDonut: document.getElementById("category-donut"),
    donutTotalValue: document.getElementById("donut-total-value"),
    utilizationPercent: document.getElementById("utilization-percent"),
    utilizationBar: document.getElementById("utilization-bar"),
    utilizationCaption: document.getElementById("utilization-caption"),
    categoryBreakdownList: document.getElementById("category-breakdown-list"),

    activeDaysCount: document.getElementById("active-days-count"),
    dailyAvgAmount: document.getElementById("daily-avg-amount"),
    dailySummaryChart: document.getElementById("daily-summary-chart"),

    expenseForm: document.getElementById("expense-form"),
    itemInput: document.getElementById("item-input"),
    amountInput: document.getElementById("amount-input"),
    categoryInput: document.getElementById("category-input"),
    dateInput: document.getElementById("date-input"),
    expenseFormFeedback: document.getElementById("expense-form-feedback"),

    expenseTableBody: document.getElementById("expense-table-body"),
    historySummaryLabel: document.getElementById("history-summary-label"),
    monthFilter: document.getElementById("month-filter"),
    categoryFilterPills: document.getElementById("category-filter-pills"),
    filterPillButtons: Array.from(document.querySelectorAll(".filter-pill")),
    showAllBtn: document.getElementById("show-all-btn"),

    exportJsonBtn: document.getElementById("export-json-btn"),
    importJsonInput: document.getElementById("import-json-input"),
    clearAllBtn: document.getElementById("clear-all-btn"),
    dataFeedback: document.getElementById("data-feedback"),

    confirmModal: document.getElementById("confirm-modal"),
    confirmModalTitle: document.getElementById("confirm-modal-title"),
    confirmModalMessage: document.getElementById("confirm-modal-message"),
    modalCancelBtn: document.getElementById("modal-cancel-btn"),
    modalConfirmBtn: document.getElementById("modal-confirm-btn"),
};

/**
 * Format a numeric value in Indian Rupees (₹).
 */
function formatINR(value) {
    const amount = Number(value) || 0;
    const hasFraction = Math.abs(amount % 1) > 0.001;
    return new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        minimumFractionDigits: hasFraction ? 2 : 0,
        maximumFractionDigits: 2,
    }).format(amount);
}

/**
 * Return today's date as YYYY-MM-DD in local time.
 */
function getTodayDateString() {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, "0");
    const day = String(now.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
}

/**
 * Validate YYYY-MM-DD date string strictly.
 */
function isValidDateString(dateStr) {
    if (typeof dateStr !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
        return false;
    }
    const [year, month, day] = dateStr.split("-").map(Number);
    const parsed = new Date(year, month - 1, day);
    return (
        parsed.getFullYear() === year &&
        parsed.getMonth() === month - 1 &&
        parsed.getDate() === day
    );
}

/**
 * Generate a collision-resistant unique expense ID.
 */
function generateUniqueId(existingExpenses = state.expenses) {
    const existingIds = new Set(existingExpenses.map((exp) => String(exp.id)));
    let candidate = "";
    do {
        const rand = Math.random().toString(36).slice(2, 7);
        candidate = `exp-${Date.now()}-${rand}`;
    } while (existingIds.has(candidate));
    return candidate;
}

/**
 * Validate and normalize raw expense input values.
 */
function validateExpenseInput(raw) {
    const item = typeof raw.item === "string" ? raw.item.trim() : "";
    if (!item) {
        return { valid: false, error: "Please enter an item name." };
    }
    if (item.length > 120) {
        return { valid: false, error: "Item name must be 120 characters or fewer." };
    }

    const numericAmount = Number(raw.amount);
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
        return { valid: false, error: "Please enter a valid amount greater than ₹0." };
    }
    const roundedAmount = Math.round(numericAmount * 100) / 100;
    if (roundedAmount <= 0) {
        return { valid: false, error: "Please enter an amount of at least ₹0.01." };
    }

    const category = typeof raw.category === "string" ? raw.category.trim() : "";
    if (!CATEGORIES.includes(category)) {
        return { valid: false, error: "Please select a valid category." };
    }

    const date = typeof raw.date === "string" ? raw.date.trim() : "";
    if (!isValidDateString(date)) {
        return { valid: false, error: "Please choose a valid date." };
    }

    return {
        valid: true,
        data: {
            item,
            amount: roundedAmount,
            category,
            date,
        },
    };
}

/**
 * Validate a stored/imported record object and normalize it.
 */
function normalizeStoredRecord(record, seenIds) {
    if (!record || typeof record !== "object" || Array.isArray(record)) {
        return null;
    }
    const check = validateExpenseInput(record);
    if (!check.valid) {
        return null;
    }

    let id = record.id !== undefined && record.id !== null && String(record.id).trim() !== ""
        ? record.id
        : null;
    if (id === null || seenIds.has(String(id))) {
        id = generateUniqueId(
            Array.from(seenIds).map((existingId) => ({ id: existingId }))
        );
    }
    seenIds.add(String(id));

    return {
        id,
        item: check.data.item,
        amount: check.data.amount,
        category: check.data.category,
        date: check.data.date,
    };
}

/**
 * Load expenses safely from browser localStorage using JSON.parse().
 */
function loadExpensesFromStorage() {
    try {
        const raw = localStorage.getItem(STORAGE_KEYS.EXPENSES);
        if (!raw || !raw.trim()) {
            return [];
        }
        const parsed = JSON.parse(raw);
        if (!Array.isArray(parsed)) {
            return [];
        }
        const seenIds = new Set();
        const validRecords = [];
        parsed.forEach((item) => {
            const normalized = normalizeStoredRecord(item, seenIds);
            if (normalized) {
                validRecords.push(normalized);
            }
        });
        return validRecords;
    } catch {
        return [];
    }
}

/**
 * Save expenses to browser localStorage using JSON.stringify().
 */
function saveExpensesToStorage(expenses = state.expenses) {
    try {
        localStorage.setItem(STORAGE_KEYS.EXPENSES, JSON.stringify(expenses));
        return true;
    } catch {
        setFeedback(
            dom.dataFeedback,
            "Unable to save to localStorage (storage quota or privacy mode).",
            "error"
        );
        return false;
    }
}

/**
 * Load and save monthly pocket-money budget in localStorage.
 */
function loadBudgetFromStorage() {
    try {
        const raw = localStorage.getItem(STORAGE_KEYS.BUDGET);
        if (!raw) return 0;
        const parsed = JSON.parse(raw);
        const value = Number(parsed);
        return Number.isFinite(value) && value >= 0 ? Math.round(value * 100) / 100 : 0;
    } catch {
        return 0;
    }
}

function saveBudgetToStorage(budgetValue) {
    try {
        localStorage.setItem(STORAGE_KEYS.BUDGET, JSON.stringify(budgetValue));
        return true;
    } catch {
        return false;
    }
}

function loadAlertThresholdFromStorage() {
    try {
        const raw = localStorage.getItem(STORAGE_KEYS.ALERT_THRESHOLD);
        if (!raw) return DEFAULT_ALERT_THRESHOLD;
        const parsed = Number(JSON.parse(raw));
        if (Number.isFinite(parsed) && parsed >= 1 && parsed <= 100) {
            return Math.round(parsed);
        }
        return DEFAULT_ALERT_THRESHOLD;
    } catch {
        return DEFAULT_ALERT_THRESHOLD;
    }
}

function saveAlertThresholdToStorage(threshold) {
    try {
        localStorage.setItem(STORAGE_KEYS.ALERT_THRESHOLD, JSON.stringify(threshold));
        return true;
    } catch {
        return false;
    }
}

/**
 * Load, save, and apply light/dark theme preference.
 */
function loadThemeFromStorage() {
    try {
        const raw = localStorage.getItem(STORAGE_KEYS.THEME);
        if (!raw) return "light";
        const parsed = JSON.parse(raw);
        return parsed === "dark" ? "dark" : "light";
    } catch {
        return "light";
    }
}

function saveThemeToStorage(theme) {
    try {
        localStorage.setItem(STORAGE_KEYS.THEME, JSON.stringify(theme));
        return true;
    } catch {
        return false;
    }
}

function applyTheme(theme) {
    const normalizedTheme = theme === "dark" ? "dark" : "light";
    state.theme = normalizedTheme;
    document.documentElement.setAttribute("data-theme", normalizedTheme);

    if (dom.themeToggleBtn) {
        const isDark = normalizedTheme === "dark";
        dom.themeToggleBtn.setAttribute("aria-pressed", String(isDark));
        dom.themeToggleBtn.setAttribute(
            "aria-label",
            isDark ? "Switch to light mode" : "Switch to dark mode"
        );
        if (dom.themeToggleIcon) {
            dom.themeToggleIcon.textContent = isDark ? "☀️" : "🌙";
        }
        if (dom.themeToggleLabel) {
            dom.themeToggleLabel.textContent = isDark ? "Light" : "Dark";
        }
    }
}

function toggleTheme() {
    const nextTheme = state.theme === "dark" ? "light" : "dark";
    applyTheme(nextTheme);
    saveThemeToStorage(nextTheme);
}

/**
 * Export current expense records as a formatted expenses.json download.
 */
function exportExpensesToJSON() {
    const jsonPayload = JSON.stringify(state.expenses, null, 2) + "\n";
    const blob = new Blob([jsonPayload], { type: "application/json" });
    const url = URL.createObjectURL(blob);

    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "expenses.json";
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);

    setFeedback(
        dom.dataFeedback,
        `Exported ${state.expenses.length} record(s) to expenses.json.`,
        "success"
    );
}

/**
 * Import and validate expense records from a user-selected JSON file.
 */
function importExpensesFromFile(file) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
        try {
            const parsed = JSON.parse(String(reader.result || ""));
            if (!Array.isArray(parsed)) {
                setFeedback(
                    dom.dataFeedback,
                    "Invalid JSON format: expected an array of expense objects.",
                    "error"
                );
                return;
            }

            const seenIds = new Set();
            const imported = [];
            let skipped = 0;

            parsed.forEach((record) => {
                const normalized = normalizeStoredRecord(record, seenIds);
                if (normalized) {
                    imported.push(normalized);
                } else {
                    skipped += 1;
                }
            });

            if (parsed.length > 0 && imported.length === 0) {
                setFeedback(
                    dom.dataFeedback,
                    "No valid expense records were found in the imported JSON file.",
                    "error"
                );
                return;
            }

            state.expenses = imported;
            saveExpensesToStorage();
            renderApp();

            const skipNote = skipped > 0 ? ` (${skipped} invalid record(s) skipped)` : "";
            setFeedback(
                dom.dataFeedback,
                `Imported ${imported.length} expense(s) successfully${skipNote}.`,
                "success"
            );
        } catch {
            setFeedback(
                dom.dataFeedback,
                "Could not parse JSON file. Please verify the file contents.",
                "error"
            );
        } finally {
            dom.importJsonInput.value = "";
        }
    };
    reader.onerror = () => {
        setFeedback(
            dom.dataFeedback,
            "Unable to read the selected file. Please try again.",
            "error"
        );
        dom.importJsonInput.value = "";
    };
    reader.readAsText(file);
}

/**
 * Clear all expense records after explicit user confirmation.
 */
function requestClearAllExpenses() {
    if (state.expenses.length === 0) {
        setFeedback(dom.dataFeedback, "There are no expense records to clear.", "error");
        return;
    }

    openConfirmModal(
        "Clear All Expenses?",
        `This will permanently remove all ${state.expenses.length} saved expense(s) from this browser.`,
        "Clear All",
        () => {
            state.expenses = [];
            saveExpensesToStorage();
            renderApp();
            setFeedback(dom.dataFeedback, "All expense records cleared.", "success");
        }
    );
}

/**
 * Show status or error feedback under a form.
 */
function setFeedback(element, message, type = "") {
    if (!element) return;
    element.textContent = message;
    element.classList.remove("is-error", "is-success");
    if (type === "error") {
        element.classList.add("is-error");
    } else if (type === "success") {
        element.classList.add("is-success");
    }
}

/**
 * Open confirmation modal before destructive actions.
 */
function openConfirmModal(title, message, confirmLabel, onConfirm) {
    dom.confirmModalTitle.textContent = title;
    dom.confirmModalMessage.textContent = message;
    dom.modalConfirmBtn.textContent = confirmLabel;
    state.pendingConfirmAction = onConfirm;
    dom.confirmModal.hidden = false;
    dom.modalCancelBtn.focus();
}

function closeConfirmModal() {
    dom.confirmModal.hidden = true;
    state.pendingConfirmAction = null;
}

/**
 * Add a validated expense record and refresh UI.
 */
function addExpense(rawInput) {
    const check = validateExpenseInput(rawInput);
    if (!check.valid) {
        setFeedback(dom.expenseFormFeedback, check.error, "error");
        return false;
    }

    const newExpense = {
        id: generateUniqueId(),
        item: check.data.item,
        amount: check.data.amount,
        category: check.data.category,
        date: check.data.date,
    };

    state.expenses.push(newExpense);
    saveExpensesToStorage();
    setFeedback(
        dom.expenseFormFeedback,
        `Added "${newExpense.item}" (${formatINR(newExpense.amount)}).`,
        "success"
    );
    renderApp();
    return true;
}

/**
 * Request confirmation and delete an expense by ID.
 */
function requestDeleteExpense(expenseId) {
    const target = state.expenses.find((exp) => String(exp.id) === String(expenseId));
    if (!target) return;

    openConfirmModal(
        "Delete Expense?",
        `Remove "${target.item}" (${formatINR(target.amount)}) on ${target.date}?`,
        "Delete",
        () => {
            state.expenses = state.expenses.filter(
                (exp) => String(exp.id) !== String(expenseId)
            );
            saveExpensesToStorage();
            renderApp();
        }
    );
}

/**
 * Render the expense history table rows safely using DOM APIs.
 */
function renderExpenseTable(expensesToShow) {
    dom.expenseTableBody.innerHTML = "";
    dom.historySummaryLabel.textContent = `Showing ${expensesToShow.length} ${
        expensesToShow.length === 1 ? "expense" : "expenses"
    }`;

    if (expensesToShow.length === 0) {
        const emptyRow = document.createElement("tr");
        const emptyCell = document.createElement("td");
        emptyCell.colSpan = 5;
        emptyCell.className = "empty-table-cell";
        emptyCell.textContent =
            state.expenses.length === 0
                ? "No expenses recorded yet. Use the form above to add one!"
                : "No expenses match the selected category or month filter.";
        emptyRow.appendChild(emptyCell);
        dom.expenseTableBody.appendChild(emptyRow);
        return;
    }

    expensesToShow.forEach((expense) => {
        const row = document.createElement("tr");

        const itemCell = document.createElement("td");
        itemCell.textContent = expense.item;

        const amountCell = document.createElement("td");
        amountCell.className = "text-right amount-cell";
        amountCell.textContent = formatINR(expense.amount);

        const categoryCell = document.createElement("td");
        const badge = document.createElement("span");
        badge.className = "category-badge";
        const meta = CATEGORY_META[expense.category] || CATEGORY_META.Other;
        badge.style.color = meta.color;
        badge.style.backgroundColor = meta.soft;

        const dot = document.createElement("span");
        dot.className = "cat-dot";
        dot.style.backgroundColor = meta.color;

        badge.appendChild(dot);
        badge.appendChild(document.createTextNode(expense.category));
        categoryCell.appendChild(badge);

        const dateCell = document.createElement("td");
        dateCell.textContent = expense.date;

        const actionCell = document.createElement("td");
        actionCell.className = "text-center";
        const deleteBtn = document.createElement("button");
        deleteBtn.type = "button";
        deleteBtn.className = "btn btn-delete-row";
        deleteBtn.textContent = "Delete";
        deleteBtn.setAttribute("aria-label", `Delete ${expense.item}`);
        deleteBtn.addEventListener("click", () => requestDeleteExpense(expense.id));
        actionCell.appendChild(deleteBtn);

        row.append(itemCell, amountCell, categoryCell, dateCell, actionCell);
        dom.expenseTableBody.appendChild(row);
    });
}

/**
 * Format a YYYY-MM key into a readable month label (e.g., "December 2026").
 */
function formatMonthLabel(monthKey) {
    if (!monthKey || monthKey === "all") {
        return "All Months";
    }
    const [year, month] = monthKey.split("-").map(Number);
    if (!year || !month) return monthKey;
    const date = new Date(year, month - 1, 1);
    return new Intl.DateTimeFormat("en-IN", {
        month: "long",
        year: "numeric",
    }).format(date);
}

/**
 * Format a YYYY-MM-DD date string into a short label (e.g., "12 Dec").
 */
function formatShortDate(dateStr) {
    const [year, month, day] = dateStr.split("-").map(Number);
    if (!year || !month || !day) return dateStr;
    const date = new Date(year, month - 1, day);
    return new Intl.DateTimeFormat("en-IN", {
        day: "2-digit",
        month: "short",
    }).format(date);
}

/**
 * Return unique YYYY-MM keys sorted newest-first.
 */
function getAvailableMonths(expenses = state.expenses) {
    const months = new Set();
    expenses.forEach((exp) => {
        if (typeof exp.date === "string" && exp.date.length >= 7) {
            months.add(exp.date.slice(0, 7));
        }
    });
    return Array.from(months).sort((a, b) => b.localeCompare(a));
}

/**
 * Sync the month dropdown options with available expense months.
 */
function populateMonthFilter() {
    const availableMonths = getAvailableMonths(state.expenses);
    if (
        state.selectedMonth !== "all" &&
        !availableMonths.includes(state.selectedMonth)
    ) {
        state.selectedMonth = "all";
    }

    dom.monthFilter.innerHTML = "";
    const allOption = document.createElement("option");
    allOption.value = "all";
    allOption.textContent = "All Months";
    dom.monthFilter.appendChild(allOption);

    availableMonths.forEach((monthKey) => {
        const option = document.createElement("option");
        option.value = monthKey;
        option.textContent = formatMonthLabel(monthKey);
        dom.monthFilter.appendChild(option);
    });

    dom.monthFilter.value = state.selectedMonth;
}

/**
 * Return expenses filtered by month and/or category, sorted newest-first.
 */
function getFilteredExpenses({
    month = state.selectedMonth,
    category = state.selectedCategory,
} = {}) {
    return state.expenses
        .map((exp, index) => ({ exp, index }))
        .filter(({ exp }) => {
            const matchesMonth =
                month === "all" || exp.date.slice(0, 7) === month;
            const matchesCategory =
                category === "All" || exp.category === category;
            return matchesMonth && matchesCategory;
        })
        .sort((a, b) => {
            const dateDiff = b.exp.date.localeCompare(a.exp.date);
            return dateDiff !== 0 ? dateDiff : b.index - a.index;
        })
        .map(({ exp }) => exp);
}

/**
 * Compute totals, category-wise breakdown, top category, and daily totals.
 */
function calculateSpendingMetrics(expenses) {
    const categoryTotals = {};
    CATEGORIES.forEach((cat) => {
        categoryTotals[cat] = 0;
    });

    let totalSpent = 0;
    const dailyMap = new Map();

    expenses.forEach((exp) => {
        const amount = Number(exp.amount) || 0;
        totalSpent += amount;

        const cat = CATEGORIES.includes(exp.category) ? exp.category : "Other";
        categoryTotals[cat] = Math.round((categoryTotals[cat] + amount) * 100) / 100;

        const existingDay = dailyMap.get(exp.date) || { date: exp.date, total: 0, count: 0 };
        existingDay.total = Math.round((existingDay.total + amount) * 100) / 100;
        existingDay.count += 1;
        dailyMap.set(exp.date, existingDay);
    });

    totalSpent = Math.round(totalSpent * 100) / 100;

    let highestCategory = null;
    let highestCategoryAmount = 0;
    CATEGORIES.forEach((cat) => {
        if (categoryTotals[cat] > highestCategoryAmount) {
            highestCategoryAmount = categoryTotals[cat];
            highestCategory = cat;
        }
    });

    const dailySummary = Array.from(dailyMap.values()).sort((a, b) =>
        a.date.localeCompare(b.date)
    );

    return {
        totalSpent,
        transactionCount: expenses.length,
        averageTransaction:
            expenses.length > 0 ? totalSpent / expenses.length : 0,
        categoryTotals,
        highestCategory,
        highestCategoryAmount,
        dailySummary,
    };
}

/**
 * Update active state on category filter pills.
 */
function syncCategoryFilterUI() {
    dom.filterPillButtons.forEach((btn) => {
        const isMatch = btn.dataset.category === state.selectedCategory;
        btn.classList.toggle("active", isMatch);
        btn.setAttribute("aria-pressed", String(isMatch));
    });
}

function renderDashboardSummary(metrics) {
    dom.sidebarBudgetDisplay.textContent = formatINR(state.monthlyBudget);

    dom.statTotalExpenses.textContent = formatINR(metrics.totalSpent);
    dom.statPeriodNote.textContent =
        state.selectedMonth === "all"
            ? "All recorded months"
            : `For ${formatMonthLabel(state.selectedMonth)}`;

    if (state.monthlyBudget <= 0) {
        dom.statRemainingMoney.textContent = formatINR(0);
        dom.statRemainingPill.textContent = "Not Set";
        dom.statRemainingPill.className = "stat-pill stat-pill-indigo";
        dom.statBudgetNote.textContent = "Set a monthly budget in the sidebar";
    } else {
        const remaining =
            Math.round((state.monthlyBudget - metrics.totalSpent) * 100) / 100;
        const utilization = (metrics.totalSpent / state.monthlyBudget) * 100;
        dom.statRemainingMoney.textContent = formatINR(remaining);

        if (remaining < 0) {
            dom.statRemainingPill.textContent = "Over Budget";
            dom.statRemainingPill.className = "stat-pill stat-pill-danger";
            dom.statBudgetNote.textContent = `Exceeded ${formatINR(
                state.monthlyBudget
            )} by ${formatINR(Math.abs(remaining))}`;
        } else if (utilization >= state.alertThreshold) {
            dom.statRemainingPill.textContent = "Near Limit";
            dom.statRemainingPill.className = "stat-pill stat-pill-amber";
            dom.statBudgetNote.textContent = `${Math.round(
                utilization
            )}% of ${formatINR(state.monthlyBudget)} used`;
        } else {
            dom.statRemainingPill.textContent = "On Track";
            dom.statRemainingPill.className = "stat-pill stat-pill-green";
            dom.statBudgetNote.textContent = `Of ${formatINR(
                state.monthlyBudget
            )} monthly budget`;
        }
    }

    dom.statTransactionCount.textContent = String(metrics.transactionCount);
    dom.statAverageNote.textContent = `Avg ${formatINR(
        metrics.averageTransaction
    )} per transaction`;

    if (metrics.highestCategory) {
        const share =
            metrics.totalSpent > 0
                ? Math.round(
                      (metrics.highestCategoryAmount / metrics.totalSpent) * 100
                  )
                : 0;
        dom.statHighestCategory.textContent = metrics.highestCategory;
        dom.statHighestAmount.textContent = `${formatINR(
            metrics.highestCategoryAmount
        )} (${share}% of spending)`;
    } else {
        dom.statHighestCategory.textContent = "—";
        dom.statHighestAmount.textContent = "No expenses recorded yet";
    }
}

function renderCategoryAnalytics(metrics) {
    dom.analyticsPeriodLabel.textContent =
        state.selectedMonth === "all"
            ? "Spending distribution across all months"
            : `Spending distribution for ${formatMonthLabel(state.selectedMonth)}`;
    dom.donutTotalValue.textContent = formatINR(metrics.totalSpent);

    const activeSegments = CATEGORIES.filter(
        (cat) => metrics.categoryTotals[cat] > 0
    );

    if (metrics.totalSpent <= 0 || activeSegments.length === 0) {
        dom.categoryDonut.style.background =
            "conic-gradient(var(--track-bg) 0deg 360deg)";
    } else {
        let currentDeg = 0;
        const stops = activeSegments.map((cat, idx) => {
            const meta = CATEGORY_META[cat] || CATEGORY_META.Other;
            const sliceDeg =
                idx === activeSegments.length - 1
                    ? 360 - currentDeg
                    : (metrics.categoryTotals[cat] / metrics.totalSpent) * 360;
            const start = currentDeg.toFixed(2);
            const end = (currentDeg + sliceDeg).toFixed(2);
            currentDeg += sliceDeg;
            return `${meta.color} ${start}deg ${end}deg`;
        });
        dom.categoryDonut.style.background = `conic-gradient(${stops.join(", ")})`;
    }

    if (state.monthlyBudget <= 0) {
        dom.utilizationPercent.textContent = "0%";
        dom.utilizationBar.style.width = "0%";
        dom.utilizationBar.style.backgroundColor = "var(--primary)";
        dom.utilizationCaption.textContent = "No budget limit configured";
    } else {
        const pct = (metrics.totalSpent / state.monthlyBudget) * 100;
        const roundedPct = Math.round(pct);
        dom.utilizationPercent.textContent = `${roundedPct}%`;
        dom.utilizationBar.style.width = `${Math.min(pct, 100)}%`;
        if (pct > 100) {
            dom.utilizationBar.style.backgroundColor = "var(--danger)";
            dom.utilizationCaption.textContent = `Exceeded ${formatINR(
                state.monthlyBudget
            )} by ${formatINR(metrics.totalSpent - state.monthlyBudget)}`;
        } else if (pct >= state.alertThreshold) {
            dom.utilizationBar.style.backgroundColor = "var(--warning)";
            dom.utilizationCaption.textContent = `${formatINR(
                metrics.totalSpent
            )} of ${formatINR(state.monthlyBudget)} spent`;
        } else {
            dom.utilizationBar.style.backgroundColor = "var(--success)";
            dom.utilizationCaption.textContent = `${formatINR(
                metrics.totalSpent
            )} of ${formatINR(state.monthlyBudget)} spent`;
        }
    }

    dom.categoryBreakdownList.innerHTML = "";
    const sortedCategories = [...CATEGORIES].sort(
        (a, b) => metrics.categoryTotals[b] - metrics.categoryTotals[a]
    );

    sortedCategories.forEach((cat) => {
        const amount = metrics.categoryTotals[cat];
        const share =
            metrics.totalSpent > 0 ? (amount / metrics.totalSpent) * 100 : 0;
        const roundedShare = Math.round(share);
        const meta = CATEGORY_META[cat] || CATEGORY_META.Other;

        const item = document.createElement("div");
        item.className = "category-item";

        const topRow = document.createElement("div");
        topRow.className = "category-item-top";

        const label = document.createElement("span");
        label.className = "category-label";
        const dot = document.createElement("span");
        dot.className = "cat-dot";
        dot.style.backgroundColor = meta.color;
        label.appendChild(dot);
        label.appendChild(document.createTextNode(cat));

        const metaSpan = document.createElement("span");
        metaSpan.className = "category-meta";
        metaSpan.appendChild(document.createTextNode(formatINR(amount) + " "));
        const shareSpan = document.createElement("span");
        shareSpan.className = "category-share";
        shareSpan.textContent = `(${roundedShare}%)`;
        metaSpan.appendChild(shareSpan);

        topRow.append(label, metaSpan);

        const track = document.createElement("div");
        track.className = "progress-track";
        const fill = document.createElement("div");
        fill.className = "progress-fill";
        fill.style.width = `${share.toFixed(1)}%`;
        fill.style.backgroundColor = meta.color;
        track.appendChild(fill);

        item.append(topRow, track);
        dom.categoryBreakdownList.appendChild(item);
    });
}

function renderDailySummary(metrics) {
    const activeDays = metrics.dailySummary.length;
    dom.activeDaysCount.textContent = String(activeDays);
    dom.dailyAvgAmount.textContent =
        activeDays > 0
            ? formatINR(metrics.totalSpent / activeDays)
            : formatINR(0);

    dom.dailySummaryChart.innerHTML = "";
    if (activeDays === 0) {
        const empty = document.createElement("p");
        empty.className = "empty-state-text";
        empty.textContent =
            "Add expenses to view your daily spending summary.";
        dom.dailySummaryChart.appendChild(empty);
        return;
    }

    const maxDailyTotal = Math.max(
        ...metrics.dailySummary.map((day) => day.total),
        1
    );

    metrics.dailySummary.forEach((day) => {
        const card = document.createElement("div");
        card.className = "daily-bar-card";
        card.title = `${day.date}: ${formatINR(day.total)} (${day.count} ${
            day.count === 1 ? "expense" : "expenses"
        })`;

        const amountLabel = document.createElement("div");
        amountLabel.className = "daily-bar-amount";
        amountLabel.textContent = formatINR(day.total);

        const stage = document.createElement("div");
        stage.className = "daily-bar-stage";

        const fill = document.createElement("div");
        fill.className = "daily-bar-fill";
        const heightPct = Math.round((day.total / maxDailyTotal) * 100);
        fill.style.height = `${heightPct}%`;
        stage.appendChild(fill);

        const dateLabel = document.createElement("div");
        dateLabel.className = "daily-bar-date";
        dateLabel.textContent = formatShortDate(day.date);

        card.append(amountLabel, stage, dateLabel);
        dom.dailySummaryChart.appendChild(card);
    });
}

function renderExpenseAlert(metrics) {
    if (!dom.expenseAlertBanner) return;

    if (state.monthlyBudget <= 0) {
        state.currentAlertKey = null;
        dom.expenseAlertBanner.hidden = true;
        dom.expenseAlertBanner.classList.remove("is-warning", "is-danger");
        return;
    }

    const utilization = (metrics.totalSpent / state.monthlyBudget) * 100;
    const roundedPct = Math.round(utilization);
    const periodLabel =
        state.selectedMonth === "all"
            ? "overall spending"
            : formatMonthLabel(state.selectedMonth);

    let severity = null;
    if (metrics.totalSpent > state.monthlyBudget) {
        severity = "danger";
    } else if (utilization >= state.alertThreshold) {
        severity = "warning";
    }

    if (!severity) {
        state.currentAlertKey = null;
        dom.expenseAlertBanner.hidden = true;
        dom.expenseAlertBanner.classList.remove("is-warning", "is-danger");
        return;
    }

    const alertKey = [
        state.selectedMonth,
        severity,
        state.monthlyBudget,
        state.alertThreshold,
        metrics.totalSpent,
    ].join(":");
    state.currentAlertKey = alertKey;

    if (state.dismissedAlertKey === alertKey) {
        dom.expenseAlertBanner.hidden = true;
        return;
    }

    dom.expenseAlertBanner.classList.remove("is-warning", "is-danger");
    if (severity === "danger") {
        const overAmount =
            Math.round((metrics.totalSpent - state.monthlyBudget) * 100) / 100;
        dom.expenseAlertBanner.classList.add("is-danger");
        dom.expenseAlertIcon.textContent = "🚨";
        dom.expenseAlertTitle.textContent = "Monthly Budget Exceeded";
        dom.expenseAlertMessage.textContent = `You have spent ${formatINR(
            metrics.totalSpent
        )} (${roundedPct}%) for ${periodLabel}, exceeding your ${formatINR(
            state.monthlyBudget
        )} budget by ${formatINR(overAmount)}.`;
    } else {
        const remaining =
            Math.round((state.monthlyBudget - metrics.totalSpent) * 100) / 100;
        dom.expenseAlertBanner.classList.add("is-warning");
        dom.expenseAlertIcon.textContent = "⚠️";
        dom.expenseAlertTitle.textContent = `Monthly Expense Alert (${roundedPct}% used)`;
        dom.expenseAlertMessage.textContent = `You have reached ${roundedPct}% (${formatINR(
            metrics.totalSpent
        )} of ${formatINR(
            state.monthlyBudget
        )}) for ${periodLabel} — ${formatINR(remaining)} remaining.`;
    }

    dom.expenseAlertBanner.hidden = false;
}

function renderApp() {
    populateMonthFilter();
    syncCategoryFilterUI();

    const monthExpenses = getFilteredExpenses({
        month: state.selectedMonth,
        category: "All",
    });
    const metrics = calculateSpendingMetrics(monthExpenses);

    renderExpenseAlert(metrics);
    renderDashboardSummary(metrics);
    renderCategoryAnalytics(metrics);
    renderDailySummary(metrics);

    const tableExpenses = getFilteredExpenses({
        month: state.selectedMonth,
        category: state.selectedCategory,
    });
    renderExpenseTable(tableExpenses);

    const activeFilters = [];
    if (state.selectedCategory !== "All") {
        activeFilters.push(state.selectedCategory);
    }
    if (state.selectedMonth !== "all") {
        activeFilters.push(formatMonthLabel(state.selectedMonth));
    }
    const filterSuffix =
        activeFilters.length > 0 ? ` (${activeFilters.join(" · ")})` : "";
    dom.historySummaryLabel.textContent = `Showing ${tableExpenses.length} ${
        tableExpenses.length === 1 ? "expense" : "expenses"
    }${filterSuffix}`;
}

/**
 * Mobile Sidebar Navigation Controls
 */
function openSidebar() {
    dom.sidebar.classList.add("is-open");
    dom.sidebarBackdrop.hidden = false;
    dom.openSidebarBtn.setAttribute("aria-expanded", "true");
}

function closeSidebar() {
    dom.sidebar.classList.remove("is-open");
    dom.sidebarBackdrop.hidden = true;
    dom.openSidebarBtn.setAttribute("aria-expanded", "false");
}

function bindEvents() {
    if (dom.themeToggleBtn) {
        dom.themeToggleBtn.addEventListener("click", toggleTheme);
    }

    if (dom.dismissAlertBtn) {
        dom.dismissAlertBtn.addEventListener("click", () => {
            state.dismissedAlertKey = state.currentAlertKey;
            dom.expenseAlertBanner.hidden = true;
        });
    }

    if (dom.alertThresholdInput) {
        dom.alertThresholdInput.addEventListener("change", () => {
            const rawThreshold = Number(dom.alertThresholdInput.value);
            if (!Number.isFinite(rawThreshold) || rawThreshold < 1 || rawThreshold > 100) {
                setFeedback(
                    dom.budgetFeedback,
                    "Alert threshold must be between 1% and 100%.",
                    "error"
                );
                dom.alertThresholdInput.value = String(state.alertThreshold);
                return;
            }
            state.alertThreshold = Math.round(rawThreshold);
            dom.alertThresholdInput.value = String(state.alertThreshold);
            saveAlertThresholdToStorage(state.alertThreshold);
            setFeedback(
                dom.budgetFeedback,
                `Alert threshold set to ${state.alertThreshold}%.`,
                "success"
            );
            renderApp();
        });
    }

    dom.openSidebarBtn.addEventListener("click", openSidebar);
    dom.closeSidebarBtn.addEventListener("click", closeSidebar);
    dom.sidebarBackdrop.addEventListener("click", closeSidebar);

    dom.navLinks.forEach((link) => {
        link.addEventListener("click", () => {
            dom.navLinks.forEach((item) => item.classList.remove("active"));
            link.classList.add("active");
            if (window.innerWidth <= 900) {
                closeSidebar();
            }
        });
    });

    dom.budgetForm.addEventListener("submit", (event) => {
        event.preventDefault();
        const rawValue = dom.budgetInput.value.trim();
        if (rawValue === "") {
            setFeedback(
                dom.budgetFeedback,
                "Please enter a monthly budget amount.",
                "error"
            );
            return;
        }
        const parsed = Number(rawValue);
        if (!Number.isFinite(parsed) || parsed < 0) {
            setFeedback(
                dom.budgetFeedback,
                "Enter a valid non-negative amount.",
                "error"
            );
            return;
        }
        const normalizedBudget = Math.round(parsed * 100) / 100;
        let normalizedThreshold = state.alertThreshold;
        if (dom.alertThresholdInput) {
            const rawThreshold = Number(dom.alertThresholdInput.value);
            if (!Number.isFinite(rawThreshold) || rawThreshold < 1 || rawThreshold > 100) {
                setFeedback(
                    dom.budgetFeedback,
                    "Alert threshold must be between 1% and 100%.",
                    "error"
                );
                return;
            }
            normalizedThreshold = Math.round(rawThreshold);
            dom.alertThresholdInput.value = String(normalizedThreshold);
        }

        state.monthlyBudget = normalizedBudget;
        state.alertThreshold = normalizedThreshold;
        const savedBudget = saveBudgetToStorage(normalizedBudget);
        const savedThreshold = saveAlertThresholdToStorage(normalizedThreshold);

        if (savedBudget && savedThreshold) {
            setFeedback(
                dom.budgetFeedback,
                normalizedBudget > 0
                    ? `Budget saved: ${formatINR(normalizedBudget)} (alert at ${normalizedThreshold}%)`
                    : "Monthly budget cleared.",
                "success"
            );
        } else {
            setFeedback(
                dom.budgetFeedback,
                "Unable to save budget settings to localStorage.",
                "error"
            );
        }
        renderApp();
    });

    dom.expenseForm.addEventListener("submit", (event) => {
        event.preventDefault();
        const added = addExpense({
            item: dom.itemInput.value,
            amount: dom.amountInput.value,
            category: dom.categoryInput.value,
            date: dom.dateInput.value,
        });
        if (added) {
            dom.itemInput.value = "";
            dom.amountInput.value = "";
            dom.itemInput.focus();
        }
    });

    dom.monthFilter.addEventListener("change", () => {
        state.selectedMonth = dom.monthFilter.value || "all";
        renderApp();
    });

    dom.filterPillButtons.forEach((pill) => {
        pill.addEventListener("click", () => {
            state.selectedCategory = pill.dataset.category || "All";
            renderApp();
        });
    });

    dom.showAllBtn.addEventListener("click", () => {
        state.selectedCategory = "All";
        state.selectedMonth = "all";
        renderApp();
    });

    dom.exportJsonBtn.addEventListener("click", exportExpensesToJSON);
    dom.importJsonInput.addEventListener("change", (event) => {
        const [file] = event.target.files || [];
        importExpensesFromFile(file);
    });
    dom.clearAllBtn.addEventListener("click", requestClearAllExpenses);

    dom.modalCancelBtn.addEventListener("click", closeConfirmModal);
    dom.modalConfirmBtn.addEventListener("click", () => {
        if (typeof state.pendingConfirmAction === "function") {
            state.pendingConfirmAction();
        }
        closeConfirmModal();
    });

    dom.confirmModal.addEventListener("click", (event) => {
        if (event.target === dom.confirmModal) {
            closeConfirmModal();
        }
    });

    document.addEventListener("keydown", (event) => {
        if (event.key === "Escape" && !dom.confirmModal.hidden) {
            closeConfirmModal();
        }
    });
}

function initApp() {
    applyTheme(loadThemeFromStorage());
    state.expenses = loadExpensesFromStorage();
    state.monthlyBudget = loadBudgetFromStorage();
    state.alertThreshold = loadAlertThresholdFromStorage();
    if (state.monthlyBudget > 0) {
        dom.budgetInput.value = String(state.monthlyBudget);
    }
    if (dom.alertThresholdInput) {
        dom.alertThresholdInput.value = String(state.alertThreshold);
    }
    dom.dateInput.value = getTodayDateString();
    bindEvents();
    renderApp();
}

document.addEventListener("DOMContentLoaded", initApp);
