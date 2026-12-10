// Static site generator for Victor Vázquez's portfolio. No dependencies.
// Usage: node build.mjs   (writes ./dist)
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = dirname(fileURLToPath(import.meta.url));
const OUT = join(ROOT, "dist");
const SITE = (process.env.SITE_URL || "https://victor-vazquez.vercel.app").replace(/\/$/, "");

const EMAIL = "vvazquezcolina@gmail.com";
const MAILTO = `mailto:${EMAIL}?subject=Hi%20Victor`;
const LINKEDIN = "https://www.linkedin.com/in/vvazquezcolina";
const GITHUB = "https://github.com/vvazquezcolina";
const ACID = "https://www.acidmkt.com";
const CASES_URL = "https://github.com/vvazquezcolina/ai-agent-workflows/tree/main/case-studies";

const projects = JSON.parse(readFileSync(join(ROOT, "data/projects.json"), "utf8"));
const cases = JSON.parse(readFileSync(join(ROOT, "data/case-studies.json"), "utf8"));
const css = readFileSync(join(ROOT, "src/styles.css"), "utf8")
  .replace(/\/\*[\s\S]*?\*\//g, "")
  .replace(/\s*\n\s*/g, "\n")
  .trim();

const esc = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const repoName = (url) => url.replace("https://github.com/vvazquezcolina/", "");
const ext = `<span aria-hidden="true"> ↗</span>`;

// ---------- Shared pieces ----------

const header = (prefix = "") => `<a class="skip" href="#main">Skip to content</a>
<header class="site-head">
  <div class="wrap">
    <a class="brand" href="/"><img src="/art/h-about.svg" alt="" width="20" height="20">Victor Vázquez</a>
    <nav class="nav" aria-label="Main">
      <ul>
        <li><a href="${prefix}#work">Work</a></li>
        <li><a href="${prefix}#case-studies">Case studies</a></li>
        <li><a href="${prefix}#about">About</a></li>
        <li class="nav-extra"><a href="${prefix}#experience">Experience</a></li>
        <li><a href="${prefix}#contact">Contact</a></li>
      </ul>
    </nav>
  </div>
</header>`;

const footer = () => `<footer class="site-foot">
  <div class="wrap">
    <p>© ${new Date().getFullYear()} Victor Vázquez · Cancún, México</p>
    <p><a href="${GITHUB}">GitHub</a> · <a href="${LINKEDIN}">LinkedIn</a> · <a href="${ACID}">acidmkt.com</a> · <a href="/llms.txt">llms.txt</a></p>
  </div>
</footer>`;

const tagList = (tags, max = Infinity) => {
  const shown = tags.slice(0, max);
  const rest = tags.length - shown.length;
  return `<ul class="tags">${shown.map((t) => `<li>${esc(t)}</li>`).join("")}${
    rest > 0 ? `<li class="more">+${rest} more</li>` : ""
  }</ul>`;
};

const stars = (p) =>
  p.stars > 0
    ? `<span class="stars"><img src="/art/h-specials.svg" alt="" width="14" height="14">${p.stars}<span class="vh"> GitHub ${p.stars === 1 ? "star" : "stars"}</span></span>`
    : "";

// Screenshots ship as <slug>.webp (1280 wide) plus an optional <slug>-640.webp.
const img = (p, { cls = "", sizes, eager = false } = {}) => {
  const isSvg = p.image.endsWith(".svg");
  const [w, h] = isSvg ? [384, 240] : [1280, 800];
  const small = p.image.replace(/\.webp$/, "-640.webp");
  const hasSmall = !isSvg && small !== p.image && existsSync(join(ROOT, "public", small));
  const srcset = hasSmall ? ` srcset="${small} 640w, ${p.image} 1280w" sizes="${sizes}"` : "";
  const loading = eager ? ` fetchpriority="high"` : ` loading="lazy"`;
  const classes = [cls, isSvg ? "pixel" : ""].filter(Boolean).join(" ");
  return `<img${classes ? ` class="${classes}"` : ""} src="${p.image}"${srcset} alt="${esc(p.imageAlt || "")}" width="${w}" height="${h}"${loading} decoding="async">`;
};

const personLd = {
  "@type": "Person",
  "@id": `${SITE}/#victor`,
  name: "Victor Vázquez",
  alternateName: "vvazquezcolina",
  url: `${SITE}/`,
  image: `${SITE}/og.png`,
  email: `mailto:${EMAIL}`,
  jobTitle: "Tech Innovation & Project Manager",
  description:
    "AI-first software engineer and tech PM in Cancún, Mexico. Builds AI-powered products, agents and automations.",
  worksFor: { "@type": "Organization", name: "Mandala Group" },
  address: { "@type": "PostalAddress", addressLocality: "Cancún", addressRegion: "Quintana Roo", addressCountry: "MX" },
  knowsAbout: ["AI agents", "Claude Code", "Model Context Protocol", "Automation", "Next.js", "TypeScript", "SEO"],
  knowsLanguage: ["es", "en", "fr", "pt"],
  alumniOf: [
    { "@type": "CollegeOrUniversity", name: "Universidad Tecnológica de Cancún" },
    { "@type": "CollegeOrUniversity", name: "ENEB, Escuela de Negocios Europea de Barcelona" },
    { "@type": "CollegeOrUniversity", name: "Universidad Anáhuac Cancún" },
  ],
  sameAs: [LINKEDIN, GITHUB, ACID],
};

const page = ({ path, title, description, ogType = "website", body, jsonLd, preload = "" }) => `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<link rel="canonical" href="${SITE}${path}">
<meta name="color-scheme" content="light dark">
<meta name="theme-color" content="#fffaf0" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="#131916" media="(prefers-color-scheme: dark)">
<meta name="author" content="Victor Vázquez">
<meta property="og:type" content="${ogType}">
<meta property="og:site_name" content="Victor Vázquez">
<meta property="og:locale" content="en_US">
<meta property="og:url" content="${SITE}${path}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:image" content="${SITE}/og.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="Pixel-art beach café in Cancún where AI agents brew espresso and code, under the name Victor Vázquez">
${ogType === "profile" ? `<meta property="profile:first_name" content="Victor">
<meta property="profile:last_name" content="Vázquez">
<meta property="profile:username" content="vvazquezcolina">
` : ""}<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(title)}">
<meta name="twitter:description" content="${esc(description)}">
<meta name="twitter:image" content="${SITE}/og.png">
<meta name="twitter:image:alt" content="Pixel-art beach café in Cancún where AI agents brew espresso and code, under the name Victor Vázquez">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="preload" href="/fonts/silkscreen-400-latin.woff2" as="font" type="font/woff2" crossorigin>
${preload}<style>${css}</style>
<script type="application/ld+json">${JSON.stringify(jsonLd).replace(/</g, "\\u003c")}</script>
</head>
<body>
${body}
</body>
</html>
`;

const sectionHead = ({ icon, kicker, id, title, lede }) => `<div class="sec-head">
      <p class="kicker"><img src="/art/${icon}.svg" alt="" width="20" height="20">${kicker}</p>
      <h2 id="${id}">${title}</h2>
      ${lede ? `<p class="sec-lede">${lede}</p>` : ""}
    </div>`;

// ---------- Home ----------

const card = (p) => `<article class="card">
        ${img(p, { sizes: "(min-width: 1120px) 360px, (min-width: 720px) 46vw, 92vw" })}
        <header>
          <h3><a class="card-link" href="/work/${p.slug}/">${esc(p.title)}</a></h3>
          <p class="repo">${esc(repoName(p.repo))}</p>
          ${stars(p)}
        </header>
        <div>
          <p>${esc(p.short)}</p>
          ${tagList(p.tags, 3)}
        </div>
        <footer>
          <a href="/work/${p.slug}/">View details<span class="vh"> about ${esc(p.title)}</span></a>
          ${p.demo ? `<a href="${esc(p.demo)}">Live demo<span class="vh"> of ${esc(p.title)}</span>${ext}</a>` : ""}
          <a href="${esc(p.repo)}">Code<span class="vh"> for ${esc(p.title)} on GitHub</span>${ext}</a>
        </footer>
      </article>`;

const specials = [
  ["Mandala WhatsApp Agent + CRM", "Grok, Claude, React, Go", "AI customer-service bot on Grok (x.ai) and Claude, with a React / Vite dashboard, a Go WhatsApp bridge and three SQLite databases. Dual mode (auto / drafts for review) across the group's brand portfolio in Mexico and Madrid. The primary channel for first-touch customer service."],
  ["Mandala CMS Monorepo", "Turborepo, Vercel, GitHub Actions", "Turborepo hosting eight brand sites (Mandala Beach, Bonbonniere, La Vaquita, Rakata and more), deployed to Vercel via GitHub Actions, designed around a team-level block on direct git-based Vercel pushes."],
  ["Blog MandalaTickets", "Next.js SSG, four languages", "442 statically generated pages, 100 articles, six categories per destination, four languages (ES/EN/FR/PT). Next.js SSG for both search indexing and AI-crawler readability."],
  ["Venue sales dashboards", "MandalaTickets API", "Per-venue reports (Vagalume Tulum, Bonbonniere, Bagatelle) pulling live from the MandalaTickets API, replacing a manual pivot-table process."],
  ["Weekly and monthly reporting pipeline", "Google Sheets, cron", "Google Sheets + cron every Monday 14:00 UTC, replacing a half-day manual executive report."],
  ["Mandala Wallet", "Loyalty app, Xetux POS", "Loyalty app with end-client and RP modules, integrated with the Xetux POS for balance top-ups and redemption."],
  ["GitHub Projects migration", "40+ repositories", "Roadmap, sprints and delivery tracking across 40+ repositories under one source of truth."],
];

const offMenu = [
  [`<a href="${ACID}">ACID MKT</a>`, "My own agency, Cancún, founded 2020", `Digital marketing studio serving clients across Mexico (web, SEO, branding, social media). Full portfolio at <a href="${ACID}/portafolio-web">acidmkt.com/portafolio-web</a>.`],
  ["Ryallgraber.com", "Client since 2020, 5+ year engagement", "Website, digital strategy, automations and hands-on training in AI tooling for day-to-day operations."],
  ["Nova CRM", "With Osuna AI", "Multi-tenant SaaS on NocoBase + PostgreSQL, WhatsApp chatbot via Baileys, BYOK across 8 AI providers, 10 industry templates, 4 pricing tiers."],
  ["Terranova Hub", "Pazos Holding, Dominican Republic", "CRM + AI WhatsApp bot first built for Terranova (Punta Cana), now supporting multiple verticals under Pazos Holding. Contacts, Grok-powered quoting, media hub, financial tracker, referral engine, bilingual ES/EN."],
  ["La Groomería", "Pet grooming business", "Full digital operation: a public site (map + WhatsApp contact) and a NestJS + Docker admin for services, pets and appointments."],
  [`Hotel Melanie`, `<a href="https://melanie.mx">melanie.mx</a>`, "Full redesign on Next.js 16 + Sanity CMS v4 for a 30-year-old boutique hotel in Tepic, Nayarit."],
];

const menuList = (rows) => `<dl class="menu">
      ${rows.map(([name, sub, desc]) => `<div>
        <dt>${name}<span>${sub}</span></dt>
        <dd>${desc}</dd>
      </div>`).join("\n      ")}
    </dl>`;

const experience = [
  ["Dec 2025 – present", "Tech Innovation & Lead Engineer", "Mandala Group · Cancún", "AI-agent-driven dev workflows · architecture and CI/CD across 40+ repos · 3–5× output vs prior baseline"],
  ["Feb 2019 – present", "Lead Engineer, Ecommerce & Web Platform", "Mandala Group · Cancún", "+92% annual online sales after a full platform rebuild and campaign overhaul"],
  ["2020 – present", "Founder", "ACID MKT · Cancún", "Digital marketing studio serving clients across Mexico: web, SEO, branding and social media"],
  ["Aug 2026 – Dec 2026", "Senior AI Developer, contractor", "Pricepoint · Montreal (remote)", "Shipped on an AI-powered hotel-pricing SaaS with AI agents as the primary execution layer"],
  ["Nov 2021 – Feb 2022", "Social Media & E-commerce Manager", "Meshico Group · Dubai", "+15% reservations via CRM automation and SevenRooms data · Expo 2020 Dubai media deals"],
  ["Sep 2018 – Feb 2019", "E-Commerce Data Analyst", "Amstar DMC · Cancún", "+35% monthly organic visibility via an SEO relaunch"],
];

const skills = [
  ["AI and agents", ["Claude Code", "Claude API", "MCP", "Codex", "Cursor", "Copilot", "OpenAI", "Grok", "v0", "ElevenLabs"]],
  ["Build", ["TypeScript", "Next.js", "React", "Tailwind", "shadcn/ui", "Node.js", "Express", "NestJS", "Go", "Remotion"]],
  ["Data and infra", ["PostgreSQL", "Supabase", "SQLite", "Vercel", "Hetzner", "Docker", "PM2", "GitHub Actions", "GitHub Projects"]],
  ["Growth", ["SEO", "CRO", "GA4", "Search Console", "Meta Ads", "Google Ads", "Power BI", "Sheets API", "WhatsApp (Baileys)"]],
];

const education = [
  ["Diplomado en Alta Dirección y Gestión Estratégica", "Universidad Anáhuac Cancún · Feb 2026"],
  ["MBA & Máster en Digital Business", "ENEB, Escuela de Negocios Europea de Barcelona · 2025"],
  ["Ing. Innovación y Desarrollo Empresarial", "Universidad Tecnológica de Cancún · 2014–2017"],
  ["Business & International Marketing", "Haute École de la Province de Liège, Belgium · 2015–2016, exchange"],
  ["Business English", "University of the Incarnate Word, USA · 2016, exchange"],
];

const languages = [
  ["Español", "Native"],
  ["English", "Full professional"],
  ["Français", "Full professional"],
  ["Português", "Elementary"],
];

const contactBoard = (headingLevel = "h2") => `<section class="section" aria-labelledby="contact-title" id="contact">
  <div class="wrap">
    <div class="board">
      <p class="kicker"><img src="/art/h-order.svg" alt="" width="20" height="20">Order here</p>
      <${headingLevel} id="contact-title">Hire me for AI builds, agents, automations and consulting.</${headingLevel}>
      <p class="sec-lede">Tables are open. Ring the bell.</p>
      <div class="actions">
        <a class="btn btn-primary" href="${MAILTO}">Email ${EMAIL}</a>
        <a class="btn btn-ghost" href="${LINKEDIN}">LinkedIn${ext}</a>
        <a class="btn btn-ghost" href="${GITHUB}">GitHub${ext}</a>
        <a class="btn btn-ghost" href="${ACID}">acidmkt.com${ext}</a>
      </div>
      <p class="fineprint">Cancún, México · Remote-first</p>
    </div>
    <img class="closing" src="/art/closing-time.svg" alt="Closing time: sunset over the Caribbean, the barista bot waves goodbye behind a closed café. Thanks for stopping by, see you at the next deploy." width="1200" height="336" loading="lazy" decoding="async">
  </div>
</section>`;

const home = page({
  path: "/",
  title: "Victor Vázquez · AI engineer and tech PM in Cancún, Mexico",
  description:
    "AI engineer and tech PM in Cancún, Mexico. I build AI-powered products, agents and automations. Projects, case studies and 8+ years of production work.",
  ogType: "profile",
  jsonLd: {
    "@context": "https://schema.org",
    "@type": "ProfilePage",
    url: `${SITE}/`,
    name: "Victor Vázquez · AI engineer and tech PM",
    mainEntity: personLd,
  },
  body: `${header()}
<main id="main">
<section class="hero" aria-labelledby="hero-title">
  <div class="wrap">
    <img class="hero-art" src="/art/hero.svg" alt="Pixel-art beach café in Cancún where AI agents brew espresso and code on laptops by the Caribbean, under a sign that reads Victor Vázquez, open daily in Cancún, AI engineer and tech PM." width="1200" height="540" fetchpriority="high">
    <div class="hero-grid">
      <div>
        <p class="status">Open for orders</p>
        <h1 id="hero-title"><span class="hi">Hi, I'm Victor Vázquez.</span> I build AI-powered products, agents and automations.</h1>
        <div class="intro prose">
          <p>I'm Tech Innovation &amp; PM at <strong>Mandala Group</strong>, where I'm the sole engineering owner of the digital stack for nightlife brands in five Mexican cities and Madrid: eight brand sites, an AI WhatsApp agent + CRM, the sales pipeline and a CMS monorepo across 40+ repositories.</p>
          <p>I run AI agents (Claude Code, Codex, Cursor and custom multi-agent workflows) as my primary code-execution layer, and the method is open in <a href="https://github.com/vvazquezcolina/ai-agent-workflows">ai-agent-workflows</a>. Previously Senior AI Developer at <strong>Pricepoint</strong> (Montreal). Founder of <strong>ACID MKT</strong>.</p>
        </div>
        <div class="actions">
          <a class="btn btn-primary" href="${MAILTO}">Email me</a>
          <a class="btn btn-ghost" href="#work">View my work</a>
        </div>
        <p class="fineprint">AI builds, agents, automations and consulting · Remote-first from Cancún</p>
      </div>
      <div class="receipt-wrap">
        <aside class="receipt" aria-label="The receipt: numbers from real jobs">
          <p class="receipt-brand">Café Vázquez</p>
          <p class="receipt-meta">Cancún, MX · Order no. 2026 · Served by AI agents</p>
          <p class="receipt-meta">Numbers from real jobs, not side projects</p>
          <dl>
            <div><dt>Online sales, year over year<span>Mandala Group</span></dt><dd class="c1">+92%</dd></div>
            <div><dt>Repositories, one engineer<span>Mandala Group</span></dt><dd class="c2">40+</dd></div>
            <div><dt>SEO visibility per month<span>Amstar DMC</span></dt><dd class="c3">+35%</dd></div>
            <div><dt>Reservations via CRM automation<span>Meshico · Dubai</span></dt><dd class="c4">+15%</dd></div>
          </dl>
          <p class="receipt-total"><span>Total</span><span class="stamp">Shipped</span><span>8+ years in production</span></p>
          <p class="receipt-thanks">Thank you · Tips are paid in <a href="${GITHUB}">GitHub stars</a></p>
        </aside>
      </div>
    </div>
  </div>
</section>

<section class="section" aria-labelledby="work-title" id="work">
  <div class="wrap">
    ${sectionHead({ icon: "h-menu", kicker: "The menu", id: "work-title", title: "Selected work", lede: "Everything on the board is public, and every dish was cooked with AI agents in the loop." })}
    <div class="cards">
      ${projects.map(card).join("\n      ")}
    </div>
  </div>
</section>

<section class="section" aria-labelledby="cases-title" id="case-studies">
  <div class="wrap">
    ${sectionHead({ icon: "h-receipt", kicker: "The receipts", id: "cases-title", title: "Case studies", lede: "Real systems I built and operate. Each one documents the constraint, the decision, which call was human and which work was the agents', and what I'd do differently next time." })}
    <ul class="cases">
      ${cases.map((c) => `<li>
        <h3><a href="${esc(c.url)}">${esc(c.title)}${ext}</a></h3>
        <p>${esc(c.summary)}</p>
      </li>`).join("\n      ")}
    </ul>
    <p class="more-link"><a href="${CASES_URL}">Read all case studies on GitHub${ext}</a></p>
  </div>
</section>

<section class="section" aria-labelledby="specials-title" id="production">
  <div class="wrap">
    ${sectionHead({ icon: "h-specials", kicker: "House specials", id: "specials-title", title: "In production at Mandala Group", lede: "What I serve every day at Mandala Group: nightlife brands in five Mexican cities and Madrid." })}
    ${menuList(specials)}
  </div>
</section>

<section class="section" aria-labelledby="offmenu-title" id="beyond">
  <div class="wrap">
    ${sectionHead({ icon: "h-offmenu", kicker: "Off the menu", id: "offmenu-title", title: "Clients and side projects", lede: "Not on the board, but the kitchen makes it anyway." })}
    ${menuList(offMenu)}
  </div>
</section>

<section class="section" aria-labelledby="about-title" id="about">
  <div class="wrap">
    ${sectionHead({ icon: "h-about", kicker: "About me", id: "about-title", title: "From ecommerce manager to tech innovation lead" })}
    <div class="about-grid">
      <div>
        <h3>Background</h3>
        <div class="prose">
          <p>AI-first software engineer with 8+ years building, shipping and operating production web platforms. Sole engineering owner of Mandala Group's full digital stack: eight brand sites, an AI WhatsApp agent + CRM, the sales pipeline and a CMS monorepo across 40+ repositories. I run AI agents (Claude Code, Codex, Cursor and custom multi-agent workflows) as my primary code-execution layer for production work. From August to December 2026 I was also a Senior AI Developer (contractor) at Pricepoint, a Montreal startup building AI-powered hotel pricing.</p>
          <p>I landed at Mandala Group in 2019 as Ecommerce &amp; Web Manager after an E-Commerce Data Analyst role at Amstar DMC and an international stint in Dubai at Meshico Group. The foundation I brought in (SEO-driven visibility, e-commerce KPIs, CRM automation learned at SevenRooms and a workflow-optimization mindset) let me own the entire digital stack from day one: SEO, Meta and Google Ads, CRO, reporting, product and event uploads, and the coordination between marketing, IT, design and paid media. All of it across the group's nightlife portfolio: brands in five Mexican cities (including Tehmplo Tulum, home of the Solomun residency) and venues in Madrid. A full site relaunch paired with an overhauled campaign structure delivered +92% annual online sales.</p>
          <p>Within a couple of years I hit the ceiling of what a single operator can do by hand. Every month was the same reports, the same uploads, the same WhatsApp inquiries, the same handoffs. So I started looking for new ways to solve it: first spreadsheets and cron jobs, then internal tooling, and eventually AI-driven automations running on our own infrastructure. I built an AI WhatsApp agent for first-touch customer service, moved monthly reporting into a Google Sheets pipeline, consolidated eight brand sites into a Turborepo and shipped per-venue sales dashboards backed by our own API.</p>
          <p>That body of automation work got me promoted in December 2025 to Tech Innovation &amp; Project Manager. I now lead the group's PM migration, replacing traditional project-management tools with a centralized GitHub Projects ecosystem across 40+ repositories, and I'm the internal point of contact for AI-driven workflow rollouts.</p>
          <p>Cancún, México. Remote-first.</p>
        </div>
      </div>
      <div id="experience">
        <h3>Experience</h3>
        <ol class="timeline">
          ${experience.map(([when, role, org, result]) => `<li>
            <p class="when">${when}</p>
            <p class="role">${esc(role)}</p>
            <p class="org">${esc(org)}</p>
            <p class="result">${esc(result)}</p>
          </li>`).join("\n          ")}
        </ol>
      </div>
    </div>
  </div>
</section>

<section class="section" aria-labelledby="skills-title" id="skills">
  <div class="wrap">
    ${sectionHead({ icon: "h-beans", kicker: "The beans", id: "skills-title", title: "Skills and tools", lede: "What goes into every cup." })}
    <div class="skills">
      ${skills.map(([group, items]) => `<div>
        <h3>${group}</h3>
        ${tagList(items)}
      </div>`).join("\n      ")}
    </div>
  </div>
</section>

<section class="section" aria-labelledby="edu-title" id="education">
  <div class="wrap">
    ${sectionHead({ icon: "h-education", kicker: "Education", id: "edu-title", title: "Education and languages" })}
    <div class="edu">
      <div>
        <h3>Studies</h3>
        <ul>
          ${education.map(([what, where]) => `<li><strong>${esc(what)}</strong><span>${esc(where)}</span></li>`).join("\n          ")}
        </ul>
      </div>
      <div>
        <h3>Languages</h3>
        <ul>
          ${languages.map(([lang, level]) => `<li lang="${{ Español: "es", English: "en", Français: "fr", Português: "pt" }[lang]}"><strong>${lang}</strong><span lang="en">${level}</span></li>`).join("\n          ")}
        </ul>
      </div>
    </div>
  </div>
</section>

${contactBoard()}
</main>
${footer()}`,
});

// ---------- Project detail pages ----------

const detail = (p, i) => {
  const prev = projects[(i - 1 + projects.length) % projects.length];
  const next = projects[(i + 1) % projects.length];
  return page({
    path: `/work/${p.slug}/`,
    title: `${p.title} · Victor Vázquez`,
    description: p.short.length > 160 ? `${p.short.slice(0, 157).replace(/\s+\S*$/, "")}…` : p.short,
    ogType: "article",
    jsonLd: {
      "@context": "https://schema.org",
      "@type": "SoftwareSourceCode",
      name: p.title,
      description: p.short,
      url: `${SITE}/work/${p.slug}/`,
      codeRepository: p.repo,
      ...(p.demo ? { targetProduct: { "@type": "WebApplication", name: p.title, url: p.demo } } : {}),
      keywords: p.tags.join(", "),
      image: p.image.startsWith("http") ? p.image : `${SITE}${p.image}`,
      author: { "@id": `${SITE}/#victor`, "@type": "Person", name: "Victor Vázquez", url: `${SITE}/` },
    },
    body: `${header("/")}
<main id="main" class="detail">
  <div class="wrap">
    <p class="crumb"><a href="/#work"><span aria-hidden="true">← </span>All work</a></p>
    <header class="detail-head">
      <span class="repo">github.com/${esc(p.repo.replace("https://github.com/", ""))}</span>
      <h1>${esc(p.title)}</h1>
      <p class="lead">${esc(p.short)}</p>
      <div class="actions">
        ${p.demo ? `<a class="btn btn-primary" href="${esc(p.demo)}">Open live demo${ext}</a>` : ""}
        <a class="btn ${p.demo ? "btn-ghost" : "btn-primary"}" href="${esc(p.repo)}">View code on GitHub${ext}</a>
      </div>
    </header>
    ${img(p, { cls: "detail-shot", sizes: "(min-width: 1180px) 1120px, 94vw", eager: true })}
    <div class="detail-body">
      <div class="prose">
        ${p.long.map((para) => `<p>${esc(para)}</p>`).join("\n        ")}
      </div>
      <dl class="facts">
        <div><dt>Built with</dt><dd>${tagList(p.tags)}</dd></div>
        ${p.demo ? `<div><dt>Live demo</dt><dd><a href="${esc(p.demo)}">${esc(p.demo.replace(/^https?:\/\//, ""))}${ext}</a></dd></div>` : ""}
        <div><dt>Repository</dt><dd><a href="${esc(p.repo)}">${esc(repoName(p.repo))}${ext}</a></dd></div>
        ${p.stars > 0 ? `<div><dt>GitHub stars</dt><dd>${p.stars}</dd></div>` : ""}
      </dl>
    </div>
    <nav class="pager" aria-label="More projects">
      <a href="/work/${prev.slug}/"><span class="lbl">Previous</span><span aria-hidden="true">← </span>${esc(prev.title)}</a>
      <a href="/work/${next.slug}/"><span class="lbl">Next</span>${esc(next.title)}<span aria-hidden="true"> →</span></a>
    </nav>
  </div>
</main>
${contactBoard("h2")}
${footer()}`,
  });
};

// ---------- 404 ----------

const notFound = page({
  path: "/404",
  title: "Not on the menu · Victor Vázquez",
  description: "This page doesn't exist.",
  jsonLd: { "@context": "https://schema.org", "@type": "WebPage", name: "Not found" },
  body: `${header("/")}
<main id="main" class="detail">
  <div class="wrap">
    <header class="detail-head">
      <p class="kicker"><img src="/art/h-offmenu.svg" alt="" width="20" height="20">404</p>
      <h1>That's not on the menu.</h1>
      <p class="lead">The page you're looking for doesn't exist or moved.</p>
      <div class="actions"><a class="btn btn-primary" href="/">Back to the café</a><a class="btn btn-ghost" href="/#work">See the work</a></div>
    </header>
  </div>
</main>
${footer()}`,
});

// ---------- Text files ----------

const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${["/", ...projects.map((p) => `/work/${p.slug}/`)].map((u) => `  <url><loc>${SITE}${u}</loc></url>`).join("\n")}
</urlset>
`;

const robots = `User-agent: *
Allow: /

Sitemap: ${SITE}/sitemap.xml
`;

const llms = `# Victor Vázquez

> AI-first software engineer and tech PM in Cancún, Mexico. Builds AI-powered products, agents and automations. Tech Innovation & PM at Mandala Group (nightlife brands in five Mexican cities and Madrid). Previously Senior AI Developer (contractor) at Pricepoint, Montreal, Aug–Dec 2026. Founder of ACID MKT. Available for AI builds, agents, automations and consulting.

- Email: ${EMAIL}
- Location: Cancún, México. Remote-first.
- Languages: Spanish (native), English (full professional), French (full professional), Portuguese (elementary)

## Projects

${projects.map((p) => `- [${p.title}](${SITE}/work/${p.slug}/): ${p.short} Code: ${p.repo}${p.demo ? ` · Live: ${p.demo}` : ""}`).join("\n")}

## Case studies

${cases.map((c) => `- [${c.title}](${c.url}): ${c.summary}`).join("\n")}

## Profiles

- [GitHub](${GITHUB})
- [LinkedIn](${LINKEDIN})
- [ACID MKT](${ACID})
`;

// ---------- Write ----------

rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT, { recursive: true });
cpSync(join(ROOT, "public"), OUT, { recursive: true });
writeFileSync(join(OUT, "index.html"), home);
writeFileSync(join(OUT, "404.html"), notFound);
projects.forEach((p, i) => {
  mkdirSync(join(OUT, "work", p.slug), { recursive: true });
  writeFileSync(join(OUT, "work", p.slug, "index.html"), detail(p, i));
});
writeFileSync(join(OUT, "sitemap.xml"), sitemap);
writeFileSync(join(OUT, "robots.txt"), robots);
writeFileSync(join(OUT, "llms.txt"), llms);
console.log(`Built ${projects.length + 2} pages for ${SITE} into dist/`);
