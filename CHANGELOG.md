# Changelog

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
