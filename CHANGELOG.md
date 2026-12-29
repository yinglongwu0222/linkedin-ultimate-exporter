# Changelog

## v2.2.0 (2026-12-29)
- **On-Demand GitHub Update Check**:
  - Added a bilingual userscript menu command (`🔄 Check for Updates` / `🔄 检查更新`) that checks `raw.githubusercontent.com` strictly on user request (zero background network traffic) and offers one-click update launch via your userscript manager when a newer release is available.

## v2.1.1 (2026-12-28)
- **Platform-First UI Locale & Content-Language-Matched Exports**:
  - Updated `Auto` UI mode to prioritize LinkedIn's displayed page language (`<html lang>` → locale `<meta>` / LinkedIn `lang` cookie → OS/browser `navigator.languages` fallback), with a live `<html lang>` `MutationObserver` and SPA route locale sync while retaining manual `English` / `简体中文` UI overrides.
  - Decoupled exported document language (Markdown templates, Vector PDF headers/KPIs/dates, and AI Prompt Presets) from the script's UI/OS language: each Profile, Job Posting, and Multi-Entity Dossier now automatically matches the language of the actual LinkedIn content itself (`resolveRecordContentLocale`, with Japanese Kana & Korean Hangul exclusion and weighted CJK/Latin ratio scoring for bilingual tech resumes), eliminating mixed-language output when viewing English LinkedIn pages on a Chinese OS (and vice versa).
  - Kept `SCHEMA_VERSION = '2.0.0'` JSON schema keys, YAML frontmatter keys, CSV exports, and all 10-language LinkedIn DOM/Voyager capture logic 100% unchanged.

