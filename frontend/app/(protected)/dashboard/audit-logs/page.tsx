"use client";

import {
  SimpleListPanel,
  auditLogColumns,
} from "../../../components/dashboard/simple-list-panel";

export default function AuditLogsPage() {
  return (
    <SimpleListPanel
      title="Audit logs"
      description="Read-only system activity records."
      apiPath="/audit-logs?limit=100"
      columns={auditLogColumns()}
    />
  );
}
