import { readdir, readFile } from "node:fs/promises";
import { ESLint } from "eslint";
const eslint = new ESLint({ overrideConfigFile: "eslint.config.js" });
const files = [];
for (const dir of ["assets", "scripts", "tests"])
  for (const f of await readdir(new URL("../" + dir, import.meta.url)))
    if (f.endsWith(".js")) files.push(dir + "/" + f);
files.push("sw.js", "eslint.config.js");
let errors = 0, warnings = 0;
for (const f of files.sort()) {
  const code = await readFile(new URL("../" + f, import.meta.url), "utf8");
  const results = await eslint.lintText(code, { filePath: f });
  const report = await eslint.loadFormatter("stylish").then(x => x.format(results));
  if (report) process.stdout.write(report);
  errors += results.reduce((a, r) => a + r.errorCount, 0);
  warnings += results.reduce((a, r) => a + r.warningCount, 0);
}
console.log(`Asset lint (${files.length} files): ${errors} errors, ${warnings} warnings`);
if (errors) process.exitCode = 1;
