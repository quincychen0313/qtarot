# qTarot GitHub Pages 版

這個版本可以直接放在公開 GitHub 儲存庫，牌組、語言、抽牌、問題導向解讀及本機紀錄都可使用。

## 上傳方式

1. 建立一個 Public repository。
2. 將 ZIP 解壓縮後，把最外層所有檔案上傳到 repository 根目錄。
3. 到 **Settings → Pages**。
4. 在 **Build and deployment** 選 **Deploy from a branch**。
5. Branch 選 `main`、資料夾選 `/ (root)`，再按 **Save**。

## AI 解牌限制

GitHub Pages 只能執行靜態網站，不能安全保存 OpenAI API Key，因此此版會使用內建的問題導向解讀。不要把 API Key 寫入 `config.js` 或任何公開 GitHub 檔案。

若要使用真正的 AI 深度解牌，請使用 Hostinger 版並依該版說明設定伺服器端金鑰。

## 原始碼

`source/` 內保留 React + TypeScript + Vite 原始碼，方便後續維護。網站實際顯示使用根目錄的已建置檔案。

