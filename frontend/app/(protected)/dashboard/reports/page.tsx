"use client";

import { useCallback, useEffect, useState } from "react";
import { PreviewNotice } from "../../../components/dashboard/preview-notice";
import { resourceService } from "../../../lib/services/resource-service";

type ReportRow = { label: string; value: string; period: string };

type ReportCard = {
  id: string;
  title: string;
  description: string;
  path: string;
};

const REPORT_CARDS: ReportCard[] = [
  {
    id: "visitors",
    title: "Visitor reports",
    description: "Arrivals, trends, and visit types for a date range.",
    path: "/reports/visitors",
  },
  {
    id: "meetings",
    title: "Meeting reports",
    description: "Scheduled meetings and room usage.",
    path: "/reports/meetings",
  },
  {
    id: "rooms",
    title: "Room utilization",
    description: "How meeting rooms are being used.",
    path: "/reports/rooms",
  },
  {
    id: "active",
    title: "Active visitors",
    description: "Who is currently checked in.",
    path: "/reports/active-visitors",
  },
];

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" ? (value as Record<string, unknown>) : {};
}

function formatPeriod(range: Record<string, unknown>) {
  const from = range.from ? new Date(String(range.from)).toLocaleDateString() : "—";
  const to = range.to ? new Date(String(range.to)).toLocaleDateString() : "—";
  return `${from} – ${to}`;
}

function rowsFromVisitorReport(payload: unknown): ReportRow[] {
  const data = asRecord(payload);
  const summary = asRecord(data.summary);
  const range = asRecord(data.range);
  const period = formatPeriod(range);
  const entries: Array<[string, unknown]> = [
    ["Total visits", summary.totalVisits ?? data.totalVisits],
    ["Unique visitors", summary.uniqueVisitors ?? data.uniqueVisitors],
    ["Completed visits", summary.completedVisits ?? data.completedVisits],
    [
      "Average visit (min)",
      summary.averageVisitMinutes ?? data.averageVisitMinutes ?? "—",
    ],
  ];
  return entries
    .filter(([, value]) => value !== undefined && value !== null)
    .map(([label, value]) => ({
      label,
      value: String(value),
      period,
    }));
}

function rowsFromGenericReport(payload: unknown, title: string): ReportRow[] {
  const data = asRecord(payload);
  const range = asRecord(data.range);
  const period = formatPeriod(range);
  if (Array.isArray(data.items)) {
    return [
      {
        label: `${title} records`,
        value: String(data.items.length),
        period,
      },
    ];
  }
  const summary = asRecord(data.summary);
  return Object.entries({ ...summary, ...data })
    .filter(
      ([key, value]) =>
        !["range", "summary", "items", "meta", "byDay", "byType", "byStatus"].includes(key) &&
        (typeof value === "number" || typeof value === "string"),
    )
    .slice(0, 8)
    .map(([label, value]) => ({
      label: label.replaceAll(/([A-Z])/g, " $1").replace(/^./, (c) => c.toUpperCase()),
      value: String(value),
      period,
    }));
}

export default function ReportsPage() {
  const [activePath, setActivePath] = useState("/reports/visitors");
  const [summary, setSummary] = useState<ReportRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async (path = activePath) => {
    setLoading(true);
    setError("");
    try {
      const payload = await resourceService.getReport<unknown>(path);
      const rows =
        path.includes("visitors") && !path.includes("active")
          ? rowsFromVisitorReport(payload)
          : rowsFromGenericReport(payload, path.split("/").pop() || "Report");
      setSummary(rows.length ? rows : [{ label: "Records", value: "0", period: "—" }]);
    } catch (err) {
      setSummary([]);
      setError(err instanceof Error ? err.message : "Failed to load report");
    } finally {
      setLoading(false);
    }
  }, [activePath]);

  useEffect(() => {
    const timer = window.setTimeout(() => void load(activePath), 0);
    return () => window.clearTimeout(timer);
  }, [activePath, load]);

  return (
    <>
      <div className="page-heading">
        <div>
          <p className="eyebrow">Insights</p>
          <h1>Reports</h1>
          <p className="subheading">Operational summaries and export-ready views.</p>
        </div>
        <button className="button secondary" type="button" onClick={() => void load()}>
          Refresh
        </button>
      </div>
      <PreviewNotice show={Boolean(error)} message={error} />
      <section className="report-card-grid">
        {REPORT_CARDS.map((card) => (
          <article className="panel report-card" key={card.id}>
            <h2>{card.title}</h2>
            <p>{card.description}</p>
            <button
              className="text-button"
              type="button"
              onClick={() => setActivePath(card.path)}
            >
              Open report →
            </button>
          </article>
        ))}
      </section>
      <section className="panel table-panel">
        <div className="panel-heading">
          <div>
            <h2>Report summary</h2>
            <p>Live metrics from {activePath}</p>
          </div>
        </div>
        {loading ? (
          <div className="loading-state">
            <span className="spinner" />
            Loading report...
          </div>
        ) : summary.length === 0 ? (
          <div className="empty-state">No report data available.</div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Metric</th>
                  <th>Value</th>
                  <th>Period</th>
                </tr>
              </thead>
              <tbody>
                {summary.map((row) => (
                  <tr key={`${row.label}-${row.period}`}>
                    <td>{row.label}</td>
                    <td>{row.value}</td>
                    <td>{row.period}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  );
}
