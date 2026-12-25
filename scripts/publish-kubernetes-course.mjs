// Copies the runtime files of the Kubernetes course into public/ and minifies its scripts:
//   node scripts/publish-kubernetes-course.mjs [course folder, default: ../kubernetes_course]
// This repository is public, so only the folders listed here may be copied. The target folder is replaced.
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { join, resolve } from "node:path";

const from = resolve(process.argv[2] || join(import.meta.dirname, "../../kubernetes_course"));
const to = join(import.meta.dirname, "../public/courses/kubernetes");
const URL = "https://samkaveh.github.io/personal-webpage/courses/kubernetes/";
const COPY = ["css", "fonts", "assets", "LICENSE.txt"];
const SCRIPTS = ["js", "lib", "lessons"];

for (const f of ["index.html", ...COPY, ...SCRIPTS]) {
  if (!existsSync(join(from, f))) throw new Error(`missing: ${join(from, f)}`);
}
rmSync(to, { recursive: true, force: true });
mkdirSync(to, { recursive: true });
for (const d of COPY) {
  cpSync(join(from, d), join(to, d), { recursive: true, filter: (f) => !f.endsWith(".DS_Store") });
}

// Every file is minified by itself, without bundling: the scripts share globals and depend on their order.
const files = SCRIPTS.flatMap((d) =>
  readdirSync(join(from, d)).filter((f) => f.endsWith(".js")).map((f) => `${d}/${f}`),
);
execFileSync(
  "bun",
  ["x", "esbuild@0.25.12", ...files, "--minify", "--charset=utf8", "--target=esnext", "--legal-comments=inline",
    "--banner:js=/* The Harbour (c) 2026 Sam Kaveh */", `--outdir=${to}`, "--outbase=.", "--log-level=warning"],
  { cwd: from, stdio: "inherit" },
);

const html = readFileSync(join(from, "index.html"), "utf8");
const head = `<!-- The Harbour. Copyright (c) 2026 Sam Kaveh. All rights reserved. See LICENSE.txt. -->
<meta name="author" content="Sam Kaveh">
<meta name="google-site-verification" content="n2up1pVjkkCWc2WdU1EGSJJFnCuuNlFFOc8HOEJ_cJ8" />
<link rel="icon" href="../../favicon.ico">
<link rel="canonical" href="${URL}">
<meta property="og:type" content="website">
<meta property="og:title" content="The Harbour: learn Kubernetes, Helm, Terraform and Argo CD">
<meta property="og:description" content="A free, playable course. Run a small harbour with real commands.">
<meta property="og:url" content="${URL}">
<meta property="og:image" content="${new globalThis.URL("../../art/harbour.jpg", URL)}">
</head>`;
if (html.split("</head>").length !== 2) throw new Error("index.html has no single </head>");
// Statistics exist only in the published copy: the course itself must work without a network.
const START = '<script src="js/start.js"></script>';
if (html.split(START).length !== 2) throw new Error("index.html does not load js/start.js exactly once");
cpSync(join(import.meta.dirname, "kubernetes-course-track.js"), join(to, "js/track.js"));
const stats = `${START}
<script src="js/track.js"></script>
<script defer src="https://cloud.umami.is/script.js" data-website-id="f9833427-05c9-462f-8753-c3b1a447baad" data-domains="samkaveh.github.io" data-auto-track="false"></script>`;
writeFileSync(join(to, "index.html"), html.replace("</head>", () => head).replace(START, () => stats));
console.log(`published ${files.length} scripts to ${to}`);
