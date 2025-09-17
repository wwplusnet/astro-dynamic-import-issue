import type { RewritePayload } from "astro";
import { hash } from "crypto";
import fs from "fs";
import path from "path";

// change it for global.css
function isMergeToGlobalCss(cssLink: string): boolean {
  return cssLink.includes("Nav_") || cssLink.includes("Footer_");
}

// TODO: CSS load order may break the display
const mapMergeCssNameToFilePath = new Map<string, string[]>();
const mapFilePathToCssContent = new Map<string, string>();

// all file css in dist/client/_astro/*.css => map
const cssFilePaths = fs
  .readdirSync(path.resolve("dist", "client", "_astro"))
  .filter((file) => file.endsWith(".css"))
  .map((el) => path.resolve("dist", "client", "_astro", el));

cssFilePaths.forEach((el) =>
  mapFilePathToCssContent.set(el, fs.readFileSync(el, "utf-8"))
);

function getFilePathsFromHref(href: string): string {
  return path.resolve("dist", "client", ...href.split("/"));
}

const globalFilePaths = cssFilePaths.filter((el) => isMergeToGlobalCss(el));
const mergeGlobalCssName = ".merge.global." + simpleHashForCss(globalFilePaths);
mapMergeCssNameToFilePath.set(mergeGlobalCssName, globalFilePaths);

// TODO: use a better hash function
// sure same css links will have same hash
function simpleHashForCss(cssLinks: string[]) {
  const str = cssLinks.toSorted((a, b) => a.localeCompare(b)).join("");

  return hash("sha256", str).slice(0, 8);
}

function getCssContentFromName(name: string) {
  const cssFilepaths = mapMergeCssNameToFilePath.get(name)!;
  return cssFilepaths
    .map((filepath) => mapFilePathToCssContent.get(filepath)!)
    .join("");
}

export async function mergeCssMiddleware(
  request: Request,
  next: (rewritePayload?: RewritePayload) => Promise<Response>
): Promise<Response> {
  const url = new URL(request.url);

  if (/.*\.merge\.global\.[a-z0-9]+\.css/.test(url.pathname)) {
    const name = url.pathname.match(
      /\/_astro\/(\.merge\.global\.[a-z0-9]+)\.css/
    )?.[1]!;
    const cssContent = getCssContentFromName(name)!;
    return new Response(cssContent, {
      headers: {
        "Content-Type": "text/css",
        "Content-Length": cssContent.length.toString() || "0",
      },
    });
  }

  if (/.*\.merge\.[a-z0-9]+\.css/.test(url.pathname)) {
    const name = url.pathname.match(
      /\/_astro\/(\.merge\.[a-z0-9]+)\.css/
    )?.[1]!;
    const cssContent = getCssContentFromName(name)!;

    return new Response(cssContent, {
      headers: {
        "Content-Type": "text/css",
        "Content-Length": cssContent.length.toString() || "0",
      },
    });
  }

  const response = await next();

  let html = await response.text();

  //   <link rel="stylesheet" href="/_astro/Component1Sub1_astro_astro_type_style_index_0_lang.DpyBOg5I.css">
  const REGEX_CSS_LINKS = html.match(
    /<link rel="stylesheet" href="\/_astro\/[^"]+\.css">/g
  );

  const cssLinks: string[] = [];
  if (REGEX_CSS_LINKS) {
    REGEX_CSS_LINKS.forEach((link) => {
      const href = link.match(/href="([^"]+)"/)?.[1];
      if (href) {
        cssLinks.push(href);
        html = html.replace(link, "");
      }
    });
  }

  const cssLinksNotGlobal: string[] = cssLinks.filter(
    (href) => !isMergeToGlobalCss(href)
  );

  const mergeCssName =
    cssLinksNotGlobal.length > 0
      ? ".merge." + simpleHashForCss(cssLinksNotGlobal)
      : "";

  if (mergeCssName) {
    const cssFilePaths = cssLinksNotGlobal.map(getFilePathsFromHref);
    mapMergeCssNameToFilePath.set(mergeCssName, cssFilePaths);
    html = html.replace(
      "</head>",
      `<link rel="stylesheet" href="/_astro/${mergeCssName}.css"></head>`
    );
  }

  html = html.replace(
    "</head>",
    `<link rel="stylesheet" href="/_astro/${mergeGlobalCssName}.css"></head>`
  );

  return new Response(html, {
    headers: {
      ...response.headers,
      "Content-Type": "text/html",
      "Content-Length": html.length.toString(),
    },
    status: response.status,
    statusText: response.statusText,
  });
}
