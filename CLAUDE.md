# 星際貨運 — 給 Claude 的工作規則

用戶會在不同電腦開發，每台都有自己的 Claude。以下規則每台都要照做。

## 同步
- **開工前（一定要做，別台電腦可能已經推了好幾輪）**：`git fetch`，切到 `dev` 並拉到最新（`git checkout dev && git pull`）。
- **每次改完**：commit 後 push 到 `dev`。
- **不要直接 push `main`**：用戶說「上版／上板／部署」才把 `dev` 合併進 `main` 並 push（main 會自動部署到 Vercel）。
- 正式網址：https://star-freight-game.vercel.app（Vercel 專案 faust777s-projects/star-freight，接 GitHub neon-freight 的 main）。
- 不要 push `claude/` 開頭的分支（會吃 Vercel 預覽額度）。

## 每輪改動
- 寫進 `DEVELOPMENT_LOG.md`「第 N 輪」：需求原文、做法、驗證。N 接在檔案裡最大的輪數後面。
- 數值、名稱、劇情集中在 `js/data.js`。
- 不用外部圖片素材，飛船、角色、寵物、LOGO 都用 Canvas／SVG 程式繪製。唯一例外：艦長室背景圖是使用者提供的（`assets/room/*.webp`，原圖用 PIL 縮成 1024×768 webp＋160×120 縮圖）。
- 用無頭瀏覽器（puppeteer）實際載入 `index.html` 驗證，沒有 page error 才算完成；平衡調整用 `G.sim.startRun` + `G.sim.step` 跑純模擬看勝率。
- **不用截圖驗證**（用戶 2026-12-01 指定）：更新或上版都不要截圖、不要看截圖比對畫面；驗證只用無頭瀏覽器檢查 page error／console error 與腳本斷言。本檔其他提到截圖、「要看」畫面或部署後像素驗證的步驟，以這條為準。

## 文字與音樂
- 畫面上的文字一律用 `G.t('繁中原文')`；英文在 `lang/en.js`（key＝繁中原文）。
- 程式裡要翻譯的字串用**單引號**（工具只抓單引號字串和 data.js 的值）。
- 改完跑 `node tools/i18n.js --missing` 補英文，再跑 `PYTHONIOENCODING=utf-8 node tools/i18n.js` 重新產生 `lang/zh-CN.js`（需要 python 套件 opencc-python-reimplemented；不要手改 zh-CN）。
- 背景音樂在 `js/bgm.js`，全部程式合成、不要放音檔。
- 神秘模式密碼在 `js/data.js` 的 `D.SECRET_CODE`。
