# disk-bump-lab

基于 d3-force 步进（`src/simulation.js` + `src/collide.js`）的双圆盘碰撞实验记录。

## 第八格场景（BUMP-08）

- 左圆盘半径 10，出发圆心 `(0, 0)`；右圆盘半径 16，出发圆心 `(12, 9)`。
- 出发两心距离 15 < 半径之和 26，初始重叠 11。
- `forceCollide(d => d.r).strength(1).iterations(1)`；速度衰减与 alpha 冷却用步进默认值；
  `.stop()` 关闭节拍器，手动 `tick()` 八格。
- 第八格结果：左心 `(-9.3327, -6.9995)`，右心 `(15.6456, 11.7342)`，两心距离 `31.2229`
  （贴住距离 26 仅作备注参照，第八格已超出 `5.2229`）。

## 查看场地记录与画面

直接用浏览器打开 `index.html`（也可以用任意静态服务器托管仓库根目录）。
页面中的画面、逐拍表与复算校验都由 `demo/lab.js` 调用本仓库 `src/` 实跑生成；
`demo/lab.bundle.js` 是用 Rollup 打包好的浏览器脚本（改了 `demo/lab.js` 后运行
`npm run build:demo` 重新生成）。页面内嵌了中文字体回退（`demo/fonts/bump-cjk.ttf`），
在没有中文字体的环境里也能正常显示。

导出的第八格画面在 `img/bump-frame-8.png`，整页报告在 `img/bump-lab-report.png`。

## 复现与测试

```sh
npm install
npm test            # 含 test/bump-scene-test.js，锁定上述八位小数记录
npm run lint
npm run build:demo  # 重新打包 demo/lab.bundle.js
```

`npm test` 原有 18 个引擎测试与新增的 4 个第八格场景测试全部通过。
