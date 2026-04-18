import { explorerQueryList } from "@/lib/explorer-queries";
import { ExplorerClient } from "./ExplorerClient";

export default function ExplorerPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Analytics</h1>
        <p className="mt-1 max-w-3xl text-sm text-white/55">
          Run predefined operational reports against the live database: ticket pipeline by location, workload by
          technician, and recurring symptom patterns. Results are read-only and suitable for exports or screenshots.
        </p>
      </div>
      <ExplorerClient initialQueries={explorerQueryList()} />
    </div>
  );
}
