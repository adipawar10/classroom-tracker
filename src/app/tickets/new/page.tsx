import { NewTicketForm } from "./NewTicketForm";

export default function NewTicketPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">New ticket</h1>
        <p className="mt-1 text-sm text-white/55">
          Anyone can file a report. Operations assigns technicians after triage — you do not pick an assignee here.
        </p>
      </div>
      <NewTicketForm />
    </div>
  );
}
