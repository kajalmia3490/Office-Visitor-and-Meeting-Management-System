"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { fetchListFromApi } from "../../lib/fetch-with-fallback";
import { dateText, personName, text, type RecordValue } from "../../lib/record-utils";
import { PreviewNotice } from "./preview-notice";
import { StatusBadge } from "./status-badge";

type Column = {
  header: string;
  cell: (item: RecordValue) => string;
};

export function SimpleListPanel({
  title,
  description,
  apiPath,
  columns,
  searchPlaceholder,
}: {
  title: string;
  description: string;
  /** REST path under /api/v1, e.g. `/users?limit=100` */
  apiPath: string;
  columns: Column[];
  searchPlaceholder?: string;
}) {
  const [items, setItems] = useState<RecordValue[]>([]);
  const [total, setTotal] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const result = await fetchListFromApi(apiPath);
      setItems(result.data);
      setTotal(result.meta?.total ?? result.data.length);
    } catch (err) {
      setItems([]);
      setTotal(null);
      setError(err instanceof Error ? err.message : "Failed to load records");
    } finally {
      setLoading(false);
    }
  }, [apiPath]);

  useEffect(() => {
    const timer = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(timer);
  }, [load]);

  const filtered = useMemo(() => {
    const q = query.toLowerCase();
    return items.filter((item) => JSON.stringify(item).toLowerCase().includes(q));
  }, [items, query]);

  return (
    <>
      <PreviewNotice show={Boolean(error)} message={error} />
      <section className="workflow-panel panel">
        <div className="panel-heading">
          <div>
            <p className="eyebrow">Workspace / {title}</p>
            <h2>{title}</h2>
            <p>
              {description}
              {!loading && total !== null ? ` · ${total} record${total === 1 ? "" : "s"} from API` : ""}
            </p>
          </div>
          <button className="button secondary" type="button" onClick={() => void load()}>
            Refresh
          </button>
        </div>
        <div className="workflow-toolbar">
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={searchPlaceholder ?? `Search ${title.toLowerCase()}...`}
            aria-label={`Search ${title}`}
          />
        </div>
        {loading ? (
          <div className="loading-state">
            <span className="spinner" />
            Loading...
          </div>
        ) : filtered.length === 0 ? (
          <div className="empty-state">No records found.</div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  {columns.map((col) => (
                    <th key={col.header}>{col.header}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.map((item, index) => (
                  <tr key={String(item._id ?? index)}>
                    {columns.map((col) => (
                      <td key={col.header}>{col.cell(item)}</td>
                    ))}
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

export function appointmentColumns(): Column[] {
  return [
    {
      header: "Visitor",
      cell: (item) => personName(item.visitor, text(item.visitorName, "Visitor")),
    },
    {
      header: "Host",
      cell: (item) => personName(item.hostEmployee, "—"),
    },
    {
      header: "Scheduled",
      cell: (item) => dateText(item.scheduledStartAt ?? item.startAt),
    },
    {
      header: "Status",
      cell: (item) => text(item.status, "pending").replaceAll("_", " "),
    },
  ];
}

export function notificationColumns(): Column[] {
  return [
    {
      header: "Title",
      cell: (item) => text(item.title ?? item.message, "Notification"),
    },
    {
      header: "Type",
      cell: (item) => text(item.type, "general").replaceAll("_", " "),
    },
    {
      header: "When",
      cell: (item) => dateText(item.createdAt),
    },
    {
      header: "Status",
      cell: (item) => (item.isRead || item.readAt ? "Read" : "Unread"),
    },
  ];
}

export function userColumns(): Column[] {
  return [
    {
      header: "User",
      cell: (item) => text(item.name, "User"),
    },
    {
      header: "Email",
      cell: (item) => text(item.email),
    },
    {
      header: "Employee ID",
      cell: (item) => text(item.employeeId),
    },
    {
      header: "Department",
      cell: (item) => text(asDept(item.department)),
    },
    {
      header: "Role",
      cell: (item) => text(item.role),
    },
    {
      header: "Last login",
      cell: (item) => dateText(item.lastLoginAt),
    },
  ];
}

export function departmentColumns(): Column[] {
  return [
    {
      header: "Department",
      cell: (item) => text(item.name),
    },
    {
      header: "Code",
      cell: (item) => text(item.code),
    },
    {
      header: "Head",
      cell: (item) => personName(item.head, "—"),
    },
    {
      header: "Members",
      cell: (item) => String(item.memberCount ?? item.members ?? "—"),
    },
    {
      header: "Status",
      cell: (item) => (item.isActive === false ? "inactive" : "active"),
    },
  ];
}

export function auditLogColumns(): Column[] {
  return [
    {
      header: "Action",
      cell: (item) => text(item.action, "event").replaceAll("_", " "),
    },
    {
      header: "Actor",
      cell: (item) => personName(item.user ?? item.actor, "System"),
    },
    {
      header: "Entity",
      cell: (item) => {
        const moduleName = text(item.module, "");
        const description = text(item.description, "");
        if (moduleName && description !== "—") return `${moduleName} · ${description}`;
        return moduleName || description || "—";
      },
    },
    {
      header: "When",
      cell: (item) => dateText(item.createdAt),
    },
  ];
}

function asDept(value: unknown) {
  if (!value) return "—";
  if (typeof value === "string") return value;
  const dept = value as RecordValue;
  return text(dept.name ?? dept.code);
}

export function StatusCell({ value }: { value: string }) {
  return <StatusBadge>{value}</StatusBadge>;
}
