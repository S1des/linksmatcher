# Winndoo Links Matcher

本地链接匹配前台。输入 URL / 域名，或上传 `.xlsx`，匹配三张数据表：

| Source | Table |
| --- | --- |
| Adsy | `adsy_new_datas` |
| Collaborator | `collaborator_new_datas` |
| LinksManagement | `linksmanagement_datas` |
| LinksManagement Guest Post | `linksmanagement_guest_post_datas` |

## Install

Backend:

```powershell
cd D:\workspace\link_match
pip install -r link_matcher_app\requirements.txt
Copy-Item link_matcher_app\env.example link_matcher_app\.env
```

编辑 `link_matcher_app\.env`，填入 MySQL 连接信息。

Frontend:

```powershell
cd D:\workspace\link_match\link_matcher_app\frontend
npm install
```

## Run

Backend:

```powershell
cd D:\workspace\link_match
python -m uvicorn link_matcher_app.backend.main:app --reload --port 8000
```

Frontend:

```powershell
cd D:\workspace\link_match\link_matcher_app\frontend
npm run dev
```

Open:

```text
http://127.0.0.1:5173
```

## Database


```text
MATCHER_MYSQL_HOST=127.0.0.1
MATCHER_MYSQL_PORT=3306
MATCHER_MYSQL_USER=your_user
MATCHER_MYSQL_PASSWORD=your_password
MATCHER_MYSQL_DB=your_database
```

## Input

文本框支持：

```text
example.com
https://example.com/page
www.example.com
```

上传 `.xlsx` 时，后端会扫描所有 sheet 的所有单元格，自动提取能识别的 URL / 域名。

## Export

每个信源可以单独导出 `.xlsx`，也可以 `Export merged` 合并导出。合并导出会把三个来源写到同一个 Excel 文件的不同 sheet。
