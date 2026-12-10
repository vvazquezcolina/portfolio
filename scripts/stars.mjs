// Refreshes "stars" in data/projects.json from GitHub. Needs the gh CLI logged in.
// Usage: npm run stars
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";

const file = new URL("../data/projects.json", import.meta.url);
const projects = JSON.parse(readFileSync(file, "utf8"));

for (const p of projects) {
  const repo = p.repo.replace("https://github.com/", "");
  const stars = Number(execFileSync("gh", ["api", `repos/${repo}`, "--jq", ".stargazers_count"], { encoding: "utf8" }).trim());
  console.log(`${repo}: ${p.stars} -> ${stars}`);
  p.stars = stars;
}

writeFileSync(file, JSON.stringify(projects, null, 2) + "\n");
