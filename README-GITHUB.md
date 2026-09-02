# qTarot GitHub 更新：搖動抽牌自動開啟

將以下三個檔案上傳到 `quincychen0313/qtarot` 的 Repository 根目錄：

- `index.html`：覆蓋原檔
- `qtarot-shake-draw.js`：覆蓋或新增
- `qtarot-shake-draw.css`：覆蓋或新增

完成後的行為：

- 每次進入網站時，搖動抽牌都預設為開啟狀態。
- 原本的「開始抽牌」按鈕完整保留。
- 按鈕旁只顯示小提示：`搖兩下也可以抽牌`。
- 英文版顯示：`Shake twice to draw`。
- 不顯示開關、設定卡、允許按鈕或權限狀態文字。
- 1.4 秒內偵測到兩次不同的有效搖動後，自動啟動原本抽牌流程。

建議 Commit message：

`Enable shake draw by default with exact compact hint`

## iPhone / iPad 限制

程式會在進站時立刻掛上動作感應器並啟用功能。如果 Safari 在目前瀏覽階段已授權，重新整理或再次進入時可直接搖動，不需要 qTarot 再顯示允許介面。

Safari 第一次使用，或 Safari 開始新的瀏覽階段後若系統重新要求授權，Apple 規定原生動作感應權限必須由使用者點擊觸發；本版會在使用者第一次正常點擊網站時請求系統權限，不會另外放一顆 qTarot「啟用」按鈕。
