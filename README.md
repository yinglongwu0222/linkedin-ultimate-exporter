<div align="center">

<img src="./assets/banner.svg" alt="LinkedIn Ultimate Exporter" width="100%" />

<br />

# LinkedIn Ultimate Exporter

**Stop uploading LinkedIn's broken 2-column official PDFs or blurry full-page screenshots to ChatGPT, Claude, and Gemini.**

AI-Ready Profile & Job Intelligence Suite · Dual-Stack SDUI + Classic PVS + Voyager URN Fusion · Single-Column Vector PDF · YAML Markdown · Typed JSON · Multi-Entity AI Dossier Vault

<br />

[![Install Userscript](https://img.shields.io/badge/⚡_One--Click_Install-v2.0.1-0a66c2?style=for-the-badge&logo=tampermonkey&logoColor=white)](https://raw.githubusercontent.com/yinglongwu0222/linkedin-ultimate-exporter/main/linkedin-ultimate-exporter.user.js)
&nbsp;
[![Dual-Stack LinkedIn UI](https://img.shields.io/badge/LinkedIn_UI-SDUI_(Flagship)_%2B_Classic_PVS-10b981?style=for-the-badge)](#-core-capabilities)
&nbsp;
[![License](https://img.shields.io/badge/License-Non--Commercial_Open_Source-f59e0b?style=for-the-badge)](#-license--non-commercial-terms)
&nbsp;
[![Zero Dependencies](https://img.shields.io/badge/Zero_Dependencies-Pure_DOM-38bdf8?style=for-the-badge)](#)

<br />

[✨ Why This Exists](#-why-this-exists) ·
[🚀 30-Second Install](#-30-second-install) ·
[🧠 Core Capabilities](#-core-capabilities) ·
[🤖 AI Workflow Recipes](#-ai-workflow-recipes) ·
[⌨️ Hotkeys & Controls](#-keyboard-shortcuts--controls) ·
[🛡️ Safety & Privacy](#-account-safety--privacy-architecture) ·
[⚖️ Non-Commercial License](#-license--non-commercial-terms)

</div>

---

## 🎯 Why This Exists

Whether you are researching interviewers before a final round, benchmarking candidates, tailoring a resume against a target job description, or preparing high-conversion networking outreach, **LinkedIn's built-in export tools actively fight AI workflows**:

- **LinkedIn's official "Save to PDF"** omits full **Skills** (only keeps Top 3), drops **Projects**, **Recommendations**, **Publications**, **Patents**, **Courses**, **Volunteering**, **Featured** links, and **Activity** — and wraps everything into a **broken 2-column layout** that causes LLM PDF parsers to interleave left-sidebar labels right through the middle of work-history sentences.
- **Full-page screenshot extensions** produce multi-megabyte image PDFs with collapsed `"…see more"` text, dark-mode backgrounds, right-rail `"People also viewed"` clutter, and blurry OCR errors.
- **LinkedIn job pages** have no export button at all — forcing you to manually click `"See more"`, copy-paste messy descriptions, and lose Hiring Team links, compensation pills, and `"About the company"` context.

**LinkedIn Ultimate Exporter turns any LinkedIn Profile (`/in/...`) or Job Posting (`/jobs/...`) into a publication-grade, LLM-optimized intelligence dossier in a single click — completely locally inside your browser.**

| Dimension | LinkedIn Official "Save to PDF" | Screenshot / Basic Scrapers | ⚡ LinkedIn Ultimate Exporter v2.0 |
| :--- | :--- | :--- | :--- |
| **Supported Entities** | Profiles only (no Jobs) | Visual dump only | **Full Person Profiles (`/in/`) + Full Job Postings (`/jobs/`) + Multi-Entity Dossiers** |
| **Profile Completeness** | Top 3 skills only; drops Projects, Recommendations, Publications, Featured, Activity | Captures only collapsed visible fold | **All 18 sections + Progressive Lazy Hydration + Auto-Expand + Contact Info + Voyager Truncation Recovery** |
| **Frontend Compatibility** | Server template | Breaks on obfuscated classes | **Triple-Layer Hybrid: Classic PVS + Modern SDUI (`flagship-web`) + Passive Voyager / Tetris Card URN Store** |
| **PDF Quality** | Broken 2-column layout interleaves text in LLMs | Blurry rasterized images / dark-mode bleed | **Single-Column Executive Vector PDF (A4 / Letter) · Selectable Text · KPI Strip · Anti-Orphan Headings** |
| **AI-Native Formats** | PDF only | Image / raw text dump | **AI Markdown (YAML Frontmatter + Prompt Presets) · Typed JSON Schema v2 · 1-Click Copy for AI with Token Estimate** |
| **Deterministic Analytics** | None (LLMs miscalculate dates & overlaps) | None | **Deduplicated Net Experience · Promotion Detection · Career Gaps · Skill Evidence Matrix · Job Tool Signals** |
| **Interview War-Room Pack** | One person at a time | Manual copy-paste | **Local Capture Vault: bundle 1 Job JD + N Interviewers into 1 unified Cross-Referenced AI Dossier** |
| **CSP, Privacy & Safety** | — | External servers / aggressive scraping / `innerHTML` | **100% Pure DOM (`zero innerHTML / zero eval`) · 100% Local Storage · HTTP 429/999 Circuit Breaker** |

---

## ⚙️ Architecture Overview

```mermaid
flowchart LR
    A["LinkedIn Page<br/>/in/* Profile or /jobs/* Posting"] --> B["Layer 1: Passive Read-Only Sniffer<br/>(document-start fetch/XHR + bpr-guid + JSON-LD)"]
    A --> C["Layer 2: Dual-Stack DOM Engine<br/>(Progressive Scroll + Safe Expand + PVS & SDUI)"]
    A --> D["Layer 3: Stealth Contact Overlay<br/>& Paced Voyager Truncation Recovery"]
    B & C & D --> E["URN-Scoped Multi-Source Fusion Merger<br/>(Zero Cross-Profile Leakage + Completeness Audit)"]
    E --> F["Deterministic Intelligence Engine<br/>(Interval-Merged Tenure · Promotions · Gaps · Skill Matrix)"]
    F --> G{"4 Export Engines + Local Vault"}
    G --> H["Clean Single-Column<br/>Vector PDF (A4/Letter)"]
    G --> I["YAML-Frontmatter<br/>AI Markdown (.md)"]
    G --> J["Typed Schema v2<br/>Structured JSON (.json)"]
    G --> K["1-Click Copy for AI<br/>(+ Prompt Presets & Token Est.)"]
    G --> L["Capture Vault<br/>(1 Job + N Profiles -> Unified Dossier)"]
```

---

## 🧠 Core Capabilities

### 1. 🔬 Triple-Layer Hybrid Extraction (Zero Blind Spots)
- **Dual-Stack DOM Compatibility**: Seamlessly parses both LinkedIn's **Classic Artdeco / PVS** DOM (`#experience`, `.pvs-list`, `span[aria-hidden="true"]`) and LinkedIn's **2025–2026 Modern SDUI / Flagship-Web** DOM (`componentkey="com.linkedin.sdui.profile.*"`, `[data-testid="expandable-text-box"]`, obfuscated class names, `<h2>` top cards) — plus handles exports triggered directly on `/details/*` subpages.
- **Zero Screen-Reader Duplication**: Intelligently ignores `.visually-hidden`, `.a11y-text`, `.sr-only`, and expand/collapse buttons so extracted text never suffers from LinkedIn's classic doubled-title bug.
- **Multi-Role Promotion Unwrapping**: Automatically detects grouped multi-role company cards (e.g., *Analyst → Associate → Vice President* at the same firm), preserving per-role dates, locations, descriptions, and role-attached skills while linking them under one organization track.
- **Progressive Lazy Hydration & Safe Auto-Expand**: Smoothly scrolls down long profiles to hydrate lazy-loaded SDUI sections (then restores your exact scroll position), clicks all in-section `"…see more"` buttons without touching Follow/Connect/Navigation links, and strictly excludes right-rail noise (*"People also viewed"*, *"More profiles for you"*, ads).
- **Stealth Contact Info Harvester**: Optionally reads LinkedIn's native Contact Info overlay (Email, Websites, Phone, X/Twitter, Birthday, Connected Since) in ~250ms with zero jarring modal flash, then dismisses cleanly.
- **Paced Truncation Recovery & Tetris Card Ingestion**: Passively indexes LinkedIn's normalized Voyager URN graph AND modern `voyagerIdentityDashProfileCards` (`tetris.Card`) GraphQL payloads (strictly isolated per profile URN — zero cross-profile leakage). When Deep mode detects truncated sections (*"Show all 45 skills"*, *"Show all 11 experiences"*), it performs gentle, jittered, circuit-breaker-protected recovery to capture the complete dataset — and prints an honest **Data Completeness & Provenance Audit** so your AI never hallucinates about missing sections.

### 2. 📊 Deterministic Career & Role Intelligence (Built for LLMs)
LLMs notoriously stumble on date arithmetic, overlapping internships, and verifying whether a listed skill was actually used in a role. LinkedIn Ultimate Exporter computes exact analytics locally in milliseconds before export:
- **Interval-Merged Net Experience**: Deduplicates overlapping concurrent roles (e.g., working student + research assistant) and reports both **Net Total Experience** and **Overlap Deduplicated**!
- **Tenure & Velocity Metrics**: Current role tenure, current company tenure, average company tenure, longest organization tenure, **Detected Internal Promotions** (chronological progression chains), factual **Career Gaps (> 3 months)**, and **Seniority Calibration**.
- **Skill Evidence Matrix**: Cross-references every skill in the Skills section against actual Experience descriptions, role-attached skills, Projects, and Certifications — separating **`Role-Verified`** skills (with mention counts & endorsements) from **`Listed-Only`** skills.
- **Multilingual Date & Section Engine**: Accurately parses LinkedIn pages viewed in **10+ languages** (English, German, Chinese, French, Spanish, Portuguese, Italian, Dutch, Japanese, Korean) into crisp, unified English output.

### 3. 💼 Supercharged Job Posting Extractor
Upgrades basic job-description printing into full recruiting intelligence:
- Works across split-pane job search (`/jobs/search/?currentJobId=...`), collections/saved jobs, and direct `/jobs/view/<id>/` pages in both Classic and SDUI layouts.
- Captures **Company Name & URL**, **Location**, normalized **Workplace Mode** (`Remote` / `Hybrid` / `On-site`), **Employment Type**, **Seniority**, **Salary / Compensation**, **Posted Date & Applicants**, **Apply Channel** (`Easy Apply` vs External), **LinkedIn Skills Pills**, **Hiring Team** (Recruiter / Job Poster name, headline, badge, and clickable LinkedIn profile URL!), **"About the Company"** overview, and **100% Verbatim Job Description** with anti-orphan subheading protection.
- Runs an automated **Role Signal Scanner** surfacing detected tools/credentials (`Python`, `SQL`, `Excel`, `CFA`, `AWS`, `React`, etc.), stated years of experience, degree signals, and required languages.

### 4. 📄 Four Output Engines + Multi-Entity Capture Vault
- **Clean Vector PDF (`.pdf`)**: Single-column executive typography on **A4** or **US Letter** (3 density presets: `Executive`, `Compact`, `Spacious`), selectable text, KPI summary strip, role-verified skill chips, clean tables, clickable links, zero dark-mode artifacts, and `break-after: avoid` anti-orphan headings.
- **AI-Ready Markdown (`.md`)**: Clean YAML frontmatter (native Obsidian/Notion compatibility), semantic heading hierarchy, structured tables, and selectable **AI Analysis Prompt Presets**.
- **Typed JSON Schema v2 (`.json`)**: Clean, deterministic machine-readable JSON ready for Python pipelines, RAG vector stores, or custom agents.
- **1-Click Copy for AI (Clipboard)**: Copies complete AI-Ready Markdown with live character & estimated LLM token counts. **Right-click `Copy AI`** on the floating dock to pick any AI Prompt Preset on the fly!
- **Local Capture Vault & Dossier Bundler (`Alt + L`)**: Automatically archives every captured Profile & Job locally (searchable, filterable, CSV summary export, full JSON backup & restore). Select **1 Job Posting + multiple Interviewers / Hiring Managers** → click **Export Dossier** (`Copy` / `MD` / `PDF` / `JSON`) to generate a single cross-referenced **Unified Interview War-Room Pack**!

---

## 🤖 AI Workflow Recipes

| Workflow | Recommended Action | Built-in Prompt Preset |
| :--- | :--- | :--- |
| **Interviewer Prep** | Open interviewer's `/in/` profile → Right-click **`Copy AI`** → Paste into ChatGPT/Claude/Gemini | `Interview Prep — Analyze Interviewer` |
| **Full Interview Loop War-Room** | Export the **Job Posting** + all **2–4 Interviewers** → Open **Vault (`Alt+L`)** → Select all → **`Copy Dossier`** | `Combined Interview Pack (Job + People)` |
| **Resume & Cover Letter Tailoring** | Open target `/jobs/` listing → Click **`Copy AI`** or **`Job MD`** | `Job Fit & Resume Tailoring` |
| **Networking & Referral Outreach** | Open alumni / hiring manager `/in/` profile → Right-click **`Copy AI`** | `Cold Outreach & Networking Strategy` |
| **Candidate / Peer Benchmarking** | Open `/in/` profile → Download **`Profile MD`** or **`Profile JSON`** | `Candidate / Peer Benchmark` |
| **Archival / Sharing / NotebookLM** | Click **`Profile PDF`** or **`Job PDF`** | Single-Column Vector PDF |

---

## 🚀 30-Second Install

### Prerequisites
Install [Tampermonkey](https://www.tampermonkey.net/) or [Violentmonkey](https://violentmonkey.github.io/) in Chrome, Edge, Arc, Brave, Firefox, or Safari.

### Option 1: One-Click Install *(Recommended — Automatic Updates)*
Click the link below and hit **Install** in your userscript manager:

👉 **[⚡ Install linkedin-ultimate-exporter.user.js (v2.0.1)](https://raw.githubusercontent.com/yinglongwu0222/linkedin-ultimate-exporter/main/linkedin-ultimate-exporter.user.js)**

### Option 2: Manual Install
1. Open [`linkedin-ultimate-exporter.user.js`](./linkedin-ultimate-exporter.user.js) and copy the full source.
2. Open your Tampermonkey Dashboard → **Create a new script** → Paste → **Save (`Ctrl+S` / `Cmd+S`)**.
3. Open or refresh any LinkedIn Profile (`/in/...`) or Job Posting (`/jobs/...`).

---

## ⌨️ Keyboard Shortcuts & Controls

All hotkeys automatically ignore text inputs, search bars, and messaging boxes:

| Shortcut | Action |
| :--- | :--- |
| **`Alt + Shift + P`** | Export Clean Single-Column Vector PDF |
| **`Alt + Shift + M`** | Download AI-Ready Markdown (`.md`) |
| **`Alt + Shift + J`** | Download Structured JSON Schema v2 (`.json`) |
| **`Alt + Shift + C`** | Copy AI-Ready Markdown to Clipboard (with token estimate) |
| **`Alt + L`** | Open / Close 4-Tab Export Hub & Capture Vault |
| **`Right-Click "Copy AI"`** | Open Quick AI Prompt Preset Popover on the Floating Dock |
| **`Esc`** | Close Hub Modal / Prompt Popover |

> **Tip**: The bottom-right floating dock is **draggable** (position saved automatically), **auto-adapts to LinkedIn Light & Dark modes**, and can be set to `Smart`, `Focused (Profile & Job only)`, `Always`, or `Hidden (Hotkeys & Menu only)` inside **Settings**.

---

## 🛡️ Account Safety & Privacy Architecture

- **100% Local Execution & Zero Telemetry**: Your exported profiles, job descriptions, Vault archive, and settings never leave your browser. Zero external API calls, zero analytics, zero third-party CDNs.
- **Passive Read-Only Sniffing**: Passive network observation clones responses LinkedIn already sends to your browser — adding **zero** extra network requests while browsing.
- **Paced Enrichment & Circuit Breaker**: Optional Deep Mode truncation enrichment runs **only** when you explicitly click Export, targets only truncated sections with humanized randomized jitter (`480–740ms`), caps subpage fetches tightly, and **automatically trips a 5-minute circuit breaker** if LinkedIn ever returns HTTP `429`, `999`, or `403` (gracefully completing the export from Live DOM). Prefer zero extra requests at all times? Switch Capture Depth to **`Fast Current View`** in 1 click.
- **Zero-`innerHTML` CSP & Trusted Types Safety**: Every floating control, modal, SVG icon, and PDF print iframe document is constructed exclusively with pure DOM primitives (`document.createElement`, `document.createElementNS`, `createTextNode`). Zero `innerHTML`, zero `eval`.

---

## ⚖️ License & Non-Commercial Terms

This project is released under a **Non-Commercial Open Source License** — free to use, study, fork, and share for **personal, educational, and research purposes**, while strictly prohibiting commercial resale, paid recruiting/scraping SaaS repackaging, or paywalled redistribution.

See [`LICENSE`](./LICENSE) for full terms.
