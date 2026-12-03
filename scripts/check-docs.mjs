// 文档跟着版本走：版本号与首屏/文档头必须一致。
//
// 本 fork 已去掉社区分发面（市场索引、CI 工作流、社区安装器）与红队演练台，
// 因此这里只保留「版本一致 + 不含遗留安装示例」这两类硬校验。
import fs from "node:fs";
import { checkInstallExamples } from "./lib/check-install-examples.mjs";

const read = (file) => fs.readFileSync(file, "utf8");
const pkg = JSON.parse(read("package.json"));
const version = pkg.version;
const readme = read("README.md");
const readmeZh = read("README.zh-CN.md");
const agents = read("AGENTS.md");
const notesFirst = read("release-notes.md").split("\n")[0].trim();

const problems = [];

const lock = JSON.parse(read("package-lock.json"));
if (lock.version !== version || lock.packages?.[""]?.version !== version)
  problems.push("package-lock.json 两处根包版本须与 package.json 一致");

if (notesFirst !== `# ${version}`) {
  problems.push(`release-notes.md 首行应为 "# ${version}"，实际是 "${notesFirst}"`);
}
if (!readme.includes(`**${version}**`)) problems.push(`README.md 首屏缺少版本号 **${version}**`);
if (!readmeZh.includes(`**${version}**`)) problems.push(`README.zh-CN.md 首屏缺少版本号 **${version}**`);
if (!agents.includes(`当前版本：**${version}**`)) problems.push(`AGENTS.md 缺少 "当前版本：**${version}**"`);
if (!agents.includes(`\`dsh-purge-community\` ${version}`)) problems.push(`AGENTS.md §9 版本表未同步到 ${version}`);

if (readme !== readmeZh) problems.push("README.md 与 README.zh-CN.md 的版本行必须同步（两者内容允许差异，版本号必须一致）");

// 遗留安装示例（name: dsh-purge 这种旧包名入口）不得再出现在现行文档里。
for (const file of ["README.md", "README.zh-CN.md", "AGENTS.md", "docs/INSTALLATION.md", "docs/troubleshooting.md"]) {
  if (!fs.existsSync(file)) continue;
  for (const problem of checkInstallExamples(read(file))) problems.push(`${file}: ${problem}`);
}

if (problems.length) {
  console.error("✗ 文档与版本不一致：");
  for (const p of problems) console.error("  - " + p);
  process.exit(1);
}
console.log(`✓ 文档版本一致：${version}`);
