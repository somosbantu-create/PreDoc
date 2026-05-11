import TopBar from "@/components/TopBar";

export default function DashboardPage() {
  return (
    <>
      <TopBar title="Dashboard" />
      <div className="p-8 h-full overflow-y-auto">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <StatCard title="Total Clips" value="1,245" />
          <StatCard title="AI Insights" value="84" />
          <StatCard title="Phase" value="Pre-production" />
        </div>

        <h3 className="text-[#ffb000] text-sm font-semibold tracking-wider mb-4 font-mono">MODULE SHORTCUTS</h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          <ModuleCard title="Moodboard" />
          <ModuleCard title="Timeline" />
          <ModuleCard title="Knowledge Graph" />
          <ModuleCard title="Transcriptions" />
        </div>
      </div>
    </>
  );
}

function StatCard({ title, value }: { title: string; value: string }) {
  return (
    <div className="bg-[#1a1a1a] p-6 rounded border border-[#262626]">
      <h4 className="text-[#b4b5b5] text-xs font-mono mb-2">{title}</h4>
      <p className="text-3xl font-semibold text-[#e5e2e1]">{value}</p>
    </div>
  );
}

function ModuleCard({ title }: { title: string }) {
  return (
    <div className="bg-[#1a1a1a] aspect-square rounded border border-[#262626] p-4 flex flex-col justify-end hover:border-[#ffb000] cursor-pointer transition-colors group">
      <h4 className="text-[#e5e2e1] group-hover:text-[#ffb000] font-medium">{title}</h4>
    </div>
  );
}
