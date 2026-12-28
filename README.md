# TraiOo Finance Tracker

**Know where your money goes.**

TraiOo Finance is an original, local-first personal finance dashboard for recording income, tracking expenses and planning category budgets. Its visual language pairs a restrained monochrome foundation with soft glass-inspired surfaces, responsive layouts and light/dark appearance.

> **Privacy note:** This application stores data in the current browser's local storage. It does not connect to banks, send transactions to a server, encrypt the ledger, or synchronize between devices. It is a personal record-keeping tool, not a banking service.

## Features

| Feature | Included in v1.0 |
| --- | --- |
| Overview | Monthly income, expenses, net cash flow, six-month chart, top spending categories |
| Transactions | Add, edit, delete, search and filter by income/expense and date |
| Monthly budgets | Set, edit and remove category limits; see spent, remaining and over-budget amounts |
| Currency | EGP by default; choose from 12 supported currencies for a new ledger |
| Data portability | JSON backup/restore and CSV transaction export |
| Appearance | Responsive desktop/mobile layout, light and dark themes |
| Demo | Optional clearly identified fictional records for exploring the interface |

The net cash flow indicator is monthly income minus monthly expenses; it is not a bank balance. Currency is fixed while transactions or budgets exist. The app does not perform exchange-rate conversion.

## Getting started

The application uses plain HTML, CSS, and JavaScript modules. No application dependencies, database, account, build step, or API keys are required.

Requirements for local development: Node.js 18 or newer.

```bash
git clone https://github.com/YOUR_USERNAME/traioo-finance-tracker.git
cd traioo-finance-tracker
npm start
```

Open [http://127.0.0.1:4173](http://127.0.0.1:4173).

Start with an empty ledger or click **Load demo** to explore fictional data. Use Settings to export a backup or clear the demo before entering real transactions.

Do not open `index.html` directly via a file URL: JavaScript modules require an HTTP server.

## Publish on GitHub

1. Create a new GitHub repository named `traioo-finance-tracker`. Do not initialize it with a README if you will push the supplied files.
2. Extract the supplied project ZIP, open its project folder in a terminal, and run:

```bash
git init -b main
git add .
git commit -m "Initial release of TraiOo Finance Tracker"
git remote add origin https://github.com/YOUR_USERNAME/traioo-finance-tracker.git
git push -u origin main
```

Replace `YOUR_USERNAME` with your GitHub username. GitHub may prompt you to authenticate; never commit credentials or personal backups.

### Host the web app on GitHub Pages

For a repository that supports Pages, open **Settings → Pages**, choose **Deploy from a branch**, select the **main** branch and **/ (root)**, then save. GitHub will provide the deployed address after publishing.

The usual project-site address is:

```text
https://YOUR_USERNAME.github.io/traioo-finance-tracker/
```

A standard GitHub Pages deployment is public, even when a supported plan permits publishing from a private repository. See [GitHub's Pages publishing documentation](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site). Anyone with access to the deployed site can use their own local ledger. The published app itself is not password-protected; records never form part of the repository unless someone manually commits a backup or other data file. Keep financial backups out of Git and avoid hosting other untrusted scripts on the same browser origin.

## Testing

```bash
npm test
```

The dependency-free Node test suite checks decimal/currency handling, monthly aggregation, budget arithmetic, backup schema validation, duplicate rejection, filters, CSV safety and month rollover. GitHub Actions runs this suite on pushes and pull requests.

An optional browser smoke script is supplied to exercise the interface. With the development server running in another terminal:

```bash
npm install --no-save --package-lock=false playwright
npx playwright install chromium
node scripts/browser-smoke.cjs
```

See [the manual smoke checklist](docs/TESTING.md) for additional verification. A real-browser run was not possible in the initial build environment because its Chromium binary was missing.

## Project structure

```text
traioo-finance-tracker/
├── index.html               # Application shell
├── icon.svg                 # Original TraiOo favicon
├── src/
│   ├── app.js               # Interface, events and local storage
│   ├── finance.js           # Data validation and finance calculations
│   └── styles.css           # Responsive UI and themes
├── tests/finance.test.js    # Automated unit tests
├── scripts/browser-smoke.cjs # Optional browser smoke test
├── docs/TESTING.md          # Manual verification guide
├── server.mjs               # Local development server
├── .github/workflows/ci.yml # Automated test workflow
├── package.json
├── CHANGELOG.md
├── ROADMAP.md
├── SECURITY.md
└── LICENSE
```

## Technology

- HTML5, CSS, and modern JavaScript modules
- LocalStorage, Web APIs, and integer minor-unit money arithmetic
- Node.js built-in test runner
- GitHub Actions and GitHub Pages compatible structure

## Data and limitations

Use the app in one active browser tab at a time. Clearing browsing data, changing origins or using private browsing can cause loss of local records. Export periodic JSON backups, store them securely, and test restoration. CSV exports are intended for analysis, not restoration. There is no encrypted database, multi-user authentication, cloud sync, automatic reconciliation, account balance tracking, or credit-card integration.

## Roadmap

See [ROADMAP.md](ROADMAP.md). Planned features are ideas, not released functionality.

## License & author

MIT License — see [LICENSE](LICENSE).

Created for **Marwan TraiOo**.
