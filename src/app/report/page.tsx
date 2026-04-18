import { PublicTicketForm } from "./PublicTicketForm";

export default function ReportPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Report a classroom issue</h1>
        <p className="mt-1 text-sm text-white/55">
          No sign-in required. Describe the problem and where it occurred — operations will assign AV staff.
        </p>
      </div>
      <PublicTicketForm />
    </div>
  );
}
