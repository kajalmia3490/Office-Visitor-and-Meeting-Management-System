"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { PreviewNotice } from "../../components/dashboard/preview-notice";
import { StatusBadge } from "../../components/dashboard/status-badge";
import { useAuth } from "../../lib/auth/auth-context";
import {
  dashboardService,
  toDashboardRole,
  type DashboardData,
  type DashboardRole,
} from "../../lib/dashboard-service";

const roleLabels: Record<DashboardRole, string> = {
  admin: "Administrator",
  receptionist: "Reception",
  security: "Security",
  employee: "Employee",
  management: "Management",
};

function greetingFor(name: string) {
  const hour = new Date().getHours();
  const hello =
    hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";
  const first = name.trim().split(/\s+/)[0] || "there";
  return `${hello}, ${first}`;
}

function todayLabel() {
  return new Date().toLocaleDateString(undefined, {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  });
}

function TrendChart({ points }: { points: { date: string; count: number }[] }) {
  const max = Math.max(1, ...points.map((point) => point.count));
  const width = 600;
  const height = 190;
  const coords = points.map((point, index) => {
    const x =
      points.length <= 1 ? 0 : (index / (points.length - 1)) * width;
    const y = height - (point.count / max) * (height - 20) - 10;
    return `${x},${y}`;
  });
  const line = coords.join(" ");
  const area = coords.length
    ? `M0 ${height} L${coords.map((c) => c.replace(",", " ")).join(" L")} L${width} ${height} Z`
    : "";

  return (
    <div className="chart">
      <div className="chart-y">
        <span>{max}</span>
        <span>{Math.round(max * 0.75)}</span>
        <span>{Math.round(max * 0.5)}</span>
        <span>{Math.round(max * 0.25)}</span>
        <span>0</span>
      </div>
      <div className="chart-area">
        <div className="grid-lines">
          <i />
          <i />
          <i />
          <i />
          <i />
        </div>
        {points.length === 0 ? (
          <div className="empty-state">No visit activity yet.</div>
        ) : (
          <svg
            viewBox={`0 0 ${width} ${height}`}
            preserveAspectRatio="none"
            role="img"
            aria-label="Visitor activity chart"
          >
            <defs>
              <linearGradient id="fill" x1="0" x2="0" y1="0" y2="1">
                <stop offset="0%" stopColor="#2563eb" stopOpacity=".18" />
                <stop offset="100%" stopColor="#2563eb" stopOpacity="0" />
              </linearGradient>
            </defs>
            <path d={area} fill="url(#fill)" />
            <polyline
              points={line}
              fill="none"
              stroke="#2563eb"
              strokeWidth="3"
            />
          </svg>
        )}
        <div className="chart-x">
          {points.map((point) => (
            <span key={point.date}>
              {point.date
                ? new Date(`${point.date}T00:00:00Z`).toLocaleDateString(
                    undefined,
                    { weekday: "short" },
                  )
                : "—"}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

export default function DashboardHomePage() {
  const { user } = useAuth();
  const [role, setRole] = useState<DashboardRole>("admin");
  const [data, setData] = useState<DashboardData | null>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [error, setError] = useState("");

  useEffect(() => {
    if (user?.role) setRole(toDashboardRole(user.role));
  }, [user?.role]);

  useEffect(() => {
    let cancelled = false;
    setStatus("loading");
    setError("");
    const timer = window.setTimeout(() => {
      dashboardService
        .get(role)
        .then((result) => {
          if (cancelled) return;
          setData(result.data);
          setStatus("ready");
        })
        .catch((err) => {
          if (cancelled) return;
          setData(null);
          setError(err instanceof Error ? err.message : "Failed to load dashboard");
          setStatus("error");
        });
    }, 0);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [role]);

  const dashboard = data;
  const title = useMemo(() => {
    if (user?.name && toDashboardRole(user.role) === role) {
      return greetingFor(user.name);
    }
    return `${roleLabels[role]} dashboard`;
  }, [user, role]);

  return (
    <>
      <div className="page-heading">
        <div>
          <p className="eyebrow">{todayLabel()}</p>
          <h1>{title}</h1>
          <p className="subheading">
            Here&apos;s what&apos;s happening across your office today.
          </p>
        </div>
        <div className="heading-actions">
          <select
            value={role}
            onChange={(e) => {
              setStatus("loading");
              setRole(e.target.value as DashboardRole);
            }}
            aria-label="Dashboard role view"
          >
            <option value="admin">Admin view</option>
            <option value="receptionist">Reception view</option>
            <option value="security">Security view</option>
            <option value="employee">Employee view</option>
            <option value="management">Management view</option>
          </select>
          <Link className="button primary" href="/dashboard/meetings">
            ＋ <span>Quick action</span>
          </Link>
        </div>
      </div>
      <PreviewNotice show={Boolean(error)} message={error} />
      {status === "loading" ? (
        <div className="loading-state">
          <span className="spinner" />
          Loading dashboard...
        </div>
      ) : !dashboard ? (
        <div className="empty-state">Unable to load live dashboard data.</div>
      ) : (
        <>
          <section className="stat-grid">
            {dashboard.stats.map((stat) => (
              <article className="stat-card" key={stat.label}>
                <div className={`stat-icon ${stat.tone}`}>{stat.icon}</div>
                <div className="stat-info">
                  <p>{stat.label}</p>
                  <strong>{stat.value}</strong>
                  <small>{stat.change}</small>
                </div>
              </article>
            ))}
          </section>
          <section className="dashboard-grid">
            <article className="panel activity-panel">
              <div className="panel-heading">
                <div>
                  <h2>Visitor activity</h2>
                  <p>Visits over the last 7 days</p>
                </div>
              </div>
              <TrendChart points={dashboard.visitTrend} />
            </article>
            <article className="panel">
              <div className="panel-heading">
                <div>
                  <h2>Upcoming meetings</h2>
                  <p>Your schedule for today</p>
                </div>
                <Link className="text-button" href="/dashboard/meetings">
                  View all →
                </Link>
              </div>
              <div className="meeting-list">
                {dashboard.upcomingMeetings.length === 0 ? (
                  <div className="empty-state">No upcoming meetings.</div>
                ) : (
                  dashboard.upcomingMeetings.map((meeting) => (
                    <div className="meeting-row" key={`${meeting.title}-${meeting.time}`}>
                      <span className={`meeting-dot ${meeting.color}`} />
                      <div>
                        <b>{meeting.title}</b>
                        <p>{meeting.time}</p>
                        <small>
                          {meeting.room} · {meeting.people}
                        </small>
                      </div>
                    </div>
                  ))
                )}
              </div>
              <Link className="add-button" href="/dashboard/meetings">
                ＋ Schedule a meeting
              </Link>
            </article>
          </section>
          <section className="panel table-panel">
            <div className="panel-heading">
              <div>
                <h2>Recent visitors</h2>
                <p>People who visited your office recently</p>
              </div>
              <div className="table-actions">
                <Link className="text-button" href="/dashboard/visitors">
                  View all →
                </Link>
              </div>
            </div>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Visitor</th>
                    <th>Host</th>
                    <th>Visit time</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {dashboard.recentVisitors.length === 0 ? (
                    <tr>
                      <td colSpan={4}>
                        <div className="empty-state">No visitor activity yet.</div>
                      </td>
                    </tr>
                  ) : (
                    dashboard.recentVisitors.map((visitor) => (
                      <tr key={`${visitor.name}-${visitor.time}`}>
                        <td>
                          <div className="visitor-cell">
                            <span className="visitor-avatar">{visitor.initials}</span>
                            <span>
                              <b>{visitor.name}</b>
                              <small>{visitor.company}</small>
                            </span>
                          </div>
                        </td>
                        <td>{visitor.host}</td>
                        <td>{visitor.time}</td>
                        <td>
                          <StatusBadge>{visitor.status}</StatusBadge>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </>
  );
}
