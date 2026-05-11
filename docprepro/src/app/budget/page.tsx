import TopBar from "@/components/TopBar";

export default function BudgetPage() {
  return (
    <>
      <TopBar title="Budget Dashboard" />
      <div className="p-8 h-full overflow-y-auto bg-[#0e0e0e] text-[#e5e2e1]">

        {/* Financial Summary */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <SummaryCard title="Total Budget" value="R$ 1.500.000" />
          <SummaryCard title="Actual Spend" value="R$ 450.000" progress={30} alert />
          <SummaryCard title="Remaining" value="R$ 1.050.000" />
          <SummaryCard title="Burn Rate / mo" value="R$ 150.000" />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">

          {/* Breakdown Table */}
          <div className="lg:col-span-2 bg-[#131313] border border-[#262626] rounded-lg p-6">
             <h3 className="text-lg font-medium mb-6">Budget Breakdown</h3>

             <div className="space-y-6">
                <PhaseSection title="Pre-production" total="R$ 200.000" items={[
                  { name: 'Script & Research', amount: 'R$ 80.000' },
                  { name: 'Location Scouting', amount: 'R$ 40.000' },
                  { name: 'Legal & Insurance', amount: 'R$ 80.000' }
                ]} />

                <PhaseSection title="Production" total="R$ 800.000" active items={[
                  { name: 'Crew (Diárias)', amount: 'R$ 350.000', alert: true },
                  { name: 'Equipment Rental', amount: 'R$ 250.000' },
                  { name: 'Travel & Logistics', amount: 'R$ 120.000' },
                  { name: 'Craft Services', amount: 'R$ 80.000' }
                ]} />

                <PhaseSection title="Post-production" total="R$ 500.000" items={[
                  { name: 'Editing', amount: 'R$ 200.000' },
                  { name: 'Sound Mix & Design', amount: 'R$ 150.000' },
                  { name: 'Color Grading', amount: 'R$ 100.000' },
                  { name: 'Archive Licensing', amount: 'R$ 50.000' }
                ]} />
             </div>
          </div>

          {/* Sidebar / Visualizations */}
          <div className="space-y-8">
             <div className="bg-[#131313] border border-[#262626] rounded-lg p-6">
                <h3 className="text-sm font-medium mb-4">Category Distribution</h3>
                <div className="aspect-square bg-[#1a1a1a] rounded-full border-[16px] border-[#ffb000] relative flex items-center justify-center mb-4">
                   {/* CSS Donut mock */}
                   <div className="absolute inset-0 rounded-full border-[16px] border-[#262626] border-l-transparent border-b-transparent transform rotate-45"></div>
                   <div className="text-center">
                     <span className="block text-2xl font-semibold">53%</span>
                     <span className="text-xs text-[#b4b5b5]">Production</span>
                   </div>
                </div>
                <ul className="text-xs space-y-2 text-[#b4b5b5] font-mono">
                  <li className="flex justify-between"><span>Production</span><span className="text-[#ffb000]">53%</span></li>
                  <li className="flex justify-between"><span>Post</span><span>33%</span></li>
                  <li className="flex justify-between"><span>Pre</span><span>14%</span></li>
                </ul>
             </div>

             <div className="bg-[#131313] border border-[#93000a] rounded-lg p-6 relative overflow-hidden">
                <div className="absolute top-0 left-0 w-1 h-full bg-[#ffb4ab]"></div>
                <h3 className="text-sm font-medium text-[#ffb4ab] mb-2">Alerts</h3>
                <ul className="space-y-3">
                  <li className="text-sm">
                    <span className="font-semibold block">Over Budget: Crew</span>
                    <span className="text-[#b4b5b5] text-xs">Exceeded allocated budget by R$ 15.000 due to extended location shoot.</span>
                  </li>
                  <li className="text-sm">
                    <span className="font-semibold block">Pending Invoice</span>
                    <span className="text-[#b4b5b5] text-xs">Arri Rental: R$ 45.000 due in 3 days.</span>
                  </li>
                </ul>
             </div>
          </div>

        </div>
      </div>
    </>
  );
}

function SummaryCard({ title, value, progress, alert }: { title: string, value: string, progress?: number, alert?: boolean }) {
  return (
    <div className={`bg-[#131313] p-6 rounded-lg border ${alert ? 'border-[#805600]' : 'border-[#262626]'}`}>
      <h4 className="text-[#b4b5b5] text-xs font-mono mb-2 uppercase">{title}</h4>
      <p className={`text-3xl font-semibold ${alert ? 'text-[#ffb000]' : 'text-[#e5e2e1]'}`}>{value}</p>
      {progress !== undefined && (
        <div className="mt-4 h-1 bg-[#262626] rounded-full overflow-hidden">
          <div className="h-full bg-[#ffb000]" style={{ width: `${progress}%` }}></div>
        </div>
      )}
    </div>
  )
}

function PhaseSection({ title, total, items, active }: { title: string, total: string, items: any[], active?: boolean }) {
  return (
    <div className="mb-6">
      <div className="flex justify-between items-end mb-4 border-b border-[#262626] pb-2">
         <h4 className={`text-sm font-mono ${active ? 'text-[#ffb000]' : 'text-[#b4b5b5]'} uppercase`}>{title}</h4>
         <span className="text-lg font-semibold">{total}</span>
      </div>
      <div className="space-y-2">
         {items.map((item, i) => (
           <div key={i} className="flex justify-between items-center text-sm p-2 hover:bg-[#1a1a1a] rounded transition-colors">
              <span className={item.alert ? 'text-[#ffb4ab]' : 'text-[#e5e2e1]'}>{item.name}</span>
              <span className="font-mono text-[#b4b5b5]">{item.amount}</span>
           </div>
         ))}
      </div>
    </div>
  )
}
