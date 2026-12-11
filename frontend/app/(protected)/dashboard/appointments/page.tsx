"use client";

import {
  SimpleListPanel,
  appointmentColumns,
} from "../../../components/dashboard/simple-list-panel";

export default function AppointmentsPage() {
  return (
    <SimpleListPanel
      title="Appointments"
      description="Scheduled visits and approval status."
      apiPath="/appointments?limit=100"
      columns={appointmentColumns()}
    />
  );
}