import Link from 'next/link';
import { LayoutDashboard, Image as ImageIcon, GitMerge, ListVideo, FileText, Presentation, DollarSign } from 'lucide-react';

export default function Sidebar() {
  return (
    <div className="w-64 h-screen bg-[#131313] border-r border-[#262626] flex flex-col fixed left-0 top-0">
      <div className="p-6 border-b border-[#262626]">
        <h1 className="text-xl font-semibold text-[#e5e2e1] font-geist">DocPrePro</h1>
      </div>
      <nav className="flex-1 p-4 space-y-2">
        <NavItem href="/dashboard" icon={<LayoutDashboard size={18} />} label="Dashboard" />
        <NavItem href="/canvas" icon={<ImageIcon size={18} />} label="Moodboard & Canvas" />
        <NavItem href="/graph" icon={<GitMerge size={18} />} label="Knowledge Graph" />
        <NavItem href="/timeline" icon={<ListVideo size={18} />} label="Timeline" />
        <NavItem href="/transcriptions" icon={<FileText size={18} />} label="Transcriptions" />
        <NavItem href="/pitch-deck" icon={<Presentation size={18} />} label="Pitch Deck" />
        <NavItem href="/budget" icon={<DollarSign size={18} />} label="Budget" />
        <NavItem href="/roadmap" icon={<FileText size={18} />} label="Roadmap" />
        <NavItem href="/docs" icon={<FileText size={18} />} label="Docs & RAG" />
      </nav>
    </div>
  );
}

function NavItem({ href, icon, label }: { href: string; icon: React.ReactNode; label: string }) {
  return (
    <Link href={href} className="flex items-center space-x-3 px-4 py-2 text-[#b4b5b5] hover:text-[#ffb000] hover:bg-[#1a1c1c] rounded-md transition-colors">
      {icon}
      <span className="font-geist text-sm">{label}</span>
    </Link>
  );
}
