// ==UserScript==
// @name         LinkedIn Ultimate Exporter — AI-Ready Profile & Job Intelligence Suite
// @name:zh-CN   领英终极导出器 — AI 级个人档案与职位情报套件
// @name:zh      领英终极导出器 — AI 级个人档案与职位情报套件
// @namespace    https://github.com/yinglongwu0222/linkedin-ultimate-exporter
// @version      2.2.0
// @description  Production-grade AI-ready exporter for LinkedIn Profiles & Job Postings: Dual-Stack Classic PVS + Modern SDUI/Flagship-Web + Passive Voyager/GraphQL/SSR JSON fusion, progressive lazy hydration, stealth Contact Info harvester, deterministic Career Intelligence Analytics (deduplicated tenure, promotion detection, career gaps, skill evidence matrix), Hiring Team & Compensation extraction, 4 output engines (Clean Single-Column Vector PDF, YAML-Frontmatter AI Markdown, Typed JSON Schema v2, 1-Click Copy for AI with Prompt Presets), Local Capture Vault with Multi-Entity AI Dossier Bundler (Job + Interviewers), EN/ZH bilingual UI following LinkedIn's page language (system fallback) with content-language-matched exports, adaptive Light/Dark UI, hotkeys, and 100% pure DOM zero-innerHTML CSP/TrustedTypes safety.
// @description:zh-CN  专业级领英个人档案与职位 AI 情报导出套件：融合经典 PVS 与新版 SDUI/Flagship-Web 双栈 DOM 解析及只读 Voyager/GraphQL/SSR JSON 嗅探，支持渐进式懒加载水合、静默联系方式采集、本地确定性职业情报分析（去重净工龄、内部晋升轨迹、职业空窗、技能佐证矩阵）、招聘团队与薪资提取、四大输出引擎（极简矢量 PDF、YAML 前置 AI Markdown、强类型 JSON Schema v2、一键带提示词预设复制到 AI）、本地档案库与多实体 AI 情报合集打包（职位+面试官）、优先跟随领英页面语言（回退系统默认）的中英双语界面与按正文语言自动匹配的导出模板、自适应深浅色主题、快捷键与零 innerHTML 纯 DOM 安全架构。
// @description:zh     专业级领英个人档案与职位 AI 情报导出套件：融合经典 PVS 与新版 SDUI/Flagship-Web 双栈 DOM 解析及只读 Voyager/GraphQL/SSR JSON 嗅探，支持渐进式懒加载水合、静默联系方式采集、本地确定性职业情报分析（去重净工龄、内部晋升轨迹、职业空窗、技能佐证矩阵）、招聘团队与薪资提取、四大输出引擎（极简矢量 PDF、YAML 前置 AI Markdown、强类型 JSON Schema v2、一键带提示词预设复制到 AI）、本地档案库与多实体 AI 情报合集打包（职位+面试官）、优先跟随领英页面语言（回退系统默认）的中英双语界面与按正文语言自动匹配的导出模板、自适应深浅色主题、快捷键与零 innerHTML 纯 DOM 安全架构。
// @author       yinglongwu0222
// @license      Non-Commercial Open Source (Personal Use Only; see LICENSE)
// @homepageURL  https://github.com/yinglongwu0222/linkedin-ultimate-exporter
// @supportURL   https://github.com/yinglongwu0222/linkedin-ultimate-exporter/issues
// @downloadURL  https://raw.githubusercontent.com/yinglongwu0222/linkedin-ultimate-exporter/main/linkedin-ultimate-exporter.user.js
// @updateURL    https://raw.githubusercontent.com/yinglongwu0222/linkedin-ultimate-exporter/main/linkedin-ultimate-exporter.user.js
// @match        https://www.linkedin.com/*
// @match        https://*.linkedin.com/*
// @icon         https://static.licdn.com/aero-v1/sc/h/al2o9zrvru7aqj8e1x2rzsrca
// @run-at       document-start
// @noframes
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_deleteValue
// @grant        GM_registerMenuCommand
// @grant        GM_unregisterMenuCommand
// @grant        GM_addValueChangeListener
// @grant        GM_addStyle
// @grant        GM_setClipboard
// @grant        GM_xmlhttpRequest
// @grant        GM_openInTab
// @grant        unsafeWindow
// @connect      raw.githubusercontent.com
// ==/UserScript==

(function () {
    'use strict';

    const IS_TEST_ENV = typeof module !== 'undefined' && !!module.exports && typeof process !== 'undefined';

    // Top-level window only in real browser environments
    if (!IS_TEST_ENV && typeof window !== 'undefined' && window.top !== window.self) return;

    const INSTANCE_FLAG = '__LINKEDIN_ULTIMATE_EXPORTER_V2__';
    if (!IS_TEST_ENV && typeof window !== 'undefined') {
        if (window[INSTANCE_FLAG]) return;
        window[INSTANCE_FLAG] = true;
    }

    const win = (typeof unsafeWindow !== 'undefined' ? unsafeWindow : (typeof window !== 'undefined' ? window : globalThis));
    const rawFetch = typeof win.fetch === 'function' ? win.fetch.bind(win) : null;

    /* =========================================================================
     * 0. Global Constants, Defaults, Taxonomies & Zero-innerHTML DOM/SVG Engine
     * ========================================================================= */

    const VERSION = '2.2.0';
    const SCHEMA_VERSION = '2.0.0';
    const UPDATE_SCRIPT_URL = 'https://raw.githubusercontent.com/yinglongwu0222/linkedin-ultimate-exporter/main/linkedin-ultimate-exporter.user.js';
    const UPDATE_HOMEPAGE_URL = 'https://github.com/yinglongwu0222/linkedin-ultimate-exporter';
    const STORAGE_MISSING = '__LUE_MISSING_SENTINEL__';
    const TAB_ID = `lue_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;

    const KEYS = Object.freeze({
        CONFIG: 'lue_v2_config',
        VAULT: 'lue_v2_vault',
        DOCK_POS: 'lue_v2_dock_pos',
        STATS: 'lue_v2_stats',
    });

    const VALID_UI_LANGS = new Set(['auto', 'en', 'zh']);
    const VALID_ACTIONS = new Set(['pdf', 'markdown', 'json', 'copy']);
    const VALID_DEPTHS = new Set(['deep', 'fast']);
    const VALID_PAPERS = new Set(['A4', 'Letter']);
    const VALID_DENSITIES = new Set(['executive', 'compact', 'spacious']);
    const VALID_THEMES = new Set(['auto', 'light', 'dark']);
    const VALID_DOCK_MODES = new Set(['smart', 'always', 'focused', 'hidden']);
    const VALID_FILENAME_PATTERNS = new Set(['typed', 'classic', 'date_first']);
    const VALID_PROMPT_PRESETS = new Set([
        'none',
        'interviewer',
        'candidate',
        'outreach',
        'job_fit',
        'executive_brief',
        'interview_pack',
    ]);

    const DEFAULT_CONFIG = Object.freeze({
        uiLang: 'auto',
        defaultAction: 'pdf',
        captureDepth: 'deep',
        autoScrollHydrate: true,
        captureContactInfo: true,
        enrichTruncatedSections: true,
        includeActivity: true,
        includeInterests: true,
        includeCompanyAbout: true,
        includeAnalytics: true,
        includeCompletenessAudit: true,
        includeYamlFrontmatter: true,
        aiPromptPreset: 'none',
        copyPromptPreset: 'none',
        pdfPaperSize: 'A4',
        pdfDensity: 'executive',
        filenamePattern: 'typed',
        autoSaveVault: true,
        maxVaultItems: 150,
        theme: 'auto',
        dockVisibility: 'smart',
        enableHotkeys: true,
        showTokenEstimate: true,
    });

    const MAX_VOYAGER_PROFILES = 40;
    const MAX_VOYAGER_JOBS = 60;
    const MAX_SUBPAGE_ENRICH = 6;
    const RATE_LIMIT_COOLDOWN_MS = 5 * 60 * 1000;

    // Known Voyager FullProfile decoration IDs (ordered newest-first; dynamically augmented by live sniffed IDs)
    const KNOWN_PROFILE_DECORATIONS = [
        'com.linkedin.voyager.dash.deco.identity.profile.FullProfileWithEntities-93',
        'com.linkedin.voyager.dash.deco.identity.profile.FullProfileWithEntities-91',
        'com.linkedin.voyager.dash.deco.identity.profile.FullProfileWithEntities-85',
        'com.linkedin.voyager.dash.deco.identity.profile.FullProfileWithEntities-76',
    ];

    const SVG_NS = 'http://www.w3.org/2000/svg';

    const ICONS = Object.freeze({
        fileText: [
            'M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z',
            'M14 2v6h6',
            'M16 13H8',
            'M16 17H8',
            'M10 9H8',
        ],
        markdown: [
            { tag: 'rect', x: 2, y: 4, width: 20, height: 16, rx: 2 },
            'M6 15V9l3 3 3-3v6',
            'M17 9v6',
            'M15 13l2 2 2-2',
        ],
        code: ['M16 18l6-6-6-6', 'M8 6l-6 6 6 6'],
        copy: [
            { tag: 'rect', x: 9, y: 9, width: 13, height: 13, rx: 2, ry: 2 },
            'M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1',
        ],
        check: ['M20 6L9 17l-5-5'],
        sparkles: ['M12 3l1.9 5.8L20 11l-6.1 2.2L12 19l-1.9-5.8L4 11l6.1-2.2L12 3z'],
        user: [
            'M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2',
            { tag: 'circle', cx: 12, cy: 7, r: 4 },
        ],
        briefcase: [
            { tag: 'rect', x: 2, y: 7, width: 20, height: 14, rx: 2, ry: 2 },
            'M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16',
        ],
        archive: [
            { tag: 'polyline', points: '21 8 21 21 3 21 3 8' },
            { tag: 'rect', x: 1, y: 3, width: 22, height: 5 },
            'M10 12h4',
        ],
        sliders: [
            'M4 21v-7', 'M4 10V3', 'M12 21v-9', 'M12 8V3', 'M20 21v-5', 'M20 12V3',
            'M1 14h6', 'M9 8h6', 'M17 16h6',
        ],
        activity: ['M22 12h-4l-3 9L9 3l-3 9H2'],
        download: [
            'M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4',
            'M7 10l5 5 5-5',
            'M12 15V3',
        ],
        upload: [
            'M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4',
            'M17 8l-5-5-5 5',
            'M12 3v12',
        ],
        trash: [
            'M3 6h18',
            'M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2',
        ],
        search: [{ tag: 'circle', cx: 11, cy: 11, r: 8 }, 'M21 21l-4.35-4.35'],
        x: ['M18 6L6 18', 'M6 6l12 12'],
        layers: [
            'M12 2L2 7l10 5 10-5-10-5z',
            'M2 17l10 5 10-5',
            'M2 12l10 5 10-5',
        ],
        shield: ['M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z'],
        externalLink: [
            'M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6',
            'M15 3h6v6',
            'M10 14L21 3',
        ],
        refresh: [
            'M23 4v6h-6',
            'M1 20v-6h6',
            'M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15',
        ],
        chevronRight: ['M9 18l6-6-6-6'],
        grip: [
            { tag: 'circle', cx: 9, cy: 6, r: 1 },
            { tag: 'circle', cx: 15, cy: 6, r: 1 },
            { tag: 'circle', cx: 9, cy: 12, r: 1 },
            { tag: 'circle', cx: 15, cy: 12, r: 1 },
            { tag: 'circle', cx: 9, cy: 18, r: 1 },
            { tag: 'circle', cx: 15, cy: 18, r: 1 },
        ],
    });

    function svgIcon(name, size = 15, strokeWidth = 2) {
        const specs = ICONS[name] || ICONS.fileText;
        const svg = document.createElementNS(SVG_NS, 'svg');
        svg.setAttribute('viewBox', '0 0 24 24');
        svg.setAttribute('width', String(size));
        svg.setAttribute('height', String(size));
        svg.setAttribute('fill', 'none');
        svg.setAttribute('stroke', 'currentColor');
        svg.setAttribute('stroke-width', String(strokeWidth));
        svg.setAttribute('stroke-linecap', 'round');
        svg.setAttribute('stroke-linejoin', 'round');
        svg.setAttribute('aria-hidden', 'true');
        svg.style.flexShrink = '0';
        for (const item of specs) {
            if (typeof item === 'string') {
                const p = document.createElementNS(SVG_NS, 'path');
                p.setAttribute('d', item);
                svg.appendChild(p);
            } else {
                const node = document.createElementNS(SVG_NS, item.tag);
                for (const [k, v] of Object.entries(item)) {
                    if (k !== 'tag') node.setAttribute(k, String(v));
                }
                svg.appendChild(node);
            }
        }
        return svg;
    }

    function el(tag, attrs = null, children = null, doc = document) {
        const node = doc.createElement(tag);
        if (attrs) {
            for (const [k, v] of Object.entries(attrs)) {
                if (v === null || v === undefined || v === false) continue;
                if (k === 'className') node.className = String(v);
                else if (k === 'text') node.textContent = String(v);
                else if (k === 'style' && typeof v === 'object') Object.assign(node.style, v);
                else if (k === 'dataset' && typeof v === 'object') {
                    for (const [dk, dv] of Object.entries(v)) {
                        if (dv !== undefined && dv !== null) node.dataset[dk] = String(dv);
                    }
                } else if (k.startsWith('on') && typeof v === 'function') {
                    node.addEventListener(k.slice(2).toLowerCase(), v);
                } else if (v === true) {
                    node.setAttribute(k, '');
                } else {
                    node.setAttribute(k, String(v));
                }
            }
        }
        if (children !== null && children !== undefined) {
            const list = Array.isArray(children) ? children : [children];
            for (const ch of list) {
                if (ch === null || ch === undefined || ch === false) continue;
                if (typeof ch === 'string' || typeof ch === 'number') {
                    node.appendChild(doc.createTextNode(String(ch)));
                } else if (ch instanceof doc.defaultView.Node || (typeof Node !== 'undefined' && ch instanceof Node) || ch.nodeType) {
                    node.appendChild(ch);
                }
            }
        }
        return node;
    }

    function clearChildren(node) {
        while (node && node.firstChild) node.removeChild(node.firstChild);
    }

    const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
    const jitter = (base, spread = 240) => base + Math.floor(Math.random() * spread);

    // Multilingual matchers so LinkedIn UI in EN/DE/ZH/FR/ES/PT/IT/NL/JA/KO parses seamlessly
    const ABOUT_JOB_HEADING_RE = /^(about the job|job description|职位简介|关于职位|岗位描述|info zum job|über den job|stellenbeschreibung|à propos de l['’]offre|acerca del empleo|sobre a vaga|informazioni sull['’]offerta|over de vacature|求人情報|채용 공고 정보)$/i;
    const ABOUT_COMPANY_HEADING_RE = /^(about the company|about us|关于公司|公司简介|über das unternehmen|à propos de l['’]entreprise|acerca de la empresa|sobre a empresa|informazioni sull['’]azienda)$/i;
    const HIRING_TEAM_HEADING_RE = /^(meet the hiring team|hiring team|招聘团队|认识招聘团队|das einstellungsteam|rencontrer l['’]équipe de recrutement|conoce al equipo de selección|conheça a equipe de contratação)$/i;

    const EXPAND_TEXT_RE = /^(?:\.{2,3}|…)?\s*(?:more|see more|show more|read more|expand|展开|查看更多|显示更多|阅读更多|mehr|mehr anzeigen|voir plus|ver más|ver mais|mostra altro|meer weergeven|もっと見る|더 보기)$/i;
    const COLLAPSE_TEXT_RE = /^(?:less|see less|show less|collapse|收起|显示更少|weniger|weniger anzeigen|voir moins|ver menos|mostra meno|minder weergeven|閉じる|접기)$/i;
    const NOISE_JOB_META_RE = /^(promoted by|your profile was shared|responses managed off linkedin|actively reviewing applicants|be an early applicant|bewerbungen werden außerhalb|try premium|get hired faster|see how you compare|set alert|save this job|show match details)/i;

    // Sidebar / promotional sections to strictly exclude when parsing a person's profile
    const EXCLUDED_PROFILE_SECTION_RE = /^(people also viewed|more profiles for you|people you may know|explore premium profiles|you might like|who your viewers also viewed|analytics|resources|private to you|suggested for you|promoted|linkedin learning|pages people also viewed|nutzer haben sich auch angesehen|weitere profile für sie|personen, die sie kennen könnten|ressourcen|analysen|其他人还看了|更多推荐个人档案|你可能认识的人|数据分析|资源|autres profils consultés|vous connaissez peut-être|personas que también vieron)$/i;

    // Canonical section key dictionary (anchor ID, SDUI componentKey fragment, and 10-language heading regex)
    const PROFILE_SECTION_SPECS = [
        { key: 'about', anchor: 'about', detailsSlug: null, re: /^(about|summary|info|über mich|简介|关于|infos|acerca de|sobre|informazioni|over|自己紹介|소개)$/i },
        { key: 'featured', anchor: 'featured', detailsSlug: 'featured', re: /^(featured|im fokus|精选|sélection|destacado|em destaque|in primo piano|uitgelicht|注目|추천)$/i },
        { key: 'activity', anchor: 'content_collections', detailsSlug: null, re: /^(activity|aktivitäten|动态|活动|activité|actividad|atividades|attività|activiteit|アクティビティ|활동)$/i },
        { key: 'experience', anchor: 'experience', detailsSlug: 'experience', re: /^(experience|berufserfahrung|工作经历|工作经验|expérience|experiencia|experiência|esperienza|werkervaring|職歴|경력)$/i },
        { key: 'education', anchor: 'education', detailsSlug: 'education', re: /^(education|ausbildung|教育经历|教育背景|formation|educación|formação acadêmica|formazione|opleiding|学歴|학력)$/i },
        { key: 'certifications', anchor: 'licenses_and_certifications', detailsSlug: 'certifications', re: /^(licenses\s*[&＆]\s*certifications|certifications|lizenzen\s*(?:&|und)\s*zertifizierungen|资格认证|执照和认证|licences et certifications|licencias y certificaciones|licenças e certificados|licenze e certificazioni|licenties en certificaten|資格|자격증)$/i },
        { key: 'projects', anchor: 'projects', detailsSlug: 'projects', re: /^(projects|projekte|项目|项目经历|projets|proyectos|projetos|progetti|projecten|プロジェクト|프로젝트)$/i },
        { key: 'skills', anchor: 'skills', detailsSlug: 'skills', re: /^(skills|kenntnisse|技能|技能专长|compétences|aptitudes|competências|competenze|vaardigheden|スキル|보유 기술)$/i },
        { key: 'recommendations', anchor: 'recommendations', detailsSlug: 'recommendations', re: /^(recommendations|empfehlungen|推荐信|recommandations|recomendaciones|recomendações|referenze|aanbevelingen|推薦|추천서)$/i },
        { key: 'publications', anchor: 'publications', detailsSlug: 'publications', re: /^(publications|publikationen|出版物|发表论文|publicaciones|publicações|pubblicazioni|publicaties|出版物|출판물)$/i },
        { key: 'patents', anchor: 'patents', detailsSlug: 'patents', re: /^(patents|patente|专利|brevets|patentes|brevetti|octrooien|特許|특허)$/i },
        { key: 'honors', anchor: 'honors_and_awards', detailsSlug: 'honors', re: /^(honors\s*[&＆]\s*awards|auszeichnungen|荣誉奖项|荣誉与奖项|distinctions et prix|reconocimientos y premios|reconhecimentos e prêmios|riconoscimenti e premi|onderscheidingen|受賞歴|수상 경력)$/i },
        { key: 'languages', anchor: 'languages', detailsSlug: 'languages', re: /^(languages|sprachen|语言|语言能力|langues|idiomas|lingue|talen|言語|언어)$/i },
        { key: 'volunteering', anchor: 'volunteering_experience', detailsSlug: 'volunteering-experiences', re: /^(volunteering|volunteer experience|ehrenamt|志愿经历|志愿者经历|bénévolat|voluntariado|volontariato|vrijwilligerswerk|ボランティア|봉사활동)$/i },
        { key: 'courses', anchor: 'courses', detailsSlug: 'courses', re: /^(courses|kurse|课程|cours|cursos|corsi|cursussen|コース|수강 과목)$/i },
        { key: 'testScores', anchor: 'test_scores', detailsSlug: 'test-scores', re: /^(test scores|testergebnisse|考试成绩|résultats d['’]examens|puntuaciones de pruebas|notas de provas|punteggi dei test|testscores|テストスコア|시험 성적)$/i },
        { key: 'organizations', anchor: 'organizations', detailsSlug: 'organizations', re: /^(organizations|organisationen|组织|社团组织|organisations|organizaciones|organizações|organizzazioni|organisaties|団体|단체)$/i },
        { key: 'interests', anchor: 'interests', detailsSlug: null, re: /^(interests|interessen|兴趣|关注|centres d['’]intérêt|intereses|interesses|interessi|interesses|興味・関心|관심분야)$/i },
        { key: 'services', anchor: 'services', detailsSlug: null, re: /^(services|dienstleistungen|服务|提供服务)$/i },
        { key: 'causes', anchor: 'causes', detailsSlug: null, re: /^(causes|soziales engagement|公益事业)$/i },
    ];

    // Multilingual month map (accent-normalized keys + standard abbreviations)
    const MONTH_MAP = Object.freeze({
        jan: 1, janv: 1, january: 1, januar: 1, janvier: 1, enero: 1, janeiro: 1, gennaio: 1, januari: 1, ene: 1, gen: 1,
        feb: 2, fev: 2, fevr: 2, february: 2, februar: 2, fevrier: 2, febrero: 2, fevereiro: 2, febbraio: 2, februari: 2,
        mar: 3, march: 3, marz: 3, maerz: 3, mars: 3, marzo: 3, marco: 3, maart: 3,
        apr: 4, avr: 4, april: 4, avril: 4, abr: 4, abril: 4, aprile: 4,
        may: 5, mai: 5, mayo: 5, maio: 5, mag: 5, maggio: 5, mei: 5,
        jun: 6, june: 6, juni: 6, juin: 6, junio: 6, junho: 6, giu: 6, giugno: 6,
        jul: 7, juil: 7, july: 7, juli: 7, juillet: 7, julio: 7, julho: 7, lug: 7, luglio: 7,
        aug: 8, aout: 8, august: 8, ago: 8, agosto: 8, augustus: 8,
        sep: 9, sept: 9, september: 9, septembre: 9, septiembre: 9, setembro: 9, set: 9, settembre: 9,
        oct: 10, okt: 10, october: 10, oktober: 10, octobre: 10, octubre: 10, out: 10, outubro: 10, ott: 10, ottobre: 10,
        nov: 11, november: 11, novembre: 11, noviembre: 11, novembro: 11,
        dec: 12, dez: 12, dic: 12, december: 12, dezember: 12, decembre: 12, diciembre: 12, dezembro: 12, dicembre: 12,
    });

    const PRESENT_RE = /\b(present|current|now|today|heute|aktuell|aujourd['’]hui|actualidad|atual|presente|heden)\b|至今|现在|目前|現在|현재/i;

    const EMPLOYMENT_TYPE_PATTERNS = [
        { label: 'Full-time', re: /\b(full[- ]?time|vollzeit|temps plein|jornada completa|tempo integral|a tempo pieno|voltijd)\b|全职/i },
        { label: 'Part-time', re: /\b(part[- ]?time|teilzeit|temps partiel|media jornada|meio período)\b|兼职/i },
        { label: 'Working Student', re: /\b(working student|werkstudent(?:in)?|student assistant|studentische hilfskraft)\b/i },
        { label: 'Internship', re: /\b(internship|intern|praktikum|praktikant(?:in)?|stage|stagiaire|prácticas|estágio)\b|实习/i },
        { label: 'Contract', re: /\b(contract|befristet|contractor|cdi|cdd|contrato|terzo)\b|合同/i },
        { label: 'Freelance', re: /\b(freelance|self[- ]?employed|freiberuflich|selbstständig|indépendant|autónomo)\b|自由职业/i },
        { label: 'Apprenticeship', re: /\b(apprenticeship|ausbildung|duales studium|alternance)\b/i },
        { label: 'Seasonal', re: /\b(seasonal|saisonal)\b/i },
    ];

    const WORKPLACE_TYPE_PATTERNS = [
        { label: 'Remote', re: /\b(remote|home[- ]?office|télétravail|remoto|en remoto|work from home)\b|远程/i },
        { label: 'Hybrid', re: /\b(hybrid|hybride|híbrido|ibrido)\b|混合/i },
        { label: 'On-site', re: /\b(on[- ]?site|vor ort|sur site|presencial|in sede|op locatie)\b|现场/i },
    ];

    const AI_PROMPT_PRESETS = Object.freeze({
        none: {
            id: 'none',
            label: 'Pure Data (No Prompt)',
            shortLabel: 'Pure Data',
            labelKey: 'preset_none_label',
            shortLabelKey: 'preset_none_short',
            scope: 'both',
            buildHeader: () => '',
        },
        interviewer: {
            id: 'interviewer',
            label: 'Interview Prep — Analyze Interviewer',
            shortLabel: 'Interviewer Prep',
            labelKey: 'preset_interviewer_label',
            shortLabelKey: 'preset_interviewer_short',
            scope: 'profile',
            buildHeader: (name, locale = resolveUiLocale()) => tFor(locale, 'prompt_interviewer', { name: name || tFor(locale, 'prompt_default_interviewer') }),
        },
        candidate: {
            id: 'candidate',
            label: 'Candidate / Peer Benchmark',
            shortLabel: 'Benchmark',
            labelKey: 'preset_candidate_label',
            shortLabelKey: 'preset_candidate_short',
            scope: 'profile',
            buildHeader: (name, locale = resolveUiLocale()) => tFor(locale, 'prompt_candidate', { name: name || tFor(locale, 'prompt_default_profile') }),
        },
        outreach: {
            id: 'outreach',
            label: 'Cold Outreach & Networking Strategy',
            shortLabel: 'Networking',
            labelKey: 'preset_outreach_label',
            shortLabelKey: 'preset_outreach_short',
            scope: 'profile',
            buildHeader: (name, locale = resolveUiLocale()) => tFor(locale, 'prompt_outreach', { name: name || tFor(locale, 'prompt_default_contact') }),
        },
        job_fit: {
            id: 'job_fit',
            label: 'Job Fit & Resume Tailoring',
            shortLabel: 'Job Fit & CV',
            labelKey: 'preset_job_fit_label',
            shortLabelKey: 'preset_job_fit_short',
            scope: 'job',
            buildHeader: (title, locale = resolveUiLocale()) => tFor(locale, 'prompt_job_fit', { title: title || tFor(locale, 'prompt_default_position') }),
        },
        executive_brief: {
            id: 'executive_brief',
            label: 'Concise Executive Brief',
            shortLabel: 'Exec Brief',
            labelKey: 'preset_executive_brief_label',
            shortLabelKey: 'preset_executive_brief_short',
            scope: 'both',
            buildHeader: (_subject, locale = resolveUiLocale()) => tFor(locale, 'prompt_executive_brief'),
        },
        interview_pack: {
            id: 'interview_pack',
            label: 'Combined Interview Pack (Job + People)',
            shortLabel: 'Interview Pack',
            labelKey: 'preset_interview_pack_label',
            shortLabelKey: 'preset_interview_pack_short',
            scope: 'dossier',
            buildHeader: (_subject, locale = resolveUiLocale()) => tFor(locale, 'prompt_interview_pack'),
        },
    });

    /* =========================================================================
     * 1. Storage Engine, Config Validation, Unified EN/ZH i18n & Local Vault
     * ========================================================================= */

    function gmGetRaw(key) {
        try {
            if (typeof GM_getValue === 'function') {
                const v = GM_getValue(key, STORAGE_MISSING);
                if (v !== STORAGE_MISSING) return v;
            }
        } catch (_) {}
        try {
            if (typeof localStorage !== 'undefined') {
                const raw = localStorage.getItem(key);
                if (raw !== null) return JSON.parse(raw);
            }
        } catch (_) {}
        return STORAGE_MISSING;
    }

    function gmSetRaw(key, value) {
        try {
            if (typeof GM_setValue === 'function') {
                GM_setValue(key, value);
                return true;
            }
        } catch (_) {}
        try {
            if (typeof localStorage !== 'undefined') {
                localStorage.setItem(key, JSON.stringify(value));
                return true;
            }
        } catch (_) {}
        return false;
    }

    function sanitizeConfig(raw) {
        const cfg = Object.assign({}, DEFAULT_CONFIG, raw && typeof raw === 'object' ? raw : {});
        if (!VALID_UI_LANGS.has(cfg.uiLang)) cfg.uiLang = DEFAULT_CONFIG.uiLang;
        if (!VALID_ACTIONS.has(cfg.defaultAction)) cfg.defaultAction = DEFAULT_CONFIG.defaultAction;
        if (!VALID_DEPTHS.has(cfg.captureDepth)) cfg.captureDepth = DEFAULT_CONFIG.captureDepth;
        if (!VALID_PAPERS.has(cfg.pdfPaperSize)) cfg.pdfPaperSize = DEFAULT_CONFIG.pdfPaperSize;
        if (!VALID_DENSITIES.has(cfg.pdfDensity)) cfg.pdfDensity = DEFAULT_CONFIG.pdfDensity;
        if (!VALID_THEMES.has(cfg.theme)) cfg.theme = DEFAULT_CONFIG.theme;
        if (!VALID_DOCK_MODES.has(cfg.dockVisibility)) cfg.dockVisibility = DEFAULT_CONFIG.dockVisibility;
        if (!VALID_FILENAME_PATTERNS.has(cfg.filenamePattern)) cfg.filenamePattern = DEFAULT_CONFIG.filenamePattern;
        if (!VALID_PROMPT_PRESETS.has(cfg.aiPromptPreset)) cfg.aiPromptPreset = DEFAULT_CONFIG.aiPromptPreset;
        if (!VALID_PROMPT_PRESETS.has(cfg.copyPromptPreset)) cfg.copyPromptPreset = DEFAULT_CONFIG.copyPromptPreset;
        cfg.maxVaultItems = Math.max(20, Math.min(500, Number(cfg.maxVaultItems) || DEFAULT_CONFIG.maxVaultItems));
        const boolKeys = [
            'autoScrollHydrate', 'captureContactInfo', 'enrichTruncatedSections',
            'includeActivity', 'includeInterests', 'includeCompanyAbout',
            'includeAnalytics', 'includeCompletenessAudit', 'includeYamlFrontmatter',
            'autoSaveVault', 'enableHotkeys', 'showTokenEstimate',
        ];
        for (const k of boolKeys) cfg[k] = Boolean(cfg[k]);
        return cfg;
    }

    let CONFIG = sanitizeConfig(gmGetRaw(KEYS.CONFIG));

    function saveConfig(patch) {
        CONFIG = sanitizeConfig(Object.assign({}, CONFIG, patch || {}));
        gmSetRaw(KEYS.CONFIG, CONFIG);
        return CONFIG;
    }

    /* ----- Unified EN/ZH Bilingual Engine (LinkedIn Page First + Content-Aware Exports) ----- */

    const I18N = Object.freeze({
        en: Object.freeze({
            // Language selector
            lang_auto: 'Auto',
            lang_en: 'English',
            lang_zh: '简体中文',
            lang_label: 'Interface Language',
            lang_hint: 'Auto follows LinkedIn\'s page language (fallback OS/browser). Exports automatically match each profile/job\'s content language. Active UI: {active}',

            // Canonical values & display localizers
            val_auto: 'Auto',
            val_na: 'N/A',
            val_not_disclosed: 'Not disclosed',
            val_not_explicitly_specified: 'Not explicitly specified',
            val_not_specified: 'Not specified',
            val_not_shown: 'Not shown',
            val_unknown: 'Unknown',
            val_standard: 'Standard',
            val_easy_apply: 'LinkedIn Easy Apply',
            val_external_apply: 'External / Standard',
            val_recorded: 'Recorded',
            badge_open_to_work: 'Open to Work',
            badge_hiring: 'Hiring',
            workplace_remote: 'Remote',
            workplace_hybrid: 'Hybrid',
            workplace_onsite: 'On-site',
            emptype_full_time: 'Full-time',
            emptype_part_time: 'Part-time',
            emptype_working_student: 'Working Student',
            emptype_internship: 'Internship',
            emptype_contract: 'Contract',
            emptype_freelance: 'Freelance',
            emptype_apprenticeship: 'Apprenticeship',
            emptype_seasonal: 'Seasonal',
            seniority_exec: 'Executive / C-Suite',
            seniority_director: 'Director / VP',
            seniority_manager: 'Manager / Lead / Principal',
            seniority_senior: 'Senior / Associate',
            seniority_ic: 'Professional / IC',
            seniority_entry: 'Intern / Entry',
            seniority_prof: 'Professional',
            edu_phd: 'PhD / Doctorate',
            edu_masters: "Master's / MBA",
            edu_bachelors: "Bachelor's / University Degree",
            stack_hybrid: 'Hybrid (Classic PVS + Modern SDUI)',
            stack_sdui: 'Modern SDUI (Flagship-Web)',
            stack_pvs: 'Classic PVS (Artdeco)',
            stack_fallback: 'Adaptive Semantic Fallback',
            source_live_dom: 'Live DOM',
            source_contact_overlay: 'Contact Overlay',
            source_json_ld: 'JSON-LD',
            source_voyager_urn: 'Voyager URN Store',
            source_voyager_job: 'Voyager Job Store',
            depth_short_deep: 'DEEP',
            depth_short_fast: 'FAST',

            // Profile section titles
            sec_about: 'About',
            sec_experience: 'Experience',
            sec_education: 'Education',
            sec_skills: 'Skills',
            sec_certifications: 'Licenses & Certifications',
            sec_projects: 'Projects',
            sec_recommendations: 'Recommendations',
            sec_publications: 'Publications',
            sec_patents: 'Patents',
            sec_honors: 'Honors & Awards',
            sec_languages: 'Languages',
            sec_volunteering: 'Volunteering',
            sec_courses: 'Courses',
            sec_testScores: 'Test Scores',
            sec_organizations: 'Organizations',
            sec_featured: 'Featured',
            sec_activity: 'Recent Activity',
            sec_interests: 'Interests',

            // AI Prompt Presets
            preset_none_label: 'Pure Data (No Prompt)',
            preset_none_short: 'Pure Data',
            preset_interviewer_label: 'Interview Prep — Analyze Interviewer',
            preset_interviewer_short: 'Interviewer Prep',
            preset_candidate_label: 'Candidate / Peer Benchmark',
            preset_candidate_short: 'Benchmark',
            preset_outreach_label: 'Cold Outreach & Networking Strategy',
            preset_outreach_short: 'Networking',
            preset_job_fit_label: 'Job Fit & Resume Tailoring',
            preset_job_fit_short: 'Job Fit & CV',
            preset_executive_brief_label: 'Concise Executive Brief',
            preset_executive_brief_short: 'Exec Brief',
            preset_interview_pack_label: 'Combined Interview Pack (Job + People)',
            preset_interview_pack_short: 'Interview Pack',
            prompt_default_interviewer: 'this interviewer',
            prompt_default_profile: 'this profile',
            prompt_default_contact: 'this contact',
            prompt_default_position: 'this position',
            prompt_interviewer: [
                '> **AI Analysis Instructions — Interviewer Intelligence Brief**',
                '> You are an executive interview strategist. Analyze the LinkedIn profile of **{name}** below and produce:',
                '> 1. **Career Arc & Domain DNA**: Core expertise, promotion trajectory, functional priorities, and technical depth.',
                '> 2. **Likely Evaluation Lens**: What this person cares most about when interviewing candidates (signals from their roles, projects, skills, and posts/recommendations).',
                '> 3. **Predicted Questions**: 5 sharp role-specific or technical questions they are likely to ask, plus 3 behavioral themes.',
                '> 4. **Smart Questions to Ask Them**: 4 high-signal, non-generic questions tailored specifically to their background and current team.',
                '> 5. **Rapport & Common Ground**: Specific hooks to build authentic credibility in the first 3 minutes.',
                '',
            ].join('\n'),
            prompt_candidate: [
                '> **AI Analysis Instructions — Talent & Career Benchmark**',
                '> Evaluate **{name}** objectively using only the evidence provided below:',
                '> 1. **Executive Summary & Seniority Calibration**: True scope, progression velocity, and core spikes.',
                '> 2. **Verified Strengths vs. Unverified Claims**: Cross-check listed skills against actual role/project deliverables.',
                '> 3. **Career Pattern Analysis**: Tenure stability, promotion velocity, industry pivots, and notable credentials.',
                '> 4. **Blind Spots & Follow-up Probes**: Key areas to clarify in a screening or technical interview.',
                '',
            ].join('\n'),
            prompt_outreach: [
                '> **AI Analysis Instructions — High-Conversion Networking & Outreach**',
                '> Analyze **{name}** below and craft:',
                '> 1. **Personalization Anchors**: 3 specific, non-sycophantic details from their career, education, projects, or posts.',
                '> 2. **LinkedIn Connection Note** (<= 280 characters, natural, zero buzzwords).',
                '> 3. **Follow-up Coffee Chat / Referral Message** (<= 110 words, crisp value proposition & low-friction ask).',
                '',
            ].join('\n'),
            prompt_job_fit: [
                '> **AI Analysis Instructions — Role Deconstruction & CV Alignment**',
                '> Analyze the job posting for **{title}** below and produce:',
                '> 1. **Hard Requirements vs. Nice-to-Haves**: Separate true deal-breakers from wishlist items.',
                '> 2. **Core Business Problem**: What pain point this hire is expected to solve in the first 90 days.',
                '> 3. **ATS Keyword & Competency Map**: Top 15 high-priority keywords/tools grouped by category.',
                '> 4. **Tailoring & Interview Prep Strategy**: Key projects/metrics to spotlight on a CV and likely interview case themes.',
                '',
            ].join('\n'),
            prompt_executive_brief: [
                '> **AI Analysis Instructions — Concise Executive Briefing**',
                '> Synthesize the structured LinkedIn dossier below into a crisp 1-page executive brief: TL;DR, Top 5 High-Signal Facts, Key Strengths/Requirements, Notable Gaps or Risks, and Recommended Next Actions.',
                '',
            ].join('\n'),
            prompt_interview_pack: [
                '> **AI Analysis Instructions — Unified Interview War-Room Pack**',
                '> Below is a bundled dossier combining the **Target Job Description** and **Key People / Interviewers** involved in the role.',
                "> Cross-reference the job requirements against each person's background and generate:",
                "> 1. **Role Reality Check**: Compare the official JD against the team's actual career DNA and skill set.",
                '> 2. **Per-Interviewer Playbook**: What each person will probe, how to frame answers for their perspective, and tailored questions to ask each one.',
                '> 3. **Unified Positioning Narrative**: How to tailor my story, CV emphasis, and technical examples across the full interview loop.',
                '',
            ].join('\n'),

            // Progress status
            progress_initializing: 'Initializing capture...',
            progress_scanning_ssr: 'Scanning embedded SSR stores...',
            progress_hydrating_lazy: 'Hydrating lazy sections ({count})...',
            progress_expanding_profile: 'Expanding collapsed profile descriptions...',
            progress_expanded_descriptions: 'Expanded {count} hidden descriptions...',
            progress_parsing_profile: 'Parsing profile structure...',
            progress_reading_contact: 'Reading Contact Info overlay...',
            progress_enriching_voyager: 'Enriching full structured profile via Voyager...',
            progress_hydrating_section: 'Hydrating full {section} details...',
            progress_fusing_data: 'Fusing multi-source data & computing analytics...',
            progress_scanning_job: 'Scanning job details pane...',
            progress_expanding_job: 'Expanding full job description...',
            progress_extracting_job: 'Extracting job metadata, hiring team & requirements...',
            progress_generating: 'Generating {format}...',

            // Errors & Toasts
            err_clipboard_failed: 'Clipboard write failed — check browser clipboard permissions.',
            err_clipboard_simple: 'Clipboard write failed.',
            err_unsupported_format: 'Unsupported export format: {format}',
            err_unknown_context: 'Could not recognize page context.',
            err_jd_not_loaded: 'Job description is not loaded yet. Select a job posting and wait for the right panel to finish loading.',
            err_invalid_backup: 'Invalid backup format.',
            toast_open_target_page: 'Open a LinkedIn Profile (/in/...) or Job page (/jobs/...) to export, or open the Vault (Alt+L).',
            toast_export_in_progress: 'An export is already in progress. Please wait a moment...',
            toast_token_suffix: ' · ~{tokens} tokens',
            toast_complete_suffix: ' · {percent}% complete',
            toast_copied_md: 'Copied AI-Ready Markdown ({chars} chars{tokenNote}{compNote})',
            toast_pdf_ready: 'Clean Vector PDF ready: {filename}{compNote}',
            toast_downloaded: 'Downloaded {filename} ({chars} chars{tokenNote}{compNote})',
            toast_export_failed: 'Export failed: {error}',
            toast_select_vault_first: 'Select at least one Profile or Job in the Vault first.',
            toast_dossier_pdf_ready: 'Combined Dossier PDF ready ({count} records)',
            toast_dossier_md_ready: 'Downloaded {filename} (~{tokens} tokens)',
            toast_dossier_json_ready: 'Downloaded {filename} ({count} records)',
            toast_dossier_copied: 'Copied Combined AI Dossier ({count} records · ~{tokens} tokens)',
            toast_dossier_failed: 'Dossier export failed: {error}',
            toast_vault_empty: 'Vault is empty.',
            toast_vault_csv_exported: 'Exported {count} Vault records to CSV.',
            toast_vault_backup_saved: 'Backed up {count} records to JSON.',
            toast_vault_imported: 'Imported {count} Vault record(s).',
            toast_vault_import_failed: 'Import failed: {error}',
            toast_vault_item_copied: 'Copied {title} (~{tokens} tokens)',
            toast_vault_item_downloaded: 'Downloaded {filename}',
            toast_settings_reset: 'Settings restored to defaults.',
            toast_ssr_rescanned: 'Re-scanned embedded SSR stores.',
            toast_diag_copied: 'Diagnostic snapshot copied to clipboard.',

            // Floating Dock & Popover
            dock_drag_tip: 'Drag to reposition',
            dock_exporting: 'Exporting...',
            dock_profile_pdf: 'Profile PDF',
            dock_job_pdf: 'Job PDF',
            dock_profile_md: 'Profile MD',
            dock_job_md: 'Job MD',
            dock_profile_json: 'Profile JSON',
            dock_job_json: 'Job JSON',
            dock_profile_copy: 'Copy Profile AI',
            dock_job_copy: 'Copy Job AI',
            dock_export_fallback: 'Export',
            dock_primary_tip: 'Primary export ({format}) · Capture Depth: {depth}',
            dock_chip_pdf: 'PDF',
            dock_chip_pdf_tip: 'Export Clean Vector PDF (Alt+Shift+P)',
            dock_chip_md: 'MD',
            dock_chip_md_tip: 'Download AI-Ready Markdown (Alt+Shift+M)',
            dock_chip_json: 'JSON',
            dock_chip_json_tip: 'Download Structured JSON v2 (Alt+Shift+J)',
            dock_chip_copy: 'Copy AI',
            dock_chip_copy_tip: 'Copy AI-Ready Markdown to Clipboard (Alt+Shift+C)',
            dock_chip_copy_rc_suffix: ' · Right-click for AI Prompt Presets',
            dock_hub: 'Hub',
            dock_vault: 'LUE Vault',
            dock_hub_tip: 'Open Export Hub & AI Dossier Vault (Alt+L)',
            popover_copy_prompt_title: 'Copy for AI with Prompt Preset',

            // 4-Tab Hub Shell
            hub_aria_label: 'LinkedIn Ultimate Exporter Hub',
            hub_title: 'LinkedIn Ultimate Exporter',
            hub_subtitle: 'v{version} · AI-Ready Profile & Job Intelligence Suite · 100% Local',
            hub_close_tip: 'Close (Esc)',
            tab_studio: 'Export Studio',
            tab_vault: 'Capture Vault ({count})',
            tab_settings: 'Settings',
            tab_diagnostics: 'Diagnostics',

            // Hub Tab 1: Studio
            studio_page_heading: 'Active Page Detection',
            studio_page_profile: 'Person Profile: /in/{vanity}',
            studio_page_job: 'Job Posting: #{jobId}',
            studio_page_job_active_pane: 'Active Pane',
            studio_page_other: 'Non-Target LinkedIn Page',
            studio_page_other_hint: 'Navigate to any LinkedIn Profile (/in/...) or Job (/jobs/...) to run live capture, or use Capture Vault.',
            studio_page_active_hint: 'Frontend Stack: {stack} · Capture Depth: {depth}',
            studio_pill_profile: 'PROFILE READY',
            studio_pill_job: 'JOB READY',
            studio_pill_standby: 'STANDBY',
            studio_cfg_heading: 'Capture & AI Prompt Configuration',
            studio_depth_label: 'Capture Depth',
            studio_depth_hint: 'Deep mode scrolls lazy cards, expands hidden text, reads Contact Info, and enriches truncated skills/roles.',
            studio_depth_deep: 'Deep Full Hydration (Recommended)',
            studio_depth_fast: 'Fast Current View (Zero Extra Requests)',
            studio_prompt_label: 'AI Analysis Prompt Header (Markdown & Copy)',
            studio_prompt_hint: 'Prepend a tailored analysis prompt so ChatGPT / Claude / Gemini immediately runs deep synthesis.',
            studio_engines_heading: 'One-Click Export Engines',
            studio_fmt_pdf_title: 'Clean Vector PDF',
            studio_fmt_pdf_desc: 'Single-column executive layout, selectable text, KPI analytics strip, zero orphan headings. (Alt+Shift+P)',
            studio_fmt_md_title: 'AI Markdown (.md)',
            studio_fmt_md_desc: 'YAML frontmatter, tenure & promotion metrics, skill evidence matrix, verbatim prose. (Alt+Shift+M)',
            studio_fmt_json_title: 'Typed JSON (.json)',
            studio_fmt_json_desc: 'Deterministic Schema v2 with ISO dates, analytics, completeness audit, RAG-ready. (Alt+Shift+J)',
            studio_fmt_copy_title: '1-Click Copy for AI',
            studio_fmt_copy_desc: 'Copies full AI Markdown (+ selected prompt preset) directly to clipboard with token count. (Alt+Shift+C)',
            studio_last_heading: 'Last Capture Summary',
            studio_last_summary: '{label} · Format: {format} · {chars} chars (~{tokens} tokens) · Completed in {ms}ms',

            // Hub Tab 2: Capture Vault
            vault_dossier_summary: 'Selected {total} record(s) ({jobs} Job · {profiles} Profile) — Bundle into 1 Unified AI Dossier:',
            vault_dossier_copy: 'Copy Dossier',
            vault_dossier_md: 'Dossier MD',
            vault_dossier_pdf: 'Dossier PDF',
            vault_dossier_json: 'Dossier JSON',
            vault_clear: 'Clear',
            vault_search_placeholder: 'Search profiles, jobs, companies, skills...',
            vault_filter_all: 'All ({count})',
            vault_filter_profiles: 'Profiles ({count})',
            vault_filter_jobs: 'Jobs ({count})',
            vault_btn_csv: 'CSV',
            vault_btn_csv_tip: 'Export Vault summary table as CSV for Excel/Sheets',
            vault_btn_backup: 'Backup',
            vault_btn_backup_tip: 'Export full Vault JSON backup',
            vault_btn_import: 'Import',
            vault_btn_import_tip: 'Import Vault JSON backup',
            vault_empty_title: 'Your Local Capture Vault is empty',
            vault_no_match_title: 'No matching records found',
            vault_empty_hint: 'Every Profile or Job you export is automatically archived here so you can re-export anytime or combine 1 Job + multiple Interviewers into a single AI Dossier.',
            vault_pill_job: 'JOB',
            vault_pill_profile: 'PROFILE',
            vault_default_job: 'Job',
            vault_default_profile: 'Profile',
            vault_profile_stats: '{years} yrs · {skills} skills',
            vault_act_copy_ai_label: 'AI',
            vault_act_copy_ai_tip: 'Copy AI Markdown',
            vault_act_md_tip: 'Download Markdown',
            vault_act_pdf_tip: 'Export Clean Vector PDF',
            vault_act_json_tip: 'Download JSON',
            vault_act_remove_tip: 'Remove from Vault',

            // Hub Tab 3: Settings
            settings_sec_interface: 'Language & Interface',
            settings_sec_capture: 'Deep Capture Engine',
            settings_sec_ai: 'AI Intelligence & Output Formatting',
            settings_sec_vault: 'Vault, Hotkeys & Maintenance',
            settings_default_action_label: 'Primary Dock Button Action',
            settings_default_action_hint: 'Action triggered when clicking the main blue pill.',
            settings_action_pdf: 'Clean Vector PDF',
            settings_action_md: 'AI-Ready Markdown (.md)',
            settings_action_json: 'Structured JSON (.json)',
            settings_action_copy: '1-Click Copy for AI',
            settings_hydrate_label: 'Progressive Lazy-Load Hydration',
            settings_hydrate_hint: 'Smoothly scrolls profile pages to hydrate lazy cards and restores your exact scroll position.',
            settings_contact_label: 'Harvest Contact Info Overlay',
            settings_contact_hint: 'Stealthily reads email, websites, phone, X/Twitter, and connected date from the Contact Info modal.',
            settings_enrich_label: 'Enrich Truncated Sections (Voyager + Details)',
            settings_enrich_hint: 'Paced, rate-limit-guarded enrichment when LinkedIn hides skills, roles, or certifications behind "Show all".',
            settings_activity_label: 'Include Recent Activity Posts',
            settings_activity_hint: 'Captures visible recent posts/activity excerpts on profiles.',
            settings_interests_label: 'Include Interests Section',
            settings_interests_hint: 'Captures followed Top Voices, companies, and groups.',
            settings_company_about_label: 'Include "About the Company" on Jobs',
            settings_company_about_hint: 'Appends company overview, industry, and headcount to Job exports.',
            settings_analytics_label: 'Include Career & Job Intelligence Analytics',
            settings_analytics_hint: 'Computes deduplicated net experience, promotions, career gaps, verified skill matrix, and role tool signals.',
            settings_audit_label: 'Include Data Completeness Audit',
            settings_audit_hint: 'Reports exact per-section capture counts so AI never hallucinates about missing profile sections.',
            settings_yaml_label: 'Include YAML Frontmatter in Markdown',
            settings_yaml_hint: 'Obsidian / Notion / LLM-friendly YAML metadata block at the top of .md exports.',
            settings_paper_label: 'PDF Paper Size',
            settings_paper_hint: 'Page geometry for clean vector PDF output.',
            settings_paper_a4: 'A4 (210 x 297 mm — Global / EU)',
            settings_paper_letter: 'US Letter (8.5 x 11 in)',
            settings_density_label: 'PDF Typography Density',
            settings_density_hint: 'Adjust font scale and spacing for executive readability.',
            settings_density_exec: 'Executive Balanced (Recommended)',
            settings_density_compact: 'Compact High-Density',
            settings_density_spacious: 'Spacious Editorial',
            settings_filename_label: 'Filename Naming Convention',
            settings_filename_hint: 'Controls generated PDF / MD / JSON filenames.',
            settings_filename_typed: 'Profile - Name - Role (YYYY-MM-DD)',
            settings_filename_classic: 'Company - Title (YYYY-MM-DD)',
            settings_filename_date: 'YYYY-MM-DD - Type - Name',
            settings_theme_label: 'UI Theme',
            settings_theme_hint: 'Automatically syncs with LinkedIn Light / Dark mode.',
            settings_theme_auto: 'Auto (Match LinkedIn)',
            settings_theme_light: 'Light',
            settings_theme_dark: 'Dark',
            settings_dock_label: 'Floating Dock Visibility',
            settings_dock_hint: 'Control when the bottom-right dock appears.',
            settings_dock_smart: 'Smart (Full on Profile/Job, Compact Vault elsewhere)',
            settings_dock_focused: 'Focused (Profile & Job pages only)',
            settings_dock_always: 'Always Visible',
            settings_dock_hidden: 'Hidden (Alt+L or Tampermonkey Menu only)',
            settings_autosave_label: 'Auto-Save Exports to Local Vault',
            settings_autosave_hint: 'Keeps a searchable local copy of every export for instant re-export and multi-dossier bundling.',
            settings_hotkeys_label: 'Enable Keyboard Shortcuts',
            settings_hotkeys_hint: 'Alt+Shift+P (PDF) · Alt+Shift+M (MD) · Alt+Shift+J (JSON) · Alt+Shift+C (Copy AI) · Alt+L (Hub).',
            settings_tokens_label: 'Show Estimated LLM Token Count in Toasts',
            settings_tokens_hint: 'Displays approximate token count on every export and copy.',
            settings_reset_label: 'Reset All Preferences',
            settings_reset_hint: 'Restores default settings (preserves your Capture Vault records).',
            settings_reset_btn: 'Reset Defaults',

            // Hub Tab 4: Diagnostics
            diag_heading: 'Live Engine Diagnostics',
            diag_rescan_btn: 'Re-scan SSR',
            diag_copy_btn: 'Copy Diagnostics',

            // Tampermonkey Menu Commands
            menu_export_pdf: 'Export Current Page as Clean PDF (Alt+Shift+P)',
            menu_export_md: 'Download AI-Ready Markdown (Alt+Shift+M)',
            menu_export_json: 'Download Structured JSON (Alt+Shift+J)',
            menu_copy_ai: 'Copy AI-Ready Markdown (Alt+Shift+C)',
            menu_open_hub: 'Open Export Hub & AI Dossier Vault (Alt+L)',
            menu_check_updates: '🔄 Check for Updates',
            update_checking: 'Checking GitHub for updates...',
            update_up_to_date: 'Already up to date (v{ver})',
            update_available_toast: 'New version v{latest} available (current v{current})',
            update_confirm_install: 'New version v{latest} is available (current: v{current}).\n\nOpen GitHub script URL to update now?',
            update_failed: 'Update check failed (network error or timeout)',
            update_unsupported_confirm: 'Your userscript manager does not support online update checks.\n\nOpen GitHub repository to check manually?',

            // Markdown & Vector PDF Document Chrome
            doc_verified_badge: '[Verified]',
            doc_location: 'Location',
            doc_industry: 'Industry',
            doc_linkedin_url: 'LinkedIn URL',
            doc_status_badge: 'Status Badge',
            doc_network: 'Network',
            doc_degree: 'Degree: {val}',
            doc_followers: 'Followers: {val}',
            doc_connections: 'Connections: {val}',
            doc_mutual_connections: 'Mutual Connections',
            doc_email: 'Email',
            doc_phone: 'Phone',
            doc_websites: 'Websites',
            doc_twitter: 'X / Twitter',
            doc_connected_since: 'Connected Since',
            doc_career_snapshot: 'Executive Career Intelligence Snapshot',
            doc_tbl_metric: 'Metric',
            doc_tbl_value: 'Value',
            doc_metric_net_exp: 'Net Total Experience',
            doc_net_exp_val: '{human} ({years} yrs{overlapNote})',
            doc_overlap_note: ', {overlap} concurrent overlap deduplicated',
            doc_metric_current_role: 'Current Role & Tenure',
            doc_metric_current_company_tenure: 'Current Company Tenure',
            doc_metric_footprint: 'Career Footprint',
            doc_footprint_val: '{roles} roles across {companies} organizations · Avg company tenure: {avg}',
            doc_metric_longest_tenure: 'Longest Organization Tenure',
            doc_metric_seniority: 'Seniority Trajectory',
            doc_metric_highest_edu: 'Highest Education',
            doc_metric_skills_evidence: 'Skills Evidence',
            doc_skills_evidence_val: '{total} total skills ({verified} role-verified)',
            doc_promotions_heading: 'Detected Internal Promotions & Multi-Role Tracks:',
            doc_gaps_heading: 'Chronological Timeline Gaps (> 3 months, factual dates only):',
            doc_gap_item: '{from} to {to} ({duration})',
            doc_role_fallback: 'Role',
            doc_dates: 'Dates',
            doc_type: 'Type',
            doc_track_multi: 'Track',
            doc_track_multi_val: 'Multi-role progression',
            doc_company_page: 'Company Page',
            doc_role_skills: 'Role Skills',
            doc_attachments: 'Attachments',
            doc_degree_label: 'Degree',
            doc_grade_gpa: 'Grade/GPA',
            doc_activities: 'Activities & Societies',
            doc_cert_col_name: 'Certification',
            doc_cert_col_issuer: 'Issuer',
            doc_cert_col_dates: 'Issued / Expires',
            doc_cert_col_cred: 'Credential ID / Link',
            doc_exp_prefix: 'Exp: {date}',
            doc_verify: 'Verify',
            doc_associated_with: 'Associated with',
            doc_project_link: 'Project Link',
            doc_skills_matrix_title: 'Skills & Evidence Matrix ({count})',
            doc_skills_verified_heading: 'Role-Verified Skills (backed by experience descriptions or role tags):',
            doc_skill_col_name: 'Skill',
            doc_skill_col_mentions: 'Role Mentions',
            doc_skill_col_endorsements: 'Endorsements',
            doc_skills_additional_heading: 'Additional Listed Skills ({count}):',
            doc_recommender_fallback: 'Recommender',
            doc_profile_link: 'Profile',
            doc_lang_col_lang: 'Language',
            doc_lang_col_prof: 'Proficiency',
            doc_link: 'Link',
            doc_post: 'Post',
            doc_recent_activity_signals: 'Recent Activity Signals ({count})',
            doc_audit_title: 'Data Completeness & Provenance Audit',
            doc_audit_line1: '- **Capture Depth**: {depth} | **Stack**: {stack} | **Sources**: {sources}',
            doc_audit_line2: '- **Completeness Score**: {score}% ({complete}/{detected} detected sections captured in full)',
            doc_audit_partial: '- **Partially Captured Sections**: {items}',

            // Job Markdown chrome
            doc_job_col_field: 'Field',
            doc_job_col_details: 'Details',
            doc_job_company: 'Company',
            doc_job_loc_mode: 'Location & Work Mode',
            doc_job_emp_level: 'Employment & Level',
            doc_job_comp: 'Compensation',
            doc_job_posted: 'Posted / Applicants',
            doc_job_channel: 'Application Channel',
            doc_job_apply_link: 'Apply Link',
            doc_job_url: 'Job URL',
            doc_job_signals_title: 'Automated Role Signals',
            doc_job_stated_exp: 'Stated Experience',
            doc_job_edu_signals: 'Education Signals',
            doc_job_lang_signals: 'Language Signals',
            doc_job_detected_tools: 'Detected Tools / Domains / Credentials',
            doc_job_listed_skills: 'LinkedIn Listed Skills',
            doc_job_hiring_team: 'Hiring Team ({count})',
            doc_job_linkedin_profile: 'LinkedIn Profile',
            doc_job_about_verbatim: 'About the Job (Verbatim)',
            doc_job_desc_missing: '_Job description could not be extracted._',
            doc_job_about_company: 'About {company}',
            doc_followers_count: '{count} followers',

            // Dossier Markdown chrome
            doc_dossier_title: '# LinkedIn AI Intelligence Dossier ({date})',
            doc_dossier_subtitle: 'Bundled **{jobs} Job Posting(s)** and **{profiles} Person Profile(s)** for unified AI analysis.',
            doc_dossier_index: '## Dossier Index',
            doc_dossier_col_type: 'Type',
            doc_dossier_col_name: 'Name / Role',
            doc_dossier_col_org: 'Organization / Location',
            doc_dossier_col_captured: 'Captured',
            doc_type_job: 'Job',
            doc_type_profile: 'Profile',

            // Vector PDF chrome
            pdf_profile_kicker: 'LINKEDIN EXECUTIVE PROFILE DOSSIER',
            pdf_verified_tag: 'VERIFIED',
            pdf_degree_short: '{deg} degree',
            pdf_followers_short: '{count} followers',
            pdf_connections_short: '{count} connections',
            pdf_connected_short: 'Connected: {date}',
            pdf_exported_profile: 'Exported: {date}  |  Profile: ',
            pdf_kpi_net_exp: 'Net Experience',
            pdf_kpi_net_exp_val: '{years} yrs ({roles} roles)',
            pdf_kpi_orgs: 'Organizations',
            pdf_kpi_orgs_val: '{count} · Avg {avg}',
            pdf_kpi_seniority: 'Seniority Track',
            pdf_kpi_skills_audit: 'Skills & Audit',
            pdf_kpi_skills_audit_val: '{count} skills ({score}%)',
            pdf_internal_promotions: 'Internal Promotions: ',
            pdf_grade_prefix: 'Grade: {grade}',
            pdf_activities_prefix: 'Activities: {activities}',
            pdf_skills_prefix: 'Skills: {skills}',
            pdf_cert_col_date: 'Date',
            pdf_cert_col_id: 'Credential ID',
            pdf_exp_short: 'Exp {date}',
            pdf_skills_sec_title: 'Skills ({total} total · {verified} role-verified)',
            pdf_audit_footer: 'LinkedIn Ultimate Exporter v{version}  ·  Capture Depth: {depth}  ·  Completeness: {score}% ({complete}/{detected} sections)  ·  Sources: {sources}',
            pdf_job_kicker_default: 'LINKEDIN JOB POSTING',
            pdf_job_title_default: 'LinkedIn Job Position',
            pdf_exported_job: 'Exported: {date}  |  Channel: {channel}  |  URL: ',
            pdf_kpi_work_mode: 'Work Mode / Type',
            pdf_kpi_comp: 'Compensation',
            pdf_kpi_exp_signal: 'Experience Signal',
            pdf_kpi_langs_tools: 'Languages / Tools',
            pdf_kpi_langs_tools_val: '{count} tools · {langs}',
            pdf_job_hiring_team: 'Hiring Team',
            pdf_job_about: 'About the Job',
            pdf_dossier_kicker: 'LINKEDIN ULTIMATE EXPORTER · MULTI-ENTITY AI DOSSIER',
            pdf_dossier_title: 'Executive Intelligence Pack ({count} Records)',
            pdf_dossier_meta: '{jobs} Job Posting(s)  ·  {profiles} Person Profile(s)  ·  Generated {date}',
            pdf_dossier_col_entity: 'Entity',
        }),
        zh: Object.freeze({
            // Language selector
            lang_auto: '跟随页面',
            lang_en: 'English',
            lang_zh: '简体中文',
            lang_label: '界面语言',
            lang_hint: '自动模式优先跟随领英页面语言（回退系统默认）；导出文档按档案/职位正文语言自动匹配。当前界面：{active}',

            // Canonical values & display localizers
            val_auto: '自动',
            val_na: '暂无',
            val_not_disclosed: '未披露',
            val_not_explicitly_specified: '未明确要求',
            val_not_specified: '未注明',
            val_not_shown: '未显示',
            val_unknown: '未知',
            val_standard: '标准',
            val_easy_apply: '领英轻松申请 (Easy Apply)',
            val_external_apply: '官网 / 常规申请',
            val_recorded: '已记录',
            badge_open_to_work: '求职中',
            badge_hiring: '招聘中',
            workplace_remote: '远程',
            workplace_hybrid: '混合办公',
            workplace_onsite: '现场办公',
            emptype_full_time: '全职',
            emptype_part_time: '兼职',
            emptype_working_student: '学生兼职',
            emptype_internship: '实习',
            emptype_contract: '合同制',
            emptype_freelance: '自由职业',
            emptype_apprenticeship: '学徒制',
            emptype_seasonal: '季节性',
            seniority_exec: '高管 / C-Level',
            seniority_director: '总监 / 副总裁',
            seniority_manager: '经理 / 负责人 / 首席',
            seniority_senior: '资深 / 高级专员',
            seniority_ic: '专业人员 / IC',
            seniority_entry: '实习 / 初级',
            seniority_prof: '职场人士',
            edu_phd: '博士学位',
            edu_masters: '硕士 / MBA',
            edu_bachelors: '本科 / 大学学位',
            stack_hybrid: '混合架构（经典 PVS + 新版 SDUI）',
            stack_sdui: '新版 SDUI (Flagship-Web)',
            stack_pvs: '经典 PVS (Artdeco)',
            stack_fallback: '自适应语义兜底',
            source_live_dom: '实时 DOM',
            source_contact_overlay: '联系方式浮层',
            source_json_ld: 'JSON-LD',
            source_voyager_urn: 'Voyager 实体缓存',
            source_voyager_job: 'Voyager 职位缓存',
            depth_short_deep: '深度模式',
            depth_short_fast: '极速模式',

            // Profile section titles
            sec_about: '个人简介',
            sec_experience: '工作经历',
            sec_education: '教育背景',
            sec_skills: '技能专长',
            sec_certifications: '资格认证',
            sec_projects: '项目经历',
            sec_recommendations: '推荐信',
            sec_publications: '出版物',
            sec_patents: '专利',
            sec_honors: '荣誉与奖项',
            sec_languages: '语言能力',
            sec_volunteering: '志愿经历',
            sec_courses: '课程',
            sec_testScores: '考试成绩',
            sec_organizations: '社团与组织',
            sec_featured: '精选内容',
            sec_activity: '近期动态',
            sec_interests: '兴趣与关注',

            // AI Prompt Presets
            preset_none_label: '纯数据（无提示词）',
            preset_none_short: '纯数据',
            preset_interviewer_label: '面试准备 — 深度分析面试官',
            preset_interviewer_short: '面试官分析',
            preset_candidate_label: '候选人 / 同行对标评估',
            preset_candidate_short: '对标评估',
            preset_outreach_label: '精准破冰与人脉拓展策略',
            preset_outreach_short: '人脉破冰',
            preset_job_fit_label: '岗位匹配度与简历定制',
            preset_job_fit_short: '岗位匹配',
            preset_executive_brief_label: '精炼高管简报',
            preset_executive_brief_short: '高管简报',
            preset_interview_pack_label: '综合面试作战包（职位 + 面试官）',
            preset_interview_pack_short: '面试作战包',
            prompt_default_interviewer: '该面试官',
            prompt_default_profile: '该候选人',
            prompt_default_contact: '该联系人',
            prompt_default_position: '该职位',
            prompt_interviewer: [
                '> **AI 分析指令 — 面试官深度情报简报**',
                '> 你是一名资深高管面试策略师。请基于下方 **{name}** 的领英档案，输出以下分析：',
                '> 1. **职业轨迹与领域基因**：核心专长、晋升路径、职能关注重点与技术/业务深度。',
                '> 2. **潜在考察视角**：从其经历、项目、技能与动态/推荐信中推断，TA 在面试候选人时最看重哪些特质。',
                '> 3. **高频预测考题**：5 个尖锐的岗位/专业问题，以及 3 个可能追问的行为面试主题。',
                '> 4. **高价值反问清单**：4 个紧扣其背景与当前团队的深度反问（拒绝泛泛而谈）。',
                '> 5. **破冰与共鸣切入点**：可在开场 3 分钟内快速建立专业信任的具体契合点。',
                '',
            ].join('\n'),
            prompt_candidate: [
                '> **AI 分析指令 — 人才与职业对标评估**',
                '> 请仅依据下方证据，对 **{name}** 进行客观评估：',
                '> 1. **核心摘要与职级校准**：真实管理/业务范围、成长速度与核心优势长板。',
                '> 2. **已验证实力 vs. 未佐证声明**：交叉核验其技能列表与实际岗位/项目产出。',
                '> 3. **职业模式分析**：在职稳定性、内部晋升速率、行业切换轨迹与高含金量资质。',
                '> 4. **信息盲区与追问建议**：初筛或专业面试中需要重点核实的关键问题。',
                '',
            ].join('\n'),
            prompt_outreach: [
                '> **AI 分析指令 — 高回复率破冰与人脉拓展**',
                '> 请分析下方 **{name}** 的资料，并起草：',
                '> 1. **个性化共鸣锚点**：从其经历、教育、项目或近期动态中提炼 3 个真诚且不流于客套的细节。',
                '> 2. **领英好友申请附言**（280 字符以内，自然克制，零空洞套话）。',
                '> 3. **跟进约聊 / 内推私信**（简洁有力，突出明确价值与低门槛请求）。',
                '',
            ].join('\n'),
            prompt_job_fit: [
                '> **AI 分析指令 — 岗位拆解与简历精准对齐**',
                '> 请深度拆解下方 **{title}** 的职位描述，并输出：',
                '> 1. **硬性门槛 vs. 加分项**：区分真正的录用红线与锦上添花要求。',
                '> 2. **核心业务痛点**：该岗位入职前 90 天最需要解决的真实业务问题。',
                '> 3. **ATS 关键词与能力图谱**：按类别整理 Top 15 高优先级关键词与工具栈。',
                '> 4. **简历定制与面试策略**：简历中应重点放大的项目/指标，以及高频面试案例方向。',
                '',
            ].join('\n'),
            prompt_executive_brief: [
                '> **AI 分析指令 — 精炼一页纸高管简报**',
                '> 请将下方结构化领英情报浓缩为一份高密度一页纸简报：核心结论 (TL;DR)、Top 5 高价值事实、关键优势/核心要求、明显缺口或风险点，以及建议的下一步行动。',
                '',
            ].join('\n'),
            prompt_interview_pack: [
                '> **AI 分析指令 — 统一面试作战室合集**',
                '> 下方为合并打包的**目标职位描述 (JD)** 与相关**核心成员 / 面试官档案**。',
                '> 请将岗位要求与每位面试官的真实背景交叉对照，生成：',
                '> 1. **岗位真实画像校准**：对比官方 JD 与团队实际职业基因和技能结构的差异。',
                '> 2. **分面试官作战手册**：逐一拆解每位面试官的考察重心、答题框架调整建议与定制反问。',
                '> 3. **全流程统一叙事定位**：规划贯穿整轮面试的个人故事线、简历重点与案例排布。',
                '',
            ].join('\n'),

            // Progress status
            progress_initializing: '正在初始化采集...',
            progress_scanning_ssr: '正在扫描页面内嵌 SSR 数据...',
            progress_hydrating_lazy: '正在滚动水合懒加载模块 ({count})...',
            progress_expanding_profile: '正在展开折叠的档案描述...',
            progress_expanded_descriptions: '已展开 {count} 处折叠描述...',
            progress_parsing_profile: '正在解析个人档案结构...',
            progress_reading_contact: '正在静默读取联系方式...',
            progress_enriching_voyager: '正在通过 Voyager 补全完整结构化档案...',
            progress_hydrating_section: '正在补全完整「{section}」详情...',
            progress_fusing_data: '正在融合多源数据并计算职业情报分析...',
            progress_scanning_job: '正在扫描职位详情面板...',
            progress_expanding_job: '正在展开完整职位描述...',
            progress_extracting_job: '正在提取职位元数据、招聘团队与岗位要求...',
            progress_generating: '正在生成 {format}...',

            // Errors & Toasts
            err_clipboard_failed: '写入剪贴板失败，请检查浏览器剪贴板权限。',
            err_clipboard_simple: '写入剪贴板失败。',
            err_unsupported_format: '不支持的导出格式：{format}',
            err_unknown_context: '未能识别当前页面类型。',
            err_jd_not_loaded: '职位描述尚未加载完成，请先选中职位并等待右侧详情面板加载完毕。',
            err_invalid_backup: '无效的备份文件格式。',
            toast_open_target_page: '请打开任意领英个人档案 (/in/...) 或职位详情页 (/jobs/...) 进行导出，或按 Alt+L 打开档案库。',
            toast_export_in_progress: '当前已有导出任务正在执行，请稍候...',
            toast_token_suffix: ' · 约 {tokens} tokens',
            toast_complete_suffix: ' · 完整度 {percent}%',
            toast_copied_md: '已复制 AI 就绪 Markdown（{chars} 字符{tokenNote}{compNote}）',
            toast_pdf_ready: '极简矢量 PDF 已就绪：{filename}{compNote}',
            toast_downloaded: '已下载 {filename}（{chars} 字符{tokenNote}{compNote}）',
            toast_export_failed: '导出失败：{error}',
            toast_select_vault_first: '请先在本地档案库中勾选至少一条个人档案或职位记录。',
            toast_dossier_pdf_ready: '综合情报合集 PDF 已就绪（共 {count} 条记录）',
            toast_dossier_md_ready: '已下载 {filename}（约 {tokens} tokens）',
            toast_dossier_json_ready: '已下载 {filename}（共 {count} 条记录）',
            toast_dossier_copied: '已复制综合 AI 情报合集（共 {count} 条 · 约 {tokens} tokens）',
            toast_dossier_failed: '合集导出失败：{error}',
            toast_vault_empty: '本地档案库为空。',
            toast_vault_csv_exported: '已将 {count} 条档案库记录导出为 CSV。',
            toast_vault_backup_saved: '已将 {count} 条记录备份为 JSON。',
            toast_vault_imported: '已成功导入 {count} 条档案库记录。',
            toast_vault_import_failed: '导入失败：{error}',
            toast_vault_item_copied: '已复制 {title}（约 {tokens} tokens）',
            toast_vault_item_downloaded: '已下载 {filename}',
            toast_settings_reset: '已恢复全部默认设置。',
            toast_ssr_rescanned: '已重新扫描页面内嵌 SSR 数据。',
            toast_diag_copied: '诊断快照已复制到剪贴板。',

            // Floating Dock & Popover
            dock_drag_tip: '拖动调整悬浮条位置',
            dock_exporting: '导出中...',
            dock_profile_pdf: '档案 PDF',
            dock_job_pdf: '职位 PDF',
            dock_profile_md: '档案 MD',
            dock_job_md: '职位 MD',
            dock_profile_json: '档案 JSON',
            dock_job_json: '职位 JSON',
            dock_profile_copy: '复制档案 AI',
            dock_job_copy: '复制职位 AI',
            dock_export_fallback: '导出',
            dock_primary_tip: '主导出动作 ({format}) · 采集深度：{depth}',
            dock_chip_pdf: 'PDF',
            dock_chip_pdf_tip: '导出极简矢量 PDF (Alt+Shift+P)',
            dock_chip_md: 'MD',
            dock_chip_md_tip: '下载 AI 就绪 Markdown (Alt+Shift+M)',
            dock_chip_json: 'JSON',
            dock_chip_json_tip: '下载结构化 JSON v2 (Alt+Shift+J)',
            dock_chip_copy: '复制 AI',
            dock_chip_copy_tip: '一键复制 AI 就绪 Markdown 到剪贴板 (Alt+Shift+C)',
            dock_chip_copy_rc_suffix: ' · 右键选择 AI 提示词预设',
            dock_hub: '控制中心',
            dock_vault: 'LUE 档案库',
            dock_hub_tip: '打开导出控制中心与 AI 情报档案库 (Alt+L)',
            popover_copy_prompt_title: '选择 AI 提示词预设并复制',

            // 4-Tab Hub Shell
            hub_aria_label: '领英终极导出器控制中心',
            hub_title: '领英终极导出器',
            hub_subtitle: 'v{version} · AI 级领英档案与职位情报套件 · 100% 本地运行',
            hub_close_tip: '关闭 (Esc)',
            tab_studio: '导出工作台',
            tab_vault: '本地档案库 ({count})',
            tab_settings: '偏好设置',
            tab_diagnostics: '运行诊断',

            // Hub Tab 1: Studio
            studio_page_heading: '当前页面识别',
            studio_page_profile: '个人档案：/in/{vanity}',
            studio_page_job: '职位详情：#{jobId}',
            studio_page_job_active_pane: '当前面板',
            studio_page_other: '非目标领英页面',
            studio_page_other_hint: '请前往任意领英个人档案 (/in/...) 或职位详情页 (/jobs/...) 启动实时采集，或直接使用本地档案库。',
            studio_page_active_hint: '前端架构：{stack} · 采集深度：{depth}',
            studio_pill_profile: '档案就绪',
            studio_pill_job: '职位就绪',
            studio_pill_standby: '待命中',
            studio_cfg_heading: '采集深度与 AI 提示词配置',
            studio_depth_label: '采集深度',
            studio_depth_hint: '深度模式会自动滚动懒加载卡片、展开折叠描述、静默读取联系方式并补全被截断的技能与经历。',
            studio_depth_deep: '深度完整采集（推荐）',
            studio_depth_fast: '极速当前视图（零额外请求）',
            studio_prompt_label: 'AI 分析提示词头部（Markdown 与一键复制）',
            studio_prompt_hint: '自动在导出文本顶部附带定制分析提示词，粘贴到 ChatGPT / Claude / Gemini 即可立刻深度分析。',
            studio_engines_heading: '一键导出引擎',
            studio_fmt_pdf_title: '极简矢量 PDF',
            studio_fmt_pdf_desc: '单栏高管级排版、可选中文本、KPI 情报条、防孤行标题保护。(Alt+Shift+P)',
            studio_fmt_md_title: 'AI Markdown (.md)',
            studio_fmt_md_desc: 'YAML 前置元数据、工龄与晋升分析、技能佐证矩阵、完整原文描述。(Alt+Shift+M)',
            studio_fmt_json_title: '强类型 JSON (.json)',
            studio_fmt_json_desc: '确定性 Schema v2，含 ISO 日期、分析指标与完整度审计，开箱即用于 RAG。(Alt+Shift+J)',
            studio_fmt_copy_title: '一键复制给 AI',
            studio_fmt_copy_desc: '将完整 AI Markdown（含所选提示词预设）直接复制到剪贴板并估算 Token。(Alt+Shift+C)',
            studio_last_heading: '最近一次采集摘要',
            studio_last_summary: '{label} · 格式：{format} · {chars} 字符（约 {tokens} tokens）· 耗时 {ms}ms',

            // Hub Tab 2: Capture Vault
            vault_dossier_summary: '已选中 {total} 条记录（{jobs} 个职位 · {profiles} 份档案）— 合并打包为 1 份统一 AI 情报合集：',
            vault_dossier_copy: '复制合集',
            vault_dossier_md: '合集 MD',
            vault_dossier_pdf: '合集 PDF',
            vault_dossier_json: '合集 JSON',
            vault_clear: '清空勾选',
            vault_search_placeholder: '搜索姓名、职位、公司、技能...',
            vault_filter_all: '全部 ({count})',
            vault_filter_profiles: '个人档案 ({count})',
            vault_filter_jobs: '职位 ({count})',
            vault_btn_csv: 'CSV',
            vault_btn_csv_tip: '导出档案库汇总表为 CSV（支持 Excel / 表格直接打开）',
            vault_btn_backup: '备份',
            vault_btn_backup_tip: '导出完整档案库 JSON 备份',
            vault_btn_import: '导入',
            vault_btn_import_tip: '从 JSON 备份恢复档案库记录',
            vault_empty_title: '本地档案库暂无记录',
            vault_no_match_title: '未找到匹配的记录',
            vault_empty_hint: '每次导出的领英档案或职位都会自动归档于此，方便随时重新导出，或将「1 个目标职位 + 多位面试官」一键打包为综合 AI 情报合集。',
            vault_pill_job: '职位',
            vault_pill_profile: '档案',
            vault_default_job: '职位',
            vault_default_profile: '个人档案',
            vault_profile_stats: '{years} 年工龄 · {skills} 项技能',
            vault_act_copy_ai_label: 'AI',
            vault_act_copy_ai_tip: '复制 AI Markdown',
            vault_act_md_tip: '下载 Markdown',
            vault_act_pdf_tip: '导出极简矢量 PDF',
            vault_act_json_tip: '下载 JSON',
            vault_act_remove_tip: '从档案库移除',

            // Hub Tab 3: Settings
            settings_sec_interface: '语言与外观界面',
            settings_sec_capture: '深度采集引擎',
            settings_sec_ai: 'AI 情报分析与输出格式',
            settings_sec_vault: '档案库、快捷键与维护',
            settings_default_action_label: '悬浮条主按钮动作',
            settings_default_action_hint: '点击主蓝色胶囊按钮时触发的默认导出格式。',
            settings_action_pdf: '极简矢量 PDF',
            settings_action_md: 'AI 就绪 Markdown (.md)',
            settings_action_json: '结构化 JSON (.json)',
            settings_action_copy: '一键复制给 AI',
            settings_hydrate_label: '渐进式懒加载水合',
            settings_hydrate_hint: '平滑滚动档案页面以触发懒加载模块，完成后自动精准还原滚动位置。',
            settings_contact_label: '静默采集联系方式浮层',
            settings_contact_hint: '快速无闪烁读取「联系方式」弹窗中的邮箱、个人网站、电话、X/Twitter 与好友时间。',
            settings_enrich_label: '补全截断模块（Voyager + 详情页）',
            settings_enrich_hint: '当领英通过「显示全部」折叠技能、经历或认证时，以限流保护的温和节奏自动补全。',
            settings_activity_label: '包含近期动态摘录',
            settings_activity_hint: '采集个人档案上可见的近期发帖与动态摘录。',
            settings_interests_label: '包含兴趣与关注板块',
            settings_interests_hint: '采集关注的行业领袖、公司与群组。',
            settings_company_about_label: '职位导出附带「关于公司」卡片',
            settings_company_about_hint: '在职位导出末尾追加公司简介、所属行业与员工规模。',
            settings_analytics_label: '包含职业与职位情报分析',
            settings_analytics_hint: '本地确定性计算去重净工龄、内部晋升轨迹、职业空窗、技能佐证矩阵与岗位工具信号。',
            settings_audit_label: '包含数据完整度与来源审计',
            settings_audit_hint: '精确报告各板块采集条数与数据来源，防止 AI 对未展示内容产生幻觉。',
            settings_yaml_label: 'Markdown 顶部包含 YAML Frontmatter',
            settings_yaml_hint: '在 .md 文件顶部生成兼容 Obsidian / Notion / LLM 的 YAML 结构化元数据头。',
            settings_paper_label: 'PDF 纸张尺寸',
            settings_paper_hint: '极简矢量 PDF 的页面规格。',
            settings_paper_a4: 'A4（210 x 297 mm — 国际通用）',
            settings_paper_letter: 'US Letter（8.5 x 11 英寸）',
            settings_density_label: 'PDF 排版密度',
            settings_density_hint: '调节字号与行距以平衡信息密度与高管级阅读观感。',
            settings_density_exec: '高管均衡版（推荐）',
            settings_density_compact: '紧凑高密度版',
            settings_density_spacious: '舒朗杂志版',
            settings_filename_label: '导出文件命名规则',
            settings_filename_hint: '控制生成的 PDF / MD / JSON 文件名格式。',
            settings_filename_typed: '按类型前缀：Profile - 姓名 - 职位 (YYYY-MM-DD)',
            settings_filename_classic: '经典格式：公司 - 职位 (YYYY-MM-DD)',
            settings_filename_date: '按日期前缀：YYYY-MM-DD - 类型 - 名称',
            settings_theme_label: '界面主题',
            settings_theme_hint: '自动同步领英当前浅色 / 深色模式。',
            settings_theme_auto: '自动（跟随领英主题）',
            settings_theme_light: '浅色模式',
            settings_theme_dark: '深色模式',
            settings_dock_label: '悬浮快捷条显示策略',
            settings_dock_hint: '控制右下角悬浮快捷条何时展示。',
            settings_dock_smart: '智能模式（档案/职位页全功能，其余页紧凑档案库）',
            settings_dock_focused: '专注模式（仅在个人档案与职位页显示）',
            settings_dock_always: '始终显示',
            settings_dock_hidden: '隐藏（仅通过 Alt+L 或脚本管理器菜单呼出）',
            settings_autosave_label: '导出后自动归档至本地档案库',
            settings_autosave_hint: '保留可搜索的本地副本，支持随时二次导出与多实体 AI 合集打包。',
            settings_hotkeys_label: '启用全局快捷键',
            settings_hotkeys_hint: 'Alt+Shift+P (PDF) · Alt+Shift+M (MD) · Alt+Shift+J (JSON) · Alt+Shift+C (复制 AI) · Alt+L (控制中心)。',
            settings_tokens_label: '在提示中显示预估 LLM Token 数',
            settings_tokens_hint: '每次导出或复制时在通知条展示估算 Token 消耗。',
            settings_reset_label: '重置全部偏好设置',
            settings_reset_hint: '恢复全部默认配置（不会清除本地档案库中的历史记录）。',
            settings_reset_btn: '恢复默认',

            // Hub Tab 4: Diagnostics
            diag_heading: '实时引擎诊断',
            diag_rescan_btn: '重新扫描 SSR',
            diag_copy_btn: '复制诊断信息',

            // Tampermonkey Menu Commands
            menu_export_pdf: '导出当前页面为极简 PDF (Alt+Shift+P)',
            menu_export_md: '下载 AI 就绪 Markdown (Alt+Shift+M)',
            menu_export_json: '下载结构化 JSON (Alt+Shift+J)',
            menu_copy_ai: '一键复制 AI Markdown (Alt+Shift+C)',
            menu_open_hub: '打开导出中心与 AI 档案库 (Alt+L)',
            menu_check_updates: '🔄 检查更新',
            update_checking: '正在检查 GitHub 最新版本…',
            update_up_to_date: '当前已是最新版本（v{ver}）',
            update_available_toast: '发现新版本 v{latest}（当前 v{current}）',
            update_confirm_install: '发现新版本 v{latest}（当前版本 v{current}）。\n\n是否立即打开 GitHub 脚本链接更新？',
            update_failed: '检查更新失败（网络异常或超时）',
            update_unsupported_confirm: '当前脚本管理器不支持在线检查更新。\n\n是否打开 GitHub 仓库手动查看？',

            // Markdown & Vector PDF Document Chrome
            doc_verified_badge: '[已认证]',
            doc_location: '所在地',
            doc_industry: '所属行业',
            doc_linkedin_url: '领英链接',
            doc_status_badge: '状态标识',
            doc_network: '人脉网络',
            doc_degree: '人脉关系：{val}',
            doc_followers: '关注者：{val}',
            doc_connections: '好友：{val}',
            doc_mutual_connections: '共同好友',
            doc_email: '邮箱',
            doc_phone: '电话',
            doc_websites: '个人网站',
            doc_twitter: 'X / Twitter',
            doc_connected_since: '建立联系时间',
            doc_career_snapshot: '职业情报总览',
            doc_tbl_metric: '指标',
            doc_tbl_value: '数值',
            doc_metric_net_exp: '去重净工龄',
            doc_net_exp_val: '{human}（{years} 年{overlapNote}）',
            doc_overlap_note: '，已扣除 {overlap} 并行重叠期',
            doc_metric_current_role: '当前职位与在职时长',
            doc_metric_current_company_tenure: '当前公司累计任期',
            doc_metric_footprint: '职业足迹',
            doc_footprint_val: '共 {roles} 段经历，横跨 {companies} 家机构 · 平均单家任期：{avg}',
            doc_metric_longest_tenure: '最长单家任期',
            doc_metric_seniority: '职级演进轨迹',
            doc_metric_highest_edu: '最高教育背景',
            doc_metric_skills_evidence: '技能佐证度',
            doc_skills_evidence_val: '共 {total} 项技能（{verified} 项有经历佐证）',
            doc_promotions_heading: '识别到的内部晋升与多岗位轨迹：',
            doc_gaps_heading: '时间线空窗期（> 3 个月，仅基于客观起止日期）：',
            doc_gap_item: '{from} 至 {to}（{duration}）',
            doc_role_fallback: '职位',
            doc_dates: '时间',
            doc_type: '类型',
            doc_track_multi: '晋升轨迹',
            doc_track_multi_val: '同公司多岗位晋升',
            doc_company_page: '公司主页',
            doc_role_skills: '岗位技能',
            doc_attachments: '相关附件',
            doc_degree_label: '学位/专业',
            doc_grade_gpa: '成绩/GPA',
            doc_activities: '社团与活动',
            doc_cert_col_name: '认证名称',
            doc_cert_col_issuer: '颁发机构',
            doc_cert_col_dates: '颁发 / 有效期',
            doc_cert_col_cred: '证书编号 / 验证链接',
            doc_exp_prefix: '有效期至：{date}',
            doc_verify: '核验',
            doc_associated_with: '关联经历',
            doc_project_link: '项目链接',
            doc_skills_matrix_title: '技能与佐证矩阵 ({count})',
            doc_skills_verified_heading: '经历佐证技能（在工作描述或岗位标签中出现）：',
            doc_skill_col_name: '技能',
            doc_skill_col_mentions: '经历提及次数',
            doc_skill_col_endorsements: '认可数',
            doc_skills_additional_heading: '其余已列技能 ({count})：',
            doc_recommender_fallback: '推荐人',
            doc_profile_link: '档案主页',
            doc_lang_col_lang: '语言',
            doc_lang_col_prof: '熟练度',
            doc_link: '链接',
            doc_post: '原文',
            doc_recent_activity_signals: '近期动态信号 ({count})',
            doc_audit_title: '数据完整度与来源审计',
            doc_audit_line1: '- **采集深度**：{depth} | **前端栈**：{stack} | **数据来源**：{sources}',
            doc_audit_line2: '- **完整度评分**：{score}%（已完整采集 {complete}/{detected} 个识别到的板块）',
            doc_audit_partial: '- **部分采集板块**：{items}',

            // Job Markdown chrome
            doc_job_col_field: '字段',
            doc_job_col_details: '详情',
            doc_job_company: '招聘公司',
            doc_job_loc_mode: '地点与办公模式',
            doc_job_emp_level: '雇佣类型与职级',
            doc_job_comp: '薪资范围',
            doc_job_posted: '发布时间 / 申请人数',
            doc_job_channel: '申请渠道',
            doc_job_apply_link: '投递链接',
            doc_job_url: '职位链接',
            doc_job_signals_title: '岗位自动情报信号',
            doc_job_stated_exp: '明确经验要求',
            doc_job_edu_signals: '学历要求信号',
            doc_job_lang_signals: '语言要求信号',
            doc_job_detected_tools: '识别到的工具 / 领域 / 资质',
            doc_job_listed_skills: '领英标注技能',
            doc_job_hiring_team: '招聘团队 ({count})',
            doc_job_linkedin_profile: '领英档案',
            doc_job_about_verbatim: '职位详情（原文）',
            doc_job_desc_missing: '_未能提取到职位描述。_',
            doc_job_about_company: '关于 {company}',
            doc_followers_count: '{count} 位关注者',

            // Dossier Markdown chrome
            doc_dossier_title: '# 领英 AI 综合情报合集 ({date})',
            doc_dossier_subtitle: '已合并打包 **{jobs} 个职位** 与 **{profiles} 份个人档案**，供 AI 统一关联分析。',
            doc_dossier_index: '## 情报合集目录',
            doc_dossier_col_type: '类型',
            doc_dossier_col_name: '姓名 / 职位',
            doc_dossier_col_org: '机构 / 地点',
            doc_dossier_col_captured: '采集日期',
            doc_type_job: '职位',
            doc_type_profile: '档案',

            // Vector PDF chrome
            pdf_profile_kicker: '领英个人档案高管情报简报',
            pdf_verified_tag: '已认证',
            pdf_degree_short: '{deg} 度人脉',
            pdf_followers_short: '{count} 关注者',
            pdf_connections_short: '{count} 好友',
            pdf_connected_short: '好友建立：{date}',
            pdf_exported_profile: '导出日期：{date}  |  领英档案：',
            pdf_kpi_net_exp: '去重净工龄',
            pdf_kpi_net_exp_val: '{years} 年（{roles} 段经历）',
            pdf_kpi_orgs: '任职机构',
            pdf_kpi_orgs_val: '{count} 家 · 平均 {avg}',
            pdf_kpi_seniority: '职级定位',
            pdf_kpi_skills_audit: '技能与完整度',
            pdf_kpi_skills_audit_val: '{count} 项技能（{score}%）',
            pdf_internal_promotions: '内部晋升轨迹：',
            pdf_grade_prefix: '成绩：{grade}',
            pdf_activities_prefix: '社团活动：{activities}',
            pdf_skills_prefix: '技能：{skills}',
            pdf_cert_col_date: '日期',
            pdf_cert_col_id: '证书编号',
            pdf_exp_short: '有效至 {date}',
            pdf_skills_sec_title: '技能专长（共 {total} 项 · {verified} 项经历佐证）',
            pdf_audit_footer: '领英终极导出器 v{version}  ·  采集深度：{depth}  ·  完整度：{score}%（{complete}/{detected} 个板块）  ·  来源：{sources}',
            pdf_job_kicker_default: '领英招聘职位',
            pdf_job_title_default: '领英职位详情',
            pdf_exported_job: '导出日期：{date}  |  投递渠道：{channel}  |  链接：',
            pdf_kpi_work_mode: '办公模式 / 类型',
            pdf_kpi_comp: '薪资范围',
            pdf_kpi_exp_signal: '经验要求',
            pdf_kpi_langs_tools: '语言 / 工具信号',
            pdf_kpi_langs_tools_val: '{count} 项工具 · {langs}',
            pdf_job_hiring_team: '招聘团队',
            pdf_job_about: '职位详情',
            pdf_dossier_kicker: '领英终极导出器 · 多实体 AI 情报合集',
            pdf_dossier_title: '综合高管情报包（共 {count} 条记录）',
            pdf_dossier_meta: '{jobs} 个职位  ·  {profiles} 份个人档案  ·  生成于 {date}',
            pdf_dossier_col_entity: '实体名称',
        }),
    });

    const CJK_HAN_RE = /[\u3400-\u4DBF\u4E00-\u9FFF\uF900-\uFAFF]/g;
    const JP_KANA_RE = /[\u3040-\u30FF\u31F0-\u31FF]/g;
    const KO_HANGUL_RE = /[\uAC00-\uD7AF\u1100-\u11FF]/g;
    const LATIN_LETTER_RE = /[A-Za-z\u00C0-\u024F]/g;

    function normalizeLangTag(raw) {
        const tag = String(raw || '').trim().toLowerCase();
        if (!tag) return '';
        return tag.startsWith('zh') ? 'zh' : 'en';
    }

    function detectPlatformLocale(rootDoc = null) {
        try {
            const doc = rootDoc || (typeof document !== 'undefined' ? document : null);
            if (doc) {
                const htmlLang = doc.documentElement?.getAttribute?.('lang') || doc.documentElement?.lang || '';
                const fromHtml = normalizeLangTag(htmlLang);
                if (fromHtml) return fromHtml;

                const metaEl = doc.querySelector?.('meta[name="i18nLocale"], meta[name="locale"], meta[property="og:locale"]');
                const fromMeta = normalizeLangTag(metaEl?.getAttribute?.('content') || '');
                if (fromMeta) return fromMeta;

                if (!rootDoc && typeof doc.cookie === 'string' && doc.cookie) {
                    const m = doc.cookie.match(/(?:^|;\s*)lang=[^;]*\blang=([a-z]{2}(?:-[a-z0-9]+)?)/i);
                    const fromCookie = normalizeLangTag(m ? m[1] : '');
                    if (fromCookie) return fromCookie;
                }
            }
        } catch (_) {}
        return '';
    }

    function detectSystemLocale() {
        try {
            const nav = typeof navigator !== 'undefined' && navigator ? navigator : null;
            const langs = nav && Array.isArray(nav.languages) && nav.languages.length > 0
                ? nav.languages
                : [nav ? (nav.language || nav.userLanguage || '') : ''];
            for (const tag of langs) {
                const norm = normalizeLangTag(tag);
                if (norm) return norm;
            }
        } catch (_) {}
        return 'en';
    }

    function resolveUiLocale() {
        if (CONFIG && (CONFIG.uiLang === 'en' || CONFIG.uiLang === 'zh')) {
            return CONFIG.uiLang;
        }
        return detectPlatformLocale() || detectSystemLocale();
    }

    function tFor(locale, key, vars = null) {
        const loc = locale === 'zh' ? 'zh' : 'en';
        const dict = I18N[loc] || I18N.en;
        let str = Object.prototype.hasOwnProperty.call(dict, key)
            ? dict[key]
            : (Object.prototype.hasOwnProperty.call(I18N.en, key) ? I18N.en[key] : key);
        if (vars && typeof vars === 'object') {
            for (const [k, v] of Object.entries(vars)) {
                str = str.replaceAll(`{${k}}`, String(v ?? ''));
            }
        }
        return str;
    }

    function t(key, vars = null) {
        return tFor(resolveUiLocale(), key, vars);
    }

    function detectTextContentLocale(primarySamples, secondarySamples = [], fallbackLocale = 'en') {
        const scoreText = (chunks) => {
            const text = (Array.isArray(chunks) ? chunks : [chunks])
                .filter(Boolean)
                .map((s) => String(s))
                .join(' ');
            const han = (text.match(CJK_HAN_RE) || []).length;
            const kana = (text.match(JP_KANA_RE) || []).length;
            const hangul = (text.match(KO_HANGUL_RE) || []).length;
            const latin = (text.match(LATIN_LETTER_RE) || []).length;
            return { han, kana, hangul, latin };
        };

        let stats = scoreText(primarySamples);
        if (stats.han + stats.kana + stats.hangul + stats.latin < 4) {
            const pArr = Array.isArray(primarySamples) ? primarySamples : [primarySamples];
            const sArr = Array.isArray(secondarySamples) ? secondarySamples : [secondarySamples];
            stats = scoreText([...pArr, ...sArr]);
        }

        const { han, kana, hangul, latin } = stats;
        const total = han + kana + hangul + latin;
        if (total === 0) return fallbackLocale === 'zh' ? 'zh' : 'en';

        // Exclude Japanese (Kana + Kanji) and Korean (Hangul) from Simplified Chinese template selection
        if (kana >= 3 && kana >= han * 0.15) return 'en';
        if (hangul >= 4 && hangul > han) return 'en';

        if (han === 0) return 'en';
        // One Han character carries ~3.5x the semantic weight of one Latin letter
        // so Chinese tech profiles/JDs rich in English frameworks still resolve to 'zh'.
        const weightedHanRatio = (han * 3.5) / (han * 3.5 + latin);
        if (han >= 4 && weightedHanRatio >= 0.25) return 'zh';
        if (latin === 0 && han >= 2) return 'zh';
        return 'en';
    }

    function resolveRecordContentLocale(record, fallbackLocale = null) {
        const fallback = (fallbackLocale === 'zh' || fallbackLocale === 'en')
            ? fallbackLocale
            : (detectPlatformLocale() || 'en');
        if (!record || typeof record !== 'object') return fallback;

        if (record.entityType === 'profile' && record.profile) {
            const p = record.profile;
            const primary = [
                p.headline,
                p.about,
                ...(Array.isArray(p.experience) ? p.experience.flatMap((r) => [r?.title, r?.description]) : []),
                ...(Array.isArray(p.education) ? p.education.flatMap((e) => [e?.degree, e?.fieldOfStudy, e?.description]) : []),
                ...(Array.isArray(p.projects) ? p.projects.flatMap((pr) => [pr?.name, pr?.description]) : []),
                ...(Array.isArray(p.recommendations) ? p.recommendations.map((rc) => rc?.text) : []),
            ];
            const secondary = [
                p.fullName,
                p.location,
                p.industry,
                ...(Array.isArray(p.experience) ? p.experience.map((r) => r?.company) : []),
                ...(Array.isArray(p.education) ? p.education.map((e) => e?.school) : []),
                ...(Array.isArray(p.skills) ? p.skills.slice(0, 20).map((s) => (typeof s === 'string' ? s : s?.name)) : []),
            ];
            return detectTextContentLocale(primary, secondary, fallback);
        }

        if (record.entityType === 'job' && record.job) {
            const j = record.job;
            const primary = [
                j.title,
                j.descriptionPlain || j.descriptionMarkdown,
                j.companyAbout?.description,
            ];
            const secondary = [
                j.company,
                j.location,
                j.seniorityLevel,
                ...(Array.isArray(j.hiringTeam) ? j.hiringTeam.map((m) => m?.headline) : []),
            ];
            return detectTextContentLocale(primary, secondary, fallback);
        }

        return fallback;
    }

    function resolveDossierContentLocale(records, fallbackLocale = null) {
        const fallback = (fallbackLocale === 'zh' || fallbackLocale === 'en')
            ? fallbackLocale
            : (detectPlatformLocale() || 'en');
        if (!Array.isArray(records) || records.length === 0) return fallback;
        let zhCount = 0;
        let enCount = 0;
        for (const r of records) {
            if (resolveRecordContentLocale(r, fallback) === 'zh') zhCount++;
            else enCount++;
        }
        return zhCount > enCount ? 'zh' : 'en';
    }

    function getPromptPresetLabel(preset) {
        if (!preset) return '';
        return preset.labelKey ? t(preset.labelKey) : (preset.label || '');
    }

    function localizeSectionKey(key, locale = resolveUiLocale()) {
        const k = `sec_${key}`;
        return Object.prototype.hasOwnProperty.call(I18N.en, k) ? tFor(locale, k) : key;
    }

    function localizeDepth(depth, locale = resolveUiLocale()) {
        return depth === 'fast' ? tFor(locale, 'depth_short_fast') : tFor(locale, 'depth_short_deep');
    }

    function localizeStack(stack, locale = resolveUiLocale()) {
        const map = {
            'Hybrid (Classic PVS + Modern SDUI)': 'stack_hybrid',
            'Modern SDUI (Flagship-Web)': 'stack_sdui',
            'Classic PVS (Artdeco)': 'stack_pvs',
            'Adaptive Semantic Fallback': 'stack_fallback',
        };
        return map[stack] ? tFor(locale, map[stack]) : (stack || '');
    }

    function localizeSource(src, locale = resolveUiLocale()) {
        const map = {
            'Live DOM': 'source_live_dom',
            'Contact Overlay': 'source_contact_overlay',
            'JSON-LD': 'source_json_ld',
            'Voyager URN Store': 'source_voyager_urn',
            'Voyager Job Store': 'source_voyager_job',
        };
        return map[src] ? tFor(locale, map[src]) : src;
    }

    function localizeCanonicalText(val, locale = resolveUiLocale()) {
        if (!val) return '';
        const map = {
            'N/A': 'val_na',
            'Not disclosed': 'val_not_disclosed',
            'Not explicitly specified': 'val_not_explicitly_specified',
            'Not specified': 'val_not_specified',
            'Not shown': 'val_not_shown',
            'Unknown': 'val_unknown',
            'Standard': 'val_standard',
            'LinkedIn Easy Apply': 'val_easy_apply',
            'External / Standard': 'val_external_apply',
            'Open to Work': 'badge_open_to_work',
            'Hiring': 'badge_hiring',
            'Remote': 'workplace_remote',
            'Hybrid': 'workplace_hybrid',
            'On-site': 'workplace_onsite',
            'Full-time': 'emptype_full_time',
            'Part-time': 'emptype_part_time',
            'Working Student': 'emptype_working_student',
            'Internship': 'emptype_internship',
            'Contract': 'emptype_contract',
            'Freelance': 'emptype_freelance',
            'Apprenticeship': 'emptype_apprenticeship',
            'Seasonal': 'emptype_seasonal',
            'Executive / C-Suite': 'seniority_exec',
            'Director / VP': 'seniority_director',
            'Manager / Lead / Principal': 'seniority_manager',
            'Senior / Associate': 'seniority_senior',
            'Professional / IC': 'seniority_ic',
            'Intern / Entry': 'seniority_entry',
            'Professional': 'seniority_prof',
            'PhD / Doctorate': 'edu_phd',
            "Master's / MBA": 'edu_masters',
            "Bachelor's / University Degree": 'edu_bachelors',
        };
        if (map[val]) return tFor(locale, map[val]);
        if (typeof val === 'string' && val.includes(' -> ')) {
            return val.split(' -> ').map((seg) => localizeCanonicalText(seg.trim(), locale)).join(' -> ');
        }
        return val;
    }

    function localizeDurationString(val, locale = resolveUiLocale()) {
        if (!val) return '';
        if (val === 'N/A') return tFor(locale, 'val_na');
        if (locale !== 'zh') return val;
        return String(val)
            .replace(/(\d+)\s*yrs?\s+(\d+)\s*mos?/gi, '$1 年 $2 个月')
            .replace(/(\d+)\s*yrs?/gi, '$1 年')
            .replace(/(\d+)\s*mos?/gi, '$1 个月');
    }

    function localizeMonthsHuman(months, locale = resolveUiLocale()) {
        if (!months || months <= 0) return tFor(locale, 'val_na');
        if (locale !== 'zh') return formatMonthsHuman(months);
        const yrs = Math.floor(months / 12);
        const mos = months % 12;
        if (yrs === 0) return `${mos} 个月`;
        if (mos === 0) return `${yrs} 年`;
        return `${yrs} 年 ${mos} 个月`;
    }

    function localizeDateRange(dr, locale = resolveUiLocale()) {
        if (!dr) return '';
        if (locale !== 'zh') return formatDateRangeReadable(dr);
        if (dr.startYear) {
            const s = dr.startMonth ? `${dr.startYear}年${dr.startMonth}月` : `${dr.startYear}年`;
            const e = dr.isPresent
                ? '至今'
                : (dr.endYear ? (dr.endMonth ? `${dr.endYear}年${dr.endMonth}月` : `${dr.endYear}年`) : '');
            if (e && e !== s) return `${s} – ${e}`;
            return s;
        }
        return dr.rawRange || '';
    }

    function loadVault() {
        const raw = gmGetRaw(KEYS.VAULT);
        if (!Array.isArray(raw)) return [];
        return raw.filter((item) => item && typeof item === 'object' && item.id && item.entityType);
    }

    let VAULT = loadVault();

    function persistVault() {
        const cap = CONFIG.maxVaultItems || 150;
        if (VAULT.length > cap) {
            VAULT = VAULT.slice(0, cap);
        }
        gmSetRaw(KEYS.VAULT, VAULT);
    }

    function compactRecordForVault(record) {
        return JSON.parse(JSON.stringify(record, (k, v) => (k.startsWith('_') ? undefined : v)));
    }

    function upsertVaultRecord(record) {
        if (!record || !record.id) return;
        const compacted = compactRecordForVault(record);
        const idx = VAULT.findIndex((x) => x.id === compacted.id);
        if (idx >= 0) {
            compacted.captureCount = (VAULT[idx].captureCount || 1) + 1;
            VAULT.splice(idx, 1);
        } else {
            compacted.captureCount = 1;
        }
        VAULT.unshift(compacted);
        persistVault();
    }

    function removeVaultRecords(ids) {
        const idSet = new Set(ids);
        VAULT = VAULT.filter((x) => !idSet.has(x.id));
        persistVault();
    }

    function loadStats() {
        const raw = gmGetRaw(KEYS.STATS);
        return Object.assign({ totalExports: 0, profileExports: 0, jobExports: 0, dossierExports: 0 }, raw && typeof raw === 'object' ? raw : {});
    }

    let STATS = loadStats();

    function recordExportStat(entityType) {
        STATS.totalExports = (STATS.totalExports || 0) + 1;
        if (entityType === 'profile') STATS.profileExports = (STATS.profileExports || 0) + 1;
        else if (entityType === 'job') STATS.jobExports = (STATS.jobExports || 0) + 1;
        else if (entityType === 'dossier') STATS.dossierExports = (STATS.dossierExports || 0) + 1;
        gmSetRaw(KEYS.STATS, STATS);
    }

    if (!IS_TEST_ENV && typeof GM_addValueChangeListener === 'function') {
        try {
            GM_addValueChangeListener(KEYS.CONFIG, (_k, _o, nv, remote) => {
                if (remote && nv) {
                    CONFIG = sanitizeConfig(nv);
                    if (typeof registerMenuCommands === 'function') registerMenuCommands();
                    if (typeof uiRefreshAll === 'function') uiRefreshAll();
                }
            });
            GM_addValueChangeListener(KEYS.VAULT, (_k, _o, nv, remote) => {
                if (remote && Array.isArray(nv)) {
                    VAULT = nv;
                    if (typeof uiRefreshAll === 'function') uiRefreshAll();
                }
            });
        } catch (_) {}
    }

    /* =========================================================================
     * 2. Passive Read-Only Network Sniffer & Voyager URN Graph Store
     * ========================================================================= */

    const VOYAGER_STORE = {
        profilesByVanity: new Map(),   // vanityName -> { urn, profile, positions, educations, skills, certifications, projects, publications, honors, languages, volunteering, courses, patents, testScores, organizations, recommendations, contactInfo, cards, updatedAt }
        vanityByUrn: new Map(),        // urn:li:fsd_profile:... -> vanityName
        jobsById: new Map(),           // jobId -> { jobPosting, company, hiringTeam, skills, updatedAt }
        companiesByUrn: new Map(),     // urn -> company obj
        geosByUrn: new Map(),          // urn -> geo name
        industriesByUrn: new Map(),    // urn -> industry name
        liveDecorationIds: new Set(),  // Observed from live browser traffic
        liveQueryIds: new Map(),       // operation prefix -> full queryId
        snifferStats: {
            interceptedResponses: 0,
            embeddedPayloads: 0,
            entitiesIndexed: 0,
            blockedStrayNavigations: 0,
            lastSignalAt: null,
        },
        circuitBreakerUntil: 0,
        lastRateLimitStatus: null,
    };

    function isCircuitBreakerOpen() {
        return Date.now() < VOYAGER_STORE.circuitBreakerUntil;
    }

    function tripCircuitBreaker(status) {
        VOYAGER_STORE.circuitBreakerUntil = Date.now() + RATE_LIMIT_COOLDOWN_MS;
        VOYAGER_STORE.lastRateLimitStatus = status;
    }

    function ensureProfileBucket(vanity) {
        const key = String(vanity || '').trim().toLowerCase();
        if (!key) return null;
        let bucket = VOYAGER_STORE.profilesByVanity.get(key);
        if (!bucket) {
            if (VOYAGER_STORE.profilesByVanity.size >= MAX_VOYAGER_PROFILES) {
                const oldestKey = VOYAGER_STORE.profilesByVanity.keys().next().value;
                if (oldestKey) VOYAGER_STORE.profilesByVanity.delete(oldestKey);
            }
            bucket = {
                vanity: key,
                urn: '',
                profile: null,
                positions: new Map(),
                educations: new Map(),
                skills: new Map(),
                certifications: new Map(),
                projects: new Map(),
                publications: new Map(),
                honors: new Map(),
                languages: new Map(),
                volunteering: new Map(),
                courses: new Map(),
                patents: new Map(),
                testScores: new Map(),
                organizations: new Map(),
                recommendations: new Map(),
                contactInfo: null,
                updatedAt: Date.now(),
            };
            VOYAGER_STORE.profilesByVanity.set(key, bucket);
        }
        bucket.updatedAt = Date.now();
        return bucket;
    }

    function ensureJobBucket(jobId) {
        const key = String(jobId || '').replace(/\D+/g, '');
        if (!key) return null;
        let bucket = VOYAGER_STORE.jobsById.get(key);
        if (!bucket) {
            if (VOYAGER_STORE.jobsById.size >= MAX_VOYAGER_JOBS) {
                const oldestKey = VOYAGER_STORE.jobsById.keys().next().value;
                if (oldestKey) VOYAGER_STORE.jobsById.delete(oldestKey);
            }
            bucket = {
                jobId: key,
                jobPosting: null,
                company: null,
                skills: [],
                hiringTeam: [],
                updatedAt: Date.now(),
            };
            VOYAGER_STORE.jobsById.set(key, bucket);
        }
        bucket.updatedAt = Date.now();
        return bucket;
    }

    function extractProfileUrnFromEntity(item) {
        if (!item || typeof item !== 'object') return '';
        if (typeof item['*profile'] === 'string' && item['*profile'].includes('fsd_profile')) {
            return item['*profile'];
        }
        if (typeof item.profileUrn === 'string' && item.profileUrn.includes('fsd_profile')) {
            return item.profileUrn;
        }
        const urn = String(item.entityUrn || '');
        // Pattern: urn:li:fsd_profilePosition:(ACoAAA...,123456) or urn:li:fs_position:(ACoAAA...,123456)
        const m = urn.match(/\((ACoA[A-Za-z0-9_-]+|urn:li:fsd_profile:[A-Za-z0-9_-]+)/);
        if (m) {
            return m[1].startsWith('urn:') ? m[1] : `urn:li:fsd_profile:${m[1]}`;
        }
        return '';
    }

    function readTextField(val) {
        if (!val) return '';
        if (typeof val === 'string') return val.trim();
        if (typeof val === 'object') {
            if (typeof val.text === 'string') return val.text.trim();
            if (val.text && typeof val.text.text === 'string') return val.text.text.trim();
            if (typeof val.localizedName === 'string') return val.localizedName.trim();
            if (typeof val.name === 'string') return val.name.trim();
            if (typeof val.defaultLocalizedName === 'string') return val.defaultLocalizedName.trim();
        }
        return '';
    }

    function normalizeVoyagerDateRange(dr) {
        if (!dr || typeof dr !== 'object') return null;
        const start = dr.start || dr.startDate || null;
        const end = dr.end || dr.endDate || null;
        if (!start && !end) return null;
        return {
            startYear: start && start.year ? Number(start.year) : null,
            startMonth: start && start.month ? Number(start.month) : null,
            endYear: end && end.year ? Number(end.year) : null,
            endMonth: end && end.month ? Number(end.month) : null,
            isPresent: !end,
        };
    }

    function ingestVoyagerPayload(payload, hintUrl = '') {
        if (!payload || typeof payload !== 'object') return 0;

        // Observe live decorationId / queryId from URL passively
        if (hintUrl) {
            const decoM = hintUrl.match(/decorationId=([^&]+)/);
            if (decoM) {
                try {
                    const dec = decodeURIComponent(decoM[1]);
                    if (dec.includes('FullProfileWithEntities')) {
                        VOYAGER_STORE.liveDecorationIds.add(dec);
                    }
                } catch (_) {}
            }
            const qM = hintUrl.match(/queryId=([^&]+)/);
            if (qM) {
                try {
                    const qid = decodeURIComponent(qM[1]);
                    const prefix = qid.split('.')[0];
                    if (prefix) VOYAGER_STORE.liveQueryIds.set(prefix, qid);
                } catch (_) {}
            }
        }

        const included = [];
        if (Array.isArray(payload.included)) included.push(...payload.included);
        if (payload.data && typeof payload.data === 'object') {
            included.push(payload.data);
            if (Array.isArray(payload.data.elements)) included.push(...payload.data.elements);
        }
        if (included.length === 0) return 0;

        // Pass 1: Index reference lookup tables (Geo, Industry, Company, Profile URN -> vanityName)
        let hintProfileUrn = '';
        let hintVanity = '';
        if (hintUrl) {
            const vm = hintUrl.match(/memberIdentity=([^&]+)/);
            if (vm) {
                try { hintVanity = decodeURIComponent(vm[1]).toLowerCase(); } catch (_) {}
            }
            const pm = hintUrl.match(/profileUrn[:=](?:urn%3Ali%3Afsd_profile%3A|urn:li:fsd_profile:)([A-Za-z0-9_-]+)/);
            if (pm) hintProfileUrn = `urn:li:fsd_profile:${pm[1]}`;
        }

        for (const item of included) {
            if (!item || typeof item !== 'object') continue;
            const type = String(item.$type || '');
            const urn = String(item.entityUrn || '');

            if (type.includes('Geo') || urn.includes('fsd_geo') || urn.includes('fs_geo')) {
                const name = item.defaultLocalizedName || item.defaultLocalizedNameWithoutCountryName || item.abbreviatedName || '';
                if (urn && name) VOYAGER_STORE.geosByUrn.set(urn, name);
            } else if (type.includes('Industry') || urn.includes('fsd_industry') || urn.includes('fs_industry')) {
                const name = item.name || item.localizedName || '';
                if (urn && name) VOYAGER_STORE.industriesByUrn.set(urn, name);
            } else if ((type.includes('Company') && !type.includes('Position')) || urn.includes('fsd_company') || urn.includes('fs_miniCompany')) {
                if (urn && (item.name || item.universalName)) {
                    const existing = VOYAGER_STORE.companiesByUrn.get(urn) || {};
                    VOYAGER_STORE.companiesByUrn.set(urn, Object.assign(existing, {
                        urn,
                        name: item.name || existing.name || '',
                        universalName: item.universalName || existing.universalName || '',
                        url: item.url || (item.universalName ? `https://www.linkedin.com/company/${item.universalName}/` : existing.url || ''),
                        description: item.description || existing.description || '',
                        tagline: item.tagline || existing.tagline || '',
                        employeeCount: item.employeeCount || (item.employeeCountRange ? `${item.employeeCountRange.start || ''}${item.employeeCountRange.end ? '-' + item.employeeCountRange.end : '+'}` : existing.employeeCount || ''),
                        followerCount: item.followingInfo?.followerCount || item.followerCount || existing.followerCount || null,
                        industry: item.companyIndustries?.[0]?.localizedName || existing.industry || '',
                        headquarters: item.headquarter ? [item.headquarter.city, item.headquarter.geographicArea, item.headquarter.country].filter(Boolean).join(', ') : existing.headquarters || '',
                    }));
                }
            } else if (
                (type.endsWith('.Profile') || type.endsWith('.MiniProfile') || urn.startsWith('urn:li:fsd_profile:')) &&
                (item.publicIdentifier || item.firstName)
            ) {
                const pubId = String(item.publicIdentifier || '').trim().toLowerCase();
                if (urn && pubId) {
                    VOYAGER_STORE.vanityByUrn.set(urn, pubId);
                    if (!hintProfileUrn) hintProfileUrn = urn;
                    if (!hintVanity) hintVanity = pubId;
                }
            }
        }

        if (hintProfileUrn && !hintVanity) {
            hintVanity = VOYAGER_STORE.vanityByUrn.get(hintProfileUrn) || '';
        }

        // Pass 2: Index rich profile entities and job entities
        let count = 0;
        for (const item of included) {
            if (!item || typeof item !== 'object') continue;
            const type = String(item.$type || '');
            const urn = String(item.entityUrn || '');

            // Job Posting entity
            if (type.includes('JobPosting') || urn.includes('fsd_jobPosting') || urn.includes('fs_normalized_jobPosting')) {
                const jidM = urn.match(/(\d{6,})/);
                const jobId = item.jobPostingId ? String(item.jobPostingId) : (jidM ? jidM[1] : '');
                if (jobId) {
                    const jb = ensureJobBucket(jobId);
                    if (jb) {
                        const companyUrn = item.companyDetails?.['*company'] || item.companyDetails?.company || item['*company'] || '';
                        const companyObj = companyUrn ? VOYAGER_STORE.companiesByUrn.get(companyUrn) : null;
                        jb.jobPosting = Object.assign(jb.jobPosting || {}, {
                            jobId,
                            title: item.title || jb.jobPosting?.title || '',
                            description: readTextField(item.description) || jb.jobPosting?.description || '',
                            location: item.formattedLocation || jb.jobPosting?.location || '',
                            employmentType: item.formattedEmploymentStatus || item.employmentStatus || jb.jobPosting?.employmentType || '',
                            seniorityLevel: item.formattedExperienceLevel || jb.jobPosting?.seniorityLevel || '',
                            workRemoteAllowed: typeof item.workRemoteAllowed === 'boolean' ? item.workRemoteAllowed : jb.jobPosting?.workRemoteAllowed,
                            applies: typeof item.applies === 'number' ? item.applies : jb.jobPosting?.applies,
                            views: typeof item.views === 'number' ? item.views : jb.jobPosting?.views,
                            listedAt: item.listedAt || jb.jobPosting?.listedAt || null,
                            expireAt: item.expireAt || jb.jobPosting?.expireAt || null,
                            companyName: companyObj?.name || item.companyDetails?.companyName || jb.jobPosting?.companyName || '',
                            companyUrl: companyObj?.url || jb.jobPosting?.companyUrl || '',
                            companyUrn: companyUrn || jb.jobPosting?.companyUrn || '',
                            externalApplyUrl: item.applyMethod?.companyApplyUrl || item.applyMethod?.easyApplyUrl || jb.jobPosting?.externalApplyUrl || '',
                            isEasyApply: Boolean(item.applyMethod?.['$type']?.includes('ComplexOnsiteApply') || item.applyMethod?.easyApplyUrl),
                        });
                        if (companyObj) jb.company = Object.assign(jb.company || {}, companyObj);
                        count++;
                    }
                }
                continue;
            }

            // Profile root entity
            if ((type.endsWith('.Profile') || urn.startsWith('urn:li:fsd_profile:')) && item.publicIdentifier) {
                const pubId = String(item.publicIdentifier).trim().toLowerCase();
                const bucket = ensureProfileBucket(pubId);
                if (bucket) {
                    if (urn) {
                        bucket.urn = urn;
                        VOYAGER_STORE.vanityByUrn.set(urn, pubId);
                    }
                    const geoUrn = item.geoLocation?.['*geo'] || item.geoLocation?.geoUrn || item['*geo'] || '';
                    const indUrn = item['*industry'] || item.industryUrn || '';
                    const prev = bucket.profile || {};
                    bucket.profile = Object.assign({}, prev, {
                        firstName: item.firstName || prev.firstName || '',
                        lastName: item.lastName || prev.lastName || '',
                        fullName: [item.firstName, item.lastName].filter(Boolean).join(' ').trim() || prev.fullName || '',
                        headline: item.headline || prev.headline || '',
                        summary: item.summary || prev.summary || '',
                        location: (geoUrn && VOYAGER_STORE.geosByUrn.get(geoUrn)) || item.locationName || item.geoLocationName || prev.location || '',
                        industry: (indUrn && VOYAGER_STORE.industriesByUrn.get(indUrn)) || item.industryName || prev.industry || '',
                        pronouns: item.pronouns || prev.pronouns || '',
                        publicIdentifier: pubId,
                        entityUrn: urn || prev.entityUrn || '',
                    });
                    if (item.emailAddress || item.phoneNumbers || item.websites || item.twitterHandles) {
                        bucket.contactInfo = Object.assign(bucket.contactInfo || {}, {
                            email: item.emailAddress?.emailAddress || (typeof item.emailAddress === 'string' ? item.emailAddress : '') || bucket.contactInfo?.email || '',
                            phones: Array.isArray(item.phoneNumbers) ? item.phoneNumbers.map((p) => p.phoneNumber?.number || p.number || '').filter(Boolean) : (bucket.contactInfo?.phones || []),
                            websites: Array.isArray(item.websites) ? item.websites.map((w) => ({ url: w.url || '', label: w.category || w.label || 'Website' })).filter((w) => w.url) : (bucket.contactInfo?.websites || []),
                            twitter: Array.isArray(item.twitterHandles) ? item.twitterHandles.map((t) => t.name || t).filter(Boolean) : (bucket.contactInfo?.twitter || []),
                        });
                    }
                    count++;
                }
                continue;
            }

            // Resolve owner bucket for child profile entities
            const ownerUrn = extractProfileUrnFromEntity(item) || hintProfileUrn;
            const ownerVanity = (ownerUrn && VOYAGER_STORE.vanityByUrn.get(ownerUrn)) || hintVanity;
            if (!ownerVanity) continue;
            const bucket = ensureProfileBucket(ownerVanity);
            if (!bucket) continue;

            // Tetris / SDUI ProfileCard (modern voyagerIdentityDashProfileCards GraphQL payloads!)
            if ((type.includes('tetris.Card') || urn.startsWith('urn:li:fsd_profileCard:')) && Array.isArray(item.topComponents)) {
                const cardUrnM = urn.match(/urn:li:fsd_profileCard:\(([^,]+),([A-Z_]+)/);
                const cardOwnerUrn = cardUrnM ? `urn:li:fsd_profile:${cardUrnM[1]}` : (ownerUrn || '');
                const cardKind = cardUrnM ? cardUrnM[2] : '';
                const cardVanity = (cardOwnerUrn && VOYAGER_STORE.vanityByUrn.get(cardOwnerUrn)) || ownerVanity;
                if (cardVanity && cardKind) {
                    const cb = ensureProfileBucket(cardVanity);
                    if (cb) {
                        count += ingestTetrisCard(cb, cardKind, item.topComponents);
                    }
                }
                continue;
            }

            if (type.includes('Position') && !type.includes('Group') && (item.title || item.companyName)) {
                const companyUrn = item['*company'] || item.companyUrn || '';
                const companyObj = companyUrn ? VOYAGER_STORE.companiesByUrn.get(companyUrn) : null;
                const key = urn || `${item.companyName || ''}|${item.title || ''}|${item.dateRange?.start?.year || ''}`;
                bucket.positions.set(key, {
                    urn,
                    title: item.title || '',
                    company: item.companyName || companyObj?.name || '',
                    companyUrl: companyObj?.url || '',
                    employmentType: item.employmentType || '',
                    location: item.locationName || item.geoLocationName || '',
                    description: item.description || '',
                    dateRange: normalizeVoyagerDateRange(item.dateRange || item.timePeriod),
                });
                count++;
            } else if (type.includes('Education') && (item.schoolName || item.degreeName)) {
                const key = urn || `${item.schoolName || ''}|${item.degreeName || ''}`;
                bucket.educations.set(key, {
                    urn,
                    school: item.schoolName || '',
                    degree: item.degreeName || '',
                    fieldOfStudy: item.fieldOfStudy || '',
                    grade: item.grade || '',
                    activities: item.activities || '',
                    description: item.description || '',
                    dateRange: normalizeVoyagerDateRange(item.dateRange || item.timePeriod),
                });
                count++;
            } else if (type.includes('Skill') && !type.includes('Endorsement') && item.name) {
                const name = String(item.name).trim();
                if (name) {
                    const prev = bucket.skills.get(name.toLowerCase()) || {};
                    bucket.skills.set(name.toLowerCase(), {
                        name,
                        endorsements: typeof item.endorsementCount === 'number' ? item.endorsementCount : (prev.endorsements ?? null),
                    });
                    count++;
                }
            } else if (type.includes('Certification') && item.name) {
                const key = urn || `${item.name}|${item.authority || ''}`;
                bucket.certifications.set(key, {
                    urn,
                    name: item.name || '',
                    issuer: item.authority || '',
                    credentialId: item.licenseNumber || '',
                    credentialUrl: item.url || '',
                    dateRange: normalizeVoyagerDateRange(item.dateRange || item.timePeriod),
                });
                count++;
            } else if (type.includes('Project') && item.title) {
                const key = urn || item.title;
                bucket.projects.set(key, {
                    urn,
                    name: item.title || '',
                    description: item.description || '',
                    url: item.url || '',
                    dateRange: normalizeVoyagerDateRange(item.dateRange || item.timePeriod),
                });
                count++;
            } else if (type.includes('Publication') && item.name) {
                const key = urn || item.name;
                bucket.publications.set(key, {
                    urn,
                    title: item.name || '',
                    publisher: item.publisher || '',
                    description: item.description || '',
                    url: item.url || '',
                    date: item.date || null,
                });
                count++;
            } else if (type.includes('Honor') && item.title) {
                const key = urn || item.title;
                bucket.honors.set(key, {
                    urn,
                    title: item.title || '',
                    issuer: item.issuer || '',
                    description: item.description || '',
                    date: item.issuedOn || item.issueDate || null,
                });
                count++;
            } else if (type.includes('Language') && item.name) {
                const key = String(item.name).toLowerCase();
                const profMap = {
                    ELEMENTARY: 'Elementary proficiency',
                    LIMITED_WORKING: 'Limited working proficiency',
                    PROFESSIONAL_WORKING: 'Professional working proficiency',
                    FULL_PROFESSIONAL: 'Full professional proficiency',
                    NATIVE_OR_BILINGUAL: 'Native or bilingual proficiency',
                };
                bucket.languages.set(key, {
                    language: item.name,
                    proficiency: profMap[item.proficiency] || item.proficiency || '',
                });
                count++;
            } else if (type.includes('VolunteerExperience') && (item.role || item.companyName)) {
                const key = urn || `${item.role || ''}|${item.companyName || ''}`;
                bucket.volunteering.set(key, {
                    urn,
                    role: item.role || '',
                    organization: item.companyName || '',
                    cause: item.cause || '',
                    description: item.description || '',
                    dateRange: normalizeVoyagerDateRange(item.dateRange || item.timePeriod),
                });
                count++;
            } else if (type.includes('Course') && item.name) {
                const key = urn || item.name;
                bucket.courses.set(key, {
                    urn,
                    name: item.name || '',
                    number: item.number || '',
                });
                count++;
            } else if (type.includes('Patent') && item.title) {
                const key = urn || item.title;
                bucket.patents.set(key, {
                    urn,
                    title: item.title || '',
                    patentNumber: item.number || item.applicationNumber || '',
                    description: item.description || '',
                    url: item.url || '',
                    date: item.issuedOn || item.filedOn || null,
                });
                count++;
            } else if (type.includes('TestScore') && item.name) {
                const key = urn || item.name;
                bucket.testScores.set(key, {
                    urn,
                    name: item.name || '',
                    score: item.score || '',
                    description: item.description || '',
                    date: item.dateOn || null,
                });
                count++;
            } else if (type.includes('Organization') && item.name) {
                const key = urn || item.name;
                bucket.organizations.set(key, {
                    urn,
                    name: item.name || '',
                    role: item.position || '',
                    description: item.description || '',
                    dateRange: normalizeVoyagerDateRange(item.dateRange || item.timePeriod),
                });
                count++;
            } else if (type.includes('Recommendation') && item.recommendationText) {
                const key = urn || item.recommendationText.slice(0, 60);
                bucket.recommendations.set(key, {
                    urn,
                    direction: item.direction || 'RECEIVED',
                    text: item.recommendationText || '',
                    relationship: item.relationship || '',
                    createdAt: item.created || null,
                });
                count++;
            }
        }

        if (count > 0) {
            VOYAGER_STORE.snifferStats.entitiesIndexed += count;
            VOYAGER_STORE.snifferStats.lastSignalAt = new Date().toISOString();
        }
        return count;
    }

    function collectTetrisEntities(node, out = []) {
        if (!node || typeof node !== 'object') return out;
        if (Array.isArray(node)) {
            for (const x of node) collectTetrisEntities(x, out);
            return out;
        }
        if (node.entityComponent && typeof node.entityComponent === 'object') {
            out.push(node.entityComponent);
        }
        for (const [k, v] of Object.entries(node)) {
            if (k === 'entityComponent') continue;
            if (v && typeof v === 'object') collectTetrisEntities(v, out);
        }
        return out;
    }

    function extractTetrisSubTexts(subComponents) {
        const texts = [];
        function walk(n) {
            if (!n || typeof n !== 'object') return;
            if (Array.isArray(n)) { n.forEach(walk); return; }
            if (n.textComponent && n.textComponent.text) {
                const t = readTextField(n.textComponent.text);
                if (t) texts.push(t);
            }
            for (const v of Object.values(n)) {
                if (v && typeof v === 'object') walk(v);
            }
        }
        walk(subComponents);
        return texts;
    }

    function ingestTetrisCard(bucket, cardKind, topComponents) {
        let added = 0;
        if (cardKind === 'ABOUT') {
            const texts = extractTetrisSubTexts(topComponents);
            const longest = texts.sort((a, b) => b.length - a.length)[0];
            if (longest && longest.length > (bucket.profile?.summary || '').length) {
                bucket.profile = Object.assign(bucket.profile || {}, { summary: longest });
                added++;
            }
            return added;
        }

        const entities = collectTetrisEntities(topComponents, []);
        for (const ent of entities) {
            const title = readTextField(ent.titleV2?.text || ent.title);
            const subtitle = readTextField(ent.subtitle);
            const caption = readTextField(ent.caption);
            const metadata = readTextField(ent.metadata);
            const url = typeof ent.textActionTarget === 'string' ? normalizeAbsoluteUrl(ent.textActionTarget) : '';
            const subTexts = extractTetrisSubTexts(ent.subComponents);
            const desc = subTexts.filter((t) => !/^\d+\s*endorsements?$/i.test(t) && !/^skills:/i.test(t)).join('\n').trim();

            if (!title) continue;

            if (cardKind === 'SKILLS') {
                const endLine = subTexts.find((t) => /(\d+)\s*(?:endorsements?|bestätigungen?|次认可)/i.test(t)) || '';
                const endM = endLine.match(/(\d+)/);
                const k = title.toLowerCase();
                const prev = bucket.skills.get(k) || {};
                bucket.skills.set(k, {
                    name: title,
                    endorsements: endM ? Number(endM[1]) : (prev.endorsements ?? null),
                });
                added++;
            } else if (cardKind === 'EXPERIENCE') {
                const dr = parseDateRangeString(caption);
                if (!dr && !subtitle) continue;
                const segs = subtitle.split(/\s*[·•]\s*/);
                const company = segs[0] || '';
                const empType = detectEmploymentType(subtitle);
                const key = `tetris|${company}|${title}|${dr?.startYear || ''}`;
                if (!bucket.positions.has(key)) {
                    bucket.positions.set(key, {
                        urn: key,
                        title,
                        company,
                        companyUrl: url.includes('/company/') ? url : '',
                        employmentType: empType,
                        location: metadata,
                        description: desc,
                        dateRange: dr,
                    });
                    added++;
                }
            } else if (cardKind === 'EDUCATION') {
                const dr = parseDateRangeString(caption);
                const parts = subtitle.split(/,\s*/);
                const key = `tetris|${title}|${subtitle}`;
                if (!bucket.educations.has(key)) {
                    bucket.educations.set(key, {
                        urn: key,
                        school: title,
                        degree: parts[0] || '',
                        fieldOfStudy: parts.slice(1).join(', '),
                        grade: '',
                        activities: '',
                        description: desc,
                        dateRange: dr,
                    });
                    added++;
                }
            } else if (cardKind === 'CERTIFICATIONS' || cardKind === 'LICENSES_AND_CERTIFICATIONS') {
                const key = `tetris|${title}|${subtitle}`;
                if (!bucket.certifications.has(key)) {
                    bucket.certifications.set(key, {
                        urn: key,
                        name: title,
                        issuer: subtitle,
                        credentialId: metadata.replace(/^credential id\s*/i, '').trim(),
                        credentialUrl: url,
                        dateRange: parseDateRangeString(caption.replace(/^issued\s*/i, '')),
                    });
                    added++;
                }
            } else if (cardKind === 'PROJECTS') {
                const key = `tetris|${title}`;
                if (!bucket.projects.has(key)) {
                    bucket.projects.set(key, {
                        urn: key,
                        name: title,
                        description: desc,
                        url,
                        dateRange: parseDateRangeString(subtitle || caption),
                    });
                    added++;
                }
            } else if (cardKind === 'LANGUAGES') {
                bucket.languages.set(title.toLowerCase(), {
                    language: title,
                    proficiency: subtitle || caption,
                });
                added++;
            } else if (cardKind === 'PUBLICATIONS') {
                bucket.publications.set(`tetris|${title}`, {
                    urn: `tetris|${title}`,
                    title,
                    publisher: subtitle || caption,
                    description: desc,
                    url,
                });
                added++;
            } else if (cardKind === 'HONORS' || cardKind === 'HONORS_AND_AWARDS') {
                bucket.honors.set(`tetris|${title}`, {
                    urn: `tetris|${title}`,
                    title,
                    issuer: subtitle || caption,
                    description: desc,
                });
                added++;
            } else if (cardKind === 'VOLUNTEERING' || cardKind === 'VOLUNTEERING_EXPERIENCES') {
                bucket.volunteering.set(`tetris|${title}|${subtitle}`, {
                    urn: `tetris|${title}|${subtitle}`,
                    role: title,
                    organization: subtitle,
                    description: desc,
                    dateRange: parseDateRangeString(caption),
                });
                added++;
            } else if (cardKind === 'COURSES') {
                bucket.courses.set(`tetris|${title}`, { urn: `tetris|${title}`, name: title, number: subtitle });
                added++;
            } else if (cardKind === 'PATENTS') {
                bucket.patents.set(`tetris|${title}`, { urn: `tetris|${title}`, title, patentNumber: subtitle, description: desc, url });
                added++;
            } else if (cardKind === 'TEST_SCORES') {
                bucket.testScores.set(`tetris|${title}`, { urn: `tetris|${title}`, name: title, score: subtitle, description: desc });
                added++;
            } else if (cardKind === 'ORGANIZATIONS') {
                bucket.organizations.set(`tetris|${title}`, { urn: `tetris|${title}`, name: title, role: subtitle, description: desc, dateRange: parseDateRangeString(caption) });
                added++;
            }
        }
        return added;
    }

    function installPassiveNetworkSniffer() {
        if (IS_TEST_ENV || !win) return;

        // 1. Read-only fetch wrapper
        if (typeof win.fetch === 'function' && !win.fetch.__lueWrapped) {
            const origFetch = win.fetch;
            const wrappedFetch = function (...args) {
                const req = args[0];
                const url = typeof req === 'string' ? req : (req && req.url ? req.url : '');
                const promise = origFetch.apply(this, args);
                if (url && (url.includes('/voyager/api/') || url.includes('/flagship-web/'))) {
                    promise.then((res) => {
                        try {
                            if (!res || !res.ok) return;
                            const ct = res.headers && res.headers.get ? (res.headers.get('content-type') || '') : '';
                            if (!ct.includes('json')) return;
                            res.clone().text().then((txt) => {
                                if (!txt || txt.length > 8_000_000) return;
                                try {
                                    const json = JSON.parse(txt);
                                    VOYAGER_STORE.snifferStats.interceptedResponses++;
                                    ingestVoyagerPayload(json, url);
                                } catch (_) {}
                            }).catch(() => {});
                        } catch (_) {}
                    }).catch(() => {});
                }
                return promise;
            };
            wrappedFetch.__lueWrapped = true;
            try { win.fetch = wrappedFetch; } catch (_) {}
        }

        // 2. Read-only XMLHttpRequest wrapper
        if (win.XMLHttpRequest && win.XMLHttpRequest.prototype && !win.XMLHttpRequest.prototype.open.__lueWrapped) {
            const origOpen = win.XMLHttpRequest.prototype.open;
            const origSend = win.XMLHttpRequest.prototype.send;
            win.XMLHttpRequest.prototype.open = function (method, url, ...rest) {
                this.__lueUrl = typeof url === 'string' ? url : String(url || '');
                return origOpen.call(this, method, url, ...rest);
            };
            win.XMLHttpRequest.prototype.open.__lueWrapped = true;
            win.XMLHttpRequest.prototype.send = function (...args) {
                const url = this.__lueUrl || '';
                if (url && (url.includes('/voyager/api/') || url.includes('/flagship-web/'))) {
                    this.addEventListener('load', () => {
                        try {
                            if (this.status >= 200 && this.status < 300 && typeof this.responseText === 'string' && this.responseText.length < 8_000_000) {
                                const trimmed = this.responseText.trim();
                                if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
                                    const json = JSON.parse(trimmed);
                                    VOYAGER_STORE.snifferStats.interceptedResponses++;
                                    ingestVoyagerPayload(json, url);
                                }
                            }
                        } catch (_) {}
                    }, { once: true });
                }
                return origSend.apply(this, args);
            };
        }
    }

    function scanEmbeddedStores(rootDoc = document, hintUrl = '') {
        let total = 0;
        const codeNodes = rootDoc.querySelectorAll('code[id^="bpr-guid-"], code[style*="display: none"]');
        for (const node of codeNodes) {
            const txt = (node.textContent || '').trim();
            if (!txt || txt.length < 20 || (!txt.startsWith('{') && !txt.startsWith('['))) continue;
            try {
                const parsed = JSON.parse(txt);
                VOYAGER_STORE.snifferStats.embeddedPayloads++;
                total += ingestVoyagerPayload(parsed, hintUrl);
            } catch (_) {}
        }
        return total;
    }

    function extractJsonLd(rootDoc = document) {
        const results = [];
        const scripts = rootDoc.querySelectorAll('script[type="application/ld+json"]');
        for (const s of scripts) {
            const txt = (s.textContent || '').trim();
            if (!txt) continue;
            try {
                const parsed = JSON.parse(txt);
                if (Array.isArray(parsed)) results.push(...parsed);
                else if (parsed && Array.isArray(parsed['@graph'])) results.push(...parsed['@graph']);
                else if (parsed) results.push(parsed);
            } catch (_) {}
        }
        return results;
    }

    function getCsrfToken() {
        try {
            const cookies = String(document.cookie || '').split(';');
            for (const c of cookies) {
                const idx = c.indexOf('=');
                if (idx === -1) continue;
                const k = c.slice(0, idx).trim();
                if (k === 'JSESSIONID') {
                    return c.slice(idx + 1).trim().replace(/^"|"$/g, '');
                }
            }
        } catch (_) {}
        return '';
    }

    async function safeVoyagerGet(pathWithQuery) {
        if (!rawFetch || isCircuitBreakerOpen()) return null;
        const csrf = getCsrfToken();
        if (!csrf) return null;
        try {
            const url = pathWithQuery.startsWith('http')
                ? pathWithQuery
                : `https://www.linkedin.com${pathWithQuery}`;
            const res = await rawFetch(url, {
                method: 'GET',
                credentials: 'include',
                headers: {
                    'accept': 'application/vnd.linkedin.normalized+json+2.1',
                    'csrf-token': csrf,
                    'x-restli-protocol-version': '2.0.0',
                    'x-li-lang': 'en_US',
                },
            });
            if (res.status === 429 || res.status === 999 || res.status === 403) {
                tripCircuitBreaker(res.status);
                return null;
            }
            if (!res.ok) return null;
            const json = await res.json();
            ingestVoyagerPayload(json, url);
            return json;
        } catch (_) {
            return null;
        }
    }

    async function safeFetchSameOriginHtml(path) {
        if (!rawFetch || isCircuitBreakerOpen()) return null;
        try {
            const url = path.startsWith('http') ? path : `https://www.linkedin.com${path}`;
            const res = await rawFetch(url, {
                method: 'GET',
                credentials: 'include',
                headers: { 'accept': 'text/html,application/xhtml+xml' },
            });
            if (res.status === 429 || res.status === 999 || res.status === 403) {
                tripCircuitBreaker(res.status);
                return null;
            }
            if (!res.ok) return null;
            return await res.text();
        } catch (_) {
            return null;
        }
    }

    /* =========================================================================
     * 3. Page Context Resolver, Stack Detector & Text/Date Normalizers
     * ========================================================================= */

    function getPageContext(href = (typeof location !== 'undefined' ? location.href : '')) {
        try {
            const u = new URL(href);
            const path = u.pathname;
            // Person Profile: /in/<vanity>/...
            const profM = path.match(/^\/in\/([^/?#]+)/i);
            if (profM) {
                let vanity = profM[1];
                try { vanity = decodeURIComponent(vanity); } catch (_) {}
                const detailsM = path.match(/\/details\/([^/?#]+)/i);
                return {
                    type: 'profile',
                    vanity: vanity.replace(/\/+$/, ''),
                    vanityKey: vanity.replace(/\/+$/, '').toLowerCase(),
                    isDetailsSubpage: Boolean(detailsM),
                    detailsSlug: detailsM ? detailsM[1].toLowerCase() : null,
                    canonicalUrl: `https://www.linkedin.com/in/${encodeURIComponent(vanity.replace(/\/+$/, ''))}/`,
                };
            }
            // Job Posting: /jobs/...
            if (/^\/jobs(\/|$)/i.test(path)) {
                const qId = u.searchParams.get('currentJobId');
                const pId = path.match(/\/jobs\/view\/(\d+)/i)?.[1];
                const jobId = (qId || pId || '').replace(/\D+/g, '') || null;
                return {
                    type: 'job',
                    jobId,
                    canonicalUrl: jobId ? `https://www.linkedin.com/jobs/view/${jobId}/` : href,
                };
            }
            return { type: 'other', canonicalUrl: href };
        } catch (_) {
            return { type: 'other', canonicalUrl: href };
        }
    }

    function detectLinkedInStack(rootDoc = document) {
        const hasPvs = Boolean(
            rootDoc.querySelector('.pvs-list, .pvs-entity, .pv-top-card, .artdeco-card, #job-details, .jobs-search__job-details')
        );
        const hasSdui = Boolean(
            rootDoc.querySelector('[componentkey*="com.linkedin.sdui"], [data-sdui-screen], [data-view-name*="profile"], [data-testid="expandable-text-box"], [data-testid="expandable-text-button"]')
        );
        if (hasPvs && hasSdui) return 'Hybrid (Classic PVS + Modern SDUI)';
        if (hasSdui) return 'Modern SDUI (Flagship-Web)';
        if (hasPvs) return 'Classic PVS (Artdeco)';
        return 'Adaptive Semantic Fallback';
    }

    function isNodeVisuallyHidden(node) {
        if (!node || node.nodeType !== 1) return false;
        const cls = typeof node.className === 'string' ? node.className : '';
        if (/\b(visually[-_]hidden|a11y[-_]text|sr[-_]only|screen[-_]reader(?:[-_]text)?)\b/i.test(cls)) return true;
        if (node.hasAttribute('data-test-visually-hidden')) return true;
        if (node.getAttribute('hidden') !== null) return true;
        return false;
    }

    function extractCleanText(root, options = {}) {
        if (!root) return '';
        const preserveBreaks = options.preserveBreaks !== false;
        const skipButtons = options.skipButtons !== false;
        const parts = [];

        function walk(node) {
            if (!node) return;
            if (node.nodeType === 3) {
                const v = node.nodeValue || '';
                if (v) parts.push(v);
                return;
            }
            if (node.nodeType !== 1) return;

            const tag = node.tagName.toUpperCase();
            if (tag === 'SCRIPT' || tag === 'STYLE' || tag === 'NOSCRIPT' || tag === 'SVG' || tag === 'IMG' || tag === 'IFRAME' || tag === 'INPUT' || tag === 'TEXTAREA') {
                return;
            }
            if (isNodeVisuallyHidden(node)) return;

            if (skipButtons && (tag === 'BUTTON' || node.getAttribute('role') === 'button')) {
                const t = (node.textContent || '').trim();
                if (EXPAND_TEXT_RE.test(t) || COLLAPSE_TEXT_RE.test(t) || t.length < 36) return;
            }

            // LinkedIn often renders <span aria-hidden="true">Text</span> next to <span class="visually-hidden">Text</span>
            // Because we already skip .visually-hidden, we cleanly read the aria-hidden="true" text ONCE!
            if (tag === 'BR') {
                parts.push('\n');
                return;
            }

            const isBlock = /^(P|DIV|LI|SECTION|ARTICLE|H[1-6]|TR|DT|DD|BLOCKQUOTE|HR)$/.test(tag);
            if (preserveBreaks && isBlock && parts.length > 0 && !String(parts[parts.length - 1]).endsWith('\n')) {
                parts.push('\n');
            }
            if (tag === 'LI' && preserveBreaks) {
                parts.push('• ');
            }

            for (const child of node.childNodes) {
                walk(child);
            }

            if (preserveBreaks && isBlock && parts.length > 0 && !String(parts[parts.length - 1]).endsWith('\n')) {
                parts.push('\n');
            }
        }

        walk(root);

        let out = parts.join('');
        // Normalize horizontal spaces without destroying newlines
        out = out
            .replace(/\u00A0/g, ' ')
            .replace(/[ \t]+\n/g, '\n')
            .replace(/\n[ \t]+/g, '\n')
            .replace(/[ \t]{2,}/g, ' ')
            .replace(/\n{3,}/g, '\n\n')
            .trim();
        return out;
    }

    function getCleanLines(root) {
        const raw = extractCleanText(root, { preserveBreaks: true });
        const lines = raw
            .split('\n')
            .map((l) => l.replace(/^•\s*/, '').replace(/\s+/g, ' ').trim())
            .filter((l) => l && !EXPAND_TEXT_RE.test(l) && !COLLAPSE_TEXT_RE.test(l));

        // Remove exact consecutive duplicate lines (common in PVS nested wrappers)
        const deduped = [];
        for (const line of lines) {
            if (deduped.length === 0 || deduped[deduped.length - 1] !== line) {
                deduped.push(line);
            }
        }
        return deduped;
    }

    function normalizeAbsoluteUrl(href) {
        if (!href) return '';
        try {
            const u = new URL(href, 'https://www.linkedin.com');
            // Strip noisy LinkedIn tracking query params while preserving meaningful ones
            if (u.hostname.endsWith('linkedin.com')) {
                const keepParams = ['currentJobId', 'keywords'];
                const cleaned = new URL(`${u.origin}${u.pathname}`);
                for (const k of keepParams) {
                    if (u.searchParams.has(k)) cleaned.searchParams.set(k, u.searchParams.get(k));
                }
                return cleaned.toString();
            }
            return u.toString();
        } catch (_) {
            return String(href);
        }
    }

    function parseSingleDateToken(token) {
        if (!token) return null;
        const clean = String(token).trim();
        if (!clean) return null;
        if (PRESENT_RE.test(clean)) return { isPresent: true, year: null, month: null };

        // CJK year-month format (e.g. YYYY/MM with CJK markers)
        const cjk = clean.match(/((?:19|20)\d{2})\s*年(?:\s*(\d{1,2})\s*月)?/);
        if (cjk) {
            const year = Number(cjk[1]);
            const month = cjk[2] ? Math.max(1, Math.min(12, Number(cjk[2]))) : null;
            return { isPresent: false, year, month };
        }

        // ISO / numeric: 2023-06 or 06/2023
        const iso = clean.match(/^((?:19|20)\d{2})[-/.](\d{1,2})$/);
        if (iso) return { isPresent: false, year: Number(iso[1]), month: Math.max(1, Math.min(12, Number(iso[2]))) };

        const mSlash = clean.match(/^(\d{1,2})[-/.]((?:19|20)\d{2})$/);
        if (mSlash) return { isPresent: false, year: Number(mSlash[2]), month: Math.max(1, Math.min(12, Number(mSlash[1]))) };

        // Month name + Year: "Jan 2022", "März 2021", "Okt. 2020"
        const yearM = clean.match(/\b((?:19|20)\d{2})\b/);
        if (!yearM) return null;
        const year = Number(yearM[1]);
        const wordTokens = clean
            .replace(yearM[0], '')
            .replace(/[.,]/g, ' ')
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .toLowerCase()
            .split(/\s+/)
            .filter(Boolean);

        let month = null;
        for (const w of wordTokens) {
            if (MONTH_MAP[w]) {
                month = MONTH_MAP[w];
                break;
            }
            const prefix3 = w.slice(0, 3);
            if (MONTH_MAP[prefix3]) {
                month = MONTH_MAP[prefix3];
                break;
            }
        }
        return { isPresent: false, year, month };
    }

    function computeMonthsBetween(startYear, startMonth, endYear, endMonth, isPresent, nowDate = new Date()) {
        if (!startYear) return null;
        const sM = startMonth || 1;
        const eY = isPresent ? nowDate.getFullYear() : (endYear || startYear);
        const eM = isPresent ? (nowDate.getMonth() + 1) : (endMonth || (endYear ? 12 : sM));
        const diff = (eY - startYear) * 12 + (eM - sM) + 1; // LinkedIn counts inclusive months
        return diff > 0 && diff < 720 ? diff : null;
    }

    function parseDateRangeString(raw, nowDate = new Date()) {
        if (!raw) return null;
        const cleaned = String(raw).trim();
        if (!cleaned) return null;

        // Split off trailing duration after · (e.g. "Jan 2022 - Present · 4 yrs 11 mos")
        const parts = cleaned.split(/\s*[·•|]\s*/);
        const datePart = parts[0] || cleaned;
        const durationPart = parts.slice(1).join(' · ').trim();

        const rangeParts = datePart
            .split(/(?:\s+[-–—~]\s+|\s*[–—~]\s*|\s*至(?!今)\s*|\s+(?:to|bis|à|a)\s+|(?<=\b(?:19|20)\d{2})-(?=(?:19|20)\d{2}\b))/i)
            .filter(Boolean);
        let startTok = null;
        let endTok = null;

        if (rangeParts.length >= 2) {
            startTok = parseSingleDateToken(rangeParts[0]);
            endTok = parseSingleDateToken(rangeParts[1]);
        } else if (rangeParts.length === 1) {
            startTok = parseSingleDateToken(rangeParts[0]);
            if (startTok && !startTok.isPresent) {
                endTok = { isPresent: false, year: startTok.year, month: startTok.month };
            }
        }

        if (!startTok || !startTok.year) return null;

        const isPresent = Boolean(endTok && endTok.isPresent);
        const endYear = isPresent ? null : (endTok ? endTok.year : null);
        const endMonth = isPresent ? null : (endTok ? endTok.month : null);

        const computedMonths = computeMonthsBetween(
            startTok.year,
            startTok.month,
            endYear,
            endMonth,
            isPresent,
            nowDate
        );

        return {
            startYear: startTok.year,
            startMonth: startTok.month,
            endYear,
            endMonth,
            isPresent,
            rawRange: datePart.trim(),
            rawDuration: durationPart,
            durationMonths: computedMonths,
        };
    }

    function formatIsoYm(year, month) {
        if (!year) return '';
        if (!month) return String(year);
        return `${year}-${String(month).padStart(2, '0')}`;
    }

    function formatDateRangeReadable(dr) {
        if (!dr) return '';
        if (dr.startYear) {
            const months = ['', 'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
            const s = dr.startMonth ? `${months[dr.startMonth]} ${dr.startYear}` : String(dr.startYear);
            const e = dr.isPresent
                ? 'Present'
                : (dr.endYear ? (dr.endMonth ? `${months[dr.endMonth]} ${dr.endYear}` : String(dr.endYear)) : '');
            if (e && e !== s) return `${s} – ${e}`;
            return s;
        }
        return dr.rawRange || '';
    }

    function formatMonthsHuman(months) {
        if (!months || months <= 0) return 'N/A';
        const yrs = Math.floor(months / 12);
        const mos = months % 12;
        if (yrs === 0) return `${mos} mo${mos === 1 ? '' : 's'}`;
        if (mos === 0) return `${yrs} yr${yrs === 1 ? '' : 's'}`;
        return `${yrs} yr${yrs === 1 ? '' : 's'} ${mos} mo${mos === 1 ? '' : 's'}`;
    }

    function isLikelyDateLine(line) {
        if (!line) return false;
        if (/\b(?:19|20)\d{2}\b/.test(line)) {
            if (/(?:–|—|-|to|bis|至|~|present|heute|至今|yr|mo|jahr|monat|年|个月|an|mois)/i.test(line)) return true;
            if (/^(?:19|20)\d{2}$/.test(line.trim())) return true;
            if (/^[A-Za-zÄÖÜäöüßéû]+\.?\s+(?:19|20)\d{2}$/.test(line.trim())) return true;
        }
        return false;
    }

    function isLikelyDurationOnlyLine(line) {
        if (!line) return false;
        return /^(?:(?:\d+\s*(?:yrs?|years?|mos?|months?|Jahre?n?|Monate?n?|ans?|mois|年|个月)\s*)+)$/i.test(line.trim());
    }

    function detectEmploymentType(text) {
        if (!text) return '';
        for (const p of EMPLOYMENT_TYPE_PATTERNS) {
            if (p.re.test(text)) return p.label;
        }
        return '';
    }

    function detectWorkplaceType(text) {
        if (!text) return '';
        for (const p of WORKPLACE_TYPE_PATTERNS) {
            if (p.re.test(text)) return p.label;
        }
        return '';
    }

    function estimateTokens(text) {
        if (!text) return 0;
        const cjkMatches = text.match(/[\u4e00-\u9fff\u3040-\u30ff\uac00-\ud7af]/g);
        const cjkCount = cjkMatches ? cjkMatches.length : 0;
        const nonCjkCount = text.length - cjkCount;
        return Math.max(1, Math.round(nonCjkCount / 4 + cjkCount / 1.5));
    }

    function sanitizeFilename(name) {
        return String(name || 'LinkedIn Export')
            .replace(/[\\/:*?"<>|\r\n\t]+/g, ' ')
            .replace(/\s+/g, ' ')
            .trim()
            .slice(0, 140);
    }

    function buildExportFilename(record, ext) {
        const today = new Date().toISOString().slice(0, 10);
        let base = '';
        if (record.entityType === 'profile') {
            const p = record.profile || {};
            const name = p.fullName || p.vanityName || 'LinkedIn Profile';
            const role = (p.experience && p.experience[0] && p.experience[0].title)
                || (p.headline || '').split(/[|·•]/)[0].trim()
                || 'Profile';
            if (CONFIG.filenamePattern === 'date_first') {
                base = `${today} - Profile - ${name} - ${role}`;
            } else if (CONFIG.filenamePattern === 'classic') {
                base = `${name} - ${role} (${today})`;
            } else {
                base = `Profile - ${name} - ${role} (${today})`;
            }
        } else if (record.entityType === 'job') {
            const j = record.job || {};
            const company = j.company || 'Unknown Company';
            const title = j.title || 'LinkedIn Job';
            if (CONFIG.filenamePattern === 'date_first') {
                base = `${today} - Job - ${company} - ${title}`;
            } else if (CONFIG.filenamePattern === 'classic') {
                base = `${company} - ${title} (${today})`;
            } else {
                base = `Job - ${company} - ${title} (${today})`;
            }
        } else {
            const count = record.items ? record.items.length : 0;
            base = `AI Dossier - ${record.title || `${count} Records`} (${today})`;
        }
        return ext ? `${sanitizeFilename(base)}.${ext}` : sanitizeFilename(base);
    }

    /* =========================================================================
     * 4. Deep Profile Extraction Engine (Dual-Stack DOM + Contact + Voyager)
     * ========================================================================= */

    function getPrimaryProfileRoot(rootDoc = document) {
        const main = rootDoc.querySelector('main.scaffold-layout__main, main[aria-label], main');
        if (main) return main;
        return rootDoc.body || rootDoc.documentElement;
    }

    function isInsideExcludedAside(el, root) {
        let cur = el;
        while (cur && cur !== root && cur !== document.body) {
            const tag = cur.tagName ? cur.tagName.toUpperCase() : '';
            if (tag === 'ASIDE' || tag === 'NAV' || tag === 'FOOTER' || tag === 'HEADER') return true;
            const cls = typeof cur.className === 'string' ? cur.className : '';
            if (/\b(scaffold-layout__aside|pv-profile-pymk|ad-banner|global-nav|msg-overlay)\b/.test(cls)) return true;
            cur = cur.parentElement;
        }
        return false;
    }

    async function hydrateProfilePage(onProgress) {
        if (IS_TEST_ENV || !CONFIG.autoScrollHydrate) return;
        const origY = window.scrollY;
        const origBehavior = document.documentElement.style.scrollBehavior;
        document.documentElement.style.scrollBehavior = 'auto';

        try {
            let maxH = document.documentElement.scrollHeight;
            const step = Math.max(520, Math.floor(window.innerHeight * 0.78));
            let y = 0;
            let iterations = 0;
            const maxIterations = 16;

            while (y < maxH && iterations < maxIterations) {
                iterations++;
                y = Math.min(maxH, y + step);
                window.scrollTo(0, y);
                if (onProgress) onProgress(t('progress_hydrating_lazy', { count: iterations }));
                await sleep(140);
                const newH = document.documentElement.scrollHeight;
                if (newH > maxH) maxH = newH;
                if (y >= maxH) break;
            }
            // Final settle pause at bottom for lazy cards
            await sleep(180);
        } finally {
            window.scrollTo(0, origY);
            document.documentElement.style.scrollBehavior = origBehavior;
        }
    }

    // Safe prose sections where inline "see more" expansion is allowed (NEVER Activity / Featured / Interests / Company Feed!)
    const SAFE_EXPAND_SECTION_KEYS = new Set([
        'about', 'experience', 'education', 'projects', 'recommendations',
        'publications', 'patents', 'honors', 'volunteering', 'organizations', 'testScores',
    ]);

    const FORBIDDEN_EXPANDER_LABEL_RE = /\b(follow|connect|message|more actions|endorse|save|share|add|edit|apply|show all|see all|view all|view company|visit|posts?|updates?|activity|articles?|newsletter|open|repost|like|comment|send)\b/i;

    function isSafeInlineExpander(btn, allowedContainer) {
        if (!btn || btn.nodeType !== 1) return false;
        if (allowedContainer && !allowedContainer.contains(btn)) return false;

        // Layer 1: NEVER click an <a>, [role="link"], or ANY descendant of an anchor/link/article post card!
        if (btn.tagName === 'A' || btn.hasAttribute('href') || btn.hasAttribute('data-href')) return false;
        if (btn.closest('a[href], a[data-href], [role="link"], [role="article"], article')) return false;

        // Layer 2: NEVER click dropdown menus, popups, or anything inside Activity / Feed / Company Update / Featured cards
        if (btn.getAttribute('aria-haspopup')) return false;
        if (btn.closest('[data-urn*="activity"], [data-urn*="ugcPost"], [data-view-name*="activity"], [data-view-name*="feed"], [data-view-name*="company"], .feed-shared-update-v2, .update-components-text, .jobs-company, .jobs-company__box, [class*="company-update"], [class*="mini-update"], [class*="profile-creator-shared-feed"]')) {
            return false;
        }
        if (btn.classList.contains('jobs-company__footer-button')) return false;

        // Layer 3: Check text & aria-label strictly against collapse/navigation blacklists
        const txt = extractCleanText(btn, { preserveBreaks: false, skipButtons: false }).trim();
        const aria = (btn.getAttribute('aria-label') || '').trim();
        if (COLLAPSE_TEXT_RE.test(txt)) return false;
        if (FORBIDDEN_EXPANDER_LABEL_RE.test(aria) || FORBIDDEN_EXPANDER_LABEL_RE.test(txt)) return false;
        if (txt.length > 42) return false;

        // Layer 4: Must positively match a known inline text-expansion control
        const isKnownClass =
            btn.classList.contains('inline-show-more-text__button') ||
            btn.classList.contains('jobs-description__footer-button') ||
            btn.getAttribute('data-testid') === 'expandable-text-button';

        if (isKnownClass) {
            return !txt || EXPAND_TEXT_RE.test(txt) || /see more|show more|more description|查看更多|展开|mehr anzeigen/i.test(aria);
        }
        return EXPAND_TEXT_RE.test(txt);
    }

    // In-flight SPA Navigation Lock: prevents any accidental bubbled router navigation during the ~400ms expand phase
    async function withNavigationGuard(fn) {
        if (IS_TEST_ENV || !win || !win.history) return await fn();
        const lockedPath = location.pathname;
        const lockedJobId = new URLSearchParams(location.search).get('currentJobId');
        const origPush = win.history.pushState;
        const origReplace = win.history.replaceState;

        const isDisallowedUrl = (urlArg) => {
            if (urlArg === undefined || urlArg === null || urlArg === '') return false;
            try {
                const next = new URL(String(urlArg), location.href);
                if (next.pathname !== lockedPath) return true;
                if (lockedJobId && next.searchParams.get('currentJobId') !== lockedJobId) return true;
                return false;
            } catch (_) {
                return false;
            }
        };

        const anchorShield = (ev) => {
            const target = ev.target && ev.target.closest ? ev.target.closest('a[href]') : null;
            if (target) {
                ev.preventDefault();
                ev.stopPropagation();
                VOYAGER_STORE.snifferStats.blockedStrayNavigations++;
            }
        };

        const navApiShield = (ev) => {
            try {
                if (ev && ev.cancelable && ev.destination && isDisallowedUrl(ev.destination.url)) {
                    ev.preventDefault();
                    VOYAGER_STORE.snifferStats.blockedStrayNavigations++;
                }
            } catch (_) {}
        };

        try {
            win.addEventListener('click', anchorShield, true);
            if (win.navigation && typeof win.navigation.addEventListener === 'function') {
                win.navigation.addEventListener('navigate', navApiShield);
            }
            win.history.pushState = function (state, unused, url) {
                if (isDisallowedUrl(url)) {
                    VOYAGER_STORE.snifferStats.blockedStrayNavigations++;
                    return;
                }
                return origPush.apply(this, arguments);
            };
            win.history.replaceState = function (state, unused, url) {
                if (isDisallowedUrl(url)) {
                    VOYAGER_STORE.snifferStats.blockedStrayNavigations++;
                    return;
                }
                return origReplace.apply(this, arguments);
            };
            return await fn();
        } finally {
            win.removeEventListener('click', anchorShield, true);
            if (win.navigation && typeof win.navigation.removeEventListener === 'function') {
                win.navigation.removeEventListener('navigate', navApiShield);
            }
            try { win.history.pushState = origPush; } catch (_) {}
            try { win.history.replaceState = origReplace; } catch (_) {}
        }
    }

    async function expandInlineTextsInRoot(root, onProgress, sectionMap = null) {
        if (!root) return 0;
        let clicked = 0;
        const seen = new WeakSet();

        // Restrict expansion strictly to verified safe prose sections (NEVER Activity / Featured / Interests!)
        const targetContainers = [];
        if (sectionMap && sectionMap.size > 0) {
            for (const [key, secEl] of sectionMap.entries()) {
                if (SAFE_EXPAND_SECTION_KEYS.has(key) && secEl) targetContainers.push(secEl);
            }
        } else {
            const detected = locateProfileSections(root);
            for (const [key, secEl] of detected.entries()) {
                if (SAFE_EXPAND_SECTION_KEYS.has(key) && secEl) targetContainers.push(secEl);
            }
        }
        if (targetContainers.length === 0) return 0;

        await withNavigationGuard(async () => {
            for (let round = 0; round < 2; round++) {
                let roundClicks = 0;
                for (const container of targetContainers) {
                    const candidates = container.querySelectorAll(
                        'button.inline-show-more-text__button, button[data-testid="expandable-text-button"], [data-testid="expandable-text-button"], button.see-more'
                    );
                    for (const btn of candidates) {
                        if (seen.has(btn)) continue;
                        if (isInsideExcludedAside(btn, root)) continue;
                        if (!isSafeInlineExpander(btn, container)) continue;

                        seen.add(btn);
                        try {
                            btn.click();
                            clicked++;
                            roundClicks++;
                        } catch (_) {}
                    }
                }
                if (roundClicks === 0) break;
                if (onProgress) onProgress(t('progress_expanded_descriptions', { count: clicked }));
                if (!IS_TEST_ENV) await sleep(220);
            }
        });
        return clicked;
    }

    function extractProfileTopCard(root, ctx, rootDoc = document) {
        const topCard =
            root.querySelector('section.artdeco-card:has(h1), section[data-member-id], section.pv-top-card, [componentkey*="TopCard" i], [data-view-name="profile-top-card"]') ||
            root.querySelector('section') ||
            root;

        // Full Name (supports both classic <h1> and 2026 SDUI <h2> top-card headings, plus /details/ subpages)
        let fullName = '';
        if (!ctx.isDetailsSubpage) {
            const h1 = topCard.querySelector('h1') || root.querySelector('h1');
            if (h1) {
                const candidate = extractCleanText(h1, { preserveBreaks: false }).trim();
                if (candidate && !classifySectionHeading(candidate)) fullName = candidate;
            }
            if (!fullName) {
                const h2 = topCard.querySelector('h2');
                if (h2) {
                    const candidate = extractCleanText(h2, { preserveBreaks: false }).trim();
                    if (candidate && !classifySectionHeading(candidate) && candidate.length < 90) fullName = candidate;
                }
            }
        }
        if (!fullName && rootDoc.title) {
            const cleanedTitle = rootDoc.title.replace(/^\(\d+\)\s*/, '').replace(/\s*\|\s*LinkedIn.*$/i, '').trim();
            const parts = cleanedTitle.split(/\s*\|\s*/).map((s) => s.trim()).filter(Boolean);
            if (ctx.isDetailsSubpage && parts.length >= 2) {
                fullName = parts[parts.length - 1];
            } else if (parts[0] && !classifySectionHeading(parts[0])) {
                fullName = parts[0];
            }
        }

        // Pronouns
        let pronouns = '';
        const pronounEl = topCard.querySelector('.text-body-small.v-align-middle, [data-testid="pronouns"]');
        if (pronounEl) {
            const pt = extractCleanText(pronounEl, { preserveBreaks: false }).trim();
            if (/^\(?[a-z]+\/[a-z]+(?:\/[a-z]+)?\)?$/i.test(pt)) {
                pronouns = pt.replace(/^\(|\)$/g, '');
            }
        }

        // Verification badge
        const isVerified = Boolean(
            topCard.querySelector('svg[data-test-icon*="verified"], [aria-label*="Verified" i], [title*="Verified" i]')
        );

        // Open to Work / Hiring photo frame or banner
        let availabilityBadge = '';
        const imgAlts = Array.from(topCard.querySelectorAll('img[alt]')).map((i) => i.getAttribute('alt') || '').join(' ');
        if (/#OPEN_TO_WORK|open to work/i.test(imgAlts) || /open to work/i.test(extractCleanText(topCard))) {
            availabilityBadge = 'Open to Work';
        } else if (/#HIRING|\bhiring\b/i.test(imgAlts)) {
            availabilityBadge = 'Hiring';
        }

        // Headline
        let headline = '';
        const headlineEl = topCard.querySelector('.text-body-medium.break-words, [data-generated-suggestion-target], [data-testid="profile-headline"]');
        if (headlineEl) {
            headline = extractCleanText(headlineEl, { preserveBreaks: false }).trim();
        }

        // Connection degree (1st, 2nd, 3rd)
        let connectionDegree = '';
        const degEl = topCard.querySelector('.dist-value, [aria-label*="degree connection" i]');
        if (degEl) {
            const m = extractCleanText(degEl, { preserveBreaks: false }).match(/\b(1st|2nd|3rd\+?)\b/i);
            if (m) connectionDegree = m[1];
        }

        // Location
        let location = '';
        const locEl = topCard.querySelector('.pv-text-details__left-panel span.text-body-small.inline, span.text-body-small.inline.t-black--light.break-words');
        if (locEl) {
            location = extractCleanText(locEl, { preserveBreaks: false }).trim();
        }

        // Followers & Connections & Mutual Connections
        let followers = '';
        let connections = '';
        let mutualConnections = '';
        const topLines = getCleanLines(topCard);

        for (const line of topLines) {
            if (!headline && fullName && line !== fullName && line.length > 6 && line.length < 240 && !/^(1st|2nd|3rd|message|connect|follow|more|contact info)/i.test(line)) {
                if (!/followers?|connections?|mutual/i.test(line) && !/^\(?[a-z]+\/[a-z]+\)?$/i.test(line)) {
                    headline = line;
                }
            }
            const folM = line.match(/([\d,.]+K?M?)\s*(?:followers|Follower|关注者|abonnés|seguidores)/i);
            if (folM && !followers) followers = folM[1];
            const conM = line.match(/([\d,.]+\+?)\s*(?:connections|Kontakte|位好友|relations|contactos)/i);
            if (conM && !connections) connections = conM[1];
            if (/mutual connection|gemeinsame kontakte|共同好友/i.test(line) && !mutualConnections) {
                mutualConnections = line;
            }
            if (!connectionDegree) {
                const dm = line.match(/(?:^|\s|·)(1st|2nd|3rd\+?)(?:\s|$)/i);
                if (dm) connectionDegree = dm[1];
            }
        }

        // Fallback location detection for SDUI / obfuscated top cards
        if (!location) {
            for (const line of topLines) {
                if (line === fullName || line === headline) continue;
                if (/followers?|connections?|contact info|message|connect|follow|mutual|open to/i.test(line)) continue;
                if (line.includes(',') && line.length >= 4 && line.length <= 90 && !/\d{4}/.test(line)) {
                    location = line.replace(/\s*·\s*Contact info.*$/i, '').trim();
                    break;
                }
            }
        }

        // Current Company & Education pills in right side of top card
        const rightCardTexts = [];
        const rightButtons = topCard.querySelectorAll('button[aria-label*="Current company" i], button[aria-label*="Education" i], .pv-text-details__right-panel li');
        for (const rb of rightButtons) {
            const t = extractCleanText(rb, { preserveBreaks: false, skipButtons: false }).trim();
            if (t && !rightCardTexts.includes(t)) rightCardTexts.push(t);
        }

        // Top-card custom website / CTA link (non-LinkedIn external link)
        let customWebsite = null;
        const topLinks = topCard.querySelectorAll('a[href^="http"]');
        for (const a of topLinks) {
            const href = a.getAttribute('href') || '';
            if (!href) continue;
            if (/linkedin\.com\/(in|company|school|search|messaging|premium|myprofile|overlay)/i.test(href)) continue;
            const label = extractCleanText(a, { preserveBreaks: false }).trim();
            customWebsite = { url: href, label: label || href };
            break;
        }

        // Contact info link presence
        const contactLink = topCard.querySelector('a[href*="/overlay/contact-info"], #top-card-text-details-contact-info');

        return {
            fullName: fullName || ctx.vanity || 'LinkedIn Member',
            vanityName: ctx.vanity || '',
            canonicalUrl: ctx.canonicalUrl || '',
            pronouns,
            isVerified,
            availabilityBadge,
            headline,
            location,
            connectionDegree,
            followers,
            connections,
            mutualConnections,
            topCardAffiliations: rightCardTexts,
            customWebsite,
            hasContactInfoLink: Boolean(contactLink),
        };
    }

    function classifySectionHeading(text) {
        const clean = String(text || '').replace(/\s+/g, ' ').trim();
        if (!clean || clean.length > 80) return null;
        if (EXCLUDED_PROFILE_SECTION_RE.test(clean)) return '__EXCLUDED__';
        for (const spec of PROFILE_SECTION_SPECS) {
            if (spec.re.test(clean)) return spec.key;
        }
        return null;
    }

    function locateProfileSections(root) {
        const found = new Map(); // canonicalKey -> section Element
        const usedNodes = new Set();

        // Strategy 1: Classic anchor div IDs (<div id="experience" class="pv-profile-card__anchor">)
        for (const spec of PROFILE_SECTION_SPECS) {
            if (!spec.anchor) continue;
            const anchor = root.querySelector(`#${spec.anchor}`);
            if (anchor) {
                const sec = anchor.closest('section') || anchor.parentElement;
                if (sec && !isInsideExcludedAside(sec, root) && !usedNodes.has(sec)) {
                    found.set(spec.key, sec);
                    usedNodes.add(sec);
                }
            }
        }

        // Strategy 2: Modern SDUI componentkey & data-view-name + semantic heading scan inside <main>
        const candidateSections = root.querySelectorAll('section, div[componentkey*="com.linkedin.sdui.profile"], div[data-view-name="profile-card"]');
        for (const sec of candidateSections) {
            if (usedNodes.has(sec) || isInsideExcludedAside(sec, root)) continue;

            // Check componentkey hints first
            const ck = (sec.getAttribute('componentkey') || '').toLowerCase();
            let key = null;
            if (ck) {
                if (ck.includes('about')) key = 'about';
                else if (ck.includes('experience') && !ck.includes('volunteer')) key = 'experience';
                else if (ck.includes('education')) key = 'education';
                else if (ck.includes('certification') || ck.includes('license')) key = 'certifications';
                else if (ck.includes('project')) key = 'projects';
                else if (ck.includes('skill')) key = 'skills';
                else if (ck.includes('recommendation')) key = 'recommendations';
                else if (ck.includes('publication')) key = 'publications';
                else if (ck.includes('patent')) key = 'patents';
                else if (ck.includes('honor') || ck.includes('award')) key = 'honors';
                else if (ck.includes('language')) key = 'languages';
                else if (ck.includes('volunteer')) key = 'volunteering';
                else if (ck.includes('course')) key = 'courses';
                else if (ck.includes('testscore') || ck.includes('test_score')) key = 'testScores';
                else if (ck.includes('organization')) key = 'organizations';
                else if (ck.includes('featured')) key = 'featured';
                else if (ck.includes('activity') || ck.includes('recent')) key = 'activity';
                else if (ck.includes('interest')) key = 'interests';
            }

            // Verify / classify by primary section heading (h2 / h3 / role=heading)
            const headingEl = sec.querySelector('h2, [role="heading"][aria-level="2"], .pvs-header__title');
            if (headingEl) {
                const headingText = extractCleanText(headingEl, { preserveBreaks: false }).trim();
                const classified = classifySectionHeading(headingText);
                if (classified === '__EXCLUDED__') continue;
                if (classified) key = classified;
            }

            if (key && !found.has(key)) {
                found.set(key, sec);
                usedNodes.add(sec);
            }
        }

        return found;
    }

    function detectSectionTruncation(sectionEl, sectionKey) {
        if (!sectionEl) return null;
        const spec = PROFILE_SECTION_SPECS.find((s) => s.key === sectionKey);
        const footerLinks = sectionEl.querySelectorAll('a[href*="/details/"], a.pvs-list__footer-wrapper, .pvs-list__footer-wrapper a');
        for (const a of footerLinks) {
            const href = a.getAttribute('href') || '';
            const txt = extractCleanText(a, { preserveBreaks: false }).trim();
            if (!href.includes('/details/') && !/show all|alle .* anzeigen|显示全部|voir tout|mostrar todo/i.test(txt)) continue;
            const numM = txt.match(/\b(\d{1,4})\b/);
            return {
                truncated: true,
                totalReported: numM ? Number(numM[1]) : null,
                detailsUrl: normalizeAbsoluteUrl(href),
                detailsSlug: (href.match(/\/details\/([^/?#]+)/i)?.[1] || spec?.detailsSlug || '').toLowerCase(),
                ctaText: txt,
            };
        }
        return null;
    }

    function getTopLevelSectionItems(sectionEl) {
        if (!sectionEl) return [];

        // Strategy A: Classic PVS list (> ul > li)
        const pvsLists = sectionEl.querySelectorAll('ul.pvs-list, .pvs-list__container > ul, .pvs-list__outer-container > ul');
        for (const ul of pvsLists) {
            // Skip nested sub-component lists
            if (ul.closest('.pvs-entity__sub-components')) continue;
            const directLis = Array.from(ul.children).filter((c) => c.tagName === 'LI');
            if (directLis.length > 0) return directLis;
        }

        // Strategy B: Generic direct list inside section (excluding tabs / footer)
        const anyUl = Array.from(sectionEl.querySelectorAll('ul')).find(
            (ul) => !ul.closest('[role="tablist"]') && !ul.closest('.pvs-entity__sub-components') && ul.children.length > 0
        );
        if (anyUl) {
            const directLis = Array.from(anyUl.children).filter((c) => c.tagName === 'LI');
            if (directLis.length > 0) return directLis;
        }

        // Strategy C: Modern SDUI non-<ul> card rows ([role="listitem"], [data-view-name*="entity"], or HR-separated blocks)
        const roleItems = Array.from(sectionEl.querySelectorAll('[role="listitem"], [data-view-name*="profile-component-entity"]'))
            .filter((el) => !el.parentElement?.closest('[role="listitem"], [data-view-name*="profile-component-entity"]'));
        if (roleItems.length > 0) return roleItems;

        // Strategy D: Div rows containing entity links (/company/, /school/, /details/) directly inside a body container
        const bodyDivs = Array.from(sectionEl.querySelectorAll(':scope > div > div, :scope > div > div > div'))
            .filter((d) => {
                if (d.querySelector('h2')) return false;
                if (d.querySelector('a[href*="/details/"]') && extractCleanText(d).length < 60) return false;
                const txt = extractCleanText(d);
                return txt.length > 12;
            });
        if (bodyDivs.length > 0 && bodyDivs.length <= 40) return bodyDivs;

        return [];
    }

    function extractSkillsLine(lines) {
        const skills = [];
        const remaining = [];
        for (const line of lines) {
            const m = line.match(/^(?:skills|kenntnisse|技能|compétences|aptitudes)\s*[:：]\s*(.+)$/i);
            if (m) {
                const tokens = m[1]
                    .split(/\s*[·•,|]\s*/)
                    .map((s) => s.replace(/\s*\+\d+\s*(?:skills|more).*$/i, '').trim())
                    .filter((s) => s && s.length < 70 && !/^\+\d+\s*skill/i.test(s));
                for (const t of tokens) {
                    if (!skills.includes(t)) skills.push(t);
                }
            } else {
                remaining.push(line);
            }
        }
        return { skills, remaining };
    }

    function extractMediaLinks(itemEl) {
        const media = [];
        const seen = new Set();
        const links = itemEl.querySelectorAll('a[href]');
        for (const a of links) {
            const href = a.getAttribute('href') || '';
            if (!href || href.startsWith('#')) continue;
            if (/\/(company|school|in)\/[^/]+\/?$/i.test(href)) continue;
            if (/\/details\/|\/overlay\/|\/search\/results/i.test(href)) continue;
            const norm = normalizeAbsoluteUrl(href);
            if (seen.has(norm)) continue;
            const title = extractCleanText(a, { preserveBreaks: false }).trim();
            if (!title && !/http/i.test(norm)) continue;
            seen.add(norm);
            media.push({ title: title || norm, url: norm });
        }
        return media;
    }

    function parseExperienceSection(sectionEl) {
        const roles = [];
        const items = getTopLevelSectionItems(sectionEl);

        for (const item of items) {
            // Check for multi-role grouped company card (nested ul/li with date ranges inside sub-components)
            const subContainer = item.querySelector('.pvs-entity__sub-components, ul ul');
            const subRoleNodes = subContainer
                ? Array.from(subContainer.querySelectorAll('li.pvs-list__paged-list-item, li.artdeco-list__item, :scope > ul > li, [role="listitem"]'))
                    .filter((li) => {
                        const lns = getCleanLines(li);
                        return lns.some((l) => isLikelyDateLine(l));
                    })
                : [];

            const companyAnchor = item.querySelector('a[href*="/company/"], a[href*="/school/"]');
            const companyUrl = companyAnchor ? normalizeAbsoluteUrl(companyAnchor.getAttribute('href')) : '';

            if (subRoleNodes.length >= 2) {
                // Multi-role grouped company promotion card!
                // Extract header lines from outside subContainer
                const headerClone = item.cloneNode(true);
                const cloneSub = headerClone.querySelector('.pvs-entity__sub-components, ul ul');
                if (cloneSub) cloneSub.remove();
                const headerLines = getCleanLines(headerClone);

                const companyName = headerLines[0] || '';
                const headerMeta = headerLines.slice(1).join(' · ');
                const groupEmpType = detectEmploymentType(headerMeta);
                const groupLocation = headerLines.find(
                    (l, idx) => idx > 0 && !isLikelyDurationOnlyLine(l) && !isLikelyDateLine(l) && !EMPLOYMENT_TYPE_PATTERNS.some((p) => p.re.test(l) && l.length < 30)
                ) || '';

                for (const subLi of subRoleNodes) {
                    const parsed = parseSingleRoleItem(subLi, {
                        overrideCompany: companyName,
                        overrideCompanyUrl: companyUrl,
                        fallbackEmploymentType: groupEmpType,
                        fallbackLocation: groupLocation,
                        isGroupedPromotion: true,
                    });
                    if (parsed) roles.push(parsed);
                }
            } else {
                const parsed = parseSingleRoleItem(item, {
                    overrideCompanyUrl: companyUrl,
                    isGroupedPromotion: false,
                });
                if (parsed) roles.push(parsed);
            }
        }
        return roles;
    }

    function parseSingleRoleItem(itemEl, opts = {}) {
        // Separate header info from sub-component description/skills cleanly
        const subEl = itemEl.querySelector('.pvs-entity__sub-components');
        let headerLines = [];
        let bodyLines = [];

        if (subEl) {
            const headerClone = itemEl.cloneNode(true);
            const cSub = headerClone.querySelector('.pvs-entity__sub-components');
            if (cSub) cSub.remove();
            headerLines = getCleanLines(headerClone);
            bodyLines = getCleanLines(subEl);
        } else {
            const allLines = getCleanLines(itemEl);
            // Split header vs description at first date line + optional location line
            let splitIdx = -1;
            for (let i = 0; i < Math.min(allLines.length, 6); i++) {
                if (isLikelyDateLine(allLines[i])) {
                    splitIdx = i + 1;
                    // Check if immediate next line is a short location/workplace line
                    if (allLines[splitIdx] && allLines[splitIdx].length < 85 && !/^(skills|kenntnisse|技能)\s*[:：]/i.test(allLines[splitIdx]) && !/[.!?]$/.test(allLines[splitIdx])) {
                        const nextL = allLines[splitIdx];
                        if (nextL.includes(',') || detectWorkplaceType(nextL) || nextL.split(' ').length <= 5) {
                            splitIdx++;
                        }
                    }
                    break;
                }
            }
            if (splitIdx > 0) {
                headerLines = allLines.slice(0, splitIdx);
                bodyLines = allLines.slice(splitIdx);
            } else {
                headerLines = allLines.slice(0, 4);
                bodyLines = allLines.slice(4);
            }
        }

        if (headerLines.length === 0 && bodyLines.length === 0) return null;

        let title = headerLines[0] || '';
        let company = opts.overrideCompany || '';
        let employmentType = opts.fallbackEmploymentType || '';
        let dateRange = null;
        let location = opts.fallbackLocation || '';
        let workplaceType = '';

        const metaPool = headerLines.slice(1);
        for (const line of metaPool) {
            if (!dateRange && isLikelyDateLine(line)) {
                dateRange = parseDateRangeString(line);
                continue;
            }
            if (!company && !opts.overrideCompany) {
                const segs = line.split(/\s*[·•]\s*/);
                company = segs[0].trim();
                if (segs[1]) {
                    const et = detectEmploymentType(segs.slice(1).join(' '));
                    if (et) employmentType = et;
                }
                continue;
            }
            const et = detectEmploymentType(line);
            if (et && !employmentType && line.length < 40) {
                employmentType = et;
                continue;
            }
            const wt = detectWorkplaceType(line);
            if (wt && !workplaceType) workplaceType = wt;
            if (!location || location === opts.fallbackLocation) {
                const cleanedLoc = line.replace(/\s*[·•]\s*(Remote|Hybrid|On-site|Vor Ort|远程|混合|现场).*$/i, '').trim();
                if (cleanedLoc && !isLikelyDurationOnlyLine(cleanedLoc)) {
                    location = cleanedLoc;
                }
            }
        }

        // Also inspect workplace type in raw location line
        if (!workplaceType && location) {
            workplaceType = detectWorkplaceType(location);
            if (workplaceType) {
                location = location.replace(/\s*[·•]\s*(Remote|Hybrid|On-site|Vor Ort).*$/i, '').trim();
            }
        }

        const { skills, remaining } = extractSkillsLine(bodyLines);
        const description = remaining
            .filter((l) => !isLikelyDurationOnlyLine(l))
            .join('\n')
            .trim();

        const media = extractMediaLinks(itemEl);

        if (!title && !company) return null;
        return {
            title,
            company,
            companyUrl: opts.overrideCompanyUrl || '',
            employmentType,
            dateRange,
            location,
            workplaceType,
            description,
            skills,
            media,
            isGroupedPromotion: Boolean(opts.isGroupedPromotion),
        };
    }

    function parseEducationSection(sectionEl) {
        const list = [];
        const items = getTopLevelSectionItems(sectionEl);
        for (const item of items) {
            const lines = getCleanLines(item);
            if (lines.length === 0) continue;

            const schoolAnchor = item.querySelector('a[href*="/school/"], a[href*="/company/"]');
            const schoolUrl = schoolAnchor ? normalizeAbsoluteUrl(schoolAnchor.getAttribute('href')) : '';

            const school = lines[0] || '';
            let degree = '';
            let fieldOfStudy = '';
            let dateRange = null;
            let grade = '';
            let activities = '';
            const extraLines = [];

            for (let i = 1; i < lines.length; i++) {
                const line = lines[i];
                if (!dateRange && isLikelyDateLine(line)) {
                    dateRange = parseDateRangeString(line);
                } else if (/^(grade|gpa|note|成绩|note\/durchschnitt)\s*[:：]/i.test(line)) {
                    grade = line.replace(/^(grade|gpa|note|成绩|note\/durchschnitt)\s*[:：]\s*/i, '').trim();
                } else if (/^(activities and societies|aktivitäten und verbände|社团活动)\s*[:：]/i.test(line)) {
                    activities = line.replace(/^(activities and societies|aktivitäten und verbände|社团活动)\s*[:：]\s*/i, '').trim();
                } else if (!degree && i <= 2 && !/^(skills|kenntnisse|技能)\s*[:：]/i.test(line)) {
                    const commaIdx = line.indexOf(',');
                    if (commaIdx > 0 && commaIdx < 60) {
                        degree = line.slice(0, commaIdx).trim();
                        fieldOfStudy = line.slice(commaIdx + 1).trim();
                    } else {
                        degree = line;
                    }
                } else {
                    extraLines.push(line);
                }
            }

            const { skills, remaining } = extractSkillsLine(extraLines);
            list.push({
                school,
                schoolUrl,
                degree,
                fieldOfStudy,
                dateRange,
                grade,
                activities,
                description: remaining.join('\n').trim(),
                skills,
            });
        }
        return list;
    }

    function parseCertificationsSection(sectionEl) {
        const list = [];
        const items = getTopLevelSectionItems(sectionEl);
        for (const item of items) {
            const lines = getCleanLines(item);
            if (lines.length === 0) continue;
            const name = lines[0];
            let issuer = '';
            let issueDate = '';
            let expirationDate = '';
            let credentialId = '';
            const credAnchor = item.querySelector('a[href*="credential"], a[aria-label*="credential" i], a[target="_blank"]');
            const credentialUrl = credAnchor ? normalizeAbsoluteUrl(credAnchor.getAttribute('href')) : '';
            const extra = [];

            for (let i = 1; i < lines.length; i++) {
                const l = lines[i];
                if (/^show credential$/i.test(l)) continue;
                if (/^(issued|ausgestellt|颁发日期)/i.test(l)) {
                    const parts = l.split(/\s*[·•]\s*/);
                    issueDate = parts[0].replace(/^(issued|ausgestellt|颁发日期)\s*/i, '').trim();
                    if (parts[1]) expirationDate = parts[1].replace(/^(expires|expired|läuft ab|有效期至)\s*/i, '').trim();
                } else if (/^(credential id|zertifikats-id|证书编号)/i.test(l)) {
                    credentialId = l.replace(/^(credential id|zertifikats-id|证书编号)\s*[:：]?\s*/i, '').trim();
                } else if (!issuer && i === 1) {
                    issuer = l;
                } else {
                    extra.push(l);
                }
            }
            const { skills } = extractSkillsLine(extra);
            list.push({ name, issuer, issueDate, expirationDate, credentialId, credentialUrl, skills });
        }
        return list;
    }

    function parseProjectsSection(sectionEl) {
        const list = [];
        const items = getTopLevelSectionItems(sectionEl);
        for (const item of items) {
            const lines = getCleanLines(item);
            if (lines.length === 0) continue;
            const name = lines[0];
            let dateRange = null;
            let associatedWith = '';
            const extra = [];

            for (let i = 1; i < lines.length; i++) {
                const l = lines[i];
                if (/^show project$/i.test(l)) continue;
                if (!dateRange && isLikelyDateLine(l)) {
                    dateRange = parseDateRangeString(l);
                } else if (/^(associated with|verbunden mit|关联)/i.test(l)) {
                    associatedWith = l.replace(/^(associated with|verbunden mit|关联)\s*[:：]?\s*/i, '').trim();
                } else {
                    extra.push(l);
                }
            }
            const { skills, remaining } = extractSkillsLine(extra);
            const urlAnchor = item.querySelector('a[href^="http"]:not([href*="linkedin.com/in/"])');
            list.push({
                name,
                dateRange,
                associatedWith,
                description: remaining.join('\n').trim(),
                url: urlAnchor ? normalizeAbsoluteUrl(urlAnchor.getAttribute('href')) : '',
                skills,
            });
        }
        return list;
    }

    function parseSkillsSection(sectionEl) {
        const list = [];
        const seen = new Set();
        const items = getTopLevelSectionItems(sectionEl);
        for (const item of items) {
            const lines = getCleanLines(item);
            if (lines.length === 0) continue;
            const name = lines[0];
            if (!name || name.length > 90 || /^show all/i.test(name)) continue;
            const key = name.toLowerCase();
            if (seen.has(key)) continue;
            seen.add(key);

            let endorsements = null;
            const associations = [];
            for (let i = 1; i < lines.length; i++) {
                const l = lines[i];
                const endM = l.match(/(\d+)\s*(?:endorsements?|bestätigungen?|次认可|recommandations?)/i);
                if (endM) {
                    endorsements = Number(endM[1]);
                } else if (!/^endorsed by|^endorse$/i.test(l) && l.length > 2 && l.length < 140) {
                    associations.push(l);
                }
            }
            list.push({ name, endorsements, associations });
        }
        return list;
    }

    function parseRecommendationsSection(sectionEl) {
        const list = [];
        const items = getTopLevelSectionItems(sectionEl);
        for (const item of items) {
            const lines = getCleanLines(item);
            if (lines.length < 2) continue;
            const authorAnchor = item.querySelector('a[href*="/in/"]');
            const authorUrl = authorAnchor ? normalizeAbsoluteUrl(authorAnchor.getAttribute('href')) : '';
            const authorName = lines[0].replace(/\s*·\s*(1st|2nd|3rd\+?)\s*$/i, '').trim();
            let authorHeadline = '';
            let relationship = '';
            let textLines = [];

            for (let i = 1; i < lines.length; i++) {
                const l = lines[i];
                if (/^(1st|2nd|3rd\+?)$/i.test(l)) continue;
                if (!authorHeadline && i <= 2 && l.length < 180) {
                    authorHeadline = l;
                } else if (!relationship && (/\b(?:19|20)\d{2}\b/.test(l) || /managed|worked with|reported|mentor|client|colleague|teacher|studied/i.test(l)) && l.length < 180) {
                    relationship = l;
                } else {
                    textLines.push(l);
                }
            }
            const text = textLines.join('\n').trim();
            if (text.length >= 10) {
                list.push({ direction: 'Received', authorName, authorHeadline, authorUrl, relationship, text });
            }
        }
        return list;
    }

    function parseSimpleStructuredSection(sectionEl, kind) {
        const list = [];
        const items = getTopLevelSectionItems(sectionEl);
        for (const item of items) {
            const lines = getCleanLines(item);
            if (lines.length === 0) continue;
            const first = lines[0];
            if (/^show all/i.test(first)) continue;
            const linkEl = item.querySelector('a[href^="http"]:not([href*="/details/"])');
            const url = linkEl ? normalizeAbsoluteUrl(linkEl.getAttribute('href')) : '';

            if (kind === 'languages') {
                list.push({ language: first, proficiency: lines[1] || '' });
            } else if (kind === 'publications') {
                list.push({ title: first, publisherAndDate: lines[1] || '', description: lines.slice(2).join('\n').trim(), url });
            } else if (kind === 'patents') {
                list.push({ title: first, patentMeta: lines[1] || '', description: lines.slice(2).join('\n').trim(), url });
            } else if (kind === 'honors') {
                list.push({ title: first, issuerAndDate: lines[1] || '', description: lines.slice(2).join('\n').trim() });
            } else if (kind === 'volunteering') {
                const dr = lines.find((l) => isLikelyDateLine(l));
                list.push({
                    role: first,
                    organization: lines[1] || '',
                    dateRange: dr ? parseDateRangeString(dr) : null,
                    description: lines.slice(2).filter((l) => l !== dr).join('\n').trim(),
                });
            } else if (kind === 'courses') {
                list.push({ name: first, detail: lines.slice(1).join(' · ').trim() });
            } else if (kind === 'testScores') {
                list.push({ name: first, scoreAndDate: lines[1] || '', description: lines.slice(2).join('\n').trim() });
            } else if (kind === 'organizations') {
                list.push({ name: first, roleAndDate: lines[1] || '', description: lines.slice(2).join('\n').trim() });
            } else if (kind === 'featured') {
                list.push({
                    title: first,
                    subtitle: lines[1] || '',
                    description: lines.slice(2).join('\n').trim(),
                    url,
                });
            } else if (kind === 'activity') {
                const text = lines.join(' ').trim();
                if (text.length > 20) {
                    list.push({ excerpt: text.slice(0, 420), url });
                }
            } else if (kind === 'interests') {
                list.push({ name: first, meta: lines.slice(1).join(' · ').trim(), url });
            }
        }
        return list;
    }

    async function harvestContactInfoOverlay(root) {
        if (IS_TEST_ENV || !CONFIG.captureContactInfo) return null;
        // Strict Contact Info anchor match scoped to the active profile (never triggers random company links)
        const contactLink =
            root.querySelector('#top-card-text-details-contact-info') ||
            Array.from(root.querySelectorAll('a[href*="/overlay/contact-info"]')).find((a) => {
                const href = (a.getAttribute('href') || '').toLowerCase();
                return href.includes('/overlay/contact-info') && !href.includes('/company/');
            });
        if (!contactLink) return null;

        const beforeUrl = location.href;
        let stealthStyle = null;
        try {
            // Subtle stealth opacity during rapid 250ms read-and-close so screen doesn't flash harshly
            stealthStyle = document.createElement('style');
            stealthStyle.textContent = '.artdeco-modal-overlay, [role="dialog"] { opacity: 0.01 !important; transition: none !important; }';
            document.head.appendChild(stealthStyle);

            contactLink.click();

            // Wait for modal dialog containing contact-info sections
            const modal = await new Promise((resolve) => {
                const check = () => {
                    const dlg = document.querySelector('[role="dialog"].artdeco-modal, .artdeco-modal--layer-default, [role="dialog"]');
                    if (dlg && (dlg.querySelector('.pv-contact-info__contact-type, a[href^="mailto:"], a[href*="linkedin.com/in/"]') || extractCleanText(dlg).length > 40)) {
                        return dlg;
                    }
                    return null;
                };
                const immediate = check();
                if (immediate) return resolve(immediate);

                const obs = new MutationObserver(() => {
                    const found = check();
                    if (found) {
                        obs.disconnect();
                        clearTimeout(timer);
                        resolve(found);
                    }
                });
                obs.observe(document.body, { childList: true, subtree: true });
                const timer = setTimeout(() => {
                    obs.disconnect();
                    resolve(check());
                }, 1600);
            });

            if (!modal) return null;
            await sleep(100);

            const contact = {
                profileUrl: '',
                email: '',
                phones: [],
                websites: [],
                twitter: [],
                birthday: '',
                address: '',
                connectedSince: '',
            };

            const mailEl = modal.querySelector('a[href^="mailto:"]');
            if (mailEl) contact.email = (mailEl.getAttribute('href') || '').replace(/^mailto:/i, '').trim();

            const sections = modal.querySelectorAll('section.pv-contact-info__contact-type, section');
            for (const sec of sections) {
                const heading = extractCleanText(sec.querySelector('h3, h4, header') || sec, { preserveBreaks: false }).toLowerCase();
                const lines = getCleanLines(sec);
                if (/profile|profil|perfil|个人档案/i.test(heading)) {
                    const a = sec.querySelector('a[href*="linkedin.com/in/"]');
                    if (a) contact.profileUrl = normalizeAbsoluteUrl(a.getAttribute('href'));
                } else if (/e-?mail|courriel|correo|邮箱|メール/i.test(heading)) {
                    const mail = sec.querySelector('a[href^="mailto:"]');
                    if (mail) contact.email = mail.textContent.trim();
                } else if (/phone|telefon|téléphone|teléfono|电话|電話/i.test(heading)) {
                    for (const l of lines.slice(1)) {
                        if (/\d{5,}/.test(l) && !contact.phones.includes(l)) contact.phones.push(l);
                    }
                } else if (/website|webseite|site web|sitio web|网站|ウェブサイト/i.test(heading)) {
                    const links = sec.querySelectorAll('a[href^="http"]');
                    for (const a of links) {
                        const url = a.getAttribute('href') || '';
                        const lbl = extractCleanText(a.parentElement || a, { preserveBreaks: false }).replace(url, '').replace(/[()]/g, '').trim();
                        if (url && !contact.websites.some((w) => w.url === url)) {
                            contact.websites.push({ url, label: lbl || 'Website' });
                        }
                    }
                } else if (/twitter|\bx\b/i.test(heading)) {
                    for (const l of lines.slice(1)) {
                        if (l && !contact.twitter.includes(l)) contact.twitter.push(l);
                    }
                } else if (/birthday|geburtstag|anniversaire|cumpleaños|生日|誕生日/i.test(heading)) {
                    contact.birthday = lines.slice(1).join(' ').trim();
                } else if (/address|adresse|dirección|地址|住所/i.test(heading)) {
                    contact.address = lines.slice(1).join(' ').trim();
                } else if (/connected|vernetzt|connecté|conectado|成为好友|つながり/i.test(heading)) {
                    contact.connectedSince = lines.slice(1).join(' ').trim();
                }
            }

            // Close modal cleanly
            const closeBtn = modal.querySelector('button[aria-label*="Dismiss" i], button[aria-label*="Close" i], button.artdeco-modal__dismiss');
            if (closeBtn) {
                closeBtn.click();
            } else {
                document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', code: 'Escape', bubbles: true }));
            }
            await sleep(140);
            // If SPA URL remained on /overlay/contact-info/, step back silently
            if (location.href !== beforeUrl && location.pathname.includes('/overlay/contact-info')) {
                try { history.back(); } catch (_) {}
                await sleep(120);
            }
            return contact;
        } catch (_) {
            return null;
        } finally {
            if (stealthStyle && stealthStyle.parentNode) stealthStyle.remove();
        }
    }

    async function enrichTruncatedProfile(ctx, truncationMap, onProgress) {
        if (IS_TEST_ENV || CONFIG.captureDepth !== 'deep' || !CONFIG.enrichTruncatedSections || isCircuitBreakerOpen()) {
            return { attempted: false, voyagerOk: false, subpagesFetched: 0 };
        }
        const vanity = ctx.vanity;
        if (!vanity) return { attempted: false, voyagerOk: false, subpagesFetched: 0 };

        let voyagerOk = false;
        let subpagesFetched = 0;

        // Tier 1: Single lightweight Voyager Dash FullProfileWithEntities call (unlocks ALL skills, positions, certs, projects!)
        const decoCandidates = [
            ...Array.from(VOYAGER_STORE.liveDecorationIds),
            ...KNOWN_PROFILE_DECORATIONS,
        ];
        const tried = new Set();
        for (const deco of decoCandidates) {
            if (tried.has(deco) || isCircuitBreakerOpen()) continue;
            tried.add(deco);
            if (onProgress) onProgress(t('progress_enriching_voyager'));
            const path = `/voyager/api/identity/dash/profiles?q=memberIdentity&memberIdentity=${encodeURIComponent(vanity)}&decorationId=${encodeURIComponent(deco)}`;
            const res = await safeVoyagerGet(path);
            if (res) {
                voyagerOk = true;
                break;
            }
            await sleep(jitter(350, 200));
            if (tried.size >= 2) break; // Cap retries tightly for account safety
        }

        // Tier 2: If specific high-value sections are STILL truncated after Voyager, fetch up to MAX_SUBPAGE_ENRICH /details/<slug>/ HTML pages and parse their SSR bpr-guid stores
        const bucket = VOYAGER_STORE.profilesByVanity.get(ctx.vanityKey);
        const prioritySlugs = ['experience', 'skills', 'certifications', 'projects', 'education', 'publications', 'recommendations'];

        for (const key of prioritySlugs) {
            if (subpagesFetched >= MAX_SUBPAGE_ENRICH || isCircuitBreakerOpen()) break;
            const trunc = truncationMap[key];
            if (!trunc || !trunc.detailsSlug) continue;

            // Skip if Voyager already populated >= reported total
            if (bucket) {
                const mapRef = key === 'experience' ? bucket.positions
                    : key === 'education' ? bucket.educations
                    : bucket[key];
                if (mapRef && trunc.totalReported && mapRef.size >= trunc.totalReported) continue;
            }

            if (onProgress) onProgress(t('progress_hydrating_section', { section: localizeSectionKey(key) }));
            await sleep(jitter(480, 260));
            const html = await safeFetchSameOriginHtml(`/in/${encodeURIComponent(vanity)}/details/${trunc.detailsSlug}/`);
            if (html) {
                subpagesFetched++;
                try {
                    const parser = new DOMParser();
                    const subDoc = parser.parseFromString(html, 'text/html');
                    scanEmbeddedStores(subDoc, `/in/${vanity}/details/${trunc.detailsSlug}/`);
                } catch (_) {}
            }
        }

        return { attempted: true, voyagerOk, subpagesFetched };
    }

    function fuseProfileData(domProfile, voyagerBucket, jsonLdList, contactInfo, truncationMap, enrichmentMeta) {
        const p = JSON.parse(JSON.stringify(domProfile));
        const sources = ['Live DOM'];
        if (contactInfo) sources.push('Contact Overlay');

        // Merge JSON-LD Person metadata if available
        const personLd = (jsonLdList || []).find((x) => x && (x['@type'] === 'Person' || (Array.isArray(x['@type']) && x['@type'].includes('Person'))));
        if (personLd) {
            sources.push('JSON-LD');
            if (!p.fullName && personLd.name) p.fullName = personLd.name;
            if (!p.headline && personLd.jobTitle) p.headline = Array.isArray(personLd.jobTitle) ? personLd.jobTitle.join(', ') : personLd.jobTitle;
            if (!p.about && personLd.description) p.about = personLd.description;
        }

        // Merge Contact Info
        p.contactInfo = Object.assign({
            profileUrl: p.canonicalUrl,
            email: '',
            phones: [],
            websites: [],
            twitter: [],
            birthday: '',
            address: '',
            connectedSince: '',
        }, contactInfo || {});

        if (p.customWebsite && !p.contactInfo.websites.some((w) => w.url === p.customWebsite.url)) {
            p.contactInfo.websites.unshift(p.customWebsite);
        }

        // Merge Voyager URN Graph Entities (strictly scoped to this profile's vanity bucket!)
        if (voyagerBucket) {
            sources.push('Voyager URN Store');
            const vp = voyagerBucket.profile;
            if (vp) {
                if (vp.fullName && (!p.fullName || p.fullName === p.vanityName)) p.fullName = vp.fullName;
                if (vp.headline && vp.headline.length > (p.headline || '').length) p.headline = vp.headline;
                if (vp.summary && vp.summary.length > (p.about || '').length) p.about = vp.summary;
                if (vp.location && !p.location) p.location = vp.location;
                if (vp.industry) p.industry = vp.industry;
                if (vp.pronouns && !p.pronouns) p.pronouns = vp.pronouns;
                if (vp.entityUrn) p.entityUrn = vp.entityUrn;
            }
            if (voyagerBucket.contactInfo) {
                const vc = voyagerBucket.contactInfo;
                if (vc.email && !p.contactInfo.email) p.contactInfo.email = vc.email;
                for (const ph of vc.phones || []) {
                    if (!p.contactInfo.phones.includes(ph)) p.contactInfo.phones.push(ph);
                }
                for (const w of vc.websites || []) {
                    if (w.url && !p.contactInfo.websites.some((x) => x.url === w.url)) p.contactInfo.websites.push(w);
                }
                for (const tw of vc.twitter || []) {
                    if (!p.contactInfo.twitter.includes(tw)) p.contactInfo.twitter.push(tw);
                }
            }

            // Fuse Experience Positions
            for (const vpos of voyagerBucket.positions.values()) {
                const normTitle = (vpos.title || '').toLowerCase().trim();
                const normComp = (vpos.company || '').toLowerCase().trim();
                const existing = p.experience.find((e) => {
                    const et = (e.title || '').toLowerCase().trim();
                    const ec = (e.company || '').toLowerCase().trim();
                    const sameTitle = et === normTitle || (et && normTitle && (et.includes(normTitle) || normTitle.includes(et)));
                    const sameComp = ec === normComp || (ec && normComp && (ec.includes(normComp) || normComp.includes(ec)));
                    const sameStart = !vpos.dateRange?.startYear || !e.dateRange?.startYear || vpos.dateRange.startYear === e.dateRange.startYear;
                    return sameTitle && sameComp && sameStart;
                });

                if (existing) {
                    if (vpos.description && vpos.description.length > (existing.description || '').length) {
                        existing.description = vpos.description;
                    }
                    if (vpos.dateRange && (!existing.dateRange || (!existing.dateRange.startMonth && vpos.dateRange.startMonth))) {
                        existing.dateRange = Object.assign({}, existing.dateRange || {}, vpos.dateRange, {
                            durationMonths: computeMonthsBetween(
                                vpos.dateRange.startYear,
                                vpos.dateRange.startMonth,
                                vpos.dateRange.endYear,
                                vpos.dateRange.endMonth,
                                vpos.dateRange.isPresent
                            ),
                        });
                    }
                    if (vpos.companyUrl && !existing.companyUrl) existing.companyUrl = vpos.companyUrl;
                    if (vpos.location && !existing.location) existing.location = vpos.location;
                    if (vpos.employmentType && !existing.employmentType) existing.employmentType = vpos.employmentType;
                } else if (vpos.title || vpos.company) {
                    const dr = vpos.dateRange
                        ? Object.assign({}, vpos.dateRange, {
                            durationMonths: computeMonthsBetween(
                                vpos.dateRange.startYear,
                                vpos.dateRange.startMonth,
                                vpos.dateRange.endYear,
                                vpos.dateRange.endMonth,
                                vpos.dateRange.isPresent
                            ),
                        })
                        : null;
                    p.experience.push({
                        title: vpos.title,
                        company: vpos.company,
                        companyUrl: vpos.companyUrl || '',
                        employmentType: vpos.employmentType || '',
                        dateRange: dr,
                        location: vpos.location || '',
                        workplaceType: '',
                        description: vpos.description || '',
                        skills: [],
                        media: [],
                        isGroupedPromotion: false,
                        source: 'Voyager',
                    });
                }
            }

            // Fuse Education
            for (const vedu of voyagerBucket.educations.values()) {
                const normSchool = (vedu.school || '').toLowerCase().trim();
                const existing = p.education.find((e) => (e.school || '').toLowerCase().trim() === normSchool);
                if (existing) {
                    if (vedu.degree && !existing.degree) existing.degree = vedu.degree;
                    if (vedu.fieldOfStudy && !existing.fieldOfStudy) existing.fieldOfStudy = vedu.fieldOfStudy;
                    if (vedu.grade && !existing.grade) existing.grade = vedu.grade;
                    if (vedu.activities && vedu.activities.length > (existing.activities || '').length) existing.activities = vedu.activities;
                    if (vedu.description && vedu.description.length > (existing.description || '').length) existing.description = vedu.description;
                    if (vedu.dateRange && !existing.dateRange) existing.dateRange = vedu.dateRange;
                } else if (vedu.school) {
                    p.education.push({
                        school: vedu.school,
                        schoolUrl: '',
                        degree: vedu.degree || '',
                        fieldOfStudy: vedu.fieldOfStudy || '',
                        dateRange: vedu.dateRange || null,
                        grade: vedu.grade || '',
                        activities: vedu.activities || '',
                        description: vedu.description || '',
                        skills: [],
                    });
                }
            }

            // Fuse Skills (huge win over Official PDF which only shows top 3!)
            const skillIndex = new Map(p.skills.map((s) => [s.name.toLowerCase(), s]));
            for (const vsk of voyagerBucket.skills.values()) {
                const k = vsk.name.toLowerCase();
                if (skillIndex.has(k)) {
                    const ex = skillIndex.get(k);
                    if (typeof vsk.endorsements === 'number' && (ex.endorsements === null || vsk.endorsements > ex.endorsements)) {
                        ex.endorsements = vsk.endorsements;
                    }
                } else {
                    const entry = { name: vsk.name, endorsements: vsk.endorsements ?? null, associations: [] };
                    p.skills.push(entry);
                    skillIndex.set(k, entry);
                }
            }

            // Fuse Certifications
            for (const vc of voyagerBucket.certifications.values()) {
                const exists = p.certifications.some((c) => c.name.toLowerCase() === vc.name.toLowerCase());
                if (!exists) {
                    p.certifications.push({
                        name: vc.name,
                        issuer: vc.issuer || '',
                        issueDate: vc.dateRange ? formatIsoYm(vc.dateRange.startYear, vc.dateRange.startMonth) : '',
                        expirationDate: vc.dateRange && !vc.dateRange.isPresent ? formatIsoYm(vc.dateRange.endYear, vc.dateRange.endMonth) : '',
                        credentialId: vc.credentialId || '',
                        credentialUrl: vc.credentialUrl || '',
                        skills: [],
                    });
                }
            }

            // Fuse Projects
            for (const vpr of voyagerBucket.projects.values()) {
                const existing = p.projects.find((x) => x.name.toLowerCase() === vpr.name.toLowerCase());
                if (existing) {
                    if (vpr.description && vpr.description.length > (existing.description || '').length) existing.description = vpr.description;
                    if (vpr.url && !existing.url) existing.url = vpr.url;
                } else {
                    p.projects.push({
                        name: vpr.name,
                        dateRange: vpr.dateRange || null,
                        associatedWith: '',
                        description: vpr.description || '',
                        url: vpr.url || '',
                        skills: [],
                    });
                }
            }

            // Fuse Languages
            for (const vl of voyagerBucket.languages.values()) {
                const existing = p.languages.find((x) => x.language.toLowerCase() === vl.language.toLowerCase());
                if (existing) {
                    if (vl.proficiency && !existing.proficiency) existing.proficiency = vl.proficiency;
                } else {
                    p.languages.push({ language: vl.language, proficiency: vl.proficiency || '' });
                }
            }

            // Fuse Publications, Honors, Volunteering, Courses, Patents, TestScores, Organizations
            for (const vp2 of voyagerBucket.publications.values()) {
                if (!p.publications.some((x) => x.title.toLowerCase() === vp2.title.toLowerCase())) {
                    p.publications.push({ title: vp2.title, publisherAndDate: vp2.publisher || '', description: vp2.description || '', url: vp2.url || '' });
                }
            }
            for (const vh of voyagerBucket.honors.values()) {
                if (!p.honors.some((x) => x.title.toLowerCase() === vh.title.toLowerCase())) {
                    p.honors.push({ title: vh.title, issuerAndDate: vh.issuer || '', description: vh.description || '' });
                }
            }
            for (const vv of voyagerBucket.volunteering.values()) {
                if (!p.volunteering.some((x) => x.role.toLowerCase() === vv.role.toLowerCase() && x.organization.toLowerCase() === vv.organization.toLowerCase())) {
                    p.volunteering.push({ role: vv.role, organization: vv.organization, dateRange: vv.dateRange || null, description: vv.description || '' });
                }
            }
            for (const vco of voyagerBucket.courses.values()) {
                if (!p.courses.some((x) => x.name.toLowerCase() === vco.name.toLowerCase())) {
                    p.courses.push({ name: vco.name, detail: vco.number || '' });
                }
            }
            for (const vpa of voyagerBucket.patents.values()) {
                if (!p.patents.some((x) => x.title.toLowerCase() === vpa.title.toLowerCase())) {
                    p.patents.push({ title: vpa.title, patentMeta: vpa.patentNumber || '', description: vpa.description || '', url: vpa.url || '' });
                }
            }
            for (const vts of voyagerBucket.testScores.values()) {
                if (!p.testScores.some((x) => x.name.toLowerCase() === vts.name.toLowerCase())) {
                    p.testScores.push({ name: vts.name, scoreAndDate: vts.score || '', description: vts.description || '' });
                }
            }
            for (const vorg of voyagerBucket.organizations.values()) {
                if (!p.organizations.some((x) => x.name.toLowerCase() === vorg.name.toLowerCase())) {
                    p.organizations.push({ name: vorg.name, roleAndDate: vorg.role || '', description: vorg.description || '' });
                }
            }
        }

        // Also handle duplicate string inside same span/parent & merge Voyager recommendations
        if (voyagerBucket && voyagerBucket.recommendations) {
            for (const vrec of voyagerBucket.recommendations.values()) {
                if (vrec.text && !p.recommendations.some((x) => x.text.slice(0, 60) === vrec.text.slice(0, 60))) {
                    p.recommendations.push({
                        direction: vrec.direction === 'GIVEN' ? 'Given' : 'Received',
                        authorName: '',
                        authorHeadline: '',
                        authorUrl: '',
                        relationship: vrec.relationship || '',
                        text: vrec.text,
                    });
                }
            }
        }

        // Also harvest skills mentioned inside individual Experience/Education/Project cards into master skills list
        const masterSkillMap = new Map(p.skills.map((s) => [s.name.toLowerCase(), s]));
        const registerRoleSkill = (skillName, contextLabel) => {
            const k = skillName.toLowerCase();
            if (masterSkillMap.has(k)) {
                const ex = masterSkillMap.get(k);
                if (contextLabel && !ex.associations.includes(contextLabel)) ex.associations.push(contextLabel);
            } else {
                const entry = { name: skillName, endorsements: null, associations: contextLabel ? [contextLabel] : [] };
                p.skills.push(entry);
                masterSkillMap.set(k, entry);
            }
        };
        for (const role of p.experience) {
            const label = [role.title, role.company].filter(Boolean).join(' @ ');
            for (const sk of role.skills || []) registerRoleSkill(sk, label);
        }
        for (const edu of p.education) {
            for (const sk of edu.skills || []) registerRoleSkill(sk, edu.school);
        }
        for (const proj of p.projects) {
            for (const sk of proj.skills || []) registerRoleSkill(sk, `Project: ${proj.name}`);
        }

        // Sort experiences reverse-chronologically (Present roles first, then latest start date)
        p.experience.sort((a, b) => {
            const aPres = a.dateRange?.isPresent ? 1 : 0;
            const bPres = b.dateRange?.isPresent ? 1 : 0;
            if (aPres !== bPres) return bPres - aPres;
            const aEnd = (a.dateRange?.endYear || a.dateRange?.startYear || 0) * 12 + (a.dateRange?.endMonth || 12);
            const bEnd = (b.dateRange?.endYear || b.dateRange?.startYear || 0) * 12 + (b.dateRange?.endMonth || 12);
            if (aEnd !== bEnd) return bEnd - aEnd;
            const aStart = (a.dateRange?.startYear || 0) * 12 + (a.dateRange?.startMonth || 1);
            const bStart = (b.dateRange?.startYear || 0) * 12 + (b.dateRange?.startMonth || 1);
            return bStart - aStart;
        });

        // Build Data Completeness & Provenance Audit
        const sectionCounts = {
            about: p.about ? 1 : 0,
            experience: p.experience.length,
            education: p.education.length,
            skills: p.skills.length,
            certifications: p.certifications.length,
            projects: p.projects.length,
            recommendations: p.recommendations.length,
            publications: p.publications.length,
            patents: p.patents.length,
            honors: p.honors.length,
            languages: p.languages.length,
            volunteering: p.volunteering.length,
            courses: p.courses.length,
            testScores: p.testScores.length,
            organizations: p.organizations.length,
            featured: p.featured.length,
            activity: p.activity.length,
            interests: p.interests.length,
        };

        const sectionsAudit = {};
        let completeSections = 0;
        let detectedSections = 0;
        for (const [key, count] of Object.entries(sectionCounts)) {
            const trunc = truncationMap[key];
            if (count > 0 || trunc) {
                detectedSections++;
                const expected = trunc?.totalReported || count;
                const isComplete = !trunc || !trunc.totalReported || count >= trunc.totalReported;
                if (isComplete) completeSections++;
                sectionsAudit[key] = {
                    captured: count,
                    expectedTotal: Math.max(count, expected),
                    status: isComplete ? 'complete' : 'partial',
                };
            }
        }

        const completeness = {
            scorePercent: detectedSections > 0 ? Math.round((completeSections / detectedSections) * 100) : 100,
            completeSections,
            detectedSections,
            sources,
            enrichment: enrichmentMeta || { attempted: false, voyagerOk: false, subpagesFetched: 0 },
            sections: sectionsAudit,
        };

        return { profile: p, completeness };
    }

    async function extractProfileFromDocument(rootDoc = document, ctxOverride = null, onProgress = null) {
        const ctx = ctxOverride || getPageContext(rootDoc.location?.href || location.href);
        if (onProgress) onProgress(t('progress_scanning_ssr'));
        scanEmbeddedStores(rootDoc, ctx.canonicalUrl);

        if (!IS_TEST_ENV) {
            await hydrateProfilePage(onProgress);
        }

        const root = getPrimaryProfileRoot(rootDoc);
        const preSectionMap = locateProfileSections(root);
        if (!IS_TEST_ENV) {
            if (onProgress) onProgress(t('progress_expanding_profile'));
            await expandInlineTextsInRoot(root, onProgress, preSectionMap);
        }

        if (onProgress) onProgress(t('progress_parsing_profile'));
        const topCard = extractProfileTopCard(root, ctx, rootDoc);
        const sectionMap = locateProfileSections(root);

        // If the user triggered export while viewing a /in/<vanity>/details/<slug>/ subpage, map <main> directly to that section!
        if (ctx.isDetailsSubpage && ctx.detailsSlug) {
            const matchedSpec = PROFILE_SECTION_SPECS.find((s) => s.detailsSlug === ctx.detailsSlug || s.key.toLowerCase() === ctx.detailsSlug);
            if (matchedSpec && !sectionMap.has(matchedSpec.key)) {
                sectionMap.set(matchedSpec.key, root);
            }
        }

        const truncationMap = {};
        for (const [key, secEl] of sectionMap.entries()) {
            const tr = detectSectionTruncation(secEl, key);
            if (tr) truncationMap[key] = tr;
        }

        // Parse About
        let about = '';
        if (sectionMap.has('about')) {
            const aboutSec = sectionMap.get('about');
            const lines = getCleanLines(aboutSec);
            // Strip section title line ("About") and optional "Top skills" footer block
            const filtered = lines.filter((l, idx) => {
                if (idx === 0 && classifySectionHeading(l) === 'about') return false;
                if (/^top skills$/i.test(l)) return false;
                return true;
            });
            about = filtered.join('\n').trim();
        }

        const domProfile = Object.assign({}, topCard, {
            industry: '',
            entityUrn: '',
            about,
            featured: sectionMap.has('featured') ? parseSimpleStructuredSection(sectionMap.get('featured'), 'featured') : [],
            experience: sectionMap.has('experience') ? parseExperienceSection(sectionMap.get('experience')) : [],
            education: sectionMap.has('education') ? parseEducationSection(sectionMap.get('education')) : [],
            certifications: sectionMap.has('certifications') ? parseCertificationsSection(sectionMap.get('certifications')) : [],
            projects: sectionMap.has('projects') ? parseProjectsSection(sectionMap.get('projects')) : [],
            skills: sectionMap.has('skills') ? parseSkillsSection(sectionMap.get('skills')) : [],
            recommendations: sectionMap.has('recommendations') ? parseRecommendationsSection(sectionMap.get('recommendations')) : [],
            publications: sectionMap.has('publications') ? parseSimpleStructuredSection(sectionMap.get('publications'), 'publications') : [],
            patents: sectionMap.has('patents') ? parseSimpleStructuredSection(sectionMap.get('patents'), 'patents') : [],
            honors: sectionMap.has('honors') ? parseSimpleStructuredSection(sectionMap.get('honors'), 'honors') : [],
            languages: sectionMap.has('languages') ? parseSimpleStructuredSection(sectionMap.get('languages'), 'languages') : [],
            volunteering: sectionMap.has('volunteering') ? parseSimpleStructuredSection(sectionMap.get('volunteering'), 'volunteering') : [],
            courses: sectionMap.has('courses') ? parseSimpleStructuredSection(sectionMap.get('courses'), 'courses') : [],
            testScores: sectionMap.has('testScores') ? parseSimpleStructuredSection(sectionMap.get('testScores'), 'testScores') : [],
            organizations: sectionMap.has('organizations') ? parseSimpleStructuredSection(sectionMap.get('organizations'), 'organizations') : [],
            activity: CONFIG.includeActivity && sectionMap.has('activity') ? parseSimpleStructuredSection(sectionMap.get('activity'), 'activity') : [],
            interests: CONFIG.includeInterests && sectionMap.has('interests') ? parseSimpleStructuredSection(sectionMap.get('interests'), 'interests') : [],
        });

        // Harvest Contact Info overlay if enabled and not yet in Voyager store
        let contactInfo = null;
        if (!IS_TEST_ENV && CONFIG.captureContactInfo && topCard.hasContactInfoLink) {
            if (onProgress) onProgress(t('progress_reading_contact'));
            contactInfo = await harvestContactInfoOverlay(root);
        }

        // Deep Enrichment for truncated sections
        const enrichmentMeta = await enrichTruncatedProfile(ctx, truncationMap, onProgress);

        // Fusion Merge
        if (onProgress) onProgress(t('progress_fusing_data'));
        const jsonLdList = extractJsonLd(rootDoc);
        const voyagerBucket = ctx.vanityKey ? VOYAGER_STORE.profilesByVanity.get(ctx.vanityKey) : null;
        const { profile, completeness } = fuseProfileData(
            domProfile,
            voyagerBucket,
            jsonLdList,
            contactInfo,
            truncationMap,
            enrichmentMeta
        );

        const analytics = computeProfileAnalytics(profile);

        return {
            schemaVersion: SCHEMA_VERSION,
            id: `profile:${profile.vanityName || sanitizeFilename(profile.fullName).toLowerCase()}`,
            entityType: 'profile',
            capturedAt: new Date().toISOString(),
            stackDetected: detectLinkedInStack(rootDoc),
            captureDepth: CONFIG.captureDepth,
            profile,
            analytics,
            completeness,
        };
    }

    /* =========================================================================
     * 5. Deterministic Career Intelligence & Analytics Engine
     * ========================================================================= */

    function mergeMonthIntervals(intervals) {
        if (!intervals || intervals.length === 0) return [];
        const sorted = intervals
            .filter((iv) => Number.isFinite(iv.start) && Number.isFinite(iv.end) && iv.end >= iv.start)
            .sort((a, b) => a.start - b.start || a.end - b.end);
        if (sorted.length === 0) return [];

        const merged = [Object.assign({}, sorted[0])];
        for (let i = 1; i < sorted.length; i++) {
            const cur = sorted[i];
            const last = merged[merged.length - 1];
            if (cur.start <= last.end + 1) {
                if (cur.end > last.end) last.end = cur.end;
            } else {
                merged.push(Object.assign({}, cur));
            }
        }
        return merged;
    }

    function classifySeniorityTier(title) {
        const t = String(title || '').toLowerCase();
        if (/\b(chief|ceo|cfo|cto|coo|cio|cmo|cro|partner|managing partner|founder|co-founder|president)\b/.test(t)) return { rank: 6, label: 'Executive / C-Suite' };
        if (/\b(managing director|evp|svp|vp|vice president|head of|director)\b/.test(t)) return { rank: 5, label: 'Director / VP' };
        if (/\b(manager|team lead|tech lead|engineering manager|principal|distinguished|fellow|architect|avp|assistant vice president)\b/.test(t)) return { rank: 4, label: 'Manager / Lead / Principal' };
        if (/\b(senior|sr\.?|staff|lead|associate|consultant)\b/.test(t)) return { rank: 3, label: 'Senior / Associate' };
        if (/\b(analyst|engineer|developer|scientist|specialist|strategist|researcher|designer|economist|advisor|coordinator)\b/.test(t)) return { rank: 2, label: 'Professional / IC' };
        if (/\b(intern|praktikant|working student|werkstudent|trainee|apprentice|student assistant|fellow|junior|jr\.?)\b/.test(t)) return { rank: 1, label: 'Intern / Entry' };
        return { rank: 2, label: 'Professional' };
    }

    function toZeroIdxYm(year, month) {
        return year * 12 + ((month || 1) - 1);
    }

    function fromZeroIdxYm(ym) {
        return { year: Math.floor(ym / 12), month: (ym % 12) + 1 };
    }

    function computeProfileAnalytics(profile, nowDate = new Date()) {
        const nowYm = toZeroIdxYm(nowDate.getFullYear(), nowDate.getMonth() + 1);
        const roles = Array.isArray(profile.experience) ? profile.experience : [];

        const intervals = [];
        let grossMonths = 0;
        let currentRoleMonths = null;
        let currentCompany = '';
        let currentTitle = '';
        const companyGroups = new Map(); // normalizedCompany -> { company, roles[], intervals[] }

        for (const role of roles) {
            const dr = role.dateRange;
            if (dr && dr.startYear) {
                const startYm = toZeroIdxYm(dr.startYear, dr.startMonth || 1);
                const endYm = dr.isPresent ? nowYm : toZeroIdxYm(dr.endYear || dr.startYear, dr.endMonth || 12);
                const months = Math.max(1, endYm - startYm + 1);
                grossMonths += months;
                intervals.push({ start: startYm, end: endYm, role });
                if (dr.isPresent && currentRoleMonths === null) {
                    currentRoleMonths = months;
                    currentCompany = role.company || '';
                    currentTitle = role.title || '';
                }
            }
            const compKey = (role.company || '').toLowerCase().trim();
            if (compKey) {
                if (!companyGroups.has(compKey)) {
                    companyGroups.set(compKey, { company: role.company, roles: [], intervals: [] });
                }
                const g = companyGroups.get(compKey);
                g.roles.push(role);
                if (dr && dr.startYear) {
                    const startYm = toZeroIdxYm(dr.startYear, dr.startMonth || 1);
                    const endYm = dr.isPresent ? nowYm : toZeroIdxYm(dr.endYear || dr.startYear, dr.endMonth || 12);
                    g.intervals.push({ start: startYm, end: endYm });
                }
            }
        }

        const merged = mergeMonthIntervals(intervals);
        const netMonths = merged.reduce((sum, iv) => sum + (iv.end - iv.start + 1), 0);
        const overlapMonths = Math.max(0, grossMonths - netMonths);

        // Compute per-company deduplicated tenure & detect internal promotions
        const companyTenures = [];
        const promotions = [];
        let currentCompanyMonths = null;

        for (const g of companyGroups.values()) {
            const cMerged = mergeMonthIntervals(g.intervals);
            const cMonths = cMerged.reduce((s, iv) => s + (iv.end - iv.start + 1), 0);
            if (cMonths > 0) companyTenures.push({ company: g.company, months: cMonths, roleCount: g.roles.length });
            if (currentCompany && g.company.toLowerCase() === currentCompany.toLowerCase()) {
                currentCompanyMonths = cMonths;
            }
            if (g.roles.length >= 2) {
                // Sort chronologically (earliest -> latest)
                const chrono = [...g.roles].sort((a, b) => {
                    const aS = (a.dateRange?.startYear || 0) * 12 + (a.dateRange?.startMonth || 1);
                    const bS = (b.dateRange?.startYear || 0) * 12 + (b.dateRange?.startMonth || 1);
                    return aS - bS;
                });
                const uniqueTitles = [];
                for (const r of chrono) {
                    if (r.title && uniqueTitles[uniqueTitles.length - 1] !== r.title) uniqueTitles.push(r.title);
                }
                if (uniqueTitles.length >= 2) {
                    promotions.push({
                        company: g.company,
                        progression: uniqueTitles.join(' -> '),
                        roleCount: uniqueTitles.length,
                        totalTenure: formatMonthsHuman(cMonths),
                        totalMonths: cMonths,
                    });
                }
            }
        }

        const avgCompanyMonths = companyTenures.length > 0
            ? Math.round(companyTenures.reduce((s, c) => s + c.months, 0) / companyTenures.length)
            : null;
        const longestCompany = companyTenures.length > 0
            ? [...companyTenures].sort((a, b) => b.months - a.months)[0]
            : null;

        // Detect factual chronological career gaps > 3 months between merged experience spans
        const careerGaps = [];
        for (let i = 1; i < merged.length; i++) {
            const gapMonths = merged[i].start - merged[i - 1].end - 1;
            if (gapMonths >= 4) {
                const gStart = fromZeroIdxYm(merged[i - 1].end + 1);
                const gEnd = fromZeroIdxYm(merged[i].start - 1);
                careerGaps.push({
                    from: formatIsoYm(gStart.year, gStart.month),
                    to: formatIsoYm(gEnd.year, gEnd.month),
                    months: gapMonths,
                    humanDuration: formatMonthsHuman(gapMonths),
                });
            }
        }

        // Seniority trajectory (earliest -> latest)
        const datedRoles = roles
            .filter((r) => r.title)
            .sort((a, b) => {
                const aS = (a.dateRange?.startYear || 9999) * 12 + (a.dateRange?.startMonth || 1);
                const bS = (b.dateRange?.startYear || 9999) * 12 + (b.dateRange?.startMonth || 1);
                return aS - bS;
            });
        const currentTier = roles[0] ? classifySeniorityTier(roles[0].title) : null;
        const earliestTier = datedRoles[0] ? classifySeniorityTier(datedRoles[0].title) : null;

        // Skill Evidence Matrix: verify skills against Experience descriptions, role tags, Projects, Certifications
        const evidenceCorpus = [
            profile.about || '',
            ...roles.map((r) => `${r.title} ${r.description || ''} ${(r.skills || []).join(' ')}`),
            ...(profile.projects || []).map((pr) => `${pr.name} ${pr.description || ''} ${(pr.skills || []).join(' ')}`),
            ...(profile.certifications || []).map((c) => `${c.name} ${c.issuer || ''}`),
        ].join('\n').toLowerCase();

        const skillEvidence = (profile.skills || []).map((sk) => {
            const escaped = sk.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
            const wordRe = new RegExp(`(?:^|[^a-z0-9])${escaped.toLowerCase()}(?:$|[^a-z0-9])`, 'i');
            let roleMatches = 0;
            for (const r of roles) {
                const roleBlob = `${r.title} ${r.description || ''} ${(r.skills || []).join(' ')}`;
                if ((r.skills || []).some((rs) => rs.toLowerCase() === sk.name.toLowerCase()) || wordRe.test(roleBlob)) {
                    roleMatches++;
                }
            }
            const verifiedInCorpus = roleMatches > 0 || wordRe.test(evidenceCorpus);
            return {
                name: sk.name,
                endorsements: sk.endorsements ?? null,
                roleMentions: roleMatches,
                associationsCount: (sk.associations || []).length,
                evidenceLevel: roleMatches > 0 ? 'Role-Verified' : (verifiedInCorpus ? 'Profile-Mentioned' : 'Listed-Only'),
            };
        });

        skillEvidence.sort((a, b) => {
            if (b.roleMentions !== a.roleMentions) return b.roleMentions - a.roleMentions;
            if ((b.endorsements || 0) !== (a.endorsements || 0)) return (b.endorsements || 0) - (a.endorsements || 0);
            return b.associationsCount - a.associationsCount;
        });

        const verifiedSkillsCount = skillEvidence.filter((s) => s.evidenceLevel === 'Role-Verified').length;

        return {
            netExperienceMonths: netMonths,
            netExperienceYears: Number((netMonths / 12).toFixed(1)),
            netExperienceHuman: formatMonthsHuman(netMonths),
            grossExperienceMonths: grossMonths,
            overlapMonths,
            totalRoles: roles.length,
            uniqueCompanies: companyGroups.size,
            currentRole: currentTitle || (roles[0]?.title || ''),
            currentCompany: currentCompany || (roles[0]?.company || ''),
            currentRoleTenure: currentRoleMonths ? formatMonthsHuman(currentRoleMonths) : 'N/A',
            currentCompanyTenure: currentCompanyMonths ? formatMonthsHuman(currentCompanyMonths) : 'N/A',
            averageCompanyTenure: avgCompanyMonths ? formatMonthsHuman(avgCompanyMonths) : 'N/A',
            longestCompanyTenure: longestCompany ? `${longestCompany.company} (${formatMonthsHuman(longestCompany.months)})` : 'N/A',
            internalPromotions: promotions,
            careerGaps,
            seniorityCalibration: currentTier ? currentTier.label : 'Unknown',
            seniorityArc: earliestTier && currentTier && earliestTier.label !== currentTier.label
                ? `${earliestTier.label} -> ${currentTier.label}`
                : (currentTier ? currentTier.label : 'N/A'),
            educationCount: (profile.education || []).length,
            highestEducation: profile.education?.[0]
                ? [profile.education[0].degree, profile.education[0].fieldOfStudy, profile.education[0].school].filter(Boolean).join(' · ')
                : 'N/A',
            certificationsCount: (profile.certifications || []).length,
            projectsCount: (profile.projects || []).length,
            recommendationsCount: (profile.recommendations || []).length,
            totalSkills: (profile.skills || []).length,
            verifiedSkillsCount,
            topVerifiedSkills: skillEvidence.slice(0, 15),
            skillEvidenceMatrix: skillEvidence,
        };
    }

    /* =========================================================================
     * 6. Supercharged Job Posting Extraction Engine (Dual-Stack + Intelligence)
     * ========================================================================= */

    function findHeadingMatching(root, regex) {
        const candidates = root.querySelectorAll('h1, h2, h3, h4, p, span');
        for (const node of candidates) {
            if (node.children.length > 2) continue;
            const txt = extractCleanText(node, { preserveBreaks: false }).trim();
            if (regex.test(txt)) return node;
        }
        return null;
    }

    function findJobDetailPane(rootDoc = document) {
        const standardSelectors = [
            '.jobs-search__job-details',
            '.scaffold-layout__detail',
            '.jobs-details__main-content',
            '.job-view-layout',
            '.jobs-details',
        ];
        for (const sel of standardSelectors) {
            const node = rootDoc.querySelector(sel);
            if (node && extractCleanText(node).length > 100) return node;
        }

        // Modern SDUI / obfuscated class fallback: walk upward from "About the job" heading
        const aboutHeading = findHeadingMatching(rootDoc, ABOUT_JOB_HEADING_RE);
        if (aboutHeading) {
            let curr = aboutHeading.parentElement;
            let best = null;
            while (curr && curr !== rootDoc.body) {
                const jobCards = curr.querySelectorAll('li[data-occludable-job-id], .job-card-container').length;
                if (jobCards > 1) break;
                const hasCompany = Boolean(curr.querySelector('a[href*="/company/"], a[href*="/school/"]'));
                const hasApply = Array.from(curr.querySelectorAll('button, a')).some((b) =>
                    /^(apply|easy apply|申请|轻松申请|bewerben|einfach bewerben|postuler|solicitar)/i.test(extractCleanText(b, { preserveBreaks: false, skipButtons: false }))
                );
                if (hasCompany || hasApply) best = curr;
                curr = curr.parentElement;
            }
            if (best) return best;
        }

        return rootDoc.querySelector('main') || rootDoc.body;
    }

    function findJobAboutSection(pane) {
        // Strict priority order — never comma-combine high-priority IDs with generic SDUI testids!
        const prioritySelectors = [
            '#job-details',
            '.jobs-description__content',
            '.jobs-description-content__text',
            '.jobs-box__html-content',
        ];
        for (const sel of prioritySelectors) {
            const direct = pane.querySelector(sel);
            if (direct && extractCleanText(direct).length > 50) return direct;
        }

        // Backtrack from "About the job" heading (check direct sibling first so we never over-climb into Company Updates!)
        const heading = findHeadingMatching(pane, ABOUT_JOB_HEADING_RE);
        if (heading) {
            const sib = heading.nextElementSibling;
            if (sib && extractCleanText(sib).length > 50 && !findHeadingMatching(sib, ABOUT_COMPANY_HEADING_RE)) {
                return sib;
            }
            let curr = heading.parentElement;
            const hLen = extractCleanText(heading).length;
            while (curr && curr !== pane) {
                if (extractCleanText(curr).length > hLen + 50) {
                    if (!findHeadingMatching(curr, ABOUT_COMPANY_HEADING_RE)) return curr;
                    // If parent also wraps About the company, return immediate sibling of heading's wrapper instead
                    const parentSib = heading.parentElement?.nextElementSibling;
                    if (parentSib && extractCleanText(parentSib).length > 50 && !findHeadingMatching(parentSib, ABOUT_COMPANY_HEADING_RE)) {
                        return parentSib;
                    }
                    return curr;
                }
                curr = curr.parentElement;
            }
            return heading.parentElement;
        }

        // Last-resort SDUI fallback: only pick expandable-text-box NOT inside a company/update card
        const boxes = pane.querySelectorAll('[data-testid="expandable-text-box"]');
        for (const box of boxes) {
            if (box.closest('.jobs-company, .jobs-company__box, [class*="company-update"], .feed-shared-update-v2, a[href*="/company/"]')) continue;
            if (extractCleanText(box).length > 80) return box;
        }
        return null;
    }

    async function expandJobPaneDescriptions(pane, onProgress) {
        if (!pane) return 0;
        const about = findJobAboutSection(pane);
        if (!about) return 0;

        if (onProgress) onProgress(t('progress_expanding_job'));
        let clicked = 0;
        const seen = new WeakSet();

        // Strictly scope clicks ONLY to the Job Description ("About the job") section — NEVER touch company cards/updates/footers!
        await withNavigationGuard(async () => {
            const candidates = about.querySelectorAll(
                'button.jobs-description__footer-button, button[data-testid="expandable-text-button"], [data-testid="expandable-text-button"], button.inline-show-more-text__button, button, [role="button"]'
            );
            for (const btn of candidates) {
                if (seen.has(btn)) continue;
                if (!isSafeInlineExpander(btn, about)) continue;
                seen.add(btn);
                try {
                    btn.click();
                    clicked++;
                } catch (_) {}
            }
            if (clicked > 0 && !IS_TEST_ENV) {
                await sleep(320);
            }
        });
        return clicked;
    }

    const ALLOWED_SANITIZE_TAGS = new Set([
        'P', 'BR', 'UL', 'OL', 'LI', 'STRONG', 'B', 'EM', 'I', 'U',
        'H1', 'H2', 'H3', 'H4', 'H5', 'H6', 'DIV', 'SPAN', 'A', 'HR', 'SECTION', 'ARTICLE',
    ]);

    function sanitizeJobDomNode(node, targetDoc) {
        if (!node) return null;
        if (node.nodeType === 3) {
            return targetDoc.createTextNode(node.nodeValue || '');
        }
        if (node.nodeType !== 1) return null;

        const tag = node.tagName.toUpperCase();
        if (['BUTTON', 'SVG', 'IMG', 'SCRIPT', 'STYLE', 'INPUT', 'TEXTAREA', 'IFRAME', 'NOSCRIPT'].includes(tag)) {
            return null;
        }
        if (isNodeVisuallyHidden(node)) return null;

        const rawText = (node.textContent || '').trim();
        if (ABOUT_JOB_HEADING_RE.test(rawText) && node.children.length <= 1) return null;
        if (COLLAPSE_TEXT_RE.test(rawText) && node.children.length <= 1) return null;
        if (EXPAND_TEXT_RE.test(rawText) && node.children.length <= 1) return null;

        const outTag = ALLOWED_SANITIZE_TAGS.has(tag) ? tag.toLowerCase() : 'div';
        const clone = targetDoc.createElement(outTag);

        if (outTag === 'a') {
            const href = node.getAttribute('href');
            if (href && /^https?:|^mailto:/i.test(href)) {
                clone.setAttribute('href', href);
            }
        }

        for (const child of node.childNodes) {
            const cleanChild = sanitizeJobDomNode(child, targetDoc);
            if (cleanChild) clone.appendChild(cleanChild);
        }

        if (['li', 'p', 'div', 'ul', 'ol'].includes(outTag) && (clone.textContent || '').trim() === '') {
            return null;
        }
        return clone;
    }

    function markPdfSubheadings(container) {
        const blocks = container.querySelectorAll('p, div, h1, h2, h3, h4, h5, h6');
        for (const block of blocks) {
            if (block.querySelector('p, div, ul, ol, li, h1, h2, h3, h4, h5, h6')) continue;
            const txt = (block.textContent || '').trim();
            if (!txt || txt.length > 95) continue;
            const tag = block.tagName.toUpperCase();
            const isH = /^H[1-6]$/.test(tag);
            const nextEl = block.nextElementSibling;
            const followedByList = Boolean(nextEl && (nextEl.tagName === 'UL' || nextEl.tagName === 'OL'));
            const endsWithColon = /[:：]$/.test(txt);
            const boldEl = block.querySelector('strong, b');
            const isAllBold = Boolean(boldEl && (boldEl.textContent || '').trim() === txt);
            if (isH || isAllBold || endsWithColon || (followedByList && !/[.!?。！？]$/.test(txt))) {
                block.classList.add('lue-subheading');
            }
        }
    }

    function domNodeToMarkdown(root) {
        if (!root) return '';
        const out = [];

        function walk(node, listDepth = 0) {
            if (!node) return;
            if (node.nodeType === 3) {
                const v = (node.nodeValue || '').replace(/\u00A0/g, ' ');
                out.push(v);
                return;
            }
            if (node.nodeType !== 1) return;
            if (isNodeVisuallyHidden(node)) return;

            const tag = node.tagName.toUpperCase();
            if (['BUTTON', 'SVG', 'IMG', 'SCRIPT', 'STYLE', 'INPUT', 'TEXTAREA', 'IFRAME', 'NOSCRIPT'].includes(tag)) return;

            const raw = (node.textContent || '').trim();
            if (ABOUT_JOB_HEADING_RE.test(raw) && node.children.length <= 1) return;
            if (EXPAND_TEXT_RE.test(raw) && node.children.length <= 1) return;
            if (COLLAPSE_TEXT_RE.test(raw) && node.children.length <= 1) return;

            if (tag === 'BR') {
                out.push('\n');
                return;
            }
            if (tag === 'HR') {
                out.push('\n\n---\n\n');
                return;
            }
            if (/^H[1-6]$/.test(tag)) {
                const txt = extractCleanText(node, { preserveBreaks: false }).trim();
                if (txt) out.push(`\n\n### ${txt}\n\n`);
                return;
            }
            if (tag === 'STRONG' || tag === 'B') {
                const txt = extractCleanText(node, { preserveBreaks: false }).trim();
                if (txt) out.push(`**${txt}**`);
                return;
            }
            if (tag === 'LI') {
                const indent = '  '.repeat(Math.max(0, listDepth - 1));
                out.push(`\n${indent}- `);
                for (const c of node.childNodes) walk(c, listDepth);
                return;
            }
            if (tag === 'UL' || tag === 'OL') {
                out.push('\n');
                for (const c of node.childNodes) walk(c, listDepth + 1);
                out.push('\n');
                return;
            }
            if (tag === 'P' || tag === 'DIV' || tag === 'SECTION' || tag === 'ARTICLE') {
                const hasBlockChild = Array.from(node.children).some((c) => /^(P|DIV|UL|OL|LI|H[1-6]|SECTION|ARTICLE)$/.test(c.tagName.toUpperCase()));
                if (!hasBlockChild) {
                    out.push('\n\n');
                    for (const c of node.childNodes) walk(c, listDepth);
                    out.push('\n\n');
                    return;
                }
            }
            if (tag === 'A') {
                const href = node.getAttribute('href') || '';
                const txt = extractCleanText(node, { preserveBreaks: false }).trim();
                if (txt && /^https?:/i.test(href)) {
                    out.push(`[${txt}](${href})`);
                } else if (txt) {
                    out.push(txt);
                }
                return;
            }

            for (const c of node.childNodes) walk(c, listDepth);
        }

        walk(root, 0);

        return out
            .join('')
            .replace(/[ \t]+\n/g, '\n')
            .replace(/\n[ \t]+(?![-*]\s)/g, '\n')
            .replace(/-\s*\n+\s*/g, '- ')
            .replace(/\n{3,}/g, '\n\n')
            .replace(/^\s*-\s*$/gm, '')
            .replace(/\n{3,}/g, '\n\n')
            .trim();
    }

    function extractHiringTeam(pane) {
        const team = [];
        const seen = new Set();
        const hirerEl = pane.querySelector('.hirer-card__hirer-information, .jobs-poster__name, [class*="hirer-card"]');
        const card = hirerEl
            ? (hirerEl.closest('section, div.artdeco-card, .hirer-card__container') || hirerEl.parentElement)
            : (() => {
                const h = findHeadingMatching(pane, HIRING_TEAM_HEADING_RE);
                return h ? (h.closest('section, div.artdeco-card') || h.parentElement?.parentElement) : null;
            })();

        if (!card) return team;

        const profileLinks = card.querySelectorAll('a[href*="/in/"]');
        for (const a of profileLinks) {
            const url = normalizeAbsoluteUrl(a.getAttribute('href'));
            if (!url || seen.has(url)) continue;
            seen.add(url);

            const container = a.closest('.hirer-card__hirer-information, li, div.display-flex') || a.parentElement?.parentElement || a;
            const lines = getCleanLines(container).filter((l) => !/^message$/i.test(l) && !HIRING_TEAM_HEADING_RE.test(l));
            const name = (lines[0] || extractCleanText(a, { preserveBreaks: false })).replace(/\s*·\s*(1st|2nd|3rd\+?)\s*$/i, '').trim();
            if (!name || name.length > 80) continue;

            const badge = lines.find((l) => /job poster|hiring manager|recruiter|talent/i.test(l)) || '';
            const headline = lines.find((l, idx) => idx > 0 && l !== badge && !/^(1st|2nd|3rd\+?)$/i.test(l)) || '';
            const degM = lines.join(' ').match(/\b(1st|2nd|3rd\+?)\b/i);

            team.push({
                name,
                headline,
                roleBadge: badge,
                connectionDegree: degM ? degM[1] : '',
                profileUrl: url,
            });
        }
        return team;
    }

    function extractCompanyAboutCard(pane) {
        if (!CONFIG.includeCompanyAbout) return null;
        const sec = pane.querySelector('section.jobs-company, .jobs-company__box') || (() => {
            const h = findHeadingMatching(pane, ABOUT_COMPANY_HEADING_RE);
            return h ? (h.closest('section, div.artdeco-card') || h.parentElement?.parentElement) : null;
        })();
        if (!sec) return null;

        const compLink = sec.querySelector('a[href*="/company/"], a[href*="/school/"]');
        const url = compLink ? normalizeAbsoluteUrl(compLink.getAttribute('href')) : '';
        const lines = getCleanLines(sec).filter((l) => !ABOUT_COMPANY_HEADING_RE.test(l) && !/^(follow|following|\+\s*follow)$/i.test(l));
        if (lines.length === 0) return null;

        const name = (compLink ? extractCleanText(compLink, { preserveBreaks: false }).trim() : '') || lines[0] || '';
        let followers = '';
        let industry = '';
        let size = '';
        const descLines = [];

        for (const l of lines) {
            if (l === name) continue;
            const folM = l.match(/([\d,.]+)\s*(?:followers|Follower|关注者)/i);
            if (folM && !followers) {
                followers = folM[1];
                continue;
            }
            if (/\b\d[\d,+-]*\s*employees?\b|\b\d[\d,+-]*\s*Mitarbeiter/i.test(l)) {
                const segs = l.split(/\s*[·•]\s*/);
                for (const s of segs) {
                    if (/employees?|mitarbeiter|员工/i.test(s) && !/on linkedin/i.test(s)) size = s.trim();
                    else if (!/on linkedin/i.test(s) && !industry && s.length < 60) industry = s.trim();
                }
                continue;
            }
            if (l.length > 25) descLines.push(l);
        }

        return {
            name,
            url,
            followers,
            industry,
            size,
            description: descLines.join('\n').trim(),
        };
    }

    function computeJobAnalytics(job) {
        const blob = `${job.title || ''}\n${job.descriptionMarkdown || ''}`;

        // Detect curated high-signal technical, finance, analytics, cloud, and business tools
        const TOOL_PATTERNS = [
            'Python', 'SQL', 'R', 'Excel', 'VBA', 'Tableau', 'Power BI', 'Looker', 'SAP', 'Salesforce',
            'Bloomberg', 'FactSet', 'Capital IQ', 'Refinitiv', 'Morningstar', 'MATLAB', 'SAS', 'Stata', 'SPSS',
            'JavaScript', 'TypeScript', 'React', 'Node.js', 'Java', 'C++', 'C#', 'Go', 'Rust', 'Scala', 'Kotlin', 'Swift',
            'AWS', 'Azure', 'GCP', 'Snowflake', 'Databricks', 'BigQuery', 'Spark', 'Airflow', 'dbt', 'Kafka',
            'Docker', 'Kubernetes', 'Terraform', 'Git', 'Linux', 'GraphQL', 'REST API', 'PostgreSQL', 'MongoDB', 'Redis',
            'PyTorch', 'TensorFlow', 'scikit-learn', 'LLM', 'NLP', 'RAG', 'LangChain', 'Figma', 'Jira', 'Confluence',
            'CFA', 'FRM', 'CPA', 'ACCA', 'PMP', 'IFRS', 'US GAAP', 'HGB', 'Solvency II', 'Basel III', 'Monte Carlo',
        ];
        const detectedTools = [];
        for (const tool of TOOL_PATTERNS) {
            const esc = tool.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
            const re = new RegExp(`(?:^|[^A-Za-z0-9#+])${esc}(?:$|[^A-Za-z0-9#+])`, 'i');
            if (re.test(blob)) detectedTools.push(tool);
        }

        // Detect stated years of experience
        const expMatches = blob.match(/\b(\d{1,2})\s*(?:\+|plus|[-–—to]+\s*\d{1,2})?\s*(?:years?|yrs?|Jahre?n?)\s+(?:of\s+)?(?:relevant\s+|professional\s+|work\s+|hands-on\s+)?(?:experience|Berufserfahrung)/i);
        const experienceRequirement = expMatches ? expMatches[0].trim() : 'Not explicitly specified';

        // Detect degree / education signals
        const degHits = [];
        if (/\b(ph\.?d\.?|doctorate|doctoral|promotion)\b/i.test(blob)) degHits.push('PhD / Doctorate');
        if (/\b(master['’]?s?|m\.?\s?sc\.?|mba|diplom)\b/i.test(blob)) degHits.push("Master's / MBA");
        if (/\b(bachelor['’]?s?|b\.?\s?sc\.?|b\.?\s?a\.?|undergraduate|university degree|studium)\b/i.test(blob)) degHits.push("Bachelor's / University Degree");

        // Detect language requirements
        const langList = ['English', 'German', 'French', 'Spanish', 'Italian', 'Dutch', 'Mandarin', 'Chinese', 'Japanese', 'Korean', 'Portuguese'];
        const detectedLanguages = langList.filter((l) => new RegExp(`\\b${l}\\b`, 'i').test(blob));
        if (/\bDeutsch\b/i.test(blob) && !detectedLanguages.includes('German')) detectedLanguages.push('German');
        if (/\bEnglisch\b/i.test(blob) && !detectedLanguages.includes('English')) detectedLanguages.push('English');

        // Detect salary snippet in body if not in top card
        let salaryDetected = job.salaryRange || '';
        if (!salaryDetected) {
            const salM = blob.match(/(?:[$€£CHF]\s?\d{2,3}[,.]?\d{3}(?:\s*[-–—to]+\s*[$€£CHF]?\s?\d{2,3}[,.]?\d{3})?(?:\s*(?:k|K|\/yr|\/year|per year|p\.a\.|annually))?|\b\d{2,3}\s?k\s*[-–—]\s*\d{2,3}\s?k\s*(?:EUR|USD|GBP|CHF)?)/);
            if (salM) salaryDetected = salM[0].trim();
        }

        return {
            detectedTools,
            experienceRequirement,
            educationSignals: degHits.length > 0 ? degHits : ['Not explicitly specified'],
            languageSignals: detectedLanguages,
            salaryDetected: salaryDetected || 'Not disclosed',
            wordCount: (job.descriptionMarkdown || '').split(/\s+/).filter(Boolean).length,
            estimatedTokens: estimateTokens(job.descriptionMarkdown || ''),
            hasHiringTeam: (job.hiringTeam || []).length > 0,
            hasCompanyAbout: Boolean(job.companyAbout && job.companyAbout.description),
        };
    }

    async function extractJobFromDocument(rootDoc = document, ctxOverride = null, onProgress = null) {
        const ctx = ctxOverride || getPageContext(rootDoc.location?.href || location.href);
        if (onProgress) onProgress(t('progress_scanning_job'));
        scanEmbeddedStores(rootDoc, ctx.canonicalUrl);

        const pane = findJobDetailPane(rootDoc);
        if (!IS_TEST_ENV) {
            await expandJobPaneDescriptions(pane, onProgress);
        }

        if (onProgress) onProgress(t('progress_extracting_job'));

        // 1. Job Title
        let title = '';
        let titleEl = null;
        const titleSelectors = [
            '.job-details-jobs-unified-top-card__job-title h1',
            '.job-details-jobs-unified-top-card__job-title',
            '.jobs-unified-top-card__job-title',
            '.t-24.job-details-jobs-unified-top-card__job-title',
            'h1',
        ];
        for (const sel of titleSelectors) {
            const node = pane.querySelector(sel);
            if (node && extractCleanText(node, { preserveBreaks: false }).length > 1) {
                titleEl = node;
                title = extractCleanText(node, { preserveBreaks: false }).trim();
                break;
            }
        }
        if (!title) {
            const aboutH = findHeadingMatching(pane, ABOUT_JOB_HEADING_RE);
            for (const cand of pane.querySelectorAll('h1, h2, a, p, span')) {
                if (aboutH && (cand.compareDocumentPosition(aboutH) & 2)) break; // DOCUMENT_POSITION_PRECEDING
                const t = extractCleanText(cand, { preserveBreaks: false }).trim();
                if (t.length < 3 || t.length > 140 || cand.closest('button')) continue;
                try {
                    const fs = parseFloat(win.getComputedStyle(cand).fontSize || '0');
                    if (fs >= 20) {
                        titleEl = cand;
                        title = t;
                        break;
                    }
                } catch (_) {}
            }
        }

        // 2. Company Name & URL
        let company = '';
        let companyUrl = '';
        const companySelectors = [
            '.job-details-jobs-unified-top-card__company-name a',
            '.job-details-jobs-unified-top-card__company-name',
            '.jobs-unified-top-card__company-name a',
            '.jobs-unified-top-card__company-name',
        ];
        for (const sel of companySelectors) {
            const node = pane.querySelector(sel);
            if (node && extractCleanText(node, { preserveBreaks: false })) {
                company = extractCleanText(node, { preserveBreaks: false }).trim();
                const a = node.tagName === 'A' ? node : node.querySelector('a[href]');
                if (a) companyUrl = normalizeAbsoluteUrl(a.getAttribute('href'));
                break;
            }
        }
        if (!company) {
            const cLinks = pane.querySelectorAll('a[href*="/company/"], a[href*="/school/"]');
            for (const a of cLinks) {
                const t = extractCleanText(a, { preserveBreaks: false }).trim();
                if (t && t.length < 80) {
                    company = t;
                    companyUrl = normalizeAbsoluteUrl(a.getAttribute('href'));
                    break;
                }
            }
        }

        // 3. Meta Lines, Insights Pills, Salary, Workplace & Employment Type
        const metaLines = [];
        const pushMeta = (raw) => {
            const c = String(raw || '').replace(/\s+/g, ' ').trim();
            if (!c || c.length > 200 || NOISE_JOB_META_RE.test(c)) return;
            if (!metaLines.includes(c)) metaLines.push(c);
        };

        const metaSelectors = [
            '.job-details-jobs-unified-top-card__primary-description-container',
            '.job-details-jobs-unified-top-card__tertiary-description-container',
            '.job-details-preferences-and-skills',
            '.job-details-fit-level-preferences',
            '.job-details-jobs-unified-top-card__job-insight',
        ];
        for (const sel of metaSelectors) {
            for (const node of pane.querySelectorAll(sel)) {
                pushMeta(extractCleanText(node, { preserveBreaks: false }));
            }
        }

        if (metaLines.length === 0 && titleEl) {
            const topArea = titleEl.closest('section, div')?.parentElement || pane;
            const lines = getCleanLines(topArea);
            const idx = lines.findIndex((l) => l.includes(title));
            if (idx !== -1) {
                for (let i = idx + 1; i < Math.min(lines.length, idx + 8); i++) {
                    if (/^(apply|easy apply|save|申请|保存|bewerben|speichern|did you finish applying)/i.test(lines[i])) break;
                    pushMeta(lines[i]);
                }
            }
        }

        const metaJoined = metaLines.join(' · ');
        let location = '';
        let postedDate = '';
        let applicantsText = '';
        let salaryRange = '';
        let workplaceType = detectWorkplaceType(metaJoined);
        let employmentType = detectEmploymentType(metaJoined);
        let seniorityLevel = '';

        for (const seg of metaJoined.split(/\s*[·•]\s*/)) {
            const s = seg.trim();
            if (!s) continue;
            if (!postedDate && /(?:ago|reposted|vor \d+|小时前|天前|周前|个月前)/i.test(s)) {
                postedDate = s;
            } else if (!applicantsText && /(?:applicant|clicked apply|bewerber|人已申请|人点击)/i.test(s)) {
                applicantsText = s;
            } else if (!salaryRange && /(?:[$€£]|CHF|USD|EUR|GBP|\/yr|\/hr|\/month)/i.test(s) && /\d/.test(s)) {
                salaryRange = s;
            } else if (!seniorityLevel && /\b(internship|entry level|associate|mid-senior level|director|executive)\b/i.test(s)) {
                seniorityLevel = s;
            } else if (!location && !detectWorkplaceType(s) && !detectEmploymentType(s) && !NOISE_JOB_META_RE.test(s) && s.length >= 2 && s.length <= 90) {
                location = s;
            }
        }

        // Apply Type
        let applyType = 'External / Standard';
        const applyBtns = pane.querySelectorAll('button, a');
        for (const b of applyBtns) {
            const t = extractCleanText(b, { preserveBreaks: false, skipButtons: false }).trim();
            if (/^easy apply|轻松申请|einfach bewerben/i.test(t)) {
                applyType = 'LinkedIn Easy Apply';
                break;
            }
        }

        // 4. Skills Pills (LinkedIn Job Skills / Fit Card)
        const skillsListed = [];
        const skillNodes = pane.querySelectorAll('.job-details-how-you-match__skills-item-subtitle, .job-details-preferences-and-skills__pill, a[href*="#HYM"]');
        for (const sn of skillNodes) {
            const raw = extractCleanText(sn, { preserveBreaks: false }).trim();
            if (!raw || raw.length > 260) continue;
            if (/^(remote|hybrid|on-site|full-time|part-time|contract|internship)$/i.test(raw)) continue;
            if (/[$€£]\d/.test(raw)) continue;
            const cleaned = raw.replace(/^skills:\s*/i, '').replace(/,\s*\+\d+\s*more.*$/i, '');
            for (const piece of cleaned.split(/,\s*|\s*·\s*/)) {
                const tok = piece.trim();
                if (tok && tok.length > 1 && tok.length < 60 && !skillsListed.includes(tok)) {
                    skillsListed.push(tok);
                }
            }
        }

        // 5. Hiring Team & Company About
        const hiringTeam = extractHiringTeam(pane);
        let companyAbout = extractCompanyAboutCard(pane);

        // 6. About the Job Content
        const aboutSection = findJobAboutSection(pane);
        let descriptionMarkdown = aboutSection ? domNodeToMarkdown(aboutSection) : '';
        let descriptionPlain = aboutSection ? extractCleanText(aboutSection) : '';

        // 7. Merge Passive Voyager JobPosting + JSON-LD if available
        const sources = ['Live DOM'];
        const voyagerJob = ctx.jobId ? VOYAGER_STORE.jobsById.get(ctx.jobId) : null;
        if (voyagerJob && voyagerJob.jobPosting) {
            sources.push('Voyager Job Store');
            const vj = voyagerJob.jobPosting;
            if (!title && vj.title) title = vj.title;
            if (!company && vj.companyName) company = vj.companyName;
            if (!companyUrl && vj.companyUrl) companyUrl = vj.companyUrl;
            if (!location && vj.location) location = vj.location;
            if (!employmentType && vj.employmentType) employmentType = vj.employmentType;
            if (!seniorityLevel && vj.seniorityLevel) seniorityLevel = vj.seniorityLevel;
            if (!workplaceType && vj.workRemoteAllowed) workplaceType = 'Remote';
            if (vj.isEasyApply) applyType = 'LinkedIn Easy Apply';
            if (vj.description && vj.description.length > descriptionMarkdown.length + 50) {
                descriptionMarkdown = vj.description;
                descriptionPlain = vj.description;
            }
            if (voyagerJob.company && !companyAbout && CONFIG.includeCompanyAbout) {
                const vc = voyagerJob.company;
                if (vc.description || vc.industry || vc.employeeCount) {
                    companyAbout = {
                        name: vc.name || company,
                        url: vc.url || companyUrl,
                        followers: vc.followerCount ? String(vc.followerCount) : '',
                        industry: vc.industry || '',
                        size: vc.employeeCount ? `${vc.employeeCount} employees` : '',
                        description: vc.description || vc.tagline || '',
                    };
                }
            }
        }

        const jsonLdList = extractJsonLd(rootDoc);
        const jobLd = jsonLdList.find((x) => x && x['@type'] === 'JobPosting');
        if (jobLd) {
            sources.push('JSON-LD');
            if (!title && jobLd.title) title = jobLd.title;
            if (!company && jobLd.hiringOrganization?.name) company = jobLd.hiringOrganization.name;
            if (!employmentType && jobLd.employmentType) employmentType = Array.isArray(jobLd.employmentType) ? jobLd.employmentType.join(', ') : String(jobLd.employmentType);
        }

        const jobId = ctx.jobId || `dom_${Date.now().toString(36)}`;
        const canonicalUrl = ctx.jobId ? `https://www.linkedin.com/jobs/view/${ctx.jobId}/` : (ctx.canonicalUrl || '');

        const job = {
            jobId,
            canonicalUrl,
            title: title || 'LinkedIn Job Position',
            company: company || 'Unknown Company',
            companyUrl,
            location,
            workplaceType,
            employmentType,
            seniorityLevel,
            postedDate,
            applicantsText,
            salaryRange,
            applyType,
            externalApplyUrl: voyagerJob?.jobPosting?.externalApplyUrl || '',
            metaLines,
            skillsListed,
            hiringTeam,
            companyAbout,
            descriptionMarkdown,
            descriptionPlain,
            // Keep reference to live DOM node transiently for crystal-clear PDF HTML cloning (not persisted to Vault)
            _aboutDomNode: aboutSection || null,
        };

        const analytics = computeJobAnalytics(job);
        const completeness = {
            scorePercent: descriptionMarkdown.length >= 80 ? 100 : (descriptionMarkdown.length > 0 ? 60 : 20),
            sources,
            hasDescription: descriptionMarkdown.length >= 30,
            hasHiringTeam: hiringTeam.length > 0,
            hasCompanyAbout: Boolean(companyAbout),
        };

        return {
            schemaVersion: SCHEMA_VERSION,
            id: `job:${jobId}`,
            entityType: 'job',
            capturedAt: new Date().toISOString(),
            stackDetected: detectLinkedInStack(rootDoc),
            captureDepth: CONFIG.captureDepth,
            job,
            analytics,
            completeness,
        };
    }

    /* =========================================================================
     * 7. Commercial-Grade Multi-Format Output Engines (MD · JSON · Vector PDF)
     * ========================================================================= */

    function yamlEscape(val) {
        const s = String(val ?? '').replace(/\r?\n/g, ' ').trim();
        if (!s) return '""';
        if (/[:#[\]{}&*!|>'"%@`,-]/.test(s) || /^\s|\s$/.test(s)) {
            return JSON.stringify(s);
        }
        return s;
    }

    function mdCell(val) {
        return String(val ?? '—').replace(/\|/g, '\\|').replace(/\r?\n+/g, ' ').trim() || '—';
    }

    function buildYamlFrontmatter(fields) {
        const lines = ['---'];
        for (const [k, v] of Object.entries(fields)) {
            if (v === undefined || v === null || v === '') continue;
            if (Array.isArray(v)) {
                if (v.length === 0) continue;
                lines.push(`${k}: [${v.map((x) => yamlEscape(x)).join(', ')}]`);
            } else if (typeof v === 'number' || typeof v === 'boolean') {
                lines.push(`${k}: ${v}`);
            } else {
                lines.push(`${k}: ${yamlEscape(v)}`);
            }
        }
        lines.push('---', '');
        return lines.join('\n');
    }

    function generateProfileMarkdown(record, options = {}) {
        const p = record.profile || {};
        const a = record.analytics || computeProfileAnalytics(p);
        const comp = record.completeness || {};
        const loc = (options.locale === 'zh' || options.locale === 'en') ? options.locale : resolveRecordContentLocale(record);
        const td = (key, vars = null) => tFor(loc, key, vars);
        const promptId = options.promptPreset ?? CONFIG.aiPromptPreset;
        const preset = AI_PROMPT_PRESETS[promptId] || AI_PROMPT_PRESETS.none;
        const lines = [];

        if (CONFIG.includeYamlFrontmatter && !options.embeddedInDossier) {
            lines.push(buildYamlFrontmatter({
                entity_type: 'linkedin_profile',
                schema_version: record.schemaVersion || SCHEMA_VERSION,
                captured_at: record.capturedAt,
                source_url: p.canonicalUrl,
                full_name: p.fullName,
                vanity_name: p.vanityName,
                headline: p.headline,
                location: p.location,
                industry: p.industry,
                current_role: a.currentRole,
                current_company: a.currentCompany,
                net_experience_years: a.netExperienceYears,
                total_roles: a.totalRoles,
                unique_companies: a.uniqueCompanies,
                total_skills: a.totalSkills,
                verified_skills: a.verifiedSkillsCount,
                completeness_percent: comp.scorePercent ?? 100,
                capture_depth: record.captureDepth || CONFIG.captureDepth,
            }));
        }

        if (!options.embeddedInDossier && preset.id !== 'none') {
            lines.push(preset.buildHeader(p.fullName, loc));
        }

        const headingPrefix = options.embeddedInDossier ? '##' : '#';
        const subPrefix = options.embeddedInDossier ? '###' : '##';
        const itemPrefix = options.embeddedInDossier ? '####' : '###';

        lines.push(`${headingPrefix} ${p.fullName}${p.pronouns ? ` (${p.pronouns})` : ''}${p.isVerified ? ` ${td('doc_verified_badge')}` : ''}`);
        if (p.headline) lines.push(`**${p.headline}**`);
        lines.push('');

        // Identity & Contact Metadata Block
        const metaBullets = [];
        if (p.location) metaBullets.push(`- **${td('doc_location')}**: ${p.location}`);
        if (p.industry) metaBullets.push(`- **${td('doc_industry')}**: ${p.industry}`);
        if (p.canonicalUrl) metaBullets.push(`- **${td('doc_linkedin_url')}**: ${p.canonicalUrl}`);
        if (p.availabilityBadge) metaBullets.push(`- **${td('doc_status_badge')}**: ${localizeCanonicalText(p.availabilityBadge, loc)}`);
        const networkBits = [
            p.connectionDegree ? td('doc_degree', { val: p.connectionDegree }) : '',
            p.followers ? td('doc_followers', { val: p.followers }) : '',
            p.connections ? td('doc_connections', { val: p.connections }) : '',
        ].filter(Boolean);
        if (networkBits.length > 0) metaBullets.push(`- **${td('doc_network')}**: ${networkBits.join(' · ')}`);
        if (p.mutualConnections) metaBullets.push(`- **${td('doc_mutual_connections')}**: ${p.mutualConnections}`);

        const ci = p.contactInfo || {};
        if (ci.email) metaBullets.push(`- **${td('doc_email')}**: ${ci.email}`);
        if (ci.phones && ci.phones.length > 0) metaBullets.push(`- **${td('doc_phone')}**: ${ci.phones.join(', ')}`);
        if (ci.websites && ci.websites.length > 0) {
            metaBullets.push(`- **${td('doc_websites')}**: ${ci.websites.map((w) => `[${w.label || w.url}](${w.url})`).join(' · ')}`);
        }
        if (ci.twitter && ci.twitter.length > 0) metaBullets.push(`- **${td('doc_twitter')}**: ${ci.twitter.join(', ')}`);
        if (ci.connectedSince) metaBullets.push(`- **${td('doc_connected_since')}**: ${ci.connectedSince}`);
        if (metaBullets.length > 0) {
            lines.push(...metaBullets, '');
        }

        // Executive Career Intelligence Snapshot (Deterministic Local Analytics)
        if (CONFIG.includeAnalytics) {
            lines.push(`${subPrefix} ${td('doc_career_snapshot')}`);
            lines.push('');
            lines.push(`| ${td('doc_tbl_metric')} | ${td('doc_tbl_value')} |`);
            lines.push('| :--- | :--- |');
            const overlapNote = a.overlapMonths > 0
                ? td('doc_overlap_note', { overlap: localizeMonthsHuman(a.overlapMonths, loc) })
                : '';
            lines.push(`| **${td('doc_metric_net_exp')}** | ${mdCell(td('doc_net_exp_val', { human: localizeDurationString(a.netExperienceHuman, loc), years: a.netExperienceYears, overlapNote }))} |`);
            lines.push(`| **${td('doc_metric_current_role')}** | ${mdCell(a.currentRole ? `${a.currentRole}${a.currentCompany ? ` @ ${a.currentCompany}` : ''} (${localizeDurationString(a.currentRoleTenure, loc)})` : td('val_na'))} |`);
            lines.push(`| **${td('doc_metric_current_company_tenure')}** | ${mdCell(localizeDurationString(a.currentCompanyTenure, loc))} |`);
            lines.push(`| **${td('doc_metric_footprint')}** | ${mdCell(td('doc_footprint_val', { roles: a.totalRoles, companies: a.uniqueCompanies, avg: localizeDurationString(a.averageCompanyTenure, loc) }))} |`);
            lines.push(`| **${td('doc_metric_longest_tenure')}** | ${mdCell(localizeDurationString(a.longestCompanyTenure, loc))} |`);
            lines.push(`| **${td('doc_metric_seniority')}** | ${mdCell(localizeCanonicalText(a.seniorityArc, loc))} |`);
            lines.push(`| **${td('doc_metric_highest_edu')}** | ${mdCell(localizeCanonicalText(a.highestEducation, loc))} |`);
            lines.push(`| **${td('doc_metric_skills_evidence')}** | ${mdCell(td('doc_skills_evidence_val', { total: a.totalSkills, verified: a.verifiedSkillsCount }))} |`);
            lines.push('');

            if (a.internalPromotions && a.internalPromotions.length > 0) {
                lines.push(`**${td('doc_promotions_heading')}**`);
                for (const pr of a.internalPromotions) {
                    lines.push(`- **${pr.company}** (${localizeDurationString(pr.totalTenure, loc)}): ${pr.progression}`);
                }
                lines.push('');
            }

            if (a.careerGaps && a.careerGaps.length > 0) {
                lines.push(`**${td('doc_gaps_heading')}**`);
                for (const g of a.careerGaps) {
                    lines.push(`- ${td('doc_gap_item', { from: g.from, to: g.to, duration: localizeDurationString(g.humanDuration, loc) })}`);
                }
                lines.push('');
            }
        }

        // About / Summary
        if (p.about) {
            lines.push(`${subPrefix} ${td('sec_about')}`, '', p.about, '');
        }

        // Experience
        if (p.experience && p.experience.length > 0) {
            lines.push(`${subPrefix} ${td('sec_experience')} (${p.experience.length})`, '');
            for (const role of p.experience) {
                const headerParts = [role.title || td('doc_role_fallback')];
                if (role.company) headerParts.push(`@ ${role.company}`);
                lines.push(`${itemPrefix} ${headerParts.join(' ')}`);

                const subMeta = [];
                const drText = localizeDateRange(role.dateRange, loc);
                if (drText) {
                    const dur = role.dateRange?.durationMonths ? ` (${localizeMonthsHuman(role.dateRange.durationMonths, loc)})` : (role.dateRange?.rawDuration ? ` (${localizeDurationString(role.dateRange.rawDuration, loc)})` : '');
                    subMeta.push(`**${td('doc_dates')}**: ${drText}${dur}`);
                }
                if (role.employmentType) subMeta.push(`**${td('doc_type')}**: ${localizeCanonicalText(role.employmentType, loc)}`);
                if (role.location || role.workplaceType) {
                    subMeta.push(`**${td('doc_location')}**: ${[role.location, localizeCanonicalText(role.workplaceType, loc)].filter(Boolean).join(' · ')}`);
                }
                if (role.isGroupedPromotion) subMeta.push(`**${td('doc_track_multi')}**: ${td('doc_track_multi_val')}`);
                if (role.companyUrl) subMeta.push(`[${td('doc_company_page')}](${role.companyUrl})`);
                if (subMeta.length > 0) lines.push(subMeta.join(' | '));
                lines.push('');

                if (role.description) {
                    lines.push(role.description, '');
                }
                if (role.skills && role.skills.length > 0) {
                    lines.push(`*${td('doc_role_skills')}*: ${role.skills.join(' · ')}`, '');
                }
                if (role.media && role.media.length > 0) {
                    lines.push(`*${td('doc_attachments')}*: ${role.media.map((m) => `[${m.title}](${m.url})`).join(' · ')}`, '');
                }
            }
        }

        // Education
        if (p.education && p.education.length > 0) {
            lines.push(`${subPrefix} ${td('sec_education')} (${p.education.length})`, '');
            for (const edu of p.education) {
                lines.push(`${itemPrefix} ${edu.school}`);
                const degLine = [edu.degree, edu.fieldOfStudy].filter(Boolean).join(', ');
                const edMeta = [];
                if (degLine) edMeta.push(`**${td('doc_degree_label')}**: ${degLine}`);
                const dr = localizeDateRange(edu.dateRange, loc);
                if (dr) edMeta.push(`**${td('doc_dates')}**: ${dr}`);
                if (edu.grade) edMeta.push(`**${td('doc_grade_gpa')}**: ${edu.grade}`);
                if (edMeta.length > 0) lines.push(edMeta.join(' | '));
                if (edu.activities) lines.push(`- **${td('doc_activities')}**: ${edu.activities}`);
                if (edu.description) lines.push('', edu.description);
                if (edu.skills && edu.skills.length > 0) lines.push(`*${td('sec_skills')}*: ${edu.skills.join(' · ')}`);
                lines.push('');
            }
        }

        // Licenses & Certifications
        if (p.certifications && p.certifications.length > 0) {
            lines.push(`${subPrefix} ${td('sec_certifications')} (${p.certifications.length})`, '');
            lines.push(`| ${td('doc_cert_col_name')} | ${td('doc_cert_col_issuer')} | ${td('doc_cert_col_dates')} | ${td('doc_cert_col_cred')} |`);
            lines.push('| :--- | :--- | :--- | :--- |');
            for (const c of p.certifications) {
                const dates = [c.issueDate, c.expirationDate ? td('doc_exp_prefix', { date: c.expirationDate }) : ''].filter(Boolean).join(' · ') || '—';
                const cred = [c.credentialId, c.credentialUrl ? `[${td('doc_verify')}](${c.credentialUrl})` : ''].filter(Boolean).join(' · ') || '—';
                lines.push(`| ${mdCell(c.name)} | ${mdCell(c.issuer)} | ${mdCell(dates)} | ${cred} |`);
            }
            lines.push('');
        }

        // Projects
        if (p.projects && p.projects.length > 0) {
            lines.push(`${subPrefix} ${td('sec_projects')} (${p.projects.length})`, '');
            for (const pr of p.projects) {
                lines.push(`${itemPrefix} ${pr.name}`);
                const pm = [];
                const dr = localizeDateRange(pr.dateRange, loc);
                if (dr) pm.push(`**${td('doc_dates')}**: ${dr}`);
                if (pr.associatedWith) pm.push(`**${td('doc_associated_with')}**: ${pr.associatedWith}`);
                if (pr.url) pm.push(`[${td('doc_project_link')}](${pr.url})`);
                if (pm.length > 0) lines.push(pm.join(' | '));
                if (pr.description) lines.push('', pr.description);
                if (pr.skills && pr.skills.length > 0) lines.push(`*${td('sec_skills')}*: ${pr.skills.join(' · ')}`);
                lines.push('');
            }
        }

        // Skills & Evidence Matrix
        if (p.skills && p.skills.length > 0) {
            lines.push(`${subPrefix} ${td('doc_skills_matrix_title', { count: p.skills.length })}`, '');
            const matrix = a.skillEvidenceMatrix || [];
            const roleVerified = matrix.filter((s) => s.evidenceLevel === 'Role-Verified');
            const otherSkills = matrix.filter((s) => s.evidenceLevel !== 'Role-Verified');

            if (roleVerified.length > 0) {
                lines.push(`**${td('doc_skills_verified_heading')}**`);
                lines.push(`| ${td('doc_skill_col_name')} | ${td('doc_skill_col_mentions')} | ${td('doc_skill_col_endorsements')} |`);
                lines.push('| :--- | :---: | :---: |');
                for (const s of roleVerified) {
                    lines.push(`| ${mdCell(s.name)} | ${s.roleMentions} | ${s.endorsements ?? '—'} |`);
                }
                lines.push('');
            }
            if (otherSkills.length > 0) {
                lines.push(`**${td('doc_skills_additional_heading', { count: otherSkills.length })}**`);
                lines.push(otherSkills.map((s) => (s.endorsements ? `${s.name} (${s.endorsements})` : s.name)).join(' · '));
                lines.push('');
            }
        }

        // Recommendations
        if (p.recommendations && p.recommendations.length > 0) {
            lines.push(`${subPrefix} ${td('sec_recommendations')} (${p.recommendations.length})`, '');
            for (const rec of p.recommendations) {
                const by = rec.authorName ? `**${rec.authorName}**${rec.authorHeadline ? ` — ${rec.authorHeadline}` : ''}` : td('doc_recommender_fallback');
                lines.push(`- ${by}${rec.relationship ? ` *(${rec.relationship})*` : ''}${rec.authorUrl ? ` ([${td('doc_profile_link')}](${rec.authorUrl}))` : ''}`);
                lines.push(`  > ${rec.text.replace(/\n+/g, '\n  > ')}`);
                lines.push('');
            }
        }

        // Languages
        if (p.languages && p.languages.length > 0) {
            lines.push(`${subPrefix} ${td('sec_languages')} (${p.languages.length})`, '');
            lines.push(`| ${td('doc_lang_col_lang')} | ${td('doc_lang_col_prof')} |`);
            lines.push('| :--- | :--- |');
            for (const l of p.languages) {
                lines.push(`| ${mdCell(l.language)} | ${mdCell(l.proficiency)} |`);
            }
            lines.push('');
        }

        // Publications
        if (p.publications && p.publications.length > 0) {
            lines.push(`${subPrefix} ${td('sec_publications')} (${p.publications.length})`, '');
            for (const pub of p.publications) {
                lines.push(`- **${pub.title}**${pub.publisherAndDate ? ` — ${pub.publisherAndDate}` : ''}${pub.url ? ` ([${td('doc_link')}](${pub.url}))` : ''}`);
                if (pub.description) lines.push(`  ${pub.description.replace(/\n+/g, ' ')}`);
            }
            lines.push('');
        }

        // Patents
        if (p.patents && p.patents.length > 0) {
            lines.push(`${subPrefix} ${td('sec_patents')} (${p.patents.length})`, '');
            for (const pat of p.patents) {
                lines.push(`- **${pat.title}**${pat.patentMeta ? ` — ${pat.patentMeta}` : ''}${pat.url ? ` ([${td('doc_link')}](${pat.url}))` : ''}`);
                if (pat.description) lines.push(`  ${pat.description.replace(/\n+/g, ' ')}`);
            }
            lines.push('');
        }

        // Honors & Awards
        if (p.honors && p.honors.length > 0) {
            lines.push(`${subPrefix} ${td('sec_honors')} (${p.honors.length})`, '');
            for (const h of p.honors) {
                lines.push(`- **${h.title}**${h.issuerAndDate ? ` — ${h.issuerAndDate}` : ''}`);
                if (h.description) lines.push(`  ${h.description.replace(/\n+/g, ' ')}`);
            }
            lines.push('');
        }

        // Volunteering
        if (p.volunteering && p.volunteering.length > 0) {
            lines.push(`${subPrefix} ${td('sec_volunteering')} (${p.volunteering.length})`, '');
            for (const v of p.volunteering) {
                const dr = localizeDateRange(v.dateRange, loc);
                lines.push(`- **${v.role}**${v.organization ? ` @ ${v.organization}` : ''}${dr ? ` (${dr})` : ''}`);
                if (v.description) lines.push(`  ${v.description.replace(/\n+/g, ' ')}`);
            }
            lines.push('');
        }

        // Test Scores
        if (p.testScores && p.testScores.length > 0) {
            lines.push(`${subPrefix} ${td('sec_testScores')} (${p.testScores.length})`, '');
            for (const ts of p.testScores) {
                lines.push(`- **${ts.name}**: ${ts.scoreAndDate || td('val_recorded')}${ts.description ? ` — ${ts.description}` : ''}`);
            }
            lines.push('');
        }

        // Courses
        if (p.courses && p.courses.length > 0) {
            lines.push(`${subPrefix} ${td('sec_courses')} (${p.courses.length})`, '');
            lines.push(p.courses.map((c) => (c.detail ? `${c.name} (${c.detail})` : c.name)).join(' · '));
            lines.push('');
        }

        // Organizations
        if (p.organizations && p.organizations.length > 0) {
            lines.push(`${subPrefix} ${td('sec_organizations')} (${p.organizations.length})`, '');
            for (const o of p.organizations) {
                lines.push(`- **${o.name}**${o.roleAndDate ? ` — ${o.roleAndDate}` : ''}${o.description ? `: ${o.description}` : ''}`);
            }
            lines.push('');
        }

        // Featured
        if (p.featured && p.featured.length > 0) {
            lines.push(`${subPrefix} ${td('sec_featured')} (${p.featured.length})`, '');
            for (const f of p.featured) {
                lines.push(`- **${f.title}**${f.subtitle ? ` — ${f.subtitle}` : ''}${f.url ? ` ([${td('doc_link')}](${f.url}))` : ''}`);
                if (f.description) lines.push(`  ${f.description.replace(/\n+/g, ' ')}`);
            }
            lines.push('');
        }

        // Recent Activity
        if (CONFIG.includeActivity && p.activity && p.activity.length > 0) {
            lines.push(`${subPrefix} ${td('doc_recent_activity_signals', { count: p.activity.length })}`, '');
            for (const act of p.activity) {
                lines.push(`- ${act.excerpt}${act.url ? ` ([${td('doc_post')}](${act.url}))` : ''}`);
            }
            lines.push('');
        }

        // Interests
        if (CONFIG.includeInterests && p.interests && p.interests.length > 0) {
            lines.push(`${subPrefix} ${td('sec_interests')} (${p.interests.length})`, '');
            lines.push(p.interests.map((it) => (it.meta ? `${it.name} (${it.meta})` : it.name)).join(' · '));
            lines.push('');
        }

        // Data Completeness & Provenance Audit
        if (CONFIG.includeCompletenessAudit && comp.sections) {
            lines.push(`${subPrefix} ${td('doc_audit_title')}`);
            lines.push(td('doc_audit_line1', {
                depth: localizeDepth(record.captureDepth || CONFIG.captureDepth, loc),
                stack: localizeStack(record.stackDetected, loc) || td('val_auto'),
                sources: (comp.sources || ['Live DOM']).map((s) => localizeSource(s, loc)).join(', '),
            }));
            lines.push(td('doc_audit_line2', {
                score: comp.scorePercent ?? 100,
                complete: comp.completeSections ?? 0,
                detected: comp.detectedSections ?? 0,
            }));
            const partials = Object.entries(comp.sections).filter(([, s]) => s.status === 'partial');
            if (partials.length > 0) {
                lines.push(td('doc_audit_partial', {
                    items: partials.map(([k, s]) => `${localizeSectionKey(k, loc)} (${s.captured}/${s.expectedTotal})`).join(', '),
                }));
            }
            lines.push('');
        }

        return lines.join('\n').replace(/\n{3,}/g, '\n\n').trim() + '\n';
    }

    function generateJobMarkdown(record, options = {}) {
        const j = record.job || {};
        const a = record.analytics || computeJobAnalytics(j);
        const loc = (options.locale === 'zh' || options.locale === 'en') ? options.locale : resolveRecordContentLocale(record);
        const td = (key, vars = null) => tFor(loc, key, vars);
        const promptId = options.promptPreset ?? CONFIG.aiPromptPreset;
        const preset = AI_PROMPT_PRESETS[promptId] || AI_PROMPT_PRESETS.none;
        const lines = [];

        if (CONFIG.includeYamlFrontmatter && !options.embeddedInDossier) {
            lines.push(buildYamlFrontmatter({
                entity_type: 'linkedin_job',
                schema_version: record.schemaVersion || SCHEMA_VERSION,
                captured_at: record.capturedAt,
                job_id: j.jobId,
                source_url: j.canonicalUrl,
                company: j.company,
                title: j.title,
                location: j.location,
                workplace_type: j.workplaceType,
                employment_type: j.employmentType,
                seniority_level: j.seniorityLevel,
                salary: a.salaryDetected !== 'Not disclosed' ? a.salaryDetected : '',
                apply_type: j.applyType,
                detected_tools: a.detectedTools.slice(0, 20),
            }));
        }

        if (!options.embeddedInDossier && preset.id !== 'none') {
            const subject = loc === 'zh' ? `${j.company} - ${j.title}` : `${j.title} at ${j.company}`;
            lines.push(preset.buildHeader(subject, loc));
        }

        const headingPrefix = options.embeddedInDossier ? '##' : '#';
        const subPrefix = options.embeddedInDossier ? '###' : '##';

        lines.push(`${headingPrefix} ${j.title} — ${j.company}`, '');

        // Structured Metadata Table
        lines.push(`| ${td('doc_job_col_field')} | ${td('doc_job_col_details')} |`);
        lines.push('| :--- | :--- |');
        lines.push(`| **${td('doc_job_company')}** | ${j.companyUrl ? `[${mdCell(j.company)}](${j.companyUrl})` : mdCell(j.company)} |`);
        lines.push(`| **${td('doc_job_loc_mode')}** | ${mdCell([j.location, localizeCanonicalText(j.workplaceType, loc)].filter(Boolean).join(' · ') || td('val_not_specified'))} |`);
        lines.push(`| **${td('doc_job_emp_level')}** | ${mdCell([localizeCanonicalText(j.employmentType, loc), j.seniorityLevel].filter(Boolean).join(' · ') || td('val_not_specified'))} |`);
        lines.push(`| **${td('doc_job_comp')}** | ${mdCell(localizeCanonicalText(a.salaryDetected, loc))} |`);
        lines.push(`| **${td('doc_job_posted')}** | ${mdCell([j.postedDate, j.applicantsText].filter(Boolean).join(' · ') || td('val_not_shown'))} |`);
        lines.push(`| **${td('doc_job_channel')}** | ${mdCell(localizeCanonicalText(j.applyType, loc))}${j.externalApplyUrl ? ` ([${td('doc_job_apply_link')}](${j.externalApplyUrl}))` : ''} |`);
        lines.push(`| **${td('doc_job_url')}** | ${j.canonicalUrl || '—'} |`);
        lines.push('');

        if (CONFIG.includeAnalytics) {
            lines.push(`${subPrefix} ${td('doc_job_signals_title')}`);
            lines.push(`- **${td('doc_job_stated_exp')}**: ${localizeCanonicalText(a.experienceRequirement, loc)}`);
            lines.push(`- **${td('doc_job_edu_signals')}**: ${(a.educationSignals || []).map((v) => localizeCanonicalText(v, loc)).join(' · ')}`);
            if (a.languageSignals && a.languageSignals.length > 0) {
                lines.push(`- **${td('doc_job_lang_signals')}**: ${a.languageSignals.join(' · ')}`);
            }
            if (a.detectedTools && a.detectedTools.length > 0) {
                lines.push(`- **${td('doc_job_detected_tools')}**: ${a.detectedTools.join(' · ')}`);
            }
            if (j.skillsListed && j.skillsListed.length > 0) {
                lines.push(`- **${td('doc_job_listed_skills')}**: ${j.skillsListed.join(' · ')}`);
            }
            lines.push('');
        }

        if (j.hiringTeam && j.hiringTeam.length > 0) {
            lines.push(`${subPrefix} ${td('doc_job_hiring_team', { count: j.hiringTeam.length })}`, '');
            for (const member of j.hiringTeam) {
                const bits = [
                    `**${member.name}**`,
                    member.roleBadge ? `(${member.roleBadge})` : '',
                    member.connectionDegree ? `[${member.connectionDegree}]` : '',
                    member.headline ? `— ${member.headline}` : '',
                    member.profileUrl ? `· [${td('doc_job_linkedin_profile')}](${member.profileUrl})` : '',
                ].filter(Boolean);
                lines.push(`- ${bits.join(' ')}`);
            }
            lines.push('');
        }

        lines.push(`${subPrefix} ${td('doc_job_about_verbatim')}`, '');
        lines.push(j.descriptionMarkdown || j.descriptionPlain || td('doc_job_desc_missing'), '');

        if (j.companyAbout && (j.companyAbout.description || j.companyAbout.industry || j.companyAbout.size)) {
            const ca = j.companyAbout;
            lines.push(`${subPrefix} ${td('doc_job_about_company', { company: ca.name || j.company })}`, '');
            const cMeta = [ca.industry, ca.size, ca.followers ? td('doc_followers_count', { count: ca.followers }) : ''].filter(Boolean);
            if (cMeta.length > 0) lines.push(`*${cMeta.join(' · ')}*`, '');
            if (ca.description) lines.push(ca.description, '');
        }

        return lines.join('\n').replace(/\n{3,}/g, '\n\n').trim() + '\n';
    }

    function generateDossierMarkdown(records, options = {}) {
        const jobs = records.filter((r) => r.entityType === 'job');
        const profiles = records.filter((r) => r.entityType === 'profile');
        const loc = (options.locale === 'zh' || options.locale === 'en') ? options.locale : resolveDossierContentLocale(records);
        const td = (key, vars = null) => tFor(loc, key, vars);
        const promptId = options.promptPreset || (jobs.length > 0 && profiles.length > 0 ? 'interview_pack' : CONFIG.aiPromptPreset);
        const preset = AI_PROMPT_PRESETS[promptId] || AI_PROMPT_PRESETS.none;
        const today = new Date().toISOString().slice(0, 10);
        const lines = [];

        if (CONFIG.includeYamlFrontmatter) {
            lines.push(buildYamlFrontmatter({
                entity_type: 'linkedin_ai_dossier',
                schema_version: SCHEMA_VERSION,
                generated_at: new Date().toISOString(),
                total_records: records.length,
                jobs_count: jobs.length,
                profiles_count: profiles.length,
            }));
        }

        if (preset.id !== 'none') {
            lines.push(preset.buildHeader('', loc));
        }

        lines.push(td('doc_dossier_title', { date: today }), '');
        lines.push(td('doc_dossier_subtitle', { jobs: jobs.length, profiles: profiles.length }), '');
        lines.push(td('doc_dossier_index'), '');
        lines.push(`| # | ${td('doc_dossier_col_type')} | ${td('doc_dossier_col_name')} | ${td('doc_dossier_col_org')} | ${td('doc_dossier_col_captured')} |`);
        lines.push('| :---: | :--- | :--- | :--- | :--- |');
        records.forEach((r, idx) => {
            if (r.entityType === 'job') {
                lines.push(`| ${idx + 1} | ${td('doc_type_job')} | ${mdCell(r.job?.title)} | ${mdCell(`${r.job?.company || ''}${r.job?.location ? ` · ${r.job.location}` : ''}`)} | ${(r.capturedAt || '').slice(0, 10)} |`);
            } else {
                lines.push(`| ${idx + 1} | ${td('doc_type_profile')} | ${mdCell(r.profile?.fullName)} | ${mdCell(`${r.analytics?.currentCompany || ''}${r.profile?.location ? ` · ${r.profile.location}` : ''}`)} | ${(r.capturedAt || '').slice(0, 10)} |`);
            }
        });
        lines.push('', '---', '');

        const embeddedOpts = options.locale === 'zh' || options.locale === 'en'
            ? { embeddedInDossier: true, locale: options.locale }
            : { embeddedInDossier: true };
        for (const r of jobs) {
            lines.push(generateJobMarkdown(r, embeddedOpts));
            lines.push('---', '');
        }
        for (const r of profiles) {
            lines.push(generateProfileMarkdown(r, embeddedOpts));
            lines.push('---', '');
        }

        return lines.join('\n').replace(/\n{3,}/g, '\n\n').trim() + '\n';
    }

    function generateRecordJson(record) {
        return JSON.stringify(record, (k, v) => (k.startsWith('_') ? undefined : v), 2);
    }

    function generateDossierJson(records) {
        const bundle = {
            schemaVersion: SCHEMA_VERSION,
            entityType: 'dossier',
            exporter: `LinkedIn Ultimate Exporter v${VERSION}`,
            generatedAt: new Date().toISOString(),
            summary: {
                totalRecords: records.length,
                jobs: records.filter((r) => r.entityType === 'job').length,
                profiles: records.filter((r) => r.entityType === 'profile').length,
            },
            records,
        };
        return JSON.stringify(bundle, (k, v) => (k.startsWith('_') ? undefined : v), 2);
    }

    /* ----- Executive Single-Column Vector PDF Engine (100% Pure DOM) ----- */

    function buildPdfStyles(paperSize = CONFIG.pdfPaperSize, density = CONFIG.pdfDensity) {
        const densityMap = {
            compact: { margin: '12mm 13mm 14mm 13mm', font: '9.5pt', line: '1.46', h1: '17pt', h2: '11.5pt', gap: '10px' },
            executive: { margin: '15mm 16mm 17mm 16mm', font: '10.2pt', line: '1.55', h1: '19pt', h2: '12.5pt', gap: '14px' },
            spacious: { margin: '18mm 18mm 20mm 18mm', font: '11pt', line: '1.64', h1: '20pt', h2: '13.5pt', gap: '18px' },
        };
        const d = densityMap[density] || densityMap.executive;
        return `
            @page {
                size: ${paperSize === 'Letter' ? 'letter' : 'A4'};
                margin: ${d.margin};
            }
            * {
                box-sizing: border-box;
                -webkit-print-color-adjust: exact !important;
                print-color-adjust: exact !important;
            }
            body {
                margin: 0;
                padding: 0;
                background: #ffffff !important;
                color: #1e293b !important;
                font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, "PingFang SC", "Microsoft YaHei", "Noto Sans SC", "Noto Sans", sans-serif;
                font-size: ${d.font};
                line-height: ${d.line};
            }
            a { color: #0a66c2; text-decoration: none; overflow-wrap: anywhere; }
            .lue-doc-header {
                border-top: 3.5px solid #0a66c2;
                border-bottom: 1.5px solid #e2e8f0;
                padding: 12px 0 12px 0;
                margin-bottom: ${d.gap};
            }
            .lue-kicker {
                font-size: 9.5pt;
                font-weight: 700;
                text-transform: uppercase;
                letter-spacing: 0.6px;
                color: #0a66c2;
                margin-bottom: 4px;
            }
            .lue-h1 {
                font-size: ${d.h1};
                font-weight: 800;
                color: #0f172a;
                margin: 0 0 6px 0;
                line-height: 1.24;
            }
            .lue-headline {
                font-size: 10.8pt;
                font-weight: 500;
                color: #334155;
                margin: 0 0 8px 0;
            }
            .lue-meta-row {
                font-size: 9pt;
                color: #475569;
                margin: 3px 0;
            }
            .lue-link-bar {
                font-size: 8.4pt;
                color: #64748b;
                margin-top: 8px;
                word-break: break-all;
            }
            .lue-kpi-grid {
                display: grid;
                grid-template-columns: repeat(4, 1fr);
                gap: 8px;
                margin: 0 0 ${d.gap} 0;
                break-inside: avoid;
                page-break-inside: avoid;
            }
            .lue-kpi-card {
                background: #f8fafc;
                border: 1px solid #e2e8f0;
                border-radius: 6px;
                padding: 7px 9px;
            }
            .lue-kpi-label {
                font-size: 7.5pt;
                font-weight: 700;
                text-transform: uppercase;
                letter-spacing: 0.4px;
                color: #64748b;
                margin-bottom: 2px;
            }
            .lue-kpi-val {
                font-size: 10pt;
                font-weight: 700;
                color: #0f172a;
            }
            .lue-sec-title {
                font-size: ${d.h2};
                font-weight: 700;
                color: #0f172a;
                border-bottom: 1.2px solid #cbd5e1;
                padding-bottom: 4px;
                margin: 16px 0 9px 0;
                break-after: avoid;
                page-break-after: avoid;
            }
            .lue-card {
                margin-bottom: 11px;
                padding-left: 10px;
                border-left: 2.5px solid #e2e8f0;
            }
            .lue-card-compact {
                break-inside: avoid;
                page-break-inside: avoid;
            }
            .lue-card-title {
                font-size: 10.6pt;
                font-weight: 700;
                color: #0f172a;
                margin: 0 0 2px 0;
                break-after: avoid;
                page-break-after: avoid;
            }
            .lue-card-sub {
                font-size: 9.2pt;
                color: #475569;
                margin: 0 0 5px 0;
                break-after: avoid;
                page-break-after: avoid;
            }
            .lue-prose {
                white-space: pre-line;
                margin: 0 0 6px 0;
                color: #1e293b;
            }
            .lue-chip-row {
                display: flex;
                flex-wrap: wrap;
                gap: 5px;
                margin: 5px 0 8px 0;
            }
            .lue-chip {
                display: inline-block;
                background: #f1f5f9;
                border: 1px solid #cbd5e1;
                border-radius: 4px;
                padding: 1.5px 7px;
                font-size: 8.4pt;
                color: #1e293b;
            }
            .lue-chip-verified {
                background: #eff6ff;
                border-color: #93c5fd;
                color: #1d4ed8;
                font-weight: 600;
            }
            .lue-table {
                width: 100%;
                border-collapse: collapse;
                margin: 6px 0 12px 0;
                font-size: 9pt;
            }
            .lue-table th {
                text-align: left;
                background: #f8fafc;
                color: #334155;
                font-weight: 700;
                border-bottom: 1.5px solid #cbd5e1;
                padding: 6px 8px;
            }
            .lue-table td {
                border-bottom: 1px solid #e2e8f0;
                padding: 5px 8px;
                vertical-align: top;
            }
            .lue-quote {
                border-left: 3px solid #94a3b8;
                background: #f8fafc;
                padding: 7px 10px;
                margin: 5px 0 10px 0;
                font-style: italic;
                color: #334155;
                white-space: pre-line;
            }
            .lue-jd-body p, .lue-jd-body div { margin: 0 0 7px 0; }
            .lue-jd-body ul, .lue-jd-body ol { margin: 4px 0 10px 0; padding-left: 20px; }
            .lue-jd-body li { margin-bottom: 3.5px; break-inside: avoid; page-break-inside: avoid; }
            .lue-jd-body strong, .lue-jd-body b { color: #0f172a; }
            .lue-jd-body .lue-subheading {
                color: #0f172a;
                font-weight: 700;
                margin: 13px 0 5px 0 !important;
                break-after: avoid;
                page-break-after: avoid;
            }
            .lue-audit-box {
                margin-top: 14px;
                padding: 8px 10px;
                background: #f8fafc;
                border: 1px solid #e2e8f0;
                border-radius: 6px;
                font-size: 8.3pt;
                color: #475569;
                break-inside: avoid;
                page-break-inside: avoid;
            }
            .lue-page-break {
                page-break-before: always;
                break-before: page;
            }
        `;
    }

    function renderMarkdownLinesToPdfContainer(doc, markdownText) {
        const container = el('div', { className: 'lue-jd-body' }, null, doc);
        const lines = String(markdownText || '').split('\n');
        let currentUl = null;

        const flushUl = () => { currentUl = null; };

        for (const rawLine of lines) {
            const line = rawLine.trim();
            if (!line) {
                flushUl();
                continue;
            }
            if (/^#{1,4}\s+/.test(line)) {
                flushUl();
                const heading = el('div', { className: 'lue-subheading', text: line.replace(/^#{1,4}\s+/, '').replace(/\*\*/g, '') }, null, doc);
                container.appendChild(heading);
            } else if (/^[-*•]\s+/.test(line)) {
                if (!currentUl) {
                    currentUl = el('ul', null, null, doc);
                    container.appendChild(currentUl);
                }
                const li = el('li', { text: line.replace(/^[-*•]\s+/, '').replace(/\*\*/g, '') }, null, doc);
                currentUl.appendChild(li);
            } else {
                flushUl();
                const isBoldHeading = /^\*\*[^*]+\*\*:?$/.test(line) && line.length < 95;
                const p = el('p', {
                    className: isBoldHeading ? 'lue-subheading' : '',
                    text: line.replace(/\*\*/g, ''),
                }, null, doc);
                container.appendChild(p);
            }
        }
        return container;
    }

    function renderProfileToPdfContainer(doc, record, options = {}) {
        const p = record.profile || {};
        const a = record.analytics || computeProfileAnalytics(p);
        const comp = record.completeness || {};
        const loc = (options.locale === 'zh' || options.locale === 'en') ? options.locale : resolveRecordContentLocale(record);
        const td = (key, vars = null) => tFor(loc, key, vars);
        const wrap = el('div', null, null, doc);

        // Header
        const header = el('div', { className: 'lue-doc-header' }, null, doc);
        const kickerText = [
            td('pdf_profile_kicker'),
            p.availabilityBadge ? `· ${localizeCanonicalText(p.availabilityBadge, loc).toUpperCase()}` : '',
            p.isVerified ? `· ${td('pdf_verified_tag')}` : '',
        ].filter(Boolean).join(' ');
        header.appendChild(el('div', { className: 'lue-kicker', text: kickerText }, null, doc));
        header.appendChild(el('h1', { className: 'lue-h1', text: `${p.fullName}${p.pronouns ? ` (${p.pronouns})` : ''}` }, null, doc));
        if (p.headline) header.appendChild(el('div', { className: 'lue-headline', text: p.headline }, null, doc));

        const meta1 = [
            p.location,
            p.industry,
            p.connectionDegree ? td('pdf_degree_short', { deg: p.connectionDegree }) : '',
            p.followers ? td('pdf_followers_short', { count: p.followers }) : '',
            p.connections ? td('pdf_connections_short', { count: p.connections }) : '',
        ].filter(Boolean).join('  ·  ');
        if (meta1) header.appendChild(el('div', { className: 'lue-meta-row', text: meta1 }, null, doc));

        const ci = p.contactInfo || {};
        const contactBits = [
            ci.email ? `${td('doc_email')}: ${ci.email}` : '',
            ci.phones?.length ? `${td('doc_phone')}: ${ci.phones.join(', ')}` : '',
            ci.twitter?.length ? `X: ${ci.twitter.join(', ')}` : '',
            ci.connectedSince ? td('pdf_connected_short', { date: ci.connectedSince }) : '',
        ].filter(Boolean);
        if (contactBits.length > 0) {
            header.appendChild(el('div', { className: 'lue-meta-row', text: contactBits.join('  ·  ') }, null, doc));
        }
        if (ci.websites && ci.websites.length > 0) {
            const webRow = el('div', { className: 'lue-meta-row' }, [el('strong', { text: `${td('doc_websites')}: ` }, null, doc)], doc);
            ci.websites.forEach((w, i) => {
                if (i > 0) webRow.appendChild(doc.createTextNode('  ·  '));
                webRow.appendChild(el('a', { href: w.url, text: w.label && w.label !== 'Website' ? `${w.label} (${w.url})` : w.url }, null, doc));
            });
            header.appendChild(webRow);
        }

        const linkBar = el('div', { className: 'lue-link-bar' }, [
            td('pdf_exported_profile', { date: (record.capturedAt || new Date().toISOString()).slice(0, 10) }),
            el('a', { href: p.canonicalUrl || '#', text: p.canonicalUrl || '' }, null, doc),
        ], doc);
        header.appendChild(linkBar);
        wrap.appendChild(header);

        // Career Analytics KPI Strip
        if (CONFIG.includeAnalytics) {
            const kpiGrid = el('div', { className: 'lue-kpi-grid' }, [
                el('div', { className: 'lue-kpi-card' }, [
                    el('div', { className: 'lue-kpi-label', text: td('pdf_kpi_net_exp') }, null, doc),
                    el('div', { className: 'lue-kpi-val', text: td('pdf_kpi_net_exp_val', { years: a.netExperienceYears, roles: a.totalRoles }) }, null, doc),
                ], doc),
                el('div', { className: 'lue-kpi-card' }, [
                    el('div', { className: 'lue-kpi-label', text: td('pdf_kpi_orgs') }, null, doc),
                    el('div', { className: 'lue-kpi-val', text: td('pdf_kpi_orgs_val', { count: a.uniqueCompanies, avg: localizeDurationString(a.averageCompanyTenure, loc) }) }, null, doc),
                ], doc),
                el('div', { className: 'lue-kpi-card' }, [
                    el('div', { className: 'lue-kpi-label', text: td('pdf_kpi_seniority') }, null, doc),
                    el('div', { className: 'lue-kpi-val', text: localizeCanonicalText(a.seniorityCalibration, loc) }, null, doc),
                ], doc),
                el('div', { className: 'lue-kpi-card' }, [
                    el('div', { className: 'lue-kpi-label', text: td('pdf_kpi_skills_audit') }, null, doc),
                    el('div', { className: 'lue-kpi-val', text: td('pdf_kpi_skills_audit_val', { count: a.totalSkills, score: comp.scorePercent ?? 100 }) }, null, doc),
                ], doc),
            ], doc);
            wrap.appendChild(kpiGrid);

            if (a.internalPromotions && a.internalPromotions.length > 0) {
                const promoDiv = el('div', { className: 'lue-meta-row', style: { marginBottom: '10px' } }, [
                    el('strong', { text: td('pdf_internal_promotions') }, null, doc),
                    a.internalPromotions.map((pr) => `${pr.company} (${pr.progression}, ${localizeDurationString(pr.totalTenure, loc)})`).join('  |  '),
                ], doc);
                wrap.appendChild(promoDiv);
            }
        }

        // About
        if (p.about) {
            wrap.appendChild(el('h2', { className: 'lue-sec-title', text: td('sec_about') }, null, doc));
            wrap.appendChild(el('div', { className: 'lue-prose', text: p.about }, null, doc));
        }

        // Experience
        if (p.experience && p.experience.length > 0) {
            wrap.appendChild(el('h2', { className: 'lue-sec-title', text: `${td('sec_experience')} (${p.experience.length})` }, null, doc));
            for (const role of p.experience) {
                const isCompact = !role.description || role.description.length < 420;
                const card = el('div', { className: isCompact ? 'lue-card lue-card-compact' : 'lue-card' }, null, doc);
                card.appendChild(el('div', { className: 'lue-card-title', text: [role.title, role.company ? `@ ${role.company}` : ''].filter(Boolean).join(' ') }, null, doc));

                const dr = localizeDateRange(role.dateRange, loc);
                const dur = role.dateRange?.durationMonths ? ` (${localizeMonthsHuman(role.dateRange.durationMonths, loc)})` : '';
                const subLine = [
                    dr ? `${dr}${dur}` : '',
                    localizeCanonicalText(role.employmentType, loc),
                    [role.location, localizeCanonicalText(role.workplaceType, loc)].filter(Boolean).join(' · '),
                ].filter(Boolean).join('  ·  ');
                if (subLine) card.appendChild(el('div', { className: 'lue-card-sub', text: subLine }, null, doc));
                if (role.description) card.appendChild(el('div', { className: 'lue-prose', text: role.description }, null, doc));
                if (role.skills && role.skills.length > 0) {
                    card.appendChild(el('div', { className: 'lue-meta-row', text: td('pdf_skills_prefix', { skills: role.skills.join(' · ') }) }, null, doc));
                }
                wrap.appendChild(card);
            }
        }

        // Education
        if (p.education && p.education.length > 0) {
            wrap.appendChild(el('h2', { className: 'lue-sec-title', text: `${td('sec_education')} (${p.education.length})` }, null, doc));
            for (const edu of p.education) {
                const card = el('div', { className: 'lue-card lue-card-compact' }, null, doc);
                card.appendChild(el('div', { className: 'lue-card-title', text: edu.school }, null, doc));
                const sub = [
                    [edu.degree, edu.fieldOfStudy].filter(Boolean).join(', '),
                    localizeDateRange(edu.dateRange, loc),
                    edu.grade ? td('pdf_grade_prefix', { grade: edu.grade }) : '',
                ].filter(Boolean).join('  ·  ');
                if (sub) card.appendChild(el('div', { className: 'lue-card-sub', text: sub }, null, doc));
                if (edu.activities) card.appendChild(el('div', { className: 'lue-meta-row', text: td('pdf_activities_prefix', { activities: edu.activities }) }, null, doc));
                if (edu.description) card.appendChild(el('div', { className: 'lue-prose', text: edu.description }, null, doc));
                wrap.appendChild(card);
            }
        }

        // Licenses & Certifications
        if (p.certifications && p.certifications.length > 0) {
            wrap.appendChild(el('h2', { className: 'lue-sec-title', text: `${td('sec_certifications')} (${p.certifications.length})` }, null, doc));
            const table = el('table', { className: 'lue-table' }, [
                el('thead', null, [
                    el('tr', null, [
                        el('th', { text: td('doc_cert_col_name') }, null, doc),
                        el('th', { text: td('doc_cert_col_issuer') }, null, doc),
                        el('th', { text: td('pdf_cert_col_date') }, null, doc),
                        el('th', { text: td('pdf_cert_col_id') }, null, doc),
                    ], doc),
                ], doc),
            ], doc);
            const tbody = el('tbody', null, null, doc);
            for (const c of p.certifications) {
                tbody.appendChild(el('tr', null, [
                    el('td', { text: c.name }, null, doc),
                    el('td', { text: c.issuer || '—' }, null, doc),
                    el('td', { text: [c.issueDate, c.expirationDate ? td('pdf_exp_short', { date: c.expirationDate }) : ''].filter(Boolean).join(' · ') || '—' }, null, doc),
                    el('td', { text: c.credentialId || '—' }, null, doc),
                ], doc));
            }
            table.appendChild(tbody);
            wrap.appendChild(table);
        }

        // Projects
        if (p.projects && p.projects.length > 0) {
            wrap.appendChild(el('h2', { className: 'lue-sec-title', text: `${td('sec_projects')} (${p.projects.length})` }, null, doc));
            for (const pr of p.projects) {
                const card = el('div', { className: 'lue-card lue-card-compact' }, null, doc);
                card.appendChild(el('div', { className: 'lue-card-title', text: pr.name }, null, doc));
                const sub = [localizeDateRange(pr.dateRange, loc), pr.associatedWith].filter(Boolean).join('  ·  ');
                if (sub) card.appendChild(el('div', { className: 'lue-card-sub', text: sub }, null, doc));
                if (pr.description) card.appendChild(el('div', { className: 'lue-prose', text: pr.description }, null, doc));
                wrap.appendChild(card);
            }
        }

        // Skills Matrix (Role-verified highlighted in LinkedIn Blue!)
        if (p.skills && p.skills.length > 0) {
            wrap.appendChild(el('h2', { className: 'lue-sec-title', text: td('pdf_skills_sec_title', { total: p.skills.length, verified: a.verifiedSkillsCount }) }, null, doc));
            const chips = el('div', { className: 'lue-chip-row' }, null, doc);
            for (const s of (a.skillEvidenceMatrix || [])) {
                const isVer = s.evidenceLevel === 'Role-Verified';
                const label = [
                    s.name,
                    s.roleMentions > 0 ? `[${s.roleMentions}x]` : '',
                    s.endorsements ? `· ${s.endorsements}` : '',
                ].filter(Boolean).join(' ');
                chips.appendChild(el('span', { className: isVer ? 'lue-chip lue-chip-verified' : 'lue-chip', text: label }, null, doc));
            }
            wrap.appendChild(chips);
        }

        // Languages
        if (p.languages && p.languages.length > 0) {
            wrap.appendChild(el('h2', { className: 'lue-sec-title', text: `${td('sec_languages')} (${p.languages.length})` }, null, doc));
            const chips = el('div', { className: 'lue-chip-row' }, null, doc);
            for (const l of p.languages) {
                chips.appendChild(el('span', { className: 'lue-chip', text: l.proficiency ? `${l.language} — ${l.proficiency}` : l.language }, null, doc));
            }
            wrap.appendChild(chips);
        }

        // Recommendations
        if (p.recommendations && p.recommendations.length > 0) {
            wrap.appendChild(el('h2', { className: 'lue-sec-title', text: `${td('sec_recommendations')} (${p.recommendations.length})` }, null, doc));
            for (const rec of p.recommendations) {
                const box = el('div', { className: 'lue-card-compact' }, [
                    el('div', { className: 'lue-card-title', text: `${rec.authorName}${rec.authorHeadline ? ` — ${rec.authorHeadline}` : ''}` }, null, doc),
                    rec.relationship ? el('div', { className: 'lue-card-sub', text: rec.relationship }, null, doc) : null,
                    el('div', { className: 'lue-quote', text: rec.text }, null, doc),
                ], doc);
                wrap.appendChild(box);
            }
        }

        // Publications, Patents, Honors, Volunteering, Test Scores, Courses, Organizations, Featured
        const compactListSections = [
            { title: td('sec_publications'), items: p.publications, fmt: (x) => [`${x.title}${x.publisherAndDate ? ` — ${x.publisherAndDate}` : ''}`, x.description] },
            { title: td('sec_patents'), items: p.patents, fmt: (x) => [`${x.title}${x.patentMeta ? ` — ${x.patentMeta}` : ''}`, x.description] },
            { title: td('sec_honors'), items: p.honors, fmt: (x) => [`${x.title}${x.issuerAndDate ? ` — ${x.issuerAndDate}` : ''}`, x.description] },
            { title: td('sec_volunteering'), items: p.volunteering, fmt: (x) => [`${x.role}${x.organization ? ` @ ${x.organization}` : ''}${x.dateRange ? ` (${localizeDateRange(x.dateRange, loc)})` : ''}`, x.description] },
            { title: td('sec_testScores'), items: p.testScores, fmt: (x) => [`${x.name}: ${x.scoreAndDate || ''}`, x.description] },
            { title: td('sec_organizations'), items: p.organizations, fmt: (x) => [`${x.name}${x.roleAndDate ? ` — ${x.roleAndDate}` : ''}`, x.description] },
            { title: td('sec_featured'), items: p.featured, fmt: (x) => [`${x.title}${x.subtitle ? ` — ${x.subtitle}` : ''}`, x.description] },
        ];
        for (const sec of compactListSections) {
            if (!sec.items || sec.items.length === 0) continue;
            wrap.appendChild(el('h2', { className: 'lue-sec-title', text: `${sec.title} (${sec.items.length})` }, null, doc));
            for (const it of sec.items) {
                const [head, desc] = sec.fmt(it);
                const c = el('div', { className: 'lue-card lue-card-compact' }, [
                    el('div', { className: 'lue-card-title', text: head }, null, doc),
                    desc ? el('div', { className: 'lue-prose', text: desc }, null, doc) : null,
                ], doc);
                wrap.appendChild(c);
            }
        }

        if (p.courses && p.courses.length > 0) {
            wrap.appendChild(el('h2', { className: 'lue-sec-title', text: `${td('sec_courses')} (${p.courses.length})` }, null, doc));
            wrap.appendChild(el('div', { className: 'lue-meta-row', text: p.courses.map((c) => (c.detail ? `${c.name} (${c.detail})` : c.name)).join('  ·  ') }, null, doc));
        }

        if (CONFIG.includeActivity && p.activity && p.activity.length > 0) {
            wrap.appendChild(el('h2', { className: 'lue-sec-title', text: `${td('sec_activity')} (${p.activity.length})` }, null, doc));
            for (const act of p.activity) {
                wrap.appendChild(el('div', { className: 'lue-card lue-card-compact' }, [
                    el('div', { className: 'lue-prose', text: act.excerpt }, null, doc),
                ], doc));
            }
        }

        if (CONFIG.includeCompletenessAudit) {
            wrap.appendChild(el('div', {
                className: 'lue-audit-box',
                text: td('pdf_audit_footer', {
                    version: VERSION,
                    depth: localizeDepth(record.captureDepth || CONFIG.captureDepth, loc),
                    score: comp.scorePercent ?? 100,
                    complete: comp.completeSections ?? 0,
                    detected: comp.detectedSections ?? 0,
                    sources: (comp.sources || ['Live DOM']).map((s) => localizeSource(s, loc)).join(', '),
                }),
            }, null, doc));
        }

        return wrap;
    }

    function renderJobToPdfContainer(doc, record, options = {}) {
        const j = record.job || {};
        const a = record.analytics || computeJobAnalytics(j);
        const loc = (options.locale === 'zh' || options.locale === 'en') ? options.locale : resolveRecordContentLocale(record);
        const td = (key, vars = null) => tFor(loc, key, vars);
        const wrap = el('div', null, null, doc);

        // Header
        const header = el('div', { className: 'lue-doc-header' }, null, doc);
        header.appendChild(el('div', { className: 'lue-kicker', text: j.company || td('pdf_job_kicker_default') }, null, doc));
        header.appendChild(el('h1', { className: 'lue-h1', text: j.title || td('pdf_job_title_default') }, null, doc));

        const primaryMeta = [
            j.location,
            localizeCanonicalText(j.workplaceType, loc),
            localizeCanonicalText(j.employmentType, loc),
            j.seniorityLevel,
            j.postedDate,
            j.applicantsText,
        ].filter(Boolean).join('  ·  ');
        if (primaryMeta) header.appendChild(el('div', { className: 'lue-meta-row', text: primaryMeta }, null, doc));

        const linkBar = el('div', { className: 'lue-link-bar' }, [
            td('pdf_exported_job', {
                date: (record.capturedAt || new Date().toISOString()).slice(0, 10),
                channel: localizeCanonicalText(j.applyType || 'Standard', loc),
            }),
            el('a', { href: j.canonicalUrl || '#', text: j.canonicalUrl || '' }, null, doc),
        ], doc);
        header.appendChild(linkBar);
        wrap.appendChild(header);

        // Role Intelligence KPI Strip
        if (CONFIG.includeAnalytics) {
            wrap.appendChild(el('div', { className: 'lue-kpi-grid' }, [
                el('div', { className: 'lue-kpi-card' }, [
                    el('div', { className: 'lue-kpi-label', text: td('pdf_kpi_work_mode') }, null, doc),
                    el('div', { className: 'lue-kpi-val', text: [localizeCanonicalText(j.workplaceType, loc), localizeCanonicalText(j.employmentType, loc)].filter(Boolean).join(' · ') || td('val_standard') }, null, doc),
                ], doc),
                el('div', { className: 'lue-kpi-card' }, [
                    el('div', { className: 'lue-kpi-label', text: td('pdf_kpi_comp') }, null, doc),
                    el('div', { className: 'lue-kpi-val', text: localizeCanonicalText(a.salaryDetected || 'Not disclosed', loc) }, null, doc),
                ], doc),
                el('div', { className: 'lue-kpi-card' }, [
                    el('div', { className: 'lue-kpi-label', text: td('pdf_kpi_exp_signal') }, null, doc),
                    el('div', { className: 'lue-kpi-val', text: localizeCanonicalText(a.experienceRequirement, loc) }, null, doc),
                ], doc),
                el('div', { className: 'lue-kpi-card' }, [
                    el('div', { className: 'lue-kpi-label', text: td('pdf_kpi_langs_tools') }, null, doc),
                    el('div', { className: 'lue-kpi-val', text: td('pdf_kpi_langs_tools_val', { count: (a.detectedTools || []).length, langs: (a.languageSignals || []).join(', ') || 'EN' }) }, null, doc),
                ], doc),
            ], doc));

            if (a.detectedTools && a.detectedTools.length > 0) {
                const chips = el('div', { className: 'lue-chip-row' }, null, doc);
                for (const tool of a.detectedTools) {
                    chips.appendChild(el('span', { className: 'lue-chip lue-chip-verified', text: tool }, null, doc));
                }
                for (const s of (j.skillsListed || [])) {
                    if (!a.detectedTools.some((dt) => dt.toLowerCase() === s.toLowerCase())) {
                        chips.appendChild(el('span', { className: 'lue-chip', text: s }, null, doc));
                    }
                }
                wrap.appendChild(chips);
            }
        }

        // Hiring Team
        if (j.hiringTeam && j.hiringTeam.length > 0) {
            wrap.appendChild(el('h2', { className: 'lue-sec-title', text: td('pdf_job_hiring_team') }, null, doc));
            for (const m of j.hiringTeam) {
                const card = el('div', { className: 'lue-card lue-card-compact' }, [
                    el('div', { className: 'lue-card-title', text: `${m.name}${m.roleBadge ? ` (${m.roleBadge})` : ''}` }, null, doc),
                    m.headline ? el('div', { className: 'lue-card-sub', text: m.headline }, null, doc) : null,
                    m.profileUrl ? el('div', { className: 'lue-link-bar' }, [el('a', { href: m.profileUrl, text: m.profileUrl }, null, doc)], doc) : null,
                ], doc);
                wrap.appendChild(card);
            }
        }

        // About the Job
        wrap.appendChild(el('h2', { className: 'lue-sec-title', text: td('pdf_job_about') }, null, doc));
        if (j._aboutDomNode) {
            const bodyDiv = el('div', { className: 'lue-jd-body' }, null, doc);
            const cleaned = sanitizeJobDomNode(j._aboutDomNode, doc);
            if (cleaned) {
                bodyDiv.appendChild(cleaned);
                markPdfSubheadings(bodyDiv);
            }
            wrap.appendChild(bodyDiv);
        } else {
            wrap.appendChild(renderMarkdownLinesToPdfContainer(doc, j.descriptionMarkdown || j.descriptionPlain));
        }

        // About the Company
        if (j.companyAbout && (j.companyAbout.description || j.companyAbout.industry)) {
            const ca = j.companyAbout;
            wrap.appendChild(el('h2', { className: 'lue-sec-title', text: td('doc_job_about_company', { company: ca.name || j.company }) }, null, doc));
            const cMeta = [ca.industry, ca.size, ca.followers ? td('doc_followers_count', { count: ca.followers }) : ''].filter(Boolean).join('  ·  ');
            if (cMeta) wrap.appendChild(el('div', { className: 'lue-card-sub', text: cMeta }, null, doc));
            if (ca.description) wrap.appendChild(el('div', { className: 'lue-prose', text: ca.description }, null, doc));
        }

        return wrap;
    }

    function printPdfFromBuilder(filenameBase, buildBodyFn, docLang = 'en') {
        if (IS_TEST_ENV) return true;
        const safeName = sanitizeFilename(filenameBase);
        const iframe = document.createElement('iframe');
        iframe.style.position = 'fixed';
        iframe.style.right = '0';
        iframe.style.bottom = '0';
        iframe.style.width = '0';
        iframe.style.height = '0';
        iframe.style.border = '0';
        iframe.style.visibility = 'hidden';
        document.body.appendChild(iframe);

        const doc = iframe.contentDocument || iframe.contentWindow.document;
        if (doc.documentElement) {
            doc.documentElement.lang = docLang === 'zh' ? 'zh-CN' : 'en';
        }
        const styleEl = doc.createElement('style');
        styleEl.textContent = buildPdfStyles(CONFIG.pdfPaperSize, CONFIG.pdfDensity);
        doc.head.appendChild(styleEl);

        const content = buildBodyFn(doc);
        if (content) doc.body.appendChild(content);

        const origTitle = document.title;
        document.title = safeName;

        const cleanup = () => {
            document.title = origTitle;
            setTimeout(() => {
                if (iframe.parentNode) iframe.remove();
            }, 600);
        };

        iframe.contentWindow.addEventListener('afterprint', cleanup, { once: true });
        iframe.contentWindow.focus();
        iframe.contentWindow.print();

        setTimeout(() => {
            if (document.title === safeName) document.title = origTitle;
        }, 4000);
        return true;
    }

    function exportRecordAsPdf(record) {
        const filenameBase = buildExportFilename(record, '');
        const loc = resolveRecordContentLocale(record);
        return printPdfFromBuilder(filenameBase, (doc) => {
            if (record.entityType === 'profile') return renderProfileToPdfContainer(doc, record, { locale: loc });
            if (record.entityType === 'job') return renderJobToPdfContainer(doc, record, { locale: loc });
            return null;
        }, loc);
    }

    function exportDossierAsPdf(records) {
        const today = new Date().toISOString().slice(0, 10);
        const filenameBase = `AI Dossier - ${records.length} Records (${today})`;
        const loc = resolveDossierContentLocale(records);
        const td = (key, vars = null) => tFor(loc, key, vars);
        return printPdfFromBuilder(filenameBase, (doc) => {
            const root = el('div', null, null, doc);
            const jobs = records.filter((r) => r.entityType === 'job');
            const profiles = records.filter((r) => r.entityType === 'profile');

            // Cover Summary
            const header = el('div', { className: 'lue-doc-header' }, [
                el('div', { className: 'lue-kicker', text: td('pdf_dossier_kicker') }, null, doc),
                el('h1', { className: 'lue-h1', text: td('pdf_dossier_title', { count: records.length }) }, null, doc),
                el('div', { className: 'lue-meta-row', text: td('pdf_dossier_meta', { jobs: jobs.length, profiles: profiles.length, date: today }) }, null, doc),
            ], doc);
            root.appendChild(header);

            const table = el('table', { className: 'lue-table' }, [
                el('thead', null, [
                    el('tr', null, [
                        el('th', { text: '#' }, null, doc),
                        el('th', { text: td('doc_dossier_col_type') }, null, doc),
                        el('th', { text: td('pdf_dossier_col_entity') }, null, doc),
                        el('th', { text: td('doc_dossier_col_org') }, null, doc),
                    ], doc),
                ], doc),
            ], doc);
            const tbody = el('tbody', null, null, doc);
            records.forEach((r, idx) => {
                tbody.appendChild(el('tr', null, [
                    el('td', { text: String(idx + 1) }, null, doc),
                    el('td', { text: r.entityType === 'job' ? td('doc_type_job') : td('doc_type_profile') }, null, doc),
                    el('td', { text: r.entityType === 'job' ? (r.job?.title || '') : (r.profile?.fullName || '') }, null, doc),
                    el('td', { text: r.entityType === 'job' ? (r.job?.company || '') : ([r.analytics?.currentCompany, r.profile?.location].filter(Boolean).join(' · ')) }, null, doc),
                ], doc));
            });
            table.appendChild(tbody);
            root.appendChild(table);

            for (const r of [...jobs, ...profiles]) {
                const sec = r.entityType === 'job' ? renderJobToPdfContainer(doc, r) : renderProfileToPdfContainer(doc, r);
                sec.classList.add('lue-page-break');
                root.appendChild(sec);
            }
            return root;
        }, loc);
    }

    function downloadTextFile(filename, content, mimeType = 'text/plain;charset=utf-8') {
        if (IS_TEST_ENV) return true;
        const blob = new Blob([content], { type: mimeType });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        a.style.display = 'none';
        document.body.appendChild(a);
        a.click();
        setTimeout(() => {
            if (a.parentNode) a.remove();
            URL.revokeObjectURL(url);
        }, 1200);
        return true;
    }

    async function copyTextToClipboard(text) {
        if (IS_TEST_ENV) return true;
        try {
            if (typeof GM_setClipboard === 'function') {
                GM_setClipboard(text, 'text');
                return true;
            }
        } catch (_) {}
        try {
            if (navigator.clipboard && navigator.clipboard.writeText) {
                await navigator.clipboard.writeText(text);
                return true;
            }
        } catch (_) {}
        // Legacy fallback
        try {
            const ta = document.createElement('textarea');
            ta.value = text;
            ta.style.position = 'fixed';
            ta.style.opacity = '0';
            document.body.appendChild(ta);
            ta.select();
            document.execCommand('copy');
            ta.remove();
            return true;
        } catch (_) {
            return false;
        }
    }

    function exportVaultToCsv(records) {
        const esc = (v) => `"${String(v ?? '').replace(/"/g, '""').replace(/\r?\n/g, ' ')}"`;
        const headers = [
            'Type', 'Name_or_Title', 'Company_or_CurrentOrg', 'Headline_or_WorkMode',
            'Location', 'Experience_or_Salary', 'Skills_or_Tools_Count', 'Completeness_%',
            'Captured_At', 'URL',
        ];
        const rows = [headers.join(',')];
        for (const r of records) {
            if (r.entityType === 'profile') {
                rows.push([
                    'Profile',
                    r.profile?.fullName,
                    r.analytics?.currentCompany,
                    r.profile?.headline,
                    r.profile?.location,
                    r.analytics ? `${r.analytics.netExperienceYears} yrs` : '',
                    r.analytics?.totalSkills ?? 0,
                    r.completeness?.scorePercent ?? 100,
                    r.capturedAt,
                    r.profile?.canonicalUrl,
                ].map(esc).join(','));
            } else if (r.entityType === 'job') {
                rows.push([
                    'Job',
                    r.job?.title,
                    r.job?.company,
                    [r.job?.workplaceType, r.job?.employmentType].filter(Boolean).join(' / '),
                    r.job?.location,
                    r.analytics?.salaryDetected || '',
                    (r.analytics?.detectedTools || []).length,
                    r.completeness?.scorePercent ?? 100,
                    r.capturedAt,
                    r.job?.canonicalUrl,
                ].map(esc).join(','));
            }
        }
        return '\uFEFF' + rows.join('\n');
    }

    /* =========================================================================
     * 8. Export Orchestrator & Live Execution Pipeline
     * ========================================================================= */

    let isExportRunning = false;
    let lastCapturedRecord = null;
    let lastExportTelemetry = null;

    async function captureCurrentPage(onProgress) {
        const ctx = getPageContext(location.href);
        if (ctx.type === 'profile') {
            return await extractProfileFromDocument(document, ctx, onProgress);
        }
        if (ctx.type === 'job') {
            return await extractJobFromDocument(document, ctx, onProgress);
        }
        return null;
    }

    async function deliverRecord(record, format, options = {}) {
        const promptPreset = options.promptPreset ?? (format === 'copy' ? CONFIG.copyPromptPreset : CONFIG.aiPromptPreset);

        if (format === 'pdf') {
            exportRecordAsPdf(record);
            const md = record.entityType === 'profile' ? generateProfileMarkdown(record) : generateJobMarkdown(record);
            return { format: 'pdf', chars: md.length, tokens: estimateTokens(md), filename: buildExportFilename(record, 'pdf') };
        }
        if (format === 'markdown') {
            const md = record.entityType === 'profile'
                ? generateProfileMarkdown(record, { promptPreset })
                : generateJobMarkdown(record, { promptPreset });
            const filename = buildExportFilename(record, 'md');
            downloadTextFile(filename, md, 'text/markdown;charset=utf-8');
            return { format: 'markdown', chars: md.length, tokens: estimateTokens(md), filename };
        }
        if (format === 'json') {
            const js = generateRecordJson(record);
            const filename = buildExportFilename(record, 'json');
            downloadTextFile(filename, js, 'application/json;charset=utf-8');
            return { format: 'json', chars: js.length, tokens: estimateTokens(js), filename };
        }
        if (format === 'copy') {
            const md = record.entityType === 'profile'
                ? generateProfileMarkdown(record, { promptPreset })
                : generateJobMarkdown(record, { promptPreset });
            const ok = await copyTextToClipboard(md);
            if (!ok) throw new Error(t('err_clipboard_failed'));
            return { format: 'copy', chars: md.length, tokens: estimateTokens(md), filename: 'Clipboard' };
        }
        throw new Error(t('err_unsupported_format', { format }));
    }

    async function runLiveExport(format = CONFIG.defaultAction, options = {}) {
        const ctx = getPageContext(location.href);
        if (ctx.type === 'other') {
            showToast(t('toast_open_target_page'), 'warn', 4200);
            return null;
        }
        if (isExportRunning) {
            showToast(t('toast_export_in_progress'), 'info', 2400);
            return null;
        }

        isExportRunning = true;
        const startedAt = Date.now();
        setDockBusy(true, t('progress_initializing'));

        try {
            const record = await captureCurrentPage((phase) => {
                setDockBusy(true, phase);
            });
            if (!record) throw new Error(t('err_unknown_context'));

            if (record.entityType === 'job' && (!record.job.descriptionMarkdown || record.job.descriptionMarkdown.length < 30)) {
                throw new Error(t('err_jd_not_loaded'));
            }

            if (CONFIG.autoSaveVault) {
                upsertVaultRecord(record);
            }
            recordExportStat(record.entityType);
            lastCapturedRecord = record;

            setDockBusy(true, t('progress_generating', { format: format.toUpperCase() }));
            const result = await deliverRecord(record, format, options);

            const elapsedMs = Date.now() - startedAt;
            lastExportTelemetry = {
                timestamp: new Date().toISOString(),
                entityType: record.entityType,
                entityLabel: record.entityType === 'profile' ? record.profile.fullName : `${record.job.company} — ${record.job.title}`,
                format,
                elapsedMs,
                chars: result.chars,
                tokens: result.tokens,
                completeness: record.completeness,
                stack: record.stackDetected,
            };

            const tokenNote = CONFIG.showTokenEstimate
                ? t('toast_token_suffix', { tokens: result.tokens.toLocaleString() })
                : '';
            const compNote = record.entityType === 'profile' && record.completeness
                ? t('toast_complete_suffix', { percent: record.completeness.scorePercent })
                : '';

            if (format === 'copy') {
                showToast(t('toast_copied_md', { chars: result.chars.toLocaleString(), tokenNote, compNote }), 'success', 4800);
            } else if (format === 'pdf') {
                showToast(t('toast_pdf_ready', { filename: result.filename, compNote }), 'success', 4800);
            } else {
                showToast(t('toast_downloaded', { filename: result.filename, chars: result.chars.toLocaleString(), tokenNote, compNote }), 'success', 4800);
            }

            uiRefreshAll();
            return record;
        } catch (err) {
            console.error('[LinkedIn Ultimate Exporter]', err);
            showToast(t('toast_export_failed', { error: err && err.message ? err.message : String(err) }), 'error', 5500);
            return null;
        } finally {
            isExportRunning = false;
            setDockBusy(false, '');
        }
    }

    async function exportBundledDossier(records, format, promptPreset = 'interview_pack') {
        if (!records || records.length === 0) {
            showToast(t('toast_select_vault_first'), 'warn', 3200);
            return;
        }
        try {
            recordExportStat('dossier');
            const today = new Date().toISOString().slice(0, 10);
            if (format === 'pdf') {
                exportDossierAsPdf(records);
                showToast(t('toast_dossier_pdf_ready', { count: records.length }), 'success', 4200);
            } else if (format === 'markdown') {
                const md = generateDossierMarkdown(records, { promptPreset });
                const fn = `AI Dossier - ${records.length} Records (${today}).md`;
                downloadTextFile(fn, md, 'text/markdown;charset=utf-8');
                showToast(t('toast_dossier_md_ready', { filename: fn, tokens: estimateTokens(md).toLocaleString() }), 'success', 4500);
            } else if (format === 'json') {
                const js = generateDossierJson(records);
                const fn = `AI Dossier - ${records.length} Records (${today}).json`;
                downloadTextFile(fn, js, 'application/json;charset=utf-8');
                showToast(t('toast_dossier_json_ready', { filename: fn, count: records.length }), 'success', 4500);
            } else if (format === 'copy') {
                const md = generateDossierMarkdown(records, { promptPreset });
                const ok = await copyTextToClipboard(md);
                if (!ok) throw new Error(t('err_clipboard_simple'));
                showToast(t('toast_dossier_copied', { count: records.length, tokens: estimateTokens(md).toLocaleString() }), 'success', 4800);
            }
        } catch (err) {
            showToast(t('toast_dossier_failed', { error: err && err.message ? err.message : String(err) }), 'error', 5000);
        }
    }

    /* =========================================================================
     * 9. Adaptive Glassmorphism UI (Floating Dock + 4-Tab Hub + Live Toasts)
     * ========================================================================= */

    let uiStyleInjected = false;
    let dockEl = null;
    let hubBackdropEl = null;
    let toastRootEl = null;
    let activeHubTab = 'studio';
    let vaultSearchQuery = '';
    let vaultFilterType = 'all';
    const vaultSelectedIds = new Set();

    function resolveIsDarkTheme() {
        if (CONFIG.theme === 'dark') return true;
        if (CONFIG.theme === 'light') return false;
        try {
            const html = document.documentElement;
            if (html.classList.contains('theme--dark') || html.getAttribute('data-theme') === 'dark') return true;
            if (document.body) {
                const bg = getComputedStyle(document.body).backgroundColor || '';
                const m = bg.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
                if (m) {
                    const lum = 0.299 * Number(m[1]) + 0.587 * Number(m[2]) + 0.114 * Number(m[3]);
                    return lum < 128;
                }
            }
        } catch (_) {}
        return false;
    }

    function injectUiStyles() {
        if (uiStyleInjected || IS_TEST_ENV) return;
        uiStyleInjected = true;
        const css = `
            #lue-dock-root, #lue-hub-backdrop, #lue-toast-root, #lue-prompt-menu {
                --lue-bg: rgba(255, 255, 255, 0.94);
                --lue-bg-elev: #f8fafc;
                --lue-border: rgba(15, 23, 42, 0.12);
                --lue-text: #0f172a;
                --lue-text-muted: #475569;
                --lue-brand: #0a66c2;
                --lue-brand-hover: #004182;
                --lue-brand-soft: rgba(10, 102, 194, 0.11);
                --lue-success: #059669;
                --lue-warn: #d97706;
                --lue-danger: #dc2626;
                --lue-shadow: 0 12px 32px rgba(15, 23, 42, 0.16), 0 2px 6px rgba(15, 23, 42, 0.08);
                font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
                box-sizing: border-box;
            }
            #lue-dock-root[data-theme="dark"], #lue-hub-backdrop[data-theme="dark"], #lue-toast-root[data-theme="dark"], #lue-prompt-menu[data-theme="dark"] {
                --lue-bg: rgba(15, 23, 42, 0.94);
                --lue-bg-elev: rgba(30, 41, 59, 0.88);
                --lue-border: rgba(148, 163, 184, 0.2);
                --lue-text: #f1f5f9;
                --lue-text-muted: #94a3b8;
                --lue-brand: #38bdf8;
                --lue-brand-hover: #0ea5e9;
                --lue-brand-soft: rgba(56, 189, 248, 0.16);
                --lue-success: #34d399;
                --lue-warn: #fbbf24;
                --lue-danger: #f87171;
                --lue-shadow: 0 16px 40px rgba(0, 0, 0, 0.55), 0 2px 8px rgba(0, 0, 0, 0.35);
            }
            #lue-dock-root * , #lue-hub-backdrop *, #lue-toast-root * { box-sizing: border-box; }

            /* Floating Action Dock */
            #lue-dock-root {
                position: fixed;
                right: 22px;
                bottom: 24px;
                z-index: 999990;
                display: flex;
                align-items: center;
                gap: 6px;
                padding: 6px 8px;
                background: var(--lue-bg);
                backdrop-filter: blur(16px);
                -webkit-backdrop-filter: blur(16px);
                border: 1px solid var(--lue-border);
                border-radius: 999px;
                box-shadow: var(--lue-shadow);
                color: var(--lue-text);
                user-select: none;
                transition: opacity 0.18s ease, transform 0.18s ease;
            }
            #lue-dock-root.lue-hidden { display: none !important; }
            .lue-drag-handle {
                display: inline-flex;
                align-items: center;
                justify-content: center;
                width: 22px;
                height: 28px;
                color: var(--lue-text-muted);
                cursor: grab;
                border-radius: 999px;
                opacity: 0.7;
            }
            .lue-drag-handle:active { cursor: grabbing; }
            .lue-dock-primary {
                display: inline-flex;
                align-items: center;
                gap: 7px;
                height: 32px;
                padding: 0 14px;
                border: none;
                border-radius: 999px;
                background: #0a66c2;
                color: #ffffff;
                font-size: 12.5px;
                font-weight: 700;
                cursor: pointer;
                white-space: nowrap;
                transition: background 0.15s ease, transform 0.12s ease;
            }
            .lue-dock-primary:hover:not(:disabled) { background: #004182; transform: translateY(-1px); }
            .lue-dock-primary:disabled { opacity: 0.75; cursor: wait; }
            .lue-dock-chip {
                display: inline-flex;
                align-items: center;
                gap: 4px;
                height: 30px;
                padding: 0 10px;
                border: 1px solid var(--lue-border);
                border-radius: 999px;
                background: var(--lue-bg-elev);
                color: var(--lue-text);
                font-size: 11.5px;
                font-weight: 600;
                cursor: pointer;
                white-space: nowrap;
                transition: border-color 0.14s ease, background 0.14s ease, color 0.14s ease;
            }
            .lue-dock-chip:hover:not(:disabled) {
                border-color: var(--lue-brand);
                color: var(--lue-brand);
                background: var(--lue-brand-soft);
            }
            .lue-dock-chip:disabled { opacity: 0.5; cursor: not-allowed; }
            .lue-dock-badge {
                display: inline-flex;
                align-items: center;
                justify-content: center;
                min-width: 17px;
                height: 17px;
                padding: 0 5px;
                border-radius: 999px;
                background: var(--lue-brand);
                color: #ffffff;
                font-size: 10px;
                font-weight: 800;
            }
            #lue-dock-root[data-theme="dark"] .lue-dock-badge { color: #0f172a; }
            .lue-dock-status {
                font-size: 11.5px;
                font-weight: 600;
                color: var(--lue-brand);
                max-width: 240px;
                overflow: hidden;
                text-overflow: ellipsis;
                white-space: nowrap;
                padding: 0 6px;
            }
            #lue-prompt-menu {
                position: fixed;
                z-index: 999996;
                min-width: 240px;
                padding: 6px;
                border-radius: 12px;
                background: var(--lue-bg);
                backdrop-filter: blur(16px);
                -webkit-backdrop-filter: blur(16px);
                border: 1px solid var(--lue-border);
                box-shadow: var(--lue-shadow);
                color: var(--lue-text);
                display: flex;
                flex-direction: column;
                gap: 2px;
            }
            .lue-prompt-menu-head {
                font-size: 10.5px;
                font-weight: 700;
                text-transform: uppercase;
                letter-spacing: 0.5px;
                color: var(--lue-text-muted);
                padding: 4px 8px 6px 8px;
            }
            .lue-prompt-menu-item {
                display: flex;
                align-items: center;
                justify-content: space-between;
                width: 100%;
                padding: 7px 10px;
                border: none;
                border-radius: 8px;
                background: transparent;
                color: var(--lue-text);
                font-size: 12.5px;
                font-weight: 600;
                text-align: left;
                cursor: pointer;
            }
            .lue-prompt-menu-item:hover {
                background: var(--lue-brand-soft);
                color: var(--lue-brand);
            }
            @keyframes lueSpin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
            .lue-spin { animation: lueSpin 0.9s linear infinite; }

            /* Toast Notifications */
            #lue-toast-root {
                position: fixed;
                right: 22px;
                bottom: 78px;
                z-index: 999995;
                display: flex;
                flex-direction: column;
                gap: 8px;
                pointer-events: none;
                max-width: 420px;
            }
            .lue-toast {
                pointer-events: auto;
                display: flex;
                align-items: flex-start;
                gap: 10px;
                padding: 11px 14px;
                border-radius: 12px;
                background: var(--lue-bg);
                backdrop-filter: blur(16px);
                border: 1px solid var(--lue-border);
                box-shadow: var(--lue-shadow);
                color: var(--lue-text);
                font-size: 12.5px;
                font-weight: 500;
                line-height: 1.4;
                border-left: 4px solid var(--lue-brand);
            }
            .lue-toast.lue-toast-success { border-left-color: var(--lue-success); }
            .lue-toast.lue-toast-warn { border-left-color: var(--lue-warn); }
            .lue-toast.lue-toast-error { border-left-color: var(--lue-danger); }

            /* 4-Tab Control Hub Modal */
            #lue-hub-backdrop {
                position: fixed;
                inset: 0;
                z-index: 999992;
                background: rgba(2, 6, 23, 0.56);
                backdrop-filter: blur(6px);
                display: flex;
                align-items: center;
                justify-content: center;
                padding: 20px;
            }
            .lue-hub-modal {
                width: min(860px, 95vw);
                max-height: 86vh;
                display: flex;
                flex-direction: column;
                background: var(--lue-bg);
                border: 1px solid var(--lue-border);
                border-radius: 18px;
                box-shadow: var(--lue-shadow);
                color: var(--lue-text);
                overflow: hidden;
            }
            .lue-hub-header {
                display: flex;
                align-items: center;
                justify-content: space-between;
                padding: 15px 20px;
                border-bottom: 1px solid var(--lue-border);
            }
            .lue-hub-title-wrap {
                display: flex;
                align-items: center;
                gap: 11px;
            }
            .lue-hub-logo {
                width: 34px;
                height: 34px;
                border-radius: 9px;
                background: linear-gradient(135deg, #0a66c2, #38bdf8);
                color: #ffffff;
                display: flex;
                align-items: center;
                justify-content: center;
                font-weight: 900;
                font-size: 16px;
                letter-spacing: -0.5px;
            }
            .lue-hub-title { font-size: 15.5px; font-weight: 800; margin: 0; color: var(--lue-text); }
            .lue-hub-sub { font-size: 11.5px; color: var(--lue-text-muted); margin-top: 1px; }
            .lue-icon-btn {
                width: 32px;
                height: 32px;
                border-radius: 8px;
                border: 1px solid var(--lue-border);
                background: var(--lue-bg-elev);
                color: var(--lue-text-muted);
                display: inline-flex;
                align-items: center;
                justify-content: center;
                cursor: pointer;
            }
            .lue-icon-btn:hover { color: var(--lue-text); border-color: var(--lue-brand); }

            .lue-tabs {
                display: flex;
                gap: 4px;
                padding: 8px 20px 0 20px;
                border-bottom: 1px solid var(--lue-border);
                background: var(--lue-bg-elev);
            }
            .lue-tab {
                display: inline-flex;
                align-items: center;
                gap: 6px;
                padding: 9px 14px;
                border: none;
                border-bottom: 2.5px solid transparent;
                background: transparent;
                color: var(--lue-text-muted);
                font-size: 12.5px;
                font-weight: 600;
                cursor: pointer;
            }
            .lue-tab.lue-active {
                color: var(--lue-brand);
                border-bottom-color: var(--lue-brand);
            }
            .lue-hub-body {
                padding: 18px 20px;
                overflow-y: auto;
                flex: 1;
            }
            .lue-section-card {
                background: var(--lue-bg-elev);
                border: 1px solid var(--lue-border);
                border-radius: 12px;
                padding: 14px 16px;
                margin-bottom: 14px;
            }
            .lue-section-heading {
                font-size: 12px;
                font-weight: 700;
                text-transform: uppercase;
                letter-spacing: 0.5px;
                color: var(--lue-text-muted);
                margin: 0 0 10px 0;
            }
            .lue-action-grid {
                display: grid;
                grid-template-columns: repeat(4, 1fr);
                gap: 10px;
            }
            .lue-format-card {
                display: flex;
                flex-direction: column;
                align-items: flex-start;
                gap: 5px;
                padding: 13px;
                border-radius: 11px;
                border: 1px solid var(--lue-border);
                background: var(--lue-bg);
                color: var(--lue-text);
                cursor: pointer;
                text-align: left;
                transition: border-color 0.15s ease, transform 0.12s ease;
            }
            .lue-format-card:hover { border-color: var(--lue-brand); transform: translateY(-2px); }
            .lue-format-card-title { font-size: 13px; font-weight: 700; }
            .lue-format-card-desc { font-size: 11px; color: var(--lue-text-muted); line-height: 1.35; }
            .lue-row {
                display: flex;
                align-items: center;
                justify-content: space-between;
                gap: 12px;
                padding: 8px 0;
                border-bottom: 1px solid var(--lue-border);
            }
            .lue-row:last-child { border-bottom: none; padding-bottom: 0; }
            .lue-row-label { font-size: 13px; font-weight: 600; color: var(--lue-text); }
            .lue-row-hint { font-size: 11.5px; color: var(--lue-text-muted); margin-top: 2px; }
            .lue-select, .lue-input {
                height: 32px;
                padding: 0 10px;
                border-radius: 8px;
                border: 1px solid var(--lue-border);
                background: var(--lue-bg);
                color: var(--lue-text);
                font-size: 12.5px;
                outline: none;
            }
            .lue-select:focus, .lue-input:focus { border-color: var(--lue-brand); }
            .lue-btn {
                display: inline-flex;
                align-items: center;
                gap: 6px;
                height: 32px;
                padding: 0 12px;
                border-radius: 8px;
                border: 1px solid var(--lue-border);
                background: var(--lue-bg);
                color: var(--lue-text);
                font-size: 12px;
                font-weight: 600;
                cursor: pointer;
            }
            .lue-btn:hover { border-color: var(--lue-brand); color: var(--lue-brand); }
            .lue-btn-primary {
                background: #0a66c2;
                border-color: #0a66c2;
                color: #ffffff;
            }
            .lue-btn-primary:hover { background: #004182; border-color: #004182; color: #ffffff; }
            .lue-btn-danger:hover { border-color: var(--lue-danger); color: var(--lue-danger); }
            .lue-seg {
                display: inline-flex;
                align-items: center;
                gap: 2px;
                padding: 3px;
                border-radius: 9px;
                border: 1px solid var(--lue-border);
                background: var(--lue-bg);
            }
            .lue-seg-btn {
                height: 26px;
                padding: 0 11px;
                border: none;
                border-radius: 6px;
                background: transparent;
                color: var(--lue-text-muted);
                font-size: 12px;
                font-weight: 600;
                cursor: pointer;
                white-space: nowrap;
                transition: background 0.14s ease, color 0.14s ease;
            }
            .lue-seg-btn:hover { color: var(--lue-text); }
            .lue-seg-btn.lue-active {
                background: #0a66c2;
                color: #ffffff;
            }
            .lue-vault-item {
                display: flex;
                align-items: center;
                gap: 10px;
                padding: 10px 12px;
                border-radius: 10px;
                border: 1px solid var(--lue-border);
                background: var(--lue-bg);
                margin-bottom: 8px;
            }
            .lue-pill {
                display: inline-flex;
                align-items: center;
                padding: 2px 8px;
                border-radius: 999px;
                font-size: 10.5px;
                font-weight: 700;
                background: var(--lue-brand-soft);
                color: var(--lue-brand);
            }
            .lue-pill-job { background: rgba(16, 185, 129, 0.14); color: var(--lue-success); }
            .lue-dossier-bar {
                display: flex;
                align-items: center;
                justify-content: space-between;
                flex-wrap: wrap;
                gap: 8px;
                padding: 10px 14px;
                border-radius: 10px;
                background: var(--lue-brand-soft);
                border: 1px solid var(--lue-brand);
                margin-bottom: 12px;
            }
            .lue-diag-pre {
                font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
                font-size: 11.5px;
                background: var(--lue-bg);
                border: 1px solid var(--lue-border);
                border-radius: 8px;
                padding: 12px;
                white-space: pre-wrap;
                word-break: break-word;
                color: var(--lue-text);
                margin: 0;
            }
        `;
        if (typeof GM_addStyle === 'function') {
            GM_addStyle(css);
        } else if (document.head) {
            const st = document.createElement('style');
            st.textContent = css;
            document.head.appendChild(st);
        }
    }

    function showToast(message, type = 'info', durationMs = 4000) {
        if (IS_TEST_ENV || !document.body) return;
        injectUiStyles();
        if (!toastRootEl || !document.contains(toastRootEl)) {
            toastRootEl = el('div', { id: 'lue-toast-root' });
            document.body.appendChild(toastRootEl);
        }
        toastRootEl.setAttribute('data-theme', resolveIsDarkTheme() ? 'dark' : 'light');

        const iconName = type === 'success' ? 'check' : (type === 'error' ? 'x' : 'sparkles');
        const toast = el('div', { className: `lue-toast lue-toast-${type}` }, [
            svgIcon(iconName, 16),
            el('div', { style: { flex: '1' }, text: message }),
        ]);
        toastRootEl.appendChild(toast);

        let timer = setTimeout(() => toast.remove(), durationMs);
        toast.addEventListener('mouseenter', () => clearTimeout(timer));
        toast.addEventListener('mouseleave', () => {
            timer = setTimeout(() => toast.remove(), 1800);
        });
    }

    function setDockBusy(busy, statusText) {
        if (!dockEl) return;
        renderDockContents(busy, statusText);
    }

    function applySavedDockPos() {
        if (!dockEl) return;
        const pos = gmGetRaw(KEYS.DOCK_POS);
        if (pos && typeof pos === 'object' && Number.isFinite(pos.right) && Number.isFinite(pos.bottom)) {
            const maxR = Math.max(12, window.innerWidth - 140);
            const maxB = Math.max(12, window.innerHeight - 60);
            dockEl.style.right = `${Math.max(12, Math.min(maxR, pos.right))}px`;
            dockEl.style.bottom = `${Math.max(12, Math.min(maxB, pos.bottom))}px`;
        }
    }

    let dockDragState = null;
    let dockDragWindowBound = false;

    function attachDockDrag(handle) {
        handle.addEventListener('mousedown', (e) => {
            if (e.button !== 0 || !dockEl) return;
            const rect = dockEl.getBoundingClientRect();
            dockDragState = {
                startX: e.clientX,
                startY: e.clientY,
                startRight: window.innerWidth - rect.right,
                startBottom: window.innerHeight - rect.bottom,
            };
            e.preventDefault();
        });

        if (!dockDragWindowBound) {
            dockDragWindowBound = true;
            window.addEventListener('mousemove', (e) => {
                if (!dockDragState || !dockEl) return;
                const dx = e.clientX - dockDragState.startX;
                const dy = e.clientY - dockDragState.startY;
                const newRight = Math.max(10, Math.min(window.innerWidth - dockEl.offsetWidth - 10, dockDragState.startRight - dx));
                const newBottom = Math.max(10, Math.min(window.innerHeight - dockEl.offsetHeight - 10, dockDragState.startBottom - dy));
                dockEl.style.right = `${Math.round(newRight)}px`;
                dockEl.style.bottom = `${Math.round(newBottom)}px`;
            });

            window.addEventListener('mouseup', () => {
                if (!dockDragState || !dockEl) return;
                dockDragState = null;
                const rect = dockEl.getBoundingClientRect();
                gmSetRaw(KEYS.DOCK_POS, {
                    right: Math.round(window.innerWidth - rect.right),
                    bottom: Math.round(window.innerHeight - rect.bottom),
                });
            });
        }
    }

    function renderDockContents(busy = isExportRunning, statusText = '') {
        if (!dockEl) return;
        const ctx = getPageContext(location.href);
        dockEl.setAttribute('data-theme', resolveIsDarkTheme() ? 'dark' : 'light');

        const shouldHide =
            CONFIG.dockVisibility === 'hidden' ||
            (CONFIG.dockVisibility === 'focused' && ctx.type === 'other');
        dockEl.classList.toggle('lue-hidden', shouldHide);
        if (shouldHide) return;

        clearChildren(dockEl);

        // Drag Grip
        const handle = el('span', { className: 'lue-drag-handle', title: t('dock_drag_tip') }, [svgIcon('grip', 13)]);
        attachDockDrag(handle);
        dockEl.appendChild(handle);

        if (busy) {
            const spinIcon = svgIcon('refresh', 14);
            spinIcon.classList.add('lue-spin');
            dockEl.appendChild(el('button', { className: 'lue-dock-primary', disabled: true }, [
                spinIcon,
                el('span', { text: t('dock_exporting') }),
            ]));
            if (statusText) {
                dockEl.appendChild(el('span', { className: 'lue-dock-status', text: statusText }));
            }
            return;
        }

        const isActiveEntity = ctx.type === 'profile' || ctx.type === 'job';

        if (isActiveEntity) {
            const labelMap = {
                pdf: ctx.type === 'profile' ? t('dock_profile_pdf') : t('dock_job_pdf'),
                markdown: ctx.type === 'profile' ? t('dock_profile_md') : t('dock_job_md'),
                json: ctx.type === 'profile' ? t('dock_profile_json') : t('dock_job_json'),
                copy: ctx.type === 'profile' ? t('dock_profile_copy') : t('dock_job_copy'),
            };
            const primaryBtn = el('button', {
                className: 'lue-dock-primary',
                type: 'button',
                title: t('dock_primary_tip', { format: CONFIG.defaultAction.toUpperCase(), depth: CONFIG.captureDepth.toUpperCase() }),
                onClick: (e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    runLiveExport(CONFIG.defaultAction);
                },
            }, [
                svgIcon(ctx.type === 'profile' ? 'user' : 'briefcase', 14),
                el('span', { text: labelMap[CONFIG.defaultAction] || t('dock_export_fallback') }),
            ]);
            dockEl.appendChild(primaryBtn);

            const quickFormats = [
                { id: 'pdf', label: t('dock_chip_pdf'), icon: 'fileText', title: t('dock_chip_pdf_tip') },
                { id: 'markdown', label: t('dock_chip_md'), icon: 'markdown', title: t('dock_chip_md_tip') },
                { id: 'json', label: t('dock_chip_json'), icon: 'code', title: t('dock_chip_json_tip') },
                { id: 'copy', label: t('dock_chip_copy'), icon: 'copy', title: t('dock_chip_copy_tip') },
            ].filter((f) => f.id !== CONFIG.defaultAction);

            for (const q of quickFormats) {
                const chip = el('button', {
                    className: 'lue-dock-chip',
                    type: 'button',
                    title: q.id === 'copy' ? `${q.title}${t('dock_chip_copy_rc_suffix')}` : q.title,
                    onClick: (e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        runLiveExport(q.id);
                    },
                }, [svgIcon(q.icon, 13), el('span', { text: q.label })]);
                if (q.id === 'copy') {
                    chip.addEventListener('contextmenu', (e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        openCopyPromptPopover(e.clientX, e.clientY, ctx.type);
                    });
                }
                dockEl.appendChild(chip);
            }
        }

        // Hub / Vault Button
        const hubBtn = el('button', {
            className: 'lue-dock-chip',
            type: 'button',
            title: t('dock_hub_tip'),
            onClick: (e) => {
                e.preventDefault();
                e.stopPropagation();
                openHubModal(isActiveEntity ? 'studio' : 'vault');
            },
        }, [
            svgIcon('layers', 13),
            el('span', { text: isActiveEntity ? t('dock_hub') : t('dock_vault') }),
            VAULT.length > 0 ? el('span', { className: 'lue-dock-badge', text: String(VAULT.length) }) : null,
        ]);
        dockEl.appendChild(hubBtn);
    }

    let promptPopoverEl = null;

    function closeCopyPromptPopover() {
        if (promptPopoverEl && promptPopoverEl.parentNode) promptPopoverEl.remove();
        promptPopoverEl = null;
    }

    function openCopyPromptPopover(x, y, pageType) {
        if (IS_TEST_ENV || !document.body) return;
        closeCopyPromptPopover();
        injectUiStyles();

        const presets = Object.values(AI_PROMPT_PRESETS).filter(
            (pr) => pr.scope === 'both' || pr.scope === pageType
        );
        promptPopoverEl = el('div', {
            id: 'lue-prompt-menu',
            'data-theme': resolveIsDarkTheme() ? 'dark' : 'light',
        }, [
            el('div', { className: 'lue-prompt-menu-head', text: t('popover_copy_prompt_title') }),
            ...presets.map((pr) => el('button', {
                className: 'lue-prompt-menu-item',
                onClick: () => {
                    closeCopyPromptPopover();
                    runLiveExport('copy', { promptPreset: pr.id });
                },
            }, [
                el('span', { text: pr.labelKey ? t(pr.labelKey) : pr.label }),
                CONFIG.copyPromptPreset === pr.id ? svgIcon('check', 13) : null,
            ])),
        ]);
        document.body.appendChild(promptPopoverEl);

        const rect = promptPopoverEl.getBoundingClientRect();
        const left = Math.max(12, Math.min(window.innerWidth - rect.width - 12, x - rect.width + 20));
        const top = Math.max(12, Math.min(window.innerHeight - rect.height - 12, y - rect.height - 10));
        promptPopoverEl.style.left = `${Math.round(left)}px`;
        promptPopoverEl.style.top = `${Math.round(top)}px`;

        const dismiss = (ev) => {
            if (promptPopoverEl && !promptPopoverEl.contains(ev.target)) {
                closeCopyPromptPopover();
                document.removeEventListener('mousedown', dismiss, true);
            }
        };
        setTimeout(() => document.addEventListener('mousedown', dismiss, true), 0);
    }

    function ensureDockMounted() {
        if (IS_TEST_ENV || !document.body) return;
        injectUiStyles();
        if (!dockEl || !document.contains(dockEl)) {
            dockEl = el('div', { id: 'lue-dock-root' });
            document.body.appendChild(dockEl);
            applySavedDockPos();
        }
        renderDockContents();
    }

    /* ----- 4-Tab Export Hub Modal ----- */

    function closeHubModal() {
        if (hubBackdropEl && hubBackdropEl.parentNode) {
            hubBackdropEl.remove();
        }
        hubBackdropEl = null;
    }

    function openHubModal(tab = activeHubTab) {
        if (IS_TEST_ENV || !document.body) return;
        injectUiStyles();
        activeHubTab = tab;
        if (!hubBackdropEl || !document.contains(hubBackdropEl)) {
            hubBackdropEl = el('div', {
                id: 'lue-hub-backdrop',
                onClick: (e) => {
                    if (e.target === hubBackdropEl) closeHubModal();
                },
            });
            document.body.appendChild(hubBackdropEl);
        }
        renderHubModal();
    }

    function renderHubModal() {
        if (!hubBackdropEl) return;
        hubBackdropEl.setAttribute('data-theme', resolveIsDarkTheme() ? 'dark' : 'light');
        clearChildren(hubBackdropEl);

        const modal = el('div', { className: 'lue-hub-modal', role: 'dialog', 'aria-label': t('hub_aria_label') });

        // Header
        modal.appendChild(el('div', { className: 'lue-hub-header' }, [
            el('div', { className: 'lue-hub-title-wrap' }, [
                el('div', { className: 'lue-hub-logo', text: 'in' }),
                el('div', null, [
                    el('h2', { className: 'lue-hub-title', text: t('hub_title') }),
                    el('div', { className: 'lue-hub-sub', text: t('hub_subtitle', { version: VERSION }) }),
                ]),
            ]),
            el('button', { className: 'lue-icon-btn', title: t('hub_close_tip'), onClick: closeHubModal }, [svgIcon('x', 16)]),
        ]));

        // Tabs
        const tabs = [
            { id: 'studio', label: t('tab_studio'), icon: 'sparkles' },
            { id: 'vault', label: t('tab_vault', { count: VAULT.length }), icon: 'archive' },
            { id: 'settings', label: t('tab_settings'), icon: 'sliders' },
            { id: 'diagnostics', label: t('tab_diagnostics'), icon: 'activity' },
        ];
        const tabBar = el('div', { className: 'lue-tabs' });
        for (const tab of tabs) {
            tabBar.appendChild(el('button', {
                className: activeHubTab === tab.id ? 'lue-tab lue-active' : 'lue-tab',
                onClick: () => {
                    activeHubTab = tab.id;
                    renderHubModal();
                },
            }, [svgIcon(tab.icon, 14), el('span', { text: tab.label })]));
        }
        modal.appendChild(tabBar);

        const body = el('div', { className: 'lue-hub-body' });
        if (activeHubTab === 'studio') renderStudioTab(body);
        else if (activeHubTab === 'vault') renderVaultTab(body);
        else if (activeHubTab === 'settings') renderSettingsTab(body);
        else renderDiagnosticsTab(body);
        modal.appendChild(body);

        hubBackdropEl.appendChild(modal);
    }

    function renderStudioTab(body) {
        const ctx = getPageContext(location.href);
        const stack = detectLinkedInStack(document);

        // Context Banner
        const ctxCard = el('div', { className: 'lue-section-card' }, [
            el('div', { className: 'lue-section-heading', text: t('studio_page_heading') }),
            el('div', { style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' } }, [
                el('div', null, [
                    el('div', {
                        style: { fontSize: '14px', fontWeight: '700' },
                        text: ctx.type === 'profile'
                            ? t('studio_page_profile', { vanity: ctx.vanity })
                            : (ctx.type === 'job' ? t('studio_page_job', { jobId: ctx.jobId || t('studio_page_job_active_pane') }) : t('studio_page_other')),
                    }),
                    el('div', {
                        className: 'lue-row-hint',
                        text: ctx.type === 'other'
                            ? t('studio_page_other_hint')
                            : t('studio_page_active_hint', { stack, depth: CONFIG.captureDepth.toUpperCase() }),
                    }),
                ]),
                el('span', {
                    className: ctx.type === 'job' ? 'lue-pill lue-pill-job' : 'lue-pill',
                    text: ctx.type === 'profile' ? t('studio_pill_profile') : (ctx.type === 'job' ? t('studio_pill_job') : t('studio_pill_standby')),
                }),
            ]),
        ]);
        body.appendChild(ctxCard);

        // Quick Controls (Depth + AI Prompt Preset)
        const ctrlCard = el('div', { className: 'lue-section-card' }, [
            el('div', { className: 'lue-section-heading', text: t('studio_cfg_heading') }),
            el('div', { className: 'lue-row' }, [
                el('div', null, [
                    el('div', { className: 'lue-row-label', text: t('studio_depth_label') }),
                    el('div', { className: 'lue-row-hint', text: t('studio_depth_hint') }),
                ]),
                (() => {
                    const sel = el('select', {
                        className: 'lue-select',
                        onChange: (e) => {
                            saveConfig({ captureDepth: e.target.value });
                            renderDockContents();
                        },
                    }, [
                        el('option', { value: 'deep', text: t('studio_depth_deep'), selected: CONFIG.captureDepth === 'deep' }),
                        el('option', { value: 'fast', text: t('studio_depth_fast'), selected: CONFIG.captureDepth === 'fast' }),
                    ]);
                    return sel;
                })(),
            ]),
            el('div', { className: 'lue-row' }, [
                el('div', null, [
                    el('div', { className: 'lue-row-label', text: t('studio_prompt_label') }),
                    el('div', { className: 'lue-row-hint', text: t('studio_prompt_hint') }),
                ]),
                (() => {
                    const sel = el('select', {
                        className: 'lue-select',
                        onChange: (e) => saveConfig({ aiPromptPreset: e.target.value, copyPromptPreset: e.target.value }),
                    });
                    for (const preset of Object.values(AI_PROMPT_PRESETS)) {
                        if (preset.scope === 'dossier') continue;
                        sel.appendChild(el('option', {
                            value: preset.id,
                            text: preset.labelKey ? t(preset.labelKey) : preset.label,
                            selected: CONFIG.aiPromptPreset === preset.id,
                        }));
                    }
                    return sel;
                })(),
            ]),
        ]);
        body.appendChild(ctrlCard);

        // 4 Output Format Action Cards
        const formats = [
            {
                id: 'pdf',
                icon: 'fileText',
                title: t('studio_fmt_pdf_title'),
                desc: t('studio_fmt_pdf_desc'),
            },
            {
                id: 'markdown',
                icon: 'markdown',
                title: t('studio_fmt_md_title'),
                desc: t('studio_fmt_md_desc'),
            },
            {
                id: 'json',
                icon: 'code',
                title: t('studio_fmt_json_title'),
                desc: t('studio_fmt_json_desc'),
            },
            {
                id: 'copy',
                icon: 'copy',
                title: t('studio_fmt_copy_title'),
                desc: t('studio_fmt_copy_desc'),
            },
        ];

        const grid = el('div', { className: 'lue-action-grid' });
        for (const f of formats) {
            grid.appendChild(el('button', {
                className: 'lue-format-card',
                disabled: ctx.type === 'other',
                style: ctx.type === 'other' ? { opacity: '0.5', cursor: 'not-allowed' } : null,
                onClick: () => {
                    closeHubModal();
                    runLiveExport(f.id);
                },
            }, [
                svgIcon(f.icon, 20),
                el('div', { className: 'lue-format-card-title', text: f.title }),
                el('div', { className: 'lue-format-card-desc', text: f.desc }),
            ]));
        }
        body.appendChild(el('div', { className: 'lue-section-card' }, [
            el('div', { className: 'lue-section-heading', text: t('studio_engines_heading') }),
            grid,
        ]));

        // Last capture snapshot
        if (lastExportTelemetry) {
            body.appendChild(el('div', { className: 'lue-section-card' }, [
                el('div', { className: 'lue-section-heading', text: t('studio_last_heading') }),
                el('div', {
                    className: 'lue-row-hint',
                    text: t('studio_last_summary', {
                        label: lastExportTelemetry.entityLabel,
                        format: lastExportTelemetry.format.toUpperCase(),
                        chars: lastExportTelemetry.chars.toLocaleString(),
                        tokens: lastExportTelemetry.tokens.toLocaleString(),
                        ms: lastExportTelemetry.elapsedMs,
                    }),
                }),
            ]));
        }
    }

    function renderVaultTab(body) {
        // Multi-Entity Dossier Action Bar when items are selected
        const selectedRecords = VAULT.filter((r) => vaultSelectedIds.has(r.id));
        if (selectedRecords.length > 0) {
            const jobsCnt = selectedRecords.filter((r) => r.entityType === 'job').length;
            const profCnt = selectedRecords.filter((r) => r.entityType === 'profile').length;
            body.appendChild(el('div', { className: 'lue-dossier-bar' }, [
                el('div', {
                    style: { fontSize: '12.5px', fontWeight: '700' },
                    text: t('vault_dossier_summary', { total: selectedRecords.length, jobs: jobsCnt, profiles: profCnt }),
                }),
                el('div', { style: { display: 'flex', gap: '6px', flexWrap: 'wrap' } }, [
                    el('button', { className: 'lue-btn lue-btn-primary', onClick: () => exportBundledDossier(selectedRecords, 'copy') }, [svgIcon('copy', 13), t('vault_dossier_copy')]),
                    el('button', { className: 'lue-btn', onClick: () => exportBundledDossier(selectedRecords, 'markdown') }, [svgIcon('markdown', 13), t('vault_dossier_md')]),
                    el('button', { className: 'lue-btn', onClick: () => exportBundledDossier(selectedRecords, 'pdf') }, [svgIcon('fileText', 13), t('vault_dossier_pdf')]),
                    el('button', { className: 'lue-btn', onClick: () => exportBundledDossier(selectedRecords, 'json') }, [svgIcon('code', 13), t('vault_dossier_json')]),
                    el('button', {
                        className: 'lue-btn',
                        onClick: () => {
                            vaultSelectedIds.clear();
                            renderHubModal();
                        },
                    }, [t('vault_clear')]),
                ]),
            ]));
        }

        // Toolbar: Search + Filter + CSV/Backup
        const toolbar = el('div', { style: { display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '12px', alignItems: 'center' } }, [
            el('input', {
                className: 'lue-input',
                type: 'text',
                placeholder: t('vault_search_placeholder'),
                value: vaultSearchQuery,
                style: { flex: '1', minWidth: '180px' },
                onInput: (e) => {
                    vaultSearchQuery = e.target.value;
                    renderHubModal();
                },
            }),
            el('select', {
                className: 'lue-select',
                onChange: (e) => {
                    vaultFilterType = e.target.value;
                    renderHubModal();
                },
            }, [
                el('option', { value: 'all', text: t('vault_filter_all', { count: VAULT.length }), selected: vaultFilterType === 'all' }),
                el('option', { value: 'profile', text: t('vault_filter_profiles', { count: VAULT.filter((x) => x.entityType === 'profile').length }), selected: vaultFilterType === 'profile' }),
                el('option', { value: 'job', text: t('vault_filter_jobs', { count: VAULT.filter((x) => x.entityType === 'job').length }), selected: vaultFilterType === 'job' }),
            ]),
            el('button', {
                className: 'lue-btn',
                title: t('vault_btn_csv_tip'),
                onClick: () => {
                    if (VAULT.length === 0) return showToast(t('toast_vault_empty'), 'warn', 2400);
                    const csv = exportVaultToCsv(VAULT);
                    downloadTextFile(`LinkedIn-Vault-Summary-${new Date().toISOString().slice(0, 10)}.csv`, csv, 'text/csv;charset=utf-8');
                    showToast(t('toast_vault_csv_exported', { count: VAULT.length }), 'success', 3200);
                },
            }, [svgIcon('download', 13), t('vault_btn_csv')]),
            el('button', {
                className: 'lue-btn',
                title: t('vault_btn_backup_tip'),
                onClick: () => {
                    const backup = JSON.stringify({ version: VERSION, exportedAt: new Date().toISOString(), vault: VAULT }, null, 2);
                    downloadTextFile(`LinkedIn-Vault-Backup-${new Date().toISOString().slice(0, 10)}.json`, backup, 'application/json;charset=utf-8');
                    showToast(t('toast_vault_backup_saved', { count: VAULT.length }), 'success', 3200);
                },
            }, [svgIcon('download', 13), t('vault_btn_backup')]),
            el('button', {
                className: 'lue-btn',
                title: t('vault_btn_import_tip'),
                onClick: () => {
                    const input = document.createElement('input');
                    input.type = 'file';
                    input.accept = '.json,application/json';
                    input.onchange = () => {
                        const file = input.files && input.files[0];
                        if (!file) return;
                        const reader = new FileReader();
                        reader.onload = () => {
                            try {
                                const parsed = JSON.parse(String(reader.result || '{}'));
                                const incoming = Array.isArray(parsed) ? parsed : (Array.isArray(parsed.vault) ? parsed.vault : parsed.records);
                                if (!Array.isArray(incoming)) throw new Error(t('err_invalid_backup'));
                                let added = 0;
                                for (const item of incoming) {
                                    if (item && item.id && item.entityType) {
                                        upsertVaultRecord(item);
                                        added++;
                                    }
                                }
                                renderHubModal();
                                renderDockContents();
                                showToast(t('toast_vault_imported', { count: added }), 'success', 3400);
                            } catch (err) {
                                showToast(t('toast_vault_import_failed', { error: err.message }), 'error', 4200);
                            }
                        };
                        reader.readAsText(file);
                    };
                    input.click();
                },
            }, [svgIcon('upload', 13), t('vault_btn_import')]),
        ]);
        body.appendChild(toolbar);

        // Filter items
        const q = vaultSearchQuery.trim().toLowerCase();
        const filtered = VAULT.filter((r) => {
            if (vaultFilterType !== 'all' && r.entityType !== vaultFilterType) return false;
            if (!q) return true;
            const hay = r.entityType === 'profile'
                ? `${r.profile?.fullName || ''} ${r.profile?.headline || ''} ${r.profile?.location || ''} ${r.analytics?.currentCompany || ''} ${(r.profile?.skills || []).map((s) => s.name).join(' ')}`
                : `${r.job?.title || ''} ${r.job?.company || ''} ${r.job?.location || ''} ${(r.analytics?.detectedTools || []).join(' ')}`;
            return hay.toLowerCase().includes(q);
        });

        if (filtered.length === 0) {
            body.appendChild(el('div', { className: 'lue-section-card', style: { textAlign: 'center', padding: '28px 16px' } }, [
                el('div', { style: { fontWeight: '700', marginBottom: '6px' }, text: VAULT.length === 0 ? t('vault_empty_title') : t('vault_no_match_title') }),
                el('div', { className: 'lue-row-hint', text: t('vault_empty_hint') }),
            ]));
            return;
        }

        for (const r of filtered) {
            const isJob = r.entityType === 'job';
            const titleText = isJob ? `${r.job?.title || t('vault_default_job')} — ${r.job?.company || ''}` : (r.profile?.fullName || t('vault_default_profile'));
            const subText = isJob
                ? [r.job?.location, r.job?.workplaceType, r.analytics?.salaryDetected !== 'Not disclosed' ? r.analytics?.salaryDetected : '', (r.capturedAt || '').slice(0, 10)].filter(Boolean).join(' · ')
                : [r.profile?.headline, r.analytics ? t('vault_profile_stats', { years: r.analytics.netExperienceYears, skills: r.analytics.totalSkills }) : '', (r.capturedAt || '').slice(0, 10)].filter(Boolean).join(' · ');

            const cb = el('input', {
                type: 'checkbox',
                checked: vaultSelectedIds.has(r.id),
                onChange: (e) => {
                    if (e.target.checked) vaultSelectedIds.add(r.id);
                    else vaultSelectedIds.delete(r.id);
                    renderHubModal();
                },
            });

            const itemRow = el('div', { className: 'lue-vault-item' }, [
                cb,
                el('span', { className: isJob ? 'lue-pill lue-pill-job' : 'lue-pill', text: isJob ? t('vault_pill_job') : t('vault_pill_profile') }),
                el('div', { style: { flex: '1', minWidth: '0' } }, [
                    el('div', { style: { fontWeight: '700', fontSize: '13px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }, text: titleText }),
                    el('div', { className: 'lue-row-hint', style: { overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }, text: subText }),
                ]),
                el('div', { style: { display: 'flex', gap: '4px', flexShrink: '0' } }, [
                    el('button', {
                        className: 'lue-btn',
                        title: t('vault_act_copy_ai_tip'),
                        onClick: async () => {
                            const res = await deliverRecord(r, 'copy');
                            showToast(t('toast_vault_item_copied', { title: titleText, tokens: res.tokens.toLocaleString() }), 'success', 3400);
                        },
                    }, [svgIcon('copy', 12), t('vault_act_copy_ai_label')]),
                    el('button', {
                        className: 'lue-btn',
                        title: t('vault_act_md_tip'),
                        onClick: async () => {
                            const res = await deliverRecord(r, 'markdown');
                            showToast(t('toast_vault_item_downloaded', { filename: res.filename }), 'success', 3000);
                        },
                    }, [t('dock_chip_md')]),
                    el('button', {
                        className: 'lue-btn',
                        title: t('vault_act_pdf_tip'),
                        onClick: () => deliverRecord(r, 'pdf'),
                    }, [t('dock_chip_pdf')]),
                    el('button', {
                        className: 'lue-btn',
                        title: t('vault_act_json_tip'),
                        onClick: () => deliverRecord(r, 'json'),
                    }, [t('dock_chip_json')]),
                    el('button', {
                        className: 'lue-icon-btn lue-btn-danger',
                        title: t('vault_act_remove_tip'),
                        onClick: () => {
                            vaultSelectedIds.delete(r.id);
                            removeVaultRecords([r.id]);
                            renderHubModal();
                            renderDockContents();
                        },
                    }, [svgIcon('trash', 13)]),
                ]),
            ]);
            body.appendChild(itemRow);
        }
    }

    function renderSettingsTab(body) {
        const makeToggleRow = (key, label, hint) => el('div', { className: 'lue-row' }, [
            el('div', null, [
                el('div', { className: 'lue-row-label', text: label }),
                hint ? el('div', { className: 'lue-row-hint', text: hint }) : null,
            ]),
            el('input', {
                type: 'checkbox',
                checked: Boolean(CONFIG[key]),
                style: { width: '17px', height: '17px', cursor: 'pointer' },
                onChange: (e) => {
                    saveConfig({ [key]: e.target.checked });
                    uiRefreshAll();
                },
            }),
        ]);

        const makeSelectRow = (key, label, hint, options) => el('div', { className: 'lue-row' }, [
            el('div', null, [
                el('div', { className: 'lue-row-label', text: label }),
                hint ? el('div', { className: 'lue-row-hint', text: hint }) : null,
            ]),
            el('select', {
                className: 'lue-select',
                onChange: (e) => {
                    saveConfig({ [key]: e.target.value });
                    uiRefreshAll();
                },
            }, options.map(([val, text]) => el('option', { value: val, text, selected: CONFIG[key] === val }))),
        ]);

        const activeLangLabel = resolveUiLocale() === 'zh' ? t('lang_zh') : t('lang_en');
        const langSeg = el('div', { className: 'lue-seg', role: 'group', 'aria-label': t('lang_label') }, [
            { val: 'auto', text: t('lang_auto') },
            { val: 'en', text: t('lang_en') },
            { val: 'zh', text: t('lang_zh') },
        ].map((opt) => el('button', {
            type: 'button',
            className: CONFIG.uiLang === opt.val ? 'lue-seg-btn lue-active' : 'lue-seg-btn',
            text: opt.text,
            onClick: () => {
                saveConfig({ uiLang: opt.val });
                lastResolvedLocale = resolveUiLocale();
                registerMenuCommands();
                uiRefreshAll();
            },
        })));

        body.appendChild(el('div', { className: 'lue-section-card' }, [
            el('div', { className: 'lue-section-heading', text: t('settings_sec_interface') }),
            el('div', { className: 'lue-row' }, [
                el('div', null, [
                    el('div', { className: 'lue-row-label', text: t('lang_label') }),
                    el('div', { className: 'lue-row-hint', text: t('lang_hint', { active: activeLangLabel }) }),
                ]),
                langSeg,
            ]),
            makeSelectRow('theme', t('settings_theme_label'), t('settings_theme_hint'), [
                ['auto', t('settings_theme_auto')],
                ['light', t('settings_theme_light')],
                ['dark', t('settings_theme_dark')],
            ]),
            makeSelectRow('dockVisibility', t('settings_dock_label'), t('settings_dock_hint'), [
                ['smart', t('settings_dock_smart')],
                ['focused', t('settings_dock_focused')],
                ['always', t('settings_dock_always')],
                ['hidden', t('settings_dock_hidden')],
            ]),
        ]));

        body.appendChild(el('div', { className: 'lue-section-card' }, [
            el('div', { className: 'lue-section-heading', text: t('settings_sec_capture') }),
            makeSelectRow('defaultAction', t('settings_default_action_label'), t('settings_default_action_hint'), [
                ['pdf', t('settings_action_pdf')],
                ['markdown', t('settings_action_md')],
                ['json', t('settings_action_json')],
                ['copy', t('settings_action_copy')],
            ]),
            makeToggleRow('autoScrollHydrate', t('settings_hydrate_label'), t('settings_hydrate_hint')),
            makeToggleRow('captureContactInfo', t('settings_contact_label'), t('settings_contact_hint')),
            makeToggleRow('enrichTruncatedSections', t('settings_enrich_label'), t('settings_enrich_hint')),
            makeToggleRow('includeActivity', t('settings_activity_label'), t('settings_activity_hint')),
            makeToggleRow('includeInterests', t('settings_interests_label'), t('settings_interests_hint')),
            makeToggleRow('includeCompanyAbout', t('settings_company_about_label'), t('settings_company_about_hint')),
        ]));

        body.appendChild(el('div', { className: 'lue-section-card' }, [
            el('div', { className: 'lue-section-heading', text: t('settings_sec_ai') }),
            makeToggleRow('includeAnalytics', t('settings_analytics_label'), t('settings_analytics_hint')),
            makeToggleRow('includeCompletenessAudit', t('settings_audit_label'), t('settings_audit_hint')),
            makeToggleRow('includeYamlFrontmatter', t('settings_yaml_label'), t('settings_yaml_hint')),
            makeSelectRow('pdfPaperSize', t('settings_paper_label'), t('settings_paper_hint'), [
                ['A4', t('settings_paper_a4')],
                ['Letter', t('settings_paper_letter')],
            ]),
            makeSelectRow('pdfDensity', t('settings_density_label'), t('settings_density_hint'), [
                ['executive', t('settings_density_exec')],
                ['compact', t('settings_density_compact')],
                ['spacious', t('settings_density_spacious')],
            ]),
            makeSelectRow('filenamePattern', t('settings_filename_label'), t('settings_filename_hint'), [
                ['typed', t('settings_filename_typed')],
                ['classic', t('settings_filename_classic')],
                ['date_first', t('settings_filename_date')],
            ]),
        ]));

        body.appendChild(el('div', { className: 'lue-section-card' }, [
            el('div', { className: 'lue-section-heading', text: t('settings_sec_vault') }),
            makeToggleRow('autoSaveVault', t('settings_autosave_label'), t('settings_autosave_hint')),
            makeToggleRow('enableHotkeys', t('settings_hotkeys_label'), t('settings_hotkeys_hint')),
            makeToggleRow('showTokenEstimate', t('settings_tokens_label'), t('settings_tokens_hint')),
            el('div', { className: 'lue-row' }, [
                el('div', null, [
                    el('div', { className: 'lue-row-label', text: t('settings_reset_label') }),
                    el('div', { className: 'lue-row-hint', text: t('settings_reset_hint') }),
                ]),
                el('button', {
                    className: 'lue-btn lue-btn-danger',
                    onClick: () => {
                        CONFIG = sanitizeConfig(DEFAULT_CONFIG);
                        gmSetRaw(KEYS.CONFIG, CONFIG);
                        lastResolvedLocale = resolveUiLocale();
                        registerMenuCommands();
                        uiRefreshAll();
                        showToast(t('toast_settings_reset'), 'info', 2800);
                    },
                }, [t('settings_reset_btn')]),
            ]),
        ]));
    }

    function renderDiagnosticsTab(body) {
        const ctx = getPageContext(location.href);
        const cbRemaining = Math.max(0, Math.ceil((VOYAGER_STORE.circuitBreakerUntil - Date.now()) / 1000));
        const diagObj = {
            version: VERSION,
            schemaVersion: SCHEMA_VERSION,
            uiLangPref: CONFIG.uiLang,
            platformLocaleDetected: detectPlatformLocale() || 'none',
            uiLocaleResolved: resolveUiLocale(),
            exportLocalePolicy: 'content-driven',
            pageContext: ctx,
            detectedStack: detectLinkedInStack(document),
            themeResolved: resolveIsDarkTheme() ? 'dark' : 'light',
            csrfCookiePresent: Boolean(getCsrfToken()),
            circuitBreaker: cbRemaining > 0 ? `COOLDOWN (${cbRemaining}s remaining, last HTTP ${VOYAGER_STORE.lastRateLimitStatus})` : 'HEALTHY (GREEN)',
            passiveSniffer: {
                interceptedResponses: VOYAGER_STORE.snifferStats.interceptedResponses,
                embeddedPayloads: VOYAGER_STORE.snifferStats.embeddedPayloads,
                entitiesIndexed: VOYAGER_STORE.snifferStats.entitiesIndexed,
                blockedStrayNavigations: VOYAGER_STORE.snifferStats.blockedStrayNavigations,
                cachedProfiles: VOYAGER_STORE.profilesByVanity.size,
                cachedJobs: VOYAGER_STORE.jobsById.size,
                observedDecorations: VOYAGER_STORE.liveDecorationIds.size,
                lastSignalAt: VOYAGER_STORE.snifferStats.lastSignalAt,
            },
            vault: {
                totalRecords: VAULT.length,
                profiles: VAULT.filter((x) => x.entityType === 'profile').length,
                jobs: VAULT.filter((x) => x.entityType === 'job').length,
            },
            lifetimeStats: STATS,
            lastExport: lastExportTelemetry,
        };
        const diagJson = JSON.stringify(diagObj, null, 2);

        body.appendChild(el('div', { className: 'lue-section-card' }, [
            el('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' } }, [
                el('div', { className: 'lue-section-heading', style: { margin: '0' }, text: t('diag_heading') }),
                el('div', { style: { display: 'flex', gap: '6px' } }, [
                    el('button', {
                        className: 'lue-btn',
                        onClick: () => {
                            scanEmbeddedStores(document, location.href);
                            renderHubModal();
                            showToast(t('toast_ssr_rescanned'), 'info', 2400);
                        },
                    }, [svgIcon('refresh', 13), t('diag_rescan_btn')]),
                    el('button', {
                        className: 'lue-btn lue-btn-primary',
                        onClick: async () => {
                            await copyTextToClipboard(diagJson);
                            showToast(t('toast_diag_copied'), 'success', 2800);
                        },
                    }, [svgIcon('copy', 13), t('diag_copy_btn')]),
                ]),
            ]),
            el('pre', { className: 'lue-diag-pre', text: diagJson }),
        ]));
    }

    function uiRefreshAll() {
        if (IS_TEST_ENV) return;
        ensureDockMounted();
        if (hubBackdropEl && document.contains(hubBackdropEl)) {
            renderHubModal();
        }
    }

    /* =========================================================================
     * 10. Bootstrap, SPA Navigation Watcher, Hotkeys & Menu Commands
     * ========================================================================= */

    function installSpaNavigationWatcher() {
        if (IS_TEST_ENV || !win) return;
        let lastHref = location.href;

        const onRouteChange = () => {
            if (location.href === lastHref) return;
            lastHref = location.href;
            syncAutoLocale();
            ensureDockMounted();
            setTimeout(() => {
                syncAutoLocale();
                scanEmbeddedStores(document, location.href);
                ensureDockMounted();
            }, 600);
        };

        try {
            const origPush = history.pushState;
            history.pushState = function (...args) {
                const ret = origPush.apply(this, args);
                onRouteChange();
                return ret;
            };
            const origReplace = history.replaceState;
            history.replaceState = function (...args) {
                const ret = origReplace.apply(this, args);
                onRouteChange();
                return ret;
            };
        } catch (_) {}

        window.addEventListener('popstate', onRouteChange);
        setInterval(() => {
            if (location.href !== lastHref) onRouteChange();
            else if (document.body && (!dockEl || !document.contains(dockEl))) ensureDockMounted();
        }, 1400);
    }

    function installKeyboardShortcuts() {
        if (IS_TEST_ENV) return;
        window.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                if (promptPopoverEl) closeCopyPromptPopover();
                if (hubBackdropEl) closeHubModal();
                return;
            }
            if (!CONFIG.enableHotkeys) return;
            const target = e.target;
            if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)) {
                return;
            }
            if (!e.altKey || e.ctrlKey || e.metaKey) return;

            const key = String(e.key || '').toLowerCase();
            if (!e.shiftKey && key === 'l') {
                e.preventDefault();
                if (hubBackdropEl) closeHubModal();
                else openHubModal();
            } else if (e.shiftKey && key === 'p') {
                e.preventDefault();
                runLiveExport('pdf');
            } else if (e.shiftKey && key === 'm') {
                e.preventDefault();
                runLiveExport('markdown');
            } else if (e.shiftKey && key === 'j') {
                e.preventDefault();
                runLiveExport('json');
            } else if (e.shiftKey && key === 'c') {
                e.preventDefault();
                runLiveExport('copy');
            }
        });
    }

    let registeredMenuIds = [];
    let lastResolvedLocale = resolveUiLocale();

    function registerMenuCommands() {
        if (IS_TEST_ENV || typeof GM_registerMenuCommand !== 'function') return;
        if (typeof GM_unregisterMenuCommand === 'function' && registeredMenuIds.length > 0) {
            for (const id of registeredMenuIds) {
                try { GM_unregisterMenuCommand(id); } catch (_) {}
            }
            registeredMenuIds = [];
        } else if (typeof GM_unregisterMenuCommand !== 'function' && registeredMenuIds.length > 0) {
            return;
        }
        try {
            const cmds = [
                [t('menu_export_pdf'), () => runLiveExport('pdf')],
                [t('menu_export_md'), () => runLiveExport('markdown')],
                [t('menu_export_json'), () => runLiveExport('json')],
                [t('menu_copy_ai'), () => runLiveExport('copy')],
                [t('menu_open_hub'), () => openHubModal('studio')],
                [t('menu_check_updates'), () => checkForScriptUpdates()],
            ];
            for (const [label, fn] of cmds) {
                const id = GM_registerMenuCommand(label, fn);
                registeredMenuIds.push(id !== undefined ? id : label);
            }
        } catch (_) {}
    }

    let updateCheckInFlight = false;

    function compareSemverStrings(a, b) {
        const pa = String(a || '').replace(/^v/i, '').split('.').map((n) => parseInt(n, 10) || 0);
        const pb = String(b || '').replace(/^v/i, '').split('.').map((n) => parseInt(n, 10) || 0);
        const len = Math.max(pa.length, pb.length, 3);
        for (let i = 0; i < len; i++) {
            const va = pa[i] || 0;
            const vb = pb[i] || 0;
            if (va !== vb) return va > vb ? 1 : -1;
        }
        return 0;
    }

    function parseRemoteUserscriptVersion(sourceText) {
        if (typeof sourceText !== 'string' || !sourceText) return null;
        const match = sourceText.slice(0, 4096).match(/^\s*\/\/\s*@version\s+v?(\d+(?:\.\d+){1,3})\b/mi);
        return match ? match[1] : null;
    }

    function openUpdateUrl(url) {
        try {
            if (typeof GM_openInTab === 'function') {
                GM_openInTab(url, { active: true, insert: true, setParent: true });
                return;
            }
        } catch (_) {}
        try { window.open(url, '_blank', 'noopener,noreferrer'); } catch (_) {}
    }

    function checkForScriptUpdates() {
        if (IS_TEST_ENV) return;
        if (updateCheckInFlight) {
            showToast(t('update_checking'), 'info', 1800);
            return;
        }
        if (typeof GM_xmlhttpRequest !== 'function') {
            if (window.confirm(t('update_unsupported_confirm'))) {
                openUpdateUrl(UPDATE_HOMEPAGE_URL);
            }
            return;
        }
        updateCheckInFlight = true;
        showToast(t('update_checking'), 'info', 2200);
        try {
            GM_xmlhttpRequest({
                method: 'GET',
                url: `${UPDATE_SCRIPT_URL}?t=${Date.now()}`,
                timeout: 10000,
                headers: { 'Cache-Control': 'no-cache' },
                onload(resp) {
                    updateCheckInFlight = false;
                    const remoteVer = (resp && resp.status >= 200 && resp.status < 300)
                        ? parseRemoteUserscriptVersion(resp.responseText)
                        : null;
                    if (!remoteVer) {
                        showToast(t('update_failed'), 'error', 3600);
                        return;
                    }
                    if (compareSemverStrings(remoteVer, VERSION) > 0) {
                        showToast(t('update_available_toast', { latest: remoteVer, current: VERSION }), 'success', 5500);
                        setTimeout(() => {
                            if (window.confirm(t('update_confirm_install', { latest: remoteVer, current: VERSION }))) {
                                openUpdateUrl(UPDATE_SCRIPT_URL);
                            }
                        }, 80);
                    } else {
                        showToast(t('update_up_to_date', { ver: VERSION }), 'success', 2800);
                    }
                },
                onerror() {
                    updateCheckInFlight = false;
                    showToast(t('update_failed'), 'error', 3600);
                },
                ontimeout() {
                    updateCheckInFlight = false;
                    showToast(t('update_failed'), 'error', 3600);
                },
            });
        } catch (_) {
            updateCheckInFlight = false;
            showToast(t('update_failed'), 'error', 3600);
        }
    }

    function syncAutoLocale() {
        if (CONFIG.uiLang !== 'auto') return;
        const nextLocale = resolveUiLocale();
        if (nextLocale !== lastResolvedLocale) {
            lastResolvedLocale = nextLocale;
            registerMenuCommands();
            uiRefreshAll();
        }
    }

    // Boot passive sniffer immediately at document-start
    installPassiveNetworkSniffer();

    if (!IS_TEST_ENV) {
        registerMenuCommands();
        installKeyboardShortcuts();
        window.addEventListener('languagechange', syncAutoLocale);
        const bootUi = () => {
            syncAutoLocale();
            if (typeof MutationObserver === 'function' && document.documentElement) {
                try {
                    const langObserver = new MutationObserver(syncAutoLocale);
                    langObserver.observe(document.documentElement, {
                        attributes: true,
                        attributeFilter: ['lang'],
                    });
                } catch (_) {}
            }
            scanEmbeddedStores(document, location.href);
            ensureDockMounted();
            installSpaNavigationWatcher();
        };
        if (document.readyState === 'loading') {
            document.addEventListener('DOMContentLoaded', bootUi, { once: true });
        } else {
            bootUi();
        }
    }

    // Expose pure engine functions strictly in Node.js automated test environments
    if (IS_TEST_ENV) {
        module.exports = {
            VERSION,
            SCHEMA_VERSION,
            DEFAULT_CONFIG,
            VALID_UI_LANGS,
            I18N,
            detectPlatformLocale,
            detectSystemLocale,
            resolveUiLocale,
            tFor,
            t,
            detectTextContentLocale,
            resolveRecordContentLocale,
            resolveDossierContentLocale,
            AI_PROMPT_PRESETS,
            VOYAGER_STORE,
            getPageContext,
            detectLinkedInStack,
            extractCleanText,
            getCleanLines,
            parseDateRangeString,
            computeMonthsBetween,
            formatDateRangeReadable,
            formatMonthsHuman,
            estimateTokens,
            ingestVoyagerPayload,
            scanEmbeddedStores,
            isSafeInlineExpander,
            expandInlineTextsInRoot,
            expandJobPaneDescriptions,
            findJobAboutSection,
            extractProfileFromDocument,
            extractJobFromDocument,
            computeProfileAnalytics,
            computeJobAnalytics,
            generateProfileMarkdown,
            generateJobMarkdown,
            generateDossierMarkdown,
            generateRecordJson,
            generateDossierJson,
            renderProfileToPdfContainer,
            renderJobToPdfContainer,
            exportVaultToCsv,
            buildExportFilename,
            compactRecordForVault,
            sanitizeConfig,
            compareSemverStrings,
            parseRemoteUserscriptVersion,
        };
    }
})();
