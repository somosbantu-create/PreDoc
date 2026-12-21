import Link from 'next/link';
import { LayoutDashboard, Image as ImageIcon, GitMerge, FileText, ClipboardList, Search, KanbanSquare } from 'lucide-react';

// Timeline, Transcriptions, Pitch Deck e Budget ainda são só maquete: as páginas
// continuam no código, mas ficam fora do menu até terem dados reais (ver plano, fase 1).

export default function Sidebar() {
  return (
    <div className="w-64 h-screen bg-[#131313] border-r border-[#262626] flex flex-col fixed left-0 top-0">
      <div className="p-6 border-b border-[#262626]">
        <h1 className="text-xl font-semibold text-[#e5e2e1] font-geist">DocPrePro</h1>
      </div>
      <nav className="flex-1 p-4 space-y-2">
        <NavItem href="/dashboard" icon={<LayoutDashboard size={18} />} label="Painel" />
        <NavItem href="/pre" icon={<ClipboardList size={18} />} label="Pré-produção" />
        <NavItem href="/pesquisa" icon={<Search size={18} />} label="Pesquisa" />
        <NavItem href="/tarefas" icon={<KanbanSquare size={18} />} label="Tarefas" />
        <NavItem href="/docs" icon={<FileText size={18} />} label="Fontes e busca" />
        <NavItem href="/graph" icon={<GitMerge size={18} />} label="Grafo e acervo" />
        <NavItem href="/canvas" icon={<ImageIcon size={18} />} label="Moodboard" />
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
