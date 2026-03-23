# PostgreSQL Client — Electron Desktop App

A lightweight, dark-themed desktop PostgreSQL client built with **Electron**, **React**, **TypeScript**, and **Vite**. It provides a clean query editor, a schema browser, and optional AI-powered SQL assistance via [DeepInfra](https://deepinfra.com/).

![Tech Stack](https://img.shields.io/badge/Electron-34-47848F?logo=electron&logoColor=white)
![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5.7-3178C6?logo=typescript&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-node--pg-4169E1?logo=postgresql&logoColor=white)

---

## Features

- **Connection Manager** — Save, edit, clone, and delete multiple PostgreSQL connections. Test connectivity before committing.
- **Schema Browser** — Sidebar tree view that groups tables by schema. Click any table to generate a `SELECT * … LIMIT 100` query.
- **Query Editor** — Monospace editor with keyboard shortcut support (F5 / Ctrl+Enter to execute). Highlight a portion of text to execute only the selection.
- **Results & Messages Tabs** — View query results in a scrollable grid with row numbers, or switch to the messages tab for execution history. Export results to CSV.
- **Resizable Panels** — Drag the sidebar and editor/results dividers to your preferred layout.
- **AI Chat** — Conversational assistant that can translate natural language into PostgreSQL, convert from other SQL dialects, explain queries, and suggest optimisations (requires a DeepInfra API key).
- **AI Wizard** — One-click rewrite: fixes syntax errors, converts dialect, and optimises the current query in-place.
- **Persistent Settings** — Connections and API keys are stored in the Electron `userData` directory as JSON.

---

## Prerequisites

| Requirement | Version |
|-------------|---------|
| [Node.js](https://nodejs.org/) | 18 or later |
| [npm](https://www.npmjs.com/) | 9 or later |
| A running PostgreSQL server | Any supported version |

---

## Getting Started

```bash
# 1. Clone the repository
git clone https://github.com/judgewest2000/PostGreSqlClientElectron.git
cd PostGreSqlClientElectron

# 2. Install dependencies
npm install

# 3. Start the app in development mode
npm run electron:dev
```

The Vite dev server starts on `http://localhost:5173` and Electron opens a window pointed at it with DevTools enabled.

---

## Scripts

| Script | Description |
|--------|-------------|
| `npm run dev` | Start the Vite dev server only (no Electron) |
| `npm run build` | Type-check and build the React frontend + Electron main process |
| `npm run preview` | Preview the production Vite build locally |
| `npm run electron:dev` | Start both Vite and Electron in development mode |
| `npm run electron:build` | Build the frontend, compile the Electron code, and package with electron-builder |

---

## Project Structure

```
PostGreSqlClientElectron/
├── electron/                   # Electron main process (Node.js)
│   ├── main.ts                 # App entry point, window creation, IPC handlers
│   ├── preload.ts              # Context bridge exposing safe APIs to the renderer
│   ├── models/
│   │   └── appSettings.ts      # Settings persistence (JSON in userData)
│   └── services/
│       ├── databaseService.ts  # PostgreSQL connection & query execution (node-pg)
│       └── aiTranslationService.ts  # DeepInfra chat completion integration
├── src/                        # React renderer process
│   ├── main.tsx                # React entry point
│   ├── App.tsx                 # Root component — layout, state, logic
│   ├── types.ts                # Shared TypeScript interfaces & window.api typing
│   ├── components/
│   │   ├── AiAssistDialog.tsx  # Conversational AI chat dialog
│   │   ├── AiWizardDialog.tsx  # One-click query rewrite dialog
│   │   ├── ConnectionDialog.tsx # New / edit connection form
│   │   ├── QueryEditor.tsx     # SQL textarea with keyboard shortcuts
│   │   ├── ResultsPanel.tsx    # Data grid + messages tabs
│   │   ├── SettingsDialog.tsx  # DeepInfra API key & model configuration
│   │   ├── Sidebar.tsx         # Connections list + schema tree
│   │   ├── StatusBar.tsx       # Bottom status bar
│   │   └── Toolbar.tsx         # Top toolbar buttons
│   └── styles/
│       └── global.css          # Full application stylesheet (dark theme)
├── index.html                  # Vite HTML entry point
├── vite.config.ts              # Vite configuration
├── tsconfig.json               # TypeScript config (React / renderer)
├── tsconfig.electron.json      # TypeScript config (Electron main process)
└── package.json
```

---

## AI Features (Optional)

The AI Chat and AI Wizard features require a **DeepInfra API key**:

1. Open **Settings** (⚙ button in the toolbar).
2. Paste your DeepInfra API key.
3. Optionally change the model (default: `meta-llama/Llama-3.3-70B-Instruct-Turbo`).

The AI is schema-aware — when connected to a database it sends table/column metadata as context so it can generate accurate queries for your schema.

---

## Building for Distribution

```bash
npm run electron:build
```

This produces platform-specific installers in the `dist/` folder using [electron-builder](https://www.electron.build/). Edit the `build` section of `package.json` to customise app ID, icons, targets, etc.

---

## License

This project does not currently specify a license. Contact the repository owner for usage terms.
