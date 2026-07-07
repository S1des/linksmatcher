# Links Matcher

轻量链接匹配前台。输入 URL / 域名，或上传 `.xlsx` 文件，后端会提取域名并匹配下面四个数据源。

| Source | Table |
| --- | --- |
| Adsy | `adsy_new_datas` |
| Collaborator | `collaborator_new_datas` |
| LinksManagement | `linksmanagement_datas` |
| LinksManagement Guest Post | `linksmanagement_guest_post_datas` |

## Environment

复制环境配置：

```bash
cp .env.example .env
```

填写 `.env`：

```env
MATCHER_MYSQL_HOST=127.0.0.1
MATCHER_MYSQL_PORT=3306
MATCHER_MYSQL_USER=your_user
MATCHER_MYSQL_PASSWORD=your_password
MATCHER_MYSQL_DB=your_database
MATCHER_API_TOKEN=your_private_token
```

`MATCHER_API_TOKEN` 是页面和 API 查询都要用的 token。不要提交 `.env`。

## Install

Backend:

```bash
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
```

Frontend:

```bash
cd frontend
npm install
```

## Run

Backend:

```bash
source .venv/bin/activate
python -m uvicorn backend.main:app --host 127.0.0.1 --port 8000
```

Frontend dev:

```bash
cd frontend
npm run dev
```

Open:

```text
http://127.0.0.1:5173
```

Production build:

```bash
cd frontend
npm run build
```

Nginx 静态目录指向：

```text
frontend/dist
```

Nginx 静态 + SPA 路由（`/doc` 由前端处理，需要 `try_files`）：

```nginx
location /
{
    root /path/to/frontend/dist;
    try_files $uri $uri/ /index.html;
    add_header Cache-Control no-cache;
}
```

Nginx API 反代：

```nginx
location ^~ /api/
{
    proxy_pass http://127.0.0.1:8000/api/;
    proxy_set_header Host $host;
    proxy_set_header X-Real-IP $remote_addr;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header REMOTE-HOST $remote_addr;
    proxy_http_version 1.1;
    add_header Cache-Control no-cache;
}
```

## API Authentication

除 `/api/health` 外，查询和导出接口都需要 token。

推荐请求头：

```http
X-API-Token: your_private_token
```

也支持：

```http
Authorization: Bearer your_private_token
```

未传 token 或 token 错误会返回：

```json
{"detail":"Invalid API token."}
```

服务端没有配置 `MATCHER_API_TOKEN` 会返回 500：

```json
{"detail":"MATCHER_API_TOKEN is not configured."}
```

## API: Health

检查后端是否存活。

```http
GET /api/health
```

示例：

```bash
curl http://127.0.0.1:8000/api/health
```

返回：

```json
{"ok":true}
```

## API: Match

匹配输入域名或 URL。

```http
POST /api/match
Content-Type: multipart/form-data
X-API-Token: your_private_token
```

请求参数：

| Name | Type | Required | Description |
| --- | --- | --- | --- |
| `domain` | string（可重复） | no | 域名或 URL。可多次传同一字段名（每次一个），也可在单个字段内用换行 / 空格 / 逗号 / 分号分隔 |
| `file` | file | no | `.xlsx` 文件。后端会扫描所有 sheet 的所有单元格并提取 URL / 域名 |

`domain` 和 `file` 至少要有一个有效输入。

curl —— 多个 `-F domain` 传多域名：

```bash
curl -X POST http://127.0.0.1:8000/api/match \
  -H "X-API-Token: your_private_token" \
  -F "domain=example.com" \
  -F "domain=techbullion.com" \
  -F "domain=www.site.org"
```

curl —— 单个字段内换行（bash `$'...'` 语法）：

```bash
curl -X POST http://127.0.0.1:8000/api/match \
  -H "X-API-Token: your_private_token" \
  -F $'domain=example.com\ntechbullion.com\nwww.site.org'
```

上传 xlsx 示例：

```bash
curl -X POST http://127.0.0.1:8000/api/match \
  -H "X-API-Token: your_private_token" \
  -F "domain=example.com" \
  -F "file=@domains.xlsx"
```

返回结构（只包含有匹配数据的来源）：

```json
{
  "inputs": ["example.com", "techbullion.com",...(每个库结构不一样)],
  "total": 3,
  "sources": [
    {
      "key": "linksmanagement",
      "label": "LinksManagement",
      "count": 3,
      "columns": ["id", "domain", "page_id"],
      "rows": [
        {
          "id": "1",
          "domain": "example.com",
          "page_id": "123",
          "...":""
        }
      ]
    }
  ]
}
```

无匹配数据的来源不会出现在 `sources` 列表中。

## API: Export

导出匹配结果为 `.xlsx`。

```http
POST /api/export/{source}
Content-Type: application/json
X-API-Token: your_private_token
```

路径参数：

| Name | Required | Description |
| --- | --- | --- |
| `source` | yes | `adsy`、`collaborator`、`linksmanagement`、`linksmanagement_guest_post` 或 `all` |

请求 body：

直接把 `/api/match` 的完整 JSON 返回传给导出接口即可。

| Name | Type | Description |
| --- | --- | --- |
| `inputs` | array | 输入域名列表 |
| `total` | number | 总匹配行数 |
| `sources` | array | 各来源匹配结果（含 `key`、`label`、`count`、`columns`、`rows`） |

curl 示例：

```bash
curl -X POST http://127.0.0.1:8000/api/export/all \
  -H "X-API-Token: your_private_token" \
  -H "Content-Type: application/json" \
  --data @match_response.json \
  -o winndoo_links_matcher_all.xlsx
```

单独导出 Adsy：

```bash
curl -X POST http://127.0.0.1:8000/api/export/adsy \
  -H "X-API-Token: your_private_token" \
  -H "Content-Type: application/json" \
  --data @match_response.json \
  -o adsy.xlsx
```

## Python Example

```python
import requests

BASE_URL = "http://127.0.0.1:8000"
TOKEN = "your_private_token"

headers = {"X-API-Token": TOKEN}

# 传多个域名（同字段名重复）
response = requests.post(
    f"{BASE_URL}/api/match",
    headers=headers,
    data=[("domain", "example.com"), ("domain", "techbullion.com")],
    timeout=60,
)
response.raise_for_status()
data = response.json()

print(f"inputs: {data['inputs']}")
print(f"total matched rows: {data['total']}")
for source in data["sources"]:
    print(f"  {source['label']}: {source['count']} rows")

export_response = requests.post(
    f"{BASE_URL}/api/export/all",
    headers={**headers, "Content-Type": "application/json"},
    json=data,
    timeout=60,
)
export_response.raise_for_status()

with open("winndoo_links_matcher_all.xlsx", "wb") as f:
    f.write(export_response.content)
```

## Test Script

项目里带了接口测试脚本，覆盖鉴权、单域名、多域名、多值传参、响应结构校验和导出：

```bash
source .venv/bin/activate
python test_api.py --base-url http://127.0.0.1:8000
```

也可以手动传 token 和测试域名：

```bash
python test_api.py --base-url http://127.0.0.1:8000 --token your_private_token --domains example.com techbullion.com
```
