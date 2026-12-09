// Shared TypeScript loader for the tests: the same aliases as Next.
import { registerHooks } from "node:module";
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import ts from "typescript";

registerHooks({
  resolve(specifier, context, next) {
    // Next ships CommonJS entry points without extensions, which ESM cannot resolve.
    if (/^next\/[\w-]+$/.test(specifier)) specifier += ".js";
    if (specifier.startsWith("@/")) specifier = pathToFileURL(process.cwd() + "/" + specifier.slice(2) + ".ts").href;
    if (specifier.startsWith(".") && context.parentURL?.endsWith(".ts") && !/\.\w+$/.test(specifier)) specifier += ".ts";
    return next(specifier, context);
  },
  load(url, context, next) {
    if (!url.endsWith(".ts")) return next(url, context);
    return { format: "module", shortCircuit: true, source: ts.transpileModule(readFileSync(new URL(url), "utf8"), {
      compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
    }).outputText };
  },
});
