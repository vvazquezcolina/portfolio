// Static site generator for Victor Vázquez's portfolio. No dependencies.
// Usage: node build.mjs   (writes ./dist)
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { fetchContributions } from "./lib/contributions.mjs";

const ROOT = dirname(fileURLToPath(import.meta.url));
const OUT = join(ROOT, "dist");
const SITE = (process.env.SITE_URL || "https://victor-vazquez.vercel.app").replace(/\/$/, "");

const EMAIL = "vvazquezcolina@gmail.com";
const MAILTO = `mailto:${EMAIL}`;
const LINKEDIN = "https://www.linkedin.com/in/vvazquezcolina";
const GITHUB = "https://github.com/vvazquezcolina";
const ACID = "https://www.acidmkt.com";
const CASES_URL = "https://github.com/vvazquezcolina/ai-agent-workflows/tree/main/case-studies";

const TAGLINE = "I build AI agents, automations and products that ship.";
const DESCRIPTION =
  "Victor Vázquez, AI engineer and tech PM in Cancún, Mexico. I build AI agents, automations and products that ship. Projects, case studies and experience.";

// GitHub contributions for the current year, baked into the HTML so it shows without JS.
// Falls back to the committed snapshot if GitHub can't be reached during the build.
let contributions;
try {
  contributions = await fetchContributions();
} catch (error) {
  contributions = JSON.parse(readFileSync(join(ROOT, "data/contributions.json"), "utf8"));
  console.warn(`Contributions: using snapshot (${error.message})`);
}

