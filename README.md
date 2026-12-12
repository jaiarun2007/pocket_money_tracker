# Monthly Pocket-Money & Expense Splitter

A lightweight, frontend-only expense tracker and budget dashboard built for college students using **HTML5**, **CSS3**, **Vanilla JavaScript**, and **JSON**.

## Tech Stack

- **HTML5** — Semantic dashboard layout (`index.html`)
- **CSS3** — Responsive light/dark theme UI (`data-theme`), CSS `conic-gradient` donut chart, progress bars, and daily summary charts (`style.css`)
- **Vanilla JavaScript** — Expense CRUD, filtering, analytics, validation, and `localStorage` persistence (`script.js`)
- **JSON** — Client-side persistence (`JSON.stringify()` / `JSON.parse()`) and `expenses.json` import/export

No backend server, database, or external framework is required.

## Features

- **Add Expenses**: Record daily expenses with item name, amount in Indian Rupees (`₹`), category (`Food`, `Travel`, `Education`, `Shopping`, `Entertainment`, `Other`), and date (`YYYY-MM-DD`), with automatic unique ID generation and input validation.
- **Monthly Budget & Dashboard**: Configure your monthly pocket-money budget and view total spending, remaining pocket money with status indicators (`Not Set`, `On Track`, `Near Limit`, `Over Budget`), transaction count, average spend, and highest spending category in real time.
- **Monthly Expense Alert**: Set a custom alert threshold percentage (default `80%`, persisted in `pocket_money_alert_threshold_v1`) to display a dismissible warning banner when spending reaches the threshold and a critical alert when the budget is exceeded.
- **Filtering**: Filter expenses by category pills (`All`, `Food`, `Travel`, `Education`, `Shopping`, `Entertainment`, `Other`) and by month (`All Months` or any recorded month), or reset with **Show All**.
- **Monthly Analytics**: CSS `conic-gradient` category donut chart, category-wise breakdown bars, budget utilization progress bar, and a daily spending summary bar chart.
- **Delete with Confirmation**: Remove individual expenses or clear all records via a confirmation modal with immediate dashboard and storage updates.
- **Light & Dark Mode**: Toggle between light and dark themes from the top bar, saved automatically in `localStorage` (`pocket_money_theme_v1`).
- **JSON Persistence & Backup**: Automatically saves expenses (`pocket_money_expenses_v1`) and budget (`pocket_money_budget_v1`) in browser `localStorage`, and supports exporting `expenses.json` or importing validated JSON files.

## JSON Record Format

Each expense record is stored in the following JSON structure:

```json
{
  "id": "exp-1765518347123-abc12",
  "item": "Bus Ticket",
  "amount": 30,
  "category": "Travel",
  "date": "2026-12-12"
}
```

## Folder Structure

```text
pocket_money/
├── index.html      # Dashboard layout, alert banner, theme toggle, and modal markup
├── style.css       # Responsive light/dark theme styles, alert banner, charts, and modal
├── script.js       # Expense CRUD, filters, analytics, alerts, theme, and localStorage persistence
├── expenses.json   # Initial empty JSON array ([]) template for import/export
└── README.md       # Project documentation
```

## Browser Storage Keys

All user data is serialized with `JSON.stringify()` and restored with `JSON.parse()` in browser `localStorage`:

- `pocket_money_expenses_v1` — Array of expense records
- `pocket_money_budget_v1` — Configured monthly pocket-money budget
- `pocket_money_alert_threshold_v1` — Monthly expense alert threshold percentage (default `80`)
- `pocket_money_theme_v1` — Selected UI theme (`"light"` or `"dark"`)

## Getting Started

1. Open `index.html` directly in any modern web browser.
2. Enter your monthly pocket-money budget and optional **Alert at (%)** threshold in the sidebar, then click **Save**.
3. Use the **Add Expense** form to log daily expenses.
4. Use the **Month** selector, **Category** filter pills, and the top-bar **Dark / Light** toggle to customize your view.
5. Use **Export expenses.json** or **Import JSON File** in **JSON Data Management** to back up or restore your records.
