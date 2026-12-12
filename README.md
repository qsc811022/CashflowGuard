# CashflowGuard 每月現金流試算

把孝親費、車貸、房貸、基本開銷、水電瓦斯等費用填進去，算出**每個月至少需要多少現金流**。

純 HTML / CSS / JavaScript，不需要安裝任何套件，可以直接部署到 GitHub Pages。

## 功能

- 分類輸入：孝親費、房貸、車貸、水電瓦斯、基本開銷、保險，也可以新增自訂類別與項目
- 繳費頻率換算：每月／每兩個月（如台電、自來水）／每季／每半年／每年（如保險），自動換算成每月金額
- 貸款試算：輸入貸款金額、年利率、年限（可設寬限期），算出每月應繳金額並一鍵套用
- 結果總覽：每月總支出、支出結構圓餅圖、每月結餘、一年總支出、6 個月緊急預備金
- 財務提醒：支出佔收入比例、房貸＋車貸是否超過收入 40%、保費是否超過收入 10%
- 自動儲存到瀏覽器（localStorage），可匯出／匯入 JSON 備份

## 本機使用

直接用瀏覽器打開 `index.html` 即可。

## 部署到 GitHub Pages

```bash
git init
git add .
git commit -m "init CashflowGuard"
git branch -M main
git remote add origin https://github.com/<你的帳號>/CashflowGuard.git
git push -u origin main
```

到 GitHub 專案頁 → **Settings** → **Pages** → Source 選 **Deploy from a branch**，Branch 選 `main`、資料夾 `/ (root)` → Save。

約 1 分鐘後即可在 `https://<你的帳號>.github.io/CashflowGuard/` 使用。