## v2.1.0 (2026-12-27)
- **Unified EN/ZH Bilingual Interface (System Default)**:
  - Added a complete English & Simplified Chinese (`I18N`) engine with `uiLang: 'auto'` defaulting to the OS/browser preferred language (`navigator.languages` / `navigator.language`, ignoring LinkedIn's page `lang`) and reactive `languagechange` updates.
  - Added an in-Hub **Interface Language** segmented switcher (`Auto` / `English` / `简体中文`) inside **Settings**, live-refreshing the Floating Dock, 4-Tab Export Hub (preserving open state & active tab), AI Prompt Preset popover & headers, Live Toasts, diagnostics, and cross-tab sessions via `GM_addValueChangeListener`.
  - Added localized userscript metadata (`@name:zh-CN`, `@name:zh`, `@description:zh-CN`, `@description:zh`) and `@grant GM_unregisterMenuCommand` for live Tampermonkey menu re-registration on language switches.
  - Preserved `SCHEMA_VERSION = '2.0.0'` JSON schema keys, YAML frontmatter keys, 10-language LinkedIn DOM scrapers, passive Voyager URN sniffer, anti-navigation click firewall, and 100% pure-DOM CSP/TrustedTypes safety.

## v2.0.1 (2026-12-20)
- **Critical Anti-Navigation Click Firewall Fix**: Eliminated a bug where clicking Export on certain Job Postings or Profiles could accidentally click an expander nested inside a Company Updates / Activity card (or `.jobs-company__footer-button`) and navigate the page to a company's posts feed before export completed.
  - **Strict Safe-Expander Whitelist (`isSafeInlineExpander`)**: Never clicks `<a>`, descendants of `a[href]` / `[role="link"]` / `<article>` / `[role="article"]`, dropdown triggers (`aria-haspopup`), `.jobs-company__footer-button`, or anything inside Activity / Feed / Company Updates / Featured cards.
  - **Strict Section Scoping**: Job expansion is strictly scoped to the Job Description (`About the job`) container; Profile expansion is strictly whitelisted to safe prose sections (`About`, `Experience`, `Education`, `Projects`, `Recommendations`, `Publications`, `Patents`, `Honors`, `Volunteering`, `Organizations`, `Test Scores`).
  - **In-Flight SPA Navigation Lock (`withNavigationGuard`)**: Temporarily shields `window.navigation` (`navigate` event), `history.pushState` / `replaceState`, and capture-phase anchor clicks during the ~350ms expansion window so LinkedIn's SPA router can never redirect away from the active Job or Profile mid-export (blocked attempts tracked in Diagnostics).
  - **Selector Priority Hardening**: Fixed `findJobAboutSection` to evaluate `#job-details` and classic description selectors in strict priority order (preventing earlier company `[data-testid="expandable-text-box"]` blocks from matching ahead of the actual JD), and fixed `extractHiringTeam` to never fall back to the entire job pane.
  - **Dock Event Isolation**: Added explicit `type="button"`, `preventDefault()`, and `stopPropagation()` on all Floating Dock controls.

## v2.0.0 (2026-12-20)
- **Full Person Profile Extraction (`/in/*` + `/details/*`)**: Expanded from a Job-only PDF script into a complete **Profile & Job Intelligence Suite** designed specifically to outperform LinkedIn's official "Save to PDF" for LLM analysis.
  - **Triple-Layer Hybrid Capture Engine**: Combines Dual-Stack Live DOM parsing (Classic Artdeco/PVS + 2025–2026 Modern SDUI / Flagship-Web `componentkey` & obfuscated classes), a `document-start` passive read-only Voyager/GraphQL + `tetris.Card` + `bpr-guid` + JSON-LD URN store (strictly isolated per profile URN), progressive lazy-load hydration, safe inline `"See more"` expansion, stealth Contact Info overlay harvesting, and circuit-breaker-protected truncation recovery.
  - **All 18 Profile Sections**: Identity & Network metadata, Contact Info, About, Featured, Experience (with automatic multi-role grouped promotion unwrapping), Education, Licenses & Certifications, Projects, Full Skills & Endorsements, Recommendations, Publications, Patents, Honors & Awards, Languages, Volunteering, Courses, Test Scores, Organizations, Recent Activity, and Interests — strictly excluding right-rail noise.
  - **Deterministic Career Intelligence Analytics**: Computes interval-merged deduplicated Net Experience (avoiding double-counted concurrent roles), Gross vs Overlap duration, Current Role/Company Tenure, Average & Longest Tenure, Internal Promotion chains, factual Career Gaps (> 3 months), Seniority Calibration, and a **Skill Evidence Matrix** distinguishing `Role-Verified` vs `Listed-Only` skills.
  - **Data Completeness & Provenance Audit**: Reports exact per-section capture counts and source layers so AI models never hallucinate about hidden sections.
- **Supercharged Job Posting Intelligence (`/jobs/*`)**:
  - Upgraded v1.1.0 Job PDF export with structured metadata extraction (Company URL, normalized Workplace Mode, Employment Type, Seniority, Compensation, Posted Date, Applicants, Easy Apply vs External), **Hiring Team** extraction with clickable recruiter LinkedIn profile links, LinkedIn Skills pills, `"About the Company"` card, and deterministic **Role Signal Analytics** (tools/credentials, experience years, degrees, languages).
- **Four Commercial-Grade Output Engines**:
  - **Clean Single-Column Vector PDF**: A4 / US Letter, 3 typography density presets (`Executive`, `Compact`, `Spacious`), KPI analytics strip, selectable text, clickable URLs, zero dark-mode bleed, and anti-orphan subheading protection.
  - **AI-Ready Markdown (`.md`)**: YAML frontmatter, structured Markdown tables, verbatim descriptions, and 6 tailored **AI Analysis Prompt Presets** (`Interviewer Prep`, `Candidate Benchmark`, `Networking Outreach`, `Job Fit & CV Tailoring`, `Executive Brief`, `Combined Interview Pack`).
  - **Typed JSON Schema v2 (`.json`)**: Clean machine-readable schema ready for RAG, scripts, and automation.
  - **1-Click Copy for AI**: Instant clipboard export with live character & estimated LLM token count, plus right-click quick prompt preset popover on the dock.
- **Local Capture Vault & Multi-Entity AI Dossier Bundler**:
  - Automatically archives exports locally with live search, type filtering, CSV summary export (UTF-8 BOM), full JSON backup/restore, and multi-select **Bundled Dossier Export** (combine 1 Job JD + multiple Interviewers into a single unified AI War-Room Pack in MD, PDF, JSON, or Clipboard).
- **100% English Open-Source Release & Pure DOM Craft**:
  - Completely localized in crisp English for GitHub publication while preserving 10-language LinkedIn DOM & date parsing (`EN`, `DE`, `ZH`, `FR`, `ES`, `PT`, `IT`, `NL`, `JA`, `KO`).
  - Adaptive Light/Dark glassmorphism Floating Dock (draggable, persisted position) + 4-Tab Control Hub (`Alt+L`) + zero-conflict hotkeys (`Alt+Shift+P/M/J/C`) + 100% pure DOM zero-`innerHTML` CSP/Trusted Types compliance.

## v1.1.0 (Legacy Local Script)
- Initial single-purpose LinkedIn Job JD PDF exporter supporting auto-expand `"See more"`, dark-mode removal, empty-block cleanup, anti-orphan subheading detection, and clean A4 vector print output.
