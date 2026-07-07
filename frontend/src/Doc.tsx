import "./styles.css";

const BASE = "https://link.winndoo.cn";

function Code({ children }: { children: string }) {
  return (
    <pre className="doc-code">
      <code>{children.trim()}</code>
    </pre>
  );
}

function Table({ head, rows }: { head: string[]; rows: string[][] }) {
  return (
    <div className="doc-table-wrap">
      <table className="doc-table">
        <thead>
          <tr>
            {head.map((h) => (
              <th key={h}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={i}>
              {row.map((cell, j) => (
                <td key={j}>{cell}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Endpoint({ method, path }: { method: string; path: string }) {
  return (
    <div className="doc-endpoint">
      <span className={`doc-method doc-method-${method.toLowerCase()}`}>{method}</span>
      <code className="doc-path">{path}</code>
    </div>
  );
}

export default function Doc() {
  return (
    <main className="doc-main">
      <div className="doc-wrap">
        <div className="doc-header">
          <h1>API Reference</h1>
          <p>
            Base URL: <code>{BASE}</code>
          </p>
        </div>

        {/* Authentication */}
        <section className="doc-section">
          <h2>Authentication</h2>
          <p>
            除 <code>/api/health</code> 外，所有接口都需要在请求头中携带 token。
          </p>
          <Code>{`X-API-Token: your_token`}</Code>
          <p>也支持 Bearer 格式：</p>
          <Code>{`Authorization: Bearer your_token`}</Code>
          <p className="doc-note">token 错误或缺失返回 <code>401</code>，服务端未配置 token 返回 <code>500</code>。</p>
        </section>

        {/* Health */}
        <section className="doc-section">
          <h2>Health Check</h2>
          <Endpoint method="GET" path="/api/health" />
          <p>检查后端是否存活，无需鉴权。</p>
          <Code>{`curl ${BASE}/api/health`}</Code>
          <p>返回：</p>
          <Code>{`{"ok": true}`}</Code>
        </section>

        {/* Match */}
        <section className="doc-section">
          <h2>Match Domains</h2>
          <Endpoint method="POST" path="/api/match" />
          <p>
            提取输入中的域名，在四个数据源（Adsy、Collaborator、LinksManagement、LinksManagement Guest Post）中查询匹配结果。
          </p>

          <h3>请求参数</h3>
          <p>
            Content-Type: <code>multipart/form-data</code>
          </p>
          <Table
            head={["参数", "类型", "必填", "说明"]}
            rows={[
              [
                "domain",
                "string（可重复）",
                "二选一",
                "域名或 URL，支持多次传同一字段（每次一个），也可在单个字段内用换行/空格/逗号/分号分隔",
              ],
              ["file", ".xlsx 文件", "二选一", "后端扫描所有 sheet 的全部单元格并提取域名"],
            ]}
          />

          <h3>curl 示例</h3>
          <p>多个域名（多次 <code>-F domain</code>）：</p>
          <Code>{`
curl -X POST ${BASE}/api/match \\
  -H "X-API-Token: your_token" \\
  -F "domain=example.com" \\
  -F "domain=techbullion.com" \\
  -F "domain=www.site.org"
          `}</Code>

          <p>单字段内换行（bash <code>$'...'</code> 语法）：</p>
          <Code>{`
curl -X POST ${BASE}/api/match \\
  -H "X-API-Token: your_token" \\
  -F $'domain=example.com\\ntechbullion.com\\nwww.site.org'
          `}</Code>

          <p>同时传域名和 xlsx 文件：</p>
          <Code>{`
curl -X POST ${BASE}/api/match \\
  -H "X-API-Token: your_token" \\
  -F "domain=example.com" \\
  -F "file=@domains.xlsx"
          `}</Code>

          <h3>返回结构</h3>
          <p>只有匹配到数据的来源才会出现在 <code>sources</code> 列表中。</p>
          <Code>{`
{
  "inputs": ["example.com", "techbullion.com"],
  "total": 3,
  "sources": [
    {
      "key": "linksmanagement",
      "label": "LinksManagement",
      "count": 3,
      "columns": ["id", "domain", "page_id", "..."],
      "rows": [
        { "id": "1", "domain": "example.com", "page_id": "123", "...": "" }
      ]
    }
  ]
}
          `}</Code>

          <Table
            head={["字段", "类型", "说明"]}
            rows={[
              ["inputs", "string[]", "经过归一化的输入域名列表"],
              ["total", "number", "所有来源的匹配总行数"],
              ["sources", "array", "有匹配数据的来源列表"],
              ["sources[].key", "string", "来源标识：adsy / collaborator / linksmanagement / linksmanagement_guest_post"],
              ["sources[].label", "string", "来源显示名称"],
              ["sources[].count", "number", "该来源的匹配行数"],
              ["sources[].columns", "string[]", "该来源的字段列表（各来源不同）"],
              ["sources[].rows", "object[]", "匹配到的数据行"],
            ]}
          />
        </section>

        {/* Export */}
        <section className="doc-section">
          <h2>Export Results</h2>
          <Endpoint method="POST" path="/api/export/{source}" />
          <p>将匹配结果导出为 <code>.xlsx</code> 文件。</p>

          <h3>路径参数</h3>
          <Table
            head={["参数", "说明"]}
            rows={[
              ["source", "adsy、collaborator、linksmanagement、linksmanagement_guest_post 或 all（导出全部有数据的来源）"],
            ]}
          />

          <h3>请求 Body</h3>
          <p>
            Content-Type: <code>application/json</code>。直接把 <code>/api/match</code> 的完整返回 JSON 作为 body 传入即可。
          </p>

          <h3>curl 示例</h3>
          <p>先将 match 结果保存到文件：</p>
          <Code>{`
curl -X POST ${BASE}/api/match \\
  -H "X-API-Token: your_token" \\
  -F "domain=example.com" \\
  -o match_response.json
          `}</Code>

          <p>导出全部来源：</p>
          <Code>{`
curl -X POST ${BASE}/api/export/all \\
  -H "X-API-Token: your_token" \\
  -H "Content-Type: application/json" \\
  --data @match_response.json \\
  -o result.xlsx
          `}</Code>

          <p>单独导出某个来源（以 adsy 为例）：</p>
          <Code>{`
curl -X POST ${BASE}/api/export/adsy \\
  -H "X-API-Token: your_token" \\
  -H "Content-Type: application/json" \\
  --data @match_response.json \\
  -o adsy.xlsx
          `}</Code>

          <p className="doc-note">返回的响应头包含 <code>Content-Disposition: attachment; filename="..."</code>，浏览器会自动触发下载。</p>
        </section>

        <footer className="doc-footer">
          Winndoo Links Matcher · <a href="/">返回主页</a>
        </footer>
      </div>
    </main>
  );
}
