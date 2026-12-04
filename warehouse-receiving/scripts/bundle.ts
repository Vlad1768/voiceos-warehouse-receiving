import { copyFile, mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const project = fileURLToPath(new URL("../", import.meta.url));
const output = join(project, "dist", "voiceos-warehouse");
const manifestName = "voiceos.integration.json";
const manifest = JSON.parse(await readFile(join(project, manifestName), "utf8"));
const build = await Bun.build({
  entrypoints: [join(project, "server.ts")],
  target: "node",
  format: "esm",
  packages: "bundle",
});
if (!build.success) throw new AggregateError(build.logs, "Не удалось собрать MCP-сервер");

// Keep the relative path from the module to ../data, also used by an installed copy.
await mkdir(join(output, "src"), { recursive: true });
await mkdir(join(output, "data"), { recursive: true });
await writeFile(join(output, "src", "server.mjs"), await build.outputs[0].text());
await copyFile(join(project, "data", "invoice.json"), join(output, "data", "invoice.json"));
await copyFile(join(project, "voiceos.integration.preview.json"), join(output, "voiceos.integration.preview.json"));
manifest.runtime.args = ["src/server.mjs"];
await writeFile(join(output, manifestName), JSON.stringify(manifest, null, 2) + "\n");
console.log(output);