const projects = JSON.parse(readFileSync(join(ROOT, "data/projects.json"), "utf8"));
const cases = JSON.parse(readFileSync(join(ROOT, "data/case-studies.json"), "utf8"));
const css = readFileSync(join(ROOT, "src/styles.css"), "utf8")
  .replace(/\/\*[\s\S]*?\*\//g, "")
  .replace(/\s*\n\s*/g, "\n")
  .trim();

const esc = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const repoName = (url) => url.replace("https://github.com/", "");
const ext = `<span aria-hidden="true">&nbsp;↗</span>`;
const starIcon = `<svg viewBox="0 0 16 16" aria-hidden="true"><path fill="currentColor" d="M8 1.2l2.1 4.3 4.7.7-3.4 3.3.8 4.7L8 12l-4.2 2.2.8-4.7L1.2 6.2l4.7-.7z"/></svg>`;

// ---------- Shared pieces ----------

const header = (prefix = "") => `<a class="skip" href="#main">Skip to content</a>
<header class="site-head">
  <div class="wrap">
    <a class="brand" href="/">Victor Vázquez</a>
    <nav class="nav" aria-label="Main">
      <ul>
        <li><a href="${prefix}#work">Work</a></li>
        <li><a href="${prefix}#case-studies">Case studies</a></li>
        <li><a href="${prefix}#about">About</a></li>
        <li><a href="${prefix}#contact">Contact</a></li>
      </ul>
    </nav>
  </div>
</header>`;

const footer = () => `<footer class="site-foot">
  <div class="wrap">
    <p>© ${new Date().getFullYear()} Victor Vázquez · Cancún, México</p>
    <p><a href="${GITHUB}">GitHub</a> · <a href="${LINKEDIN}">LinkedIn</a> · <a href="/llms.txt">llms.txt</a></p>
  </div>
</footer>`;

const tagList = (tags, max = Infinity) => {
  const shown = tags.slice(0, max);
  const rest = tags.length - shown.length;
  return `<ul class="tags">${shown.map((t) => `<li>${esc(t)}</li>`).join("")}${
    rest > 0 ? `<li class="more">+${rest}</li>` : ""
  }</ul>`;
};

const stars = (p) =>
  p.stars > 0
    ? `<span class="stars">${starIcon}${p.stars}<span class="vh"> GitHub ${p.stars === 1 ? "star" : "stars"}</span></span>`
    : "";

// Each project ships <video>.webm, <video>.mp4 and <video>.webp (poster), 960x600.
const video = (p) => `<div class="media">
          <video data-preview muted playsinline loop preload="none" poster="${p.video}.webp" width="960" height="600" aria-label="${esc(p.alt)}">
            <source src="${p.video}.webm" type="video/webm">
            <source src="${p.video}.mp4" type="video/mp4">
          </video>
        </div>`;

const personLd = {
  "@type": "Person",
  "@id": `${SITE}/#victor`,
  name: "Victor Vázquez",
  alternateName: "vvazquezcolina",
  url: `${SITE}/`,
  image: `${SITE}/og.png`,
  email: MAILTO,
  jobTitle: "Tech Innovation & Project Manager",
  description: `AI engineer and tech PM in Cancún, Mexico. ${TAGLINE}`,
  worksFor: { "@type": "Organization", name: "Mandala Group" },
  address: { "@type": "PostalAddress", addressLocality: "Cancún", addressRegion: "Quintana Roo", addressCountry: "MX" },
  knowsAbout: ["AI agents", "Claude Code", "Model Context Protocol", "Automation", "Next.js", "TypeScript", "SEO"],
  knowsLanguage: ["es", "en", "fr", "pt"],
  alumniOf: [
    { "@type": "CollegeOrUniversity", name: "ENEB, Escuela de Negocios Europea de Barcelona" },
    { "@type": "CollegeOrUniversity", name: "Universidad Tecnológica de Cancún" },
  ],
  sameAs: [LINKEDIN, GITHUB, ACID],
};

const page = ({ path, title, description, ogType = "website", body, jsonLd, head = "" }) => `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<link rel="canonical" href="${SITE}${path}">
<meta name="color-scheme" content="light dark">
<meta name="theme-color" content="#ffffff" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="#0d0f12" media="(prefers-color-scheme: dark)">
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
<meta property="og:image:alt" content="Victor Vázquez. ${TAGLINE}">
${ogType === "profile" ? `<meta property="profile:first_name" content="Victor">
<meta property="profile:last_name" content="Vázquez">
<meta property="profile:username" content="vvazquezcolina">
` : ""}<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(title)}">
<meta name="twitter:description" content="${esc(description)}">
<meta name="twitter:image" content="${SITE}/og.png">
<meta name="twitter:image:alt" content="Victor Vázquez. ${TAGLINE}">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="preload" href="/fonts/inter-latin-var.woff2" as="font" type="font/woff2" crossorigin>
${head}<style>${css}</style>
<script type="application/ld+json">${JSON.stringify(jsonLd).replace(/</g, "\\u003c")}</script>
<script src="/site.js" type="module"></script>
</head>
<body>
${body}
</body>
</html>
`;

const contact = `<section class="section contact" aria-labelledby="contact-title" id="contact">
  <div class="wrap">
    <div class="sec-head">
      <h2 id="contact-title">Get in touch</h2>
      <p>Available for AI builds, agents, automations and consulting.</p>
    </div>
    <ul class="contact-list">
      <li><span>Email</span><a href="${MAILTO}">${EMAIL}</a></li>
      <li><span>LinkedIn</span><a href="${LINKEDIN}">linkedin.com/in/vvazquezcolina${ext}</a></li>
      <li><span>GitHub</span><a href="${GITHUB}">github.com/vvazquezcolina${ext}</a></li>
    </ul>
  </div>
</section>`;

// ---------- Home ----------

const card = (p) => `<article class="card">
        ${video(p)}
        <header>
          <h3><a class="card-link" href="/work/${p.slug}/">${esc(p.title)}</a></h3>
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

const jobs = [
  { role: "Tech Innovation & Lead Engineer", org: "Mandala Group, Cancún", when: "Dec 2025 – present", result: "AI-agent-driven development, architecture and CI/CD across 40+ repositories; 3–5× output vs. the prior baseline." },
  {
    role: "Lead Engineer, Ecommerce & Web Platform", org: "Mandala Group, Cancún", when: "Feb 2019 – present", result: "+92% annual online sales after a full platform rebuild and campaign overhaul.",
    bullets: [
      "AI WhatsApp agent + CRM on Grok and Claude: first-touch customer service for brands in Mexico and Madrid.",
      "Eight brand sites in one Turborepo, deployed to Vercel through GitHub Actions.",
      "Role-scoped MCP server over four production business systems, used from Claude, ChatGPT and an internal agent.",
    ],
  },
  { role: "Partner & Sales Engineer", org: "Sesh With Friends, Mexico & Canada", when: "2025 – present", result: "AI training and consulting for freelancers and small businesses. I lead sales: AI and automation audits that turn into custom AI workflows, matching each business with the right tools." },
  { role: "Founder & Sales Engineer", org: "ACID MKT, Cancún", when: "2020 – present", result: "Digital marketing studio serving clients across Mexico. I run pre-sales end to end: discovery, technical scoping, proposals, quotes and live demos for web, SEO and AI automation projects." },
  { role: "Senior AI Developer (contract)", org: "Pricepoint, Montreal", when: "Aug – Dec 2026", result: "Shipped on an AI-powered hotel-pricing SaaS with AI agents as the primary execution layer." },
  { role: "Social Media & E-commerce Manager", org: "Meshico Group, Dubai", when: "Nov 2021 – Feb 2022", result: "+15% reservations via CRM automation and SevenRooms data." },
  { role: "E-Commerce Data Analyst", org: "Amstar DMC, Cancún", when: "Sep 2018 – Feb 2019", result: "+35% monthly organic visibility via an SEO relaunch." },
];

const skills = [
  ["AI and agents", "Claude Code, Claude API, MCP, Codex, Cursor, Copilot, OpenAI, Grok, v0, ElevenLabs"],
  ["Build", "TypeScript, Next.js, React, Tailwind, Node.js, Express, NestJS, Go, Remotion"],
  ["Data and infra", "PostgreSQL, Supabase, SQLite, Vercel, Hetzner, Docker, PM2, GitHub Actions"],
  ["Growth", "SEO, CRO, GA4, Search Console, Meta Ads, Google Ads, Power BI, WhatsApp (Baileys)"],
];

const home = page({
  path: "/",
  title: "Victor Vázquez · AI engineer and tech PM in Cancún, Mexico",
  description: DESCRIPTION,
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
    <h1 id="hero-title">Hi, I'm Victor Vázquez.</h1>
    <p class="lead">I build AI agents, automations and products that ship to production.</p>
    <div class="intro">
      <p>Since 2019 I've owned the full digital stack at <strong>Mandala Group</strong>, a nightlife group with venues in five Mexican cities and Madrid: eight brand sites, ticketing and reser&shy;vations data, an AI WhatsApp agent that handles first-touch customer service, and a role-scoped MCP server that lets the team query production systems in plain lan&shy;guage. Today I lead Tech Innovation &amp; PM there.</p>
      <p>I work AI-first. Claude Code, Codex and Cursor do most of the imple&shy;men&shy;tation across 40+ repos&shy;itories; I own the archi&shy;tecture, the guard&shy;rails and what reaches production. Previously <strong>Senior AI Developer at Pricepoint</strong>, a Montreal startup building AI-powered hotel pricing. I also run <strong>ACID MKT</strong>, my digital marketing studio in Cancún, and I'm a partner at <strong>Sesh With Friends</strong>, where we help small businesses put AI to work.</p>
      <p>Remote-first from Cancún. I work in Span&shy;ish, English and French.</p>
    </div>
    <div class="actions">
      <a class="btn btn-primary" href="${MAILTO}">Email me</a>
      <a class="btn" href="#work">View work</a>
    </div>
    <p class="proof">8+ years in production · 40+ repositories · <a href="${GITHUB}"><span class="live" aria-hidden="true"></span><span data-contributions>${contributions.total.toLocaleString("en-US")}</span> contributions on GitHub in <span data-year>${contributions.year}</span></a></p>
  </div>
</section>

<section class="section" aria-labelledby="work-title" id="work">
  <div class="wrap">
    <div class="sec-head">
      <h2 id="work-title">Selected work</h2>
      <p>Public projects, built with AI agents in the loop.</p>
    </div>
    <div class="cards">
      ${projects.map(card).join("\n      ")}
    </div>
  </div>
</section>

<section class="section" aria-labelledby="cases-title" id="case-studies">
  <div class="wrap">
    <div class="sec-head">
      <h2 id="cases-title">Case studies</h2>
      <p>Production systems written up as decisions: the constraint, the call, and what agents did.</p>
    </div>
    <ul class="cases">
      ${cases.map((c) => `<li><a href="${esc(c.url)}">${esc(c.title)}${ext}</a><p>${esc(c.summary)}</p></li>`).join("\n      ")}
    </ul>
    <p class="more-link"><a href="${CASES_URL}">All case studies on GitHub${ext}</a></p>
  </div>
</section>

<section class="section" aria-labelledby="experience-title" id="experience">
  <div class="wrap">
    <div class="sec-head">
      <h2 id="experience-title">Experience</h2>
    </div>
    <ol class="jobs">
      ${jobs.map((j) => `<li>
        <p class="role">${esc(j.role)} <span>· ${esc(j.org)}</span></p>
        <p class="when">${j.when}</p>
        <p class="result">${esc(j.result)}</p>${j.bullets ? `
        <ul>${j.bullets.map((b) => `<li>${esc(b)}</li>`).join("")}</ul>` : ""}
      </li>`).join("\n      ")}
    </ol>
  </div>
</section>

<section class="section" aria-labelledby="about-title" id="about">
  <div class="wrap">
    <div class="sec-head">
      <h2 id="about-title">About</h2>
    </div>
    <div class="about">
      <div>
        <p class="bio">AI-first software engineer with 8+ years building, shipping and operating production web platforms. At Mandala Group I own the digital stack of a nightlife group with brands in five Mexican cities and Madrid, and I run AI agents (Claude Code, Codex, Cursor and custom multi-agent workflows) as my primary code-execution layer. I joined in 2019 on ecommerce and web, automated my way out of the manual work, and was promoted to Tech Innovation &amp; Project Manager in December 2025. Remote-first from Cancún, México.</p>
        <dl class="facts">
          <div><dt>Education</dt><dd>MBA, ENEB Barcelona · Ing. Innovación y Desarrollo Empresarial, UT Cancún</dd></div>
          <div><dt>Languages</dt><dd>Spanish (native) · English and French (professional) · Portuguese (basic)</dd></div>
        </dl>
      </div>
      <div>
        <h3>Skills</h3>
        <dl class="skills">
          ${skills.map(([group, list]) => `<div><dt>${group}</dt><dd>${list}</dd></div>`).join("\n          ")}
        </dl>
      </div>
    </div>
  </div>
</section>

${contact}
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
    description: p.short,
    ogType: "article",
    head: `<link rel="preload" href="${p.video}.webp" as="image" fetchpriority="high">\n`,
    jsonLd: {
      "@context": "https://schema.org",
      "@type": "SoftwareSourceCode",
      name: p.title,
      description: p.short,
      url: `${SITE}/work/${p.slug}/`,
      codeRepository: p.repo,
      ...(p.demo ? { targetProduct: { "@type": "WebApplication", name: p.title, url: p.demo } } : {}),
      keywords: p.tags.join(", "),
      image: `${SITE}${p.video}.webp`,
      video: {
        "@type": "VideoObject",
        name: `${p.title} preview`,
        description: p.alt,
        thumbnailUrl: `${SITE}${p.video}.webp`,
        contentUrl: `${SITE}${p.video}.mp4`,
        uploadDate: "2026-12-10",
      },
      author: { "@id": `${SITE}/#victor`, "@type": "Person", name: "Victor Vázquez", url: `${SITE}/` },
    },
    body: `${header("/")}
<main id="main" class="detail">
  <div class="wrap">
    <p class="crumb"><a href="/#work"><span aria-hidden="true">← </span>All work</a></p>
    <header class="detail-head">
      <h1>${esc(p.title)}</h1>
      <p class="lead">${esc(p.short)}</p>
      <div class="actions">
        ${p.demo ? `<a class="btn btn-primary" href="${esc(p.demo)}">Open live demo${ext}</a>` : ""}
        <a class="btn${p.demo ? "" : " btn-primary"}" href="${esc(p.repo)}">View code on GitHub${ext}</a>
      </div>
    </header>
    ${video(p)}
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
${contact}
${footer()}`,
  });
};

