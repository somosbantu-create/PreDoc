export default function TopBar({ title }: { title: string }) {
  return (
    <div className="h-16 bg-[#131313] border-b border-[#262626] flex items-center justify-between px-6 ml-64 fixed top-0 right-0 left-0 z-10">
      <h2 className="text-lg font-medium text-[#e5e2e1] font-geist">{title}</h2>
      <div className="flex items-center space-x-4">
        <button className="bg-[#ffb000] text-[#0d0d0d] px-4 py-1.5 rounded text-sm font-semibold hover:bg-[#ffba43] transition-colors">
          Export
        </button>
      </div>
    </div>
  );
}
