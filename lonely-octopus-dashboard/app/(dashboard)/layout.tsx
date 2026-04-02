import { getAllSources } from "@/db/queries/sources";
import { Sidebar } from "@/components/layout/Sidebar";
import { Topbar } from "@/components/layout/Topbar";
import { SourceFilterProvider } from "@/context/SourceFilterContext";
import db from "@/db/index";

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const sources = getAllSources();
  const lastRun = db.prepare(
    "SELECT triggered_at FROM refresh_log ORDER BY triggered_at DESC LIMIT 1"
  ).get() as { triggered_at: string } | undefined;

  return (
    <SourceFilterProvider>
      <div className="flex h-screen overflow-hidden">
        <Sidebar />
        <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
          <Topbar sources={sources} lastRefreshed={lastRun?.triggered_at} />
          <main className="flex-1 overflow-y-auto p-5">
            {children}
          </main>
        </div>
      </div>
    </SourceFilterProvider>
  );
}
