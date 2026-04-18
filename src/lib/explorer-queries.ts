export const EXPLORER_QUERIES: Record<
  string,
  { title: string; description: string; sql: string }
> = {
  join_tickets: {
    title: "Open pipeline by location and assignee",
    description: "Tickets with building, room, device label, and assigned technician.",
    sql: `
SELECT
  t.id,
  t.title,
  t.status,
  t.priority,
  b.code AS building_code,
  r.roomNumber AS room,
  d.label AS device_label,
  u.name AS assignee_name,
  t.createdAt
FROM Ticket t
JOIN Room r ON t.roomId = r.id
JOIN Building b ON r.buildingId = b.id
LEFT JOIN Device d ON t.deviceId = d.id
LEFT JOIN User u ON t.assigneeId = u.id
ORDER BY datetime(t.createdAt) DESC
LIMIT 40
`,
  },
  agg_by_building: {
    title: "Volume by building and status",
    description: "Backlog and throughput grouped by site and ticket state.",
    sql: `
SELECT
  b.code AS building_code,
  b.name AS building_name,
  t.status,
  COUNT(*) AS ticket_count
FROM Ticket t
JOIN Room r ON t.roomId = r.id
JOIN Building b ON r.buildingId = b.id
GROUP BY b.code, b.name, t.status
ORDER BY b.code, t.status
`,
  },
  agg_worklog: {
    title: "Technician labor summary",
    description: "Average and total logged hours by team member.",
    sql: `
SELECT
  u.name AS technician,
  COUNT(*) AS log_entries,
  ROUND(AVG(w.hoursWorked), 2) AS avg_hours_per_log,
  ROUND(SUM(w.hoursWorked), 2) AS total_hours
FROM WorkLog w
JOIN User u ON w.authorId = u.id
GROUP BY u.id, u.name
ORDER BY total_hours DESC
`,
  },
  top_symptoms: {
    title: "Top symptoms on resolved tickets",
    description: "Recurring failure signals from closed work orders.",
    sql: `
SELECT
  s.code,
  s.label,
  COUNT(*) AS occurrences
FROM TicketSymptom ts
JOIN Symptom s ON ts.symptomId = s.id
JOIN Ticket t ON ts.ticketId = t.id
WHERE t.status IN ('CLOSED', 'RESOLVED')
GROUP BY s.code, s.label
ORDER BY occurrences DESC
`,
  },
};

export function explorerQueryList() {
  return Object.entries(EXPLORER_QUERIES).map(([id, v]) => ({
    id,
    title: v.title,
    description: v.description,
  }));
}
