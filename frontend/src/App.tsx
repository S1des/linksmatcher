import { ChevronDown, Download, FileSpreadsheet, KeyRound, Link2, Loader2, RotateCcw, Search } from "lucide-react";
import { FormEvent, useMemo, useState } from "react";
import { exportResults, matchLinks, MatchResponse, SourceKey, SourceResult } from "./api";
import "./styles.css";

const SOURCE_DESCRIPTIONS: Record<SourceKey, string> = {
  adsy: "Adsy inventory with placement prices, traffic and marketplace attributes.",
  collaborator: "Collaborator catalog data with publication prices, traffic and link attributes.",
  linksmanagement: "LinksManagement Buy Links inventory with page-level prices and authority metrics.",
  linksmanagement_guest_post: "LinksManagement Guest Post inventory with site cost, traffic and quality fields.",
};

function formatColumn(column: string) {
  return column.replace(/^_/, "").replace(/_/g, " ");
}

function compactValue(value: unknown) {
  if (value === null || value === undefined || value === "") return "-";
  const text = String(value);
  return text.length > 140 ? `${text.slice(0, 140)}...` : text;
}

function ResultTable({ source, rows }: { source: SourceResult; rows: Array<Record<string, string>> }) {
  const columns = source.columns.filter((column) => column !== "id").slice(0, 14);

  if (!rows.length) {
    return <div className="empty-state">No matched rows in this source.</div>;
  }

  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            {columns.map((column) => (
              <th key={column}>{formatColumn(column)}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, index) => (
            <tr key={`${source.key}-${row.id || index}`}>
              {columns.map((column) => (
                <td key={column} title={String(row[column] ?? "")}>
                  {compactValue(row[column])}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function SourcePanel({
  source,
  disabled,
  onExport,
  collapsed,
  onToggle,
}: {
  source: SourceResult;
  disabled: boolean;
  onExport: () => void;
  collapsed: boolean;
  onToggle: () => void;
}) {
  return (
    <section className={`source-panel ${collapsed ? "is-collapsed" : ""}`}>
      <div className="source-head">
        <button className="source-toggle" type="button" onClick={onToggle}>
          <div>
            <h2>{source.label}</h2>
            <p>{SOURCE_DESCRIPTIONS[source.key]}</p>
          </div>
          <ChevronDown className="chevron" size={20} />
        </button>
        <div className="source-actions">
          <span className="count-pill">{source.count.toLocaleString()} rows</span>
          <button className="icon-button" disabled={disabled} onClick={onExport} title="Export this source" type="button">
            <Download size={17} />
          </button>
        </div>
      </div>
      {!collapsed && <ResultTable source={source} rows={source.rows} />}
    </section>
  );
}

export default function App() {
  const [text, setText] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [token, setToken] = useState("");
  const [data, setData] = useState<MatchResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [exporting, setExporting] = useState(false);
  const [collapsedSources, setCollapsedSources] = useState<Record<string, boolean>>({});

  const totalRows = data?.total ?? 0;

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setLoading(true);
    setError("");
    if (!token.trim()) {
      setLoading(false);
      setError("API token is required.");
      return;
    }
    try {
      setData(await matchLinks(text, file, token.trim()));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unknown error");
    } finally {
      setLoading(false);
    }
  }

  async function runExport(source: SourceKey | "all") {
    if (!data) return;
    if (!token.trim()) {
      setError("API token is required.");
      return;
    }
    setExporting(true);
    setError("");
    try {
      await exportResults(source, data, token.trim());
    } catch (err) {
      setError(err instanceof Error ? err.message : "Export failed");
    } finally {
      setExporting(false);
    }
  }

  function clearState() {
    setText("");
    setFile(null);
    setToken("");
    setData(null);
    setError("");
    setExporting(false);
    setCollapsedSources({});
  }

  return (
    <main>
      <header className="hero">
        <div>
          <h1>Winndoo Links Matcher</h1>
          <p>Paste URLs or import an XLSX file, then match domains across Adsy, Collaborator, LinksManagement, and LinksManagement Guest Post.</p>
        </div>
      </header>

      <section className="workspace centered">
        <form className="input-panel" onSubmit={onSubmit}>
          <div className="section-title">
            <Link2 size={18} />
            <span>Input</span>
          </div>
          <label className="token-field">
            <KeyRound size={18} />
            <input type="password" value={token} onChange={(event) => setToken(event.target.value)} placeholder="API token" autoComplete="off" />
          </label>
          <textarea value={text} onChange={(event) => setText(event.target.value)} placeholder={"example.com\nhttps://techbullion.com/page\nwww.site.org"} />
          <div className="action-row">
            <label className="action-button secondary-action">
              <FileSpreadsheet size={18} />
              <span className="button-label">{file ? file.name : "Import XLSX"}</span>
              <input type="file" accept=".xlsx" onChange={(event) => setFile(event.target.files?.[0] || null)} />
            </label>
            <button className="action-button primary-action" type="submit" disabled={loading || !token.trim()}>
              {loading ? <Loader2 className="spin" size={18} /> : <Search size={18} />}
              <span className="button-label">Match links</span>
            </button>
            <button className="action-button secondary-action" type="button" disabled={!data || exporting || !token.trim()} onClick={() => runExport("all")}>
              <Download size={18} />
              <span className="button-label">Export merged</span>
            </button>
            <button className="action-button secondary-action" type="button" onClick={clearState}>
              <RotateCcw size={18} />
              <span className="button-label">Clear</span>
            </button>
          </div>
          {error && <div className="error">{error}</div>}
        </form>
      </section>

      {data && (
        <div className="match-bar">
          <span>{data.inputs.length.toLocaleString()} input domains</span>
          <span>{totalRows.toLocaleString()} matched rows</span>
        </div>
      )}

      {data && (
        <section className="results">
          <div className="section-title output-title">
            <Download size={18} />
            <span>Output</span>
          </div>
          {data.sources.length ? (
            data.sources.map((source) => (
              <SourcePanel
                key={source.key}
                source={source}
                disabled={exporting}
                onExport={() => runExport(source.key)}
                collapsed={Boolean(collapsedSources[source.key])}
                onToggle={() =>
                  setCollapsedSources((current) => ({
                    ...current,
                    [source.key]: !current[source.key],
                  }))
                }
              />
            ))
          ) : (
            <div className="empty-state">No matched sources.</div>
          )}
        </section>
      )}
    </main>
  );
}
