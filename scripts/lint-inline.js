import { readFile } from "node:fs/promises";
import { ESLint } from "eslint";

const html = await readFile(new URL("../index.html", import.meta.url), "utf8");
const start = html.indexOf("<script>") + "<script>".length;
const end = html.indexOf("</script>", start);
if (start < 8 || end <= start) throw new Error("Could not locate application script in index.html");

const eslint = new ESLint({ overrideConfigFile: "eslint.config.js" });
const results = await eslint.lintText(html.slice(start, end), { filePath: "src/app.js" });
const formatter = await eslint.loadFormatter("stylish");
const report = formatter.format(results);
if (report) process.stdout.write(report);
const errors = results.reduce((sum, result) => sum + result.errorCount, 0);
const warnings = results.reduce((sum, result) => sum + result.warningCount, 0);
console.log(`Inline application lint: ${errors} errors, ${warnings} warnings`);
if (errors) process.exitCode = 1;
