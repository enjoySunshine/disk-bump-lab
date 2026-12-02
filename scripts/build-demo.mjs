// 把 demo/lab.js（连同 src/ 步进与 d3-quadtree / d3-dispatch / d3-timer）
// 打包成浏览器可直接以经典 <script> 加载的 IIFE：demo/lab.bundle.js。
// 用法：node scripts/build-demo.mjs
import {rollup} from "rollup";
import nodeResolve from "@rollup/plugin-node-resolve";

const bundle = await rollup({
  input: "demo/lab.js",
  plugins: [nodeResolve({browser: true})]
});

const result = await bundle.write({
  format: "iife",
  name: "BumpLabPage",
  file: "demo/lab.bundle.js",
  sourcemap: false,
  compact: false
});

await bundle.close();
for (const chunk of result.output) {
  console.log(`wrote ${chunk.fileName} (${(chunk.code.length / 1024).toFixed(1)} KB)`);
}