// ---------- 404 ----------

const notFound = page({
  path: "/404",
  title: "Page not found · Victor Vázquez",
  description: "This page doesn't exist.",
  jsonLd: { "@context": "https://schema.org", "@type": "WebPage", name: "Page not found" },
  body: `${header("/")}
<main id="main" class="detail">
  <div class="wrap">
    <header class="detail-head">
      <h1>Page not found</h1>
      <p class="lead">The page you're looking for doesn't exist or has moved.</p>
      <div class="actions"><a class="btn btn-primary" href="/">Go to the home page</a><a class="btn" href="/#work">View work</a></div>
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

> AI engineer and tech PM in Cancún, Mexico. ${TAGLINE} Tech Innovation & PM at Mandala Group. Previously Senior AI Developer (contract) at Pricepoint, Montreal, Aug–Dec 2026. Founder of ACID MKT and partner at Sesh With Friends. Available for AI builds, agents, automations and consulting.

- Email: ${EMAIL}
- Location: Cancún, México. Remote-first.
- Languages: Spanish (native), English and French (professional), Portuguese (basic)

## Projects

${projects.map((p) => `- [${p.title}](${SITE}/work/${p.slug}/): ${p.short} Code: ${p.repo}${p.demo ? ` · Live: ${p.demo}` : ""}`).join("\n")}

## Case studies

${cases.map((c) => `- [${c.title}](${c.url}): ${c.summary}`).join("\n")}

## Experience

${jobs.map((j) => `- ${j.role}, ${j.org} (${j.when}): ${j.result}`).join("\n")}

## Profiles

- [GitHub](${GITHUB})
- [LinkedIn](${LINKEDIN})
- [ACID MKT](${ACID})
- [Sesh With Friends](https://www.seshwithfriends.org)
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
writeFileSync(join(OUT, "contributions.json"), JSON.stringify(contributions));
console.log(`Built ${projects.length + 2} pages for ${SITE} into dist/`);
