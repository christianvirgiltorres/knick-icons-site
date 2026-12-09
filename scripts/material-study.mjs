// Run from the site root with Node 24: node --import tsx scripts/material-study.mjs
import assert from "node:assert/strict";
import { readFile, mkdir } from "node:fs/promises";
import { stripTypeScriptTypes } from "node:module";
import path from "node:path";
import { chromium } from "@playwright/test";
import { generateGlow } from "../src/lib/glow/generate.ts";

const output = "docs/assets/material-study";
const icons = ["camera", "microphone", "headphones"];
const blue = "#307cff";
const original = { shade: 50, depth: 50, smoothness: 50 };
const rows = [
  ["Neutral", "50 / 50 / 50", {}],
  ["Shade", "0 · lighter", { shade: 0 }],
  ["Shade", "100 · darker", { shade: 100 }],
  ["Depth", "0 · shallow", { depth: 0 }],
  ["Depth", "100 · deep", { depth: 100 }],
  ["Smoothness", "0 · crisp", { smoothness: 0 }],
  ["Smoothness", "100 · soft", { smoothness: 100 }],
  ["Outer glow", blue, {}, true],
  ["Combined", "65 / 85 / 80 + glow", { shade: 65, depth: 85, smoothness: 80 }, true],
];
const sources = {};
for (const icon of icons) {
  const file = icon + ".svg";
  const source = await readFile(path.join(process.env.KNICK_SOURCE || "../knick-icons", "icons", file), "utf8");
  assert.equal(source, await readFile(path.join("public/icons", file), "utf8"));
  sources[icon] = source;
}
const renderer = await readFile("src/lib/material/pilot.ts", "utf8");
const moduleUrl = "data:text/javascript;base64," + Buffer.from(stripTypeScriptTypes(renderer)).toString("base64");
const browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: 1140, height: 900 }, deviceScaleFactor: 1 });
  const treatments = await page.evaluate(async ({ sources, rows, original, moduleUrl }) => {
    const { renderPilotMaterial } = await import(moduleUrl);
    return rows.map(([, , edits]) => Object.fromEntries(
      Object.entries(sources).map(([icon, source]) => [icon, renderPilotMaterial(icon, source, { ...original, ...edits })])
    ));
  }, { sources, rows, original, moduleUrl });
  assert.deepEqual(treatments[0], sources, "Neutral settings must preserve all original bytes");
  await mkdir(output, { recursive: true });

  for (const tone of ["dark", "light"]) {
    let cells = "";
    for (const [index, [label, value, , glow]] of rows.entries()) {
      cells += `<div class="row-label"><strong>${label}</strong><small>${value}</small></div>`;
      for (const icon of icons) {
        const treatment = glow ? generateGlow(icon, treatments[index][icon], "outer", { tone, animate: false, outerColor: blue }) : treatments[index][icon];
        cells += '<div class="pair">';
        for (const [version, svg] of [["Original", sources[icon]], ["Treatment", treatment]]) {
          const uri = "data:image/svg+xml;base64," + Buffer.from(svg).toString("base64");
          const padded = glow && version === "Treatment";
          cells += `<div class="sample" data-sample="${icon} ${label} ${value} ${version}">
            <img alt="" width="${padded ? 96 : 72}" src="${uri}"><img alt="" width="${padded ? 32 : 24}" src="${uri}"></div>`;
        }
        cells += "</div>";
      }
    }

    await page.setContent(`<!doctype html><meta charset="utf-8"><style>
      *{box-sizing:border-box}body{margin:0;padding:32px;color:#141418;background:#fafafa;font:15px -apple-system,BlinkMacSystemFont,Arial,sans-serif}
      h1{font-size:32px;letter-spacing:-1.3px;line-height:1.1;margin:0 0 8px;font-weight:600}p{margin:0 0 22px;color:#555}
      main{display:grid;grid-template-columns:144px repeat(3,1fr);border:1px solid #ccc;border-radius:12px;overflow:hidden}
      header,.row-label{padding:14px;align-content:center}header{background:#efeff1}strong{display:block;font-size:17px}
      small{display:block;font-size:12px;margin-top:4px}header div{display:grid;grid-template-columns:1fr 1fr;color:#53535a;margin-top:6px}
      .row-label,.pair{border-top:1px solid ${tone === "dark" ? "#34343a" : "#ddd"}}
      .row-label{color:${tone === "dark" ? "#eee" : "#222"};background:${tone === "dark" ? "#151517" : "#f5f5f6"}}
      .pair{display:grid;grid-template-columns:1fr 1fr;background:${tone === "dark" ? "#000" : "#fff"};border-left:1px solid ${tone === "dark" ? "#34343a" : "#ddd"}}
      .sample{height:100px;display:flex;align-items:center;justify-content:center}img{display:block;flex:none}
      </style><h1>Knick material study</h1><p>${tone === "dark" ? "Black" : "White"} surface · Each sample shows the drawing at 72px and 24px. Combined values are shade / depth / smoothness.</p>
      <main><header>Material</header>${icons.map(icon => `<header><strong>${icon[0].toUpperCase() + icon.slice(1)}</strong><div><span>Original</span><span>Treatment</span></div></header>`).join("")}${cells}</main>`);
    const results = await page.evaluate(async () => {
      await Promise.all([...document.images].map(img => img.decode()));
      const pixels = (img, frame = img.width) => {
        const canvas = document.createElement("canvas");
        canvas.width = canvas.height = frame;
        const ctx = canvas.getContext("2d");
        const inset = (frame - img.width) / 2;
        ctx.drawImage(img, inset, inset, img.width, img.width);
        return ctx.getImageData(0, 0, frame, frame).data;
      };
      const notes = [];
      for (const pair of document.querySelectorAll(".pair")) {
        const [stock, edited] = pair.children;
        for (const [i, img] of [...edited.children].entries()) {
          const rgba = pixels(img);
          const ref = pixels(stock.children[i], img.width);
          let edge = 0;
          let originalEdge = 0;
          for (let y = 0; y < img.width; y++) for (let x = 0; x < img.width; x++) {
            if (x === 0 || y === 0 || x === img.width - 1 || y === img.width - 1) {
              const alpha = (y * img.width + x) * 4 + 3;
              edge = Math.max(edge, rgba[alpha]);
              originalEdge = Math.max(originalEdge, ref[alpha]);
            }
          }
          const changed = rgba.some((v, j) => v !== ref[j]);
          notes.push({ name: edited.dataset.sample, width: img.width, changed, edge, originalEdge });
        }
      }
      return notes;
    });
    for (const result of results) {
      assert.equal(result.changed, !result.name.includes("Neutral"), `Unexpected parity: ${result.name} at ${result.width}`);
      assert.ok(result.edge <= result.originalEdge, `Outer row exceeds original alpha: ${JSON.stringify(result)}`);
    }
    await page.screenshot({ path: path.join(output, tone + ".png"), fullPage: true });
    console.log(tone, results.length, "renders checked");
  }
} finally {
  await browser.close();
}
