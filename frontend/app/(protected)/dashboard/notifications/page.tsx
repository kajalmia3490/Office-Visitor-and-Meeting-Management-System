"use client";

import {
  SimpleListPanel,
  notificationColumns,
} from "../../../components/dashboard/simple-list-panel";

export default function NotificationsPage() {
  return (
    <SimpleListPanel
      title="Notifications"
      description="Updates about visitors, meetings, and appointments."
      apiPath="/notifications?limit=100"
      columns={notificationColumns()}
    />
  );
}