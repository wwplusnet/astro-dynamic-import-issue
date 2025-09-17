import { defineMiddleware } from "astro:middleware";
import { hash } from "crypto";
import fs from "fs";
import path from "path";

// TODO: memory leak: if every page has different css links, it will leak memory
// TODO: some css is global, so we need add to global.css and import it in each page
// TODO: CSS load order may break the display
const mapMergeCssNameToCssContent = new Map<string, string>();

// css merge like this: /_astro/.merge.[hashid].css
export const onRequest = defineMiddleware(async (context, next) => {
  const { url } = context;

  if (/.*\.merge\.[a-z0-9]+\.css/.test(url.pathname)) {
    const name = url.pathname.match(
      /\/_astro\/(\.merge\.[a-z0-9]+)\.css/
    )?.[1]!;
    const cssContent = mapMergeCssNameToCssContent.get(name)!;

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

  const cssFilePaths = await Promise.all(
    cssLinks.map((href) => path.resolve("dist", "client", ...href.split("/")))
  );
  const mergeCssName = ".merge." + simpleHashForCss(cssLinks);

  if (!mapMergeCssNameToCssContent.has(mergeCssName)) {
    const cssContents = await Promise.all(
      cssFilePaths.map((filePath) => fs.promises.readFile(filePath, "utf-8"))
    );

    const mergeCss = cssContents.join("");
    mapMergeCssNameToCssContent.set(mergeCssName, mergeCss);
  }

  // insert to head
  html = html.replace(
    "</head>",
    `<link rel="stylesheet" href="/_astro/${mergeCssName}.css"></head>`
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
});

// TODO: use a better hash function
// sure same css links will have same hash
function simpleHashForCss(cssLinks: string[]) {
  const str = cssLinks.toSorted((a, b) => a.localeCompare(b)).join("");

  return hash("sha256", str).slice(0, 8);
}
