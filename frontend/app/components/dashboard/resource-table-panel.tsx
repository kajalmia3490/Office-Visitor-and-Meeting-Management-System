"use client";

import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import { apiRequest } from "../../lib/api-client";
import { resourceService } from "../../lib/services/resource-service";
import { asRecord, dateText, text, type RecordValue } from "../../lib/record-utils";
import { PreviewNotice } from "./preview-notice";
import { StatusBadge } from "./status-badge";

export type ResourceSection =
  | "Visitors"
  | "Meetings"
  | "Meeting rooms"
  | "Active visitors";

function loadSection(section: ResourceSection) {
  if (section === "Active visitors") return resourceService.listActiveVisits();
  if (section === "Visitors") return resourceService.listVisitors();
  if (section === "Meetings") return resourceService.listMeetings();
  return resourceService.listMeetingRooms();
}

function apiBase(section: ResourceSection) {
  if (section === "Visitors") return "/visitors";
  if (section === "Meetings") return "/meetings";
  if (section === "Meeting rooms") return "/meeting-rooms";
  return "/visits";
}

export default function ResourceTablePanel({ section }: { section: ResourceSection }) {
  const [items, setItems] = useState<RecordValue[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [query, setQuery] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<RecordValue | null>(null);
  const [rooms, setRooms] = useState<RecordValue[]>([]);

  const endpoint = apiBase(section);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const result = await loadSection(section);
      setItems(result.data);
      if (section === "Meetings") {
        const roomResult = await resourceService.listMeetingRooms();
        setRooms(roomResult.data);
      }
    } catch (err) {
      setItems([]);
      setError(err instanceof Error ? err.message : "Failed to load records");
    } finally {
      setLoading(false);
    }
  }, [section]);

  useEffect(() => {
    const timer = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(timer);
  }, [load]);

  const filteredItems = useMemo(() => {
    const normalized = query.toLowerCase();
    return items.filter((item) =>
      JSON.stringify(item).toLowerCase().includes(normalized),
    );
  }, [items, query]);

  async function remove(item: RecordValue) {
    if (!item._id) return;
    if (section === "Meetings") {
      if (!window.confirm("Cancel this meeting?")) return;
      try {
        await apiRequest(`${endpoint}/${item._id}/cancel`, {
          method: "PATCH",
          body: JSON.stringify({}),
        });
        await load();
      } catch (err) {
        setMessage(err instanceof Error ? err.message : "Cancel failed.");
      }
      return;
    }
    if (!window.confirm("Delete this record?")) return;
    try {
      await apiRequest(`${endpoint}/${item._id}`, { method: "DELETE" });
      await load();
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "Delete failed.");
    }
  }

  async function checkOut(item: RecordValue) {
    if (!item._id) return;
    try {
      await apiRequest(`/visits/${item._id}/check-out`, {
        method: "POST",
        body: JSON.stringify({}),
      });
      await load();
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "Check-out failed.");
    }
  }

  return (
    <>
      <PreviewNotice show={Boolean(error)} message={error} />
      <section className="workflow-panel panel">
        <div className="panel-heading">
          <div>
            <p className="eyebrow">Workspace / {section}</p>
            <h2>{section}</h2>
            <p>Live records and actions for the office workflow.</p>
          </div>
          {section !== "Active visitors" && (
            <button
              className="button primary"
              onClick={() => {
                setEditing(null);
                setMessage("");
                setShowForm(true);
              }}
            >
              ＋ Add{" "}
              {section === "Visitors"
                ? "visitor"
                : section === "Meetings"
                  ? "meeting"
                  : "room"}
            </button>
          )}
        </div>
        {message && <div className="preview-notice">{message}</div>}
        <div className="workflow-toolbar">
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={`Search ${section.toLowerCase()}...`}
            aria-label={`Search ${section}`}
          />
          <button className="button secondary" type="button" onClick={() => void load()}>
            Refresh
          </button>
        </div>
        {loading ? (
          <div className="loading-state">
            <span className="spinner" />
            Loading records...
          </div>
        ) : filteredItems.length === 0 ? (
          <div className="empty-state">No records found.</div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Name / title</th>
                  <th>Details</th>
                  <th>Status / time</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {filteredItems.map((item) => {
                  const visitor = asRecord(item.visitor);
                  const room = asRecord(item.room);
                  const host = asRecord(item.hostEmployee);
                  const label = text(
                    item.fullName ?? item.name ?? item.title ?? visitor.fullName,
                    "Untitled",
                  );
                  const details =
                    section === "Visitors"
                      ? text(item.organization ?? item.company, "Independent")
                      : section === "Meeting rooms"
                        ? `${text(item.roomNumber)} · ${text(item.location)}`
                        : text(room.name ?? host.fullName ?? host.name, "—");
                  const status =
                    section === "Meeting rooms"
                      ? text(
                          item.status ??
                            (item.isActive === false ? "inactive" : "available"),
                        ).replaceAll("_", " ")
                      : text(item.status ?? item.visitStatus, "scheduled").replaceAll(
                          "_",
                          " ",
                        );
                  return (
                    <tr key={String(item._id ?? label)}>
                      <td>
                        <div className="visitor-cell">
                          <span className="visitor-avatar">
                            {label.slice(0, 2).toUpperCase()}
                          </span>
                          <span>
                            <b>{label}</b>
                            <small>{details}</small>
                          </span>
                        </div>
                      </td>
                      <td>
                        {section === "Meetings"
                          ? `${dateText(item.startAt)} · ${text(room.name)}`
                          : section === "Meeting rooms"
                            ? `Capacity ${String(item.capacity ?? "—")}${item.location ? ` · ${text(item.location)}` : ""}`
                            : details}
                      </td>
                      <td>
                        <StatusBadge>{status}</StatusBadge>
                      </td>
                      <td>
                        <div className="workflow-actions">
                          {section === "Active visitors" && (
                            <button
                              className="text-button"
                              type="button"
                              onClick={() => void checkOut(item)}
                            >
                              Check out
                            </button>
                          )}
                          {section !== "Active visitors" && (
                            <button
                              className="text-button"
                              type="button"
                              onClick={() => {
                                setEditing(item);
                                setMessage("");
                                setShowForm(true);
                              }}
                            >
                              Edit
                            </button>
                          )}
                          {section !== "Active visitors" && (
                            <button
                              className="text-button danger"
                              type="button"
                              onClick={() => void remove(item)}
                            >
                              {section === "Meetings" ? "Cancel" : "Delete"}
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        {showForm && (
          <WorkflowForm
            section={section}
            item={editing}
            rooms={rooms}
            onClose={() => setShowForm(false)}
            onSaved={() => {
              setShowForm(false);
              void load();
            }}
            onError={setMessage}
          />
        )}
      </section>
    </>
  );
}

function WorkflowForm({
  section,
  item,
  rooms,
  onClose,
  onSaved,
  onError,
}: {
  section: ResourceSection;
  item: RecordValue | null;
  rooms: RecordValue[];
  onClose: () => void;
  onSaved: () => void;
  onError: (message: string) => void;
}) {
  const existingRoom = asRecord(item?.room);
  const [name, setName] = useState(String(item?.fullName ?? item?.title ?? item?.name ?? ""));
  const [email, setEmail] = useState(String(item?.email ?? ""));
  const [phone, setPhone] = useState(String(item?.phone ?? ""));
  const [organization, setOrganization] = useState(String(item?.organization ?? ""));
  const [room, setRoom] = useState(
    String(existingRoom._id ?? item?.room ?? item?.roomNumber ?? ""),
  );
  const [startAt, setStartAt] = useState(String(item?.startAt ?? "").slice(0, 16));
  const [endAt, setEndAt] = useState(String(item?.endAt ?? "").slice(0, 16));
  const [capacity, setCapacity] = useState(String(item?.capacity ?? 8));
  const [location, setLocation] = useState(String(item?.location ?? ""));
  const [saving, setSaving] = useState(false);

  const path =
    section === "Visitors"
      ? "/visitors"
      : section === "Meetings"
        ? "/meetings"
        : "/meeting-rooms";

  async function submit(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    try {
      const trimmedName = name.trim();
      let body: Record<string, unknown>;

      if (section === "Visitors") {
        const trimmedPhone = phone.trim();
        if (trimmedName.length < 2) {
          throw new Error("Full name must be at least 2 characters.");
        }
        if (!/^\+?[0-9\s\-()]{6,20}$/.test(trimmedPhone)) {
          throw new Error("Enter a valid phone number (6–20 digits).");
        }
        body = {
          fullName: trimmedName,
          phone: trimmedPhone,
        };
        const trimmedEmail = email.trim();
        const trimmedOrg = organization.trim();
        if (trimmedEmail) body.email = trimmedEmail;
        if (trimmedOrg) body.organization = trimmedOrg;
      } else if (section === "Meetings") {
        if (trimmedName.length < 2) {
          throw new Error("Meeting title must be at least 2 characters.");
        }
        if (!room) {
          throw new Error("Select a meeting room.");
        }
        const start = new Date(startAt);
        const end = new Date(endAt);
        if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
          throw new Error("Enter valid start and end times.");
        }
        if (end <= start) {
          throw new Error("End time must be after start time.");
        }
        body = {
          title: trimmedName,
          room,
          startAt: start.toISOString(),
          endAt: end.toISOString(),
        };
      } else {
        const cap = Number(capacity);
        if (!trimmedName || !room.trim()) {
          throw new Error("Room name and room number are required.");
        }
        if (!Number.isFinite(cap) || cap < 1) {
          throw new Error("Capacity must be at least 1.");
        }
        body = {
          name: trimmedName,
          roomNumber: room.trim(),
          capacity: cap,
        };
        const trimmedLocation = location.trim();
        if (trimmedLocation) body.location = trimmedLocation;
      }

      await apiRequest(item?._id ? `${path}/${item._id}` : path, {
        method: item?._id ? "PATCH" : "POST",
        body: JSON.stringify(body),
      });
      onSaved();
    } catch (err) {
      onError(err instanceof Error ? err.message : "Save failed.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="modal-backdrop">
      <form className="workflow-modal panel" onSubmit={submit}>
        <div className="panel-heading">
          <div>
            <p className="eyebrow">{item ? "Edit" : "Create"}</p>
            <h2>{section}</h2>
          </div>
          <button type="button" className="icon-button" onClick={onClose} aria-label="Close">
            ×
          </button>
        </div>
        <label>
          Name / title
          <input
            required
            minLength={2}
            value={name}
            onChange={(event) => setName(event.target.value)}
          />
        </label>
        {section === "Visitors" && (
          <>
            <label>
              Email
              <input type="email" value={email} onChange={(event) => setEmail(event.target.value)} />
            </label>
            <label>
              Phone
              <input
                required
                value={phone}
                placeholder="+1 555 123 4567"
                onChange={(event) => setPhone(event.target.value)}
              />
            </label>
            <label>
              Organization
              <input
                value={organization}
                onChange={(event) => setOrganization(event.target.value)}
              />
            </label>
          </>
        )}
        {section === "Meetings" && (
          <>
            <label>
              Meeting room
              <select required value={room} onChange={(event) => setRoom(event.target.value)}>
                <option value="">Select a room</option>
                {rooms.map((entry) => (
                  <option key={String(entry._id)} value={String(entry._id)}>
                    {text(entry.name)} ({text(entry.roomNumber)})
                  </option>
                ))}
              </select>
            </label>
            <label>
              Start
              <input
                required
                type="datetime-local"
                value={startAt}
                onChange={(event) => setStartAt(event.target.value)}
              />
            </label>
            <label>
              End
              <input
                required
                type="datetime-local"
                value={endAt}
                onChange={(event) => setEndAt(event.target.value)}
              />
            </label>
          </>
        )}
        {section === "Meeting rooms" && (
          <>
            <label>
              Room number
              <input required value={room} onChange={(event) => setRoom(event.target.value)} />
            </label>
            <label>
              Location
              <input value={location} onChange={(event) => setLocation(event.target.value)} />
            </label>
            <label>
              Capacity
              <input
                required
                type="number"
                min="1"
                value={capacity}
                onChange={(event) => setCapacity(event.target.value)}
              />
            </label>
          </>
        )}
        <div className="modal-actions">
          <button type="button" className="button secondary" onClick={onClose}>
            Cancel
          </button>
          <button className="button primary" disabled={saving}>
            {saving ? "Saving..." : "Save"}
          </button>
        </div>
      </form>
    </div>
  );
}
