'use client'

import { useCallback, useEffect, useState } from 'react';
import TopBar from '@/components/TopBar';
import { useActiveProject } from '@/hooks/useActiveProject';
import { botaoPrimario, botaoSecundario, campo, linkAcao, tituloSecao } from '@/components/ui';

type Tipo = 'pesquisador' | 'checador' | 'provocador';
type Descricao = { nome: string; pede: string; faz: string };
type Verificacao = { citacoes: unknown[]; semCitacao: boolean; problemas: number; semTrecho: number; confiavel: boolean };
type Execucao = {
  id: string;
  tipo: Tipo;
  entrada: string;
  saida: string;
  veredito: string | null;
  motor: string;
  verificacao: Verificacao | null;
  fontes: { titulo: string; url: string | null }[];
  criadoEm: string;
};
type Sugerida = { id: string; origem: string; destino: string; strength?: number };

const COR_VEREDITO: Record<string, string> = {
  SUSTENTADA: 'text-[#7ee787]',
  CONTRADITA: 'text-[#ffb4ab]',
  'SEM BASE': 'text-[#b4b5b5]',
  'NÃO CONFERIDO': 'text-[#ffb000]',
};

function SeloVerificacao({ v }: { v: Verificacao | null }) {
  if (!v) return null;
  const [cor, texto] = v.confiavel
    ? ['text-[#7ee787]', `${v.citacoes.length} citação(ões) conferidas nas fontes`]
    : v.semCitacao
      ? ['text-[#ffb4ab]', 'Sem citação de fonte: trate como hipótese']
      : v.problemas
        ? ['text-[#ffb4ab]', `${v.problemas} citação(ões) não conferem: não use sem checar`]
        : ['text-[#ffb000]', `${v.semTrecho} citação(ões) sem trecho literal: confira`];
  return <p className={`text-xs font-mono ${cor}`}>{texto}</p>;
}

export default function PesquisaPage() {
  const { activeProject } = useActiveProject();
  const projeto = activeProject?.slug;
  const [descricoes, setDescricoes] = useState<Record<Tipo, Descricao> | null>(null);
  const [execucoes, setExecucoes] = useState<Execucao[]>([]);
  const [tipo, setTipo] = useState<Tipo>('pesquisador');
  const [entrada, setEntrada] = useState('');
  const [rodando, setRodando] = useState(false);
  const [aviso, setAviso] = useState('');
  const [aberta, setAberta] = useState<string | null>(null);
  const [sugeridas, setSugeridas] = useState<Sugerida[]>([]);
  const [marcadas, setMarcadas] = useState<Set<string>>(new Set());
  const [versao, setVersao] = useState(0);
  const recarregar = useCallback(() => setVersao((v) => v + 1), []);

  useEffect(() => {
    if (!projeto) return;
    let vivo = true;
    const q = encodeURIComponent(projeto);
    Promise.all([
      fetch(`/api/assistentes?project=${q}`).then((r) => r.json()),
      fetch(`/api/relacoes?project=${q}`).then((r) => r.json()),
    ]).then(([a, rel]) => {
      if (!vivo) return;
      if (a.success) {
        setDescricoes(a.assistentes);
        setExecucoes(a.execucoes);
      }
      if (rel.success) {
        setSugeridas(rel.sugeridas);
        setMarcadas(new Set());
      }
    });
    return () => {
      vivo = false;
    };
  }, [projeto, versao]);

  const rodar = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!projeto) return;
    setRodando(true);
    setAviso(`${descricoes?.[tipo].nome ?? 'Assistente'} trabalhando no modelo configurado...`);
    const r = await fetch('/api/assistentes', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ project: projeto, tipo, entrada }),
    })
      .then((x) => x.json())
      .catch(() => ({ success: false, error: 'Sem conexão com o servidor.' }));
    setRodando(false);
    if (r.success) {
      setAviso('Pronto. O resultado entrou no quadro de tarefas como "em revisão".');
      setEntrada('');
      setAberta(r.execucao.id);
      recarregar();
    } else setAviso(`Erro: ${r.error}`);
  };

  const apagar = async (id: string) => {
    if (!projeto || !confirm('Apagar este resultado do histórico?')) return;
    await fetch(`/api/assistentes?project=${encodeURIComponent(projeto)}&id=${encodeURIComponent(id)}`, { method: 'DELETE' });
    recarregar();
  };

  const decidir = async (acao: 'aprovar' | 'rejeitar', ids: string[]) => {
    if (!projeto || !ids.length) return;
    await fetch('/api/relacoes', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ project: projeto, acao, ids }),
    });
    recarregar();
  };

  if (!activeProject) {
    return (
      <>
        <TopBar title="Pesquisa" />
        <p className="p-6 text-xs font-mono text-[#ffb4ab]">Selecione ou crie um projeto no topo da tela.</p>
      </>
    );
  }

  return (
    <>
      <TopBar title="Pesquisa" />
      <div className="flex h-full bg-[#0e0e0e] text-[#e5e2e1] overflow-hidden">
        <div className="w-1/2 border-r border-[#262626] p-6 overflow-y-auto">
          <h2 className={tituloSecao}>ASSISTENTES</h2>
          <div className="grid grid-cols-3 gap-2 mb-4">
            {descricoes &&
              (Object.keys(descricoes) as Tipo[]).map((t) => (
                <button
                  key={t}
                  onClick={() => setTipo(t)}
                  className={`text-left p-3 rounded border ${
                    tipo === t ? 'border-[#ffb000]' : 'border-[#262626] hover:border-[#4a4a4a]'
                  }`}
                >
                  <div className={`text-sm ${tipo === t ? 'text-[#ffb000]' : ''}`}>{descricoes[t].nome}</div>
                  <div className="text-xs text-[#7a7a7a] mt-1">{descricoes[t].faz}</div>
                </button>
              ))}
          </div>
          <form onSubmit={rodar} className="space-y-3">
            <textarea
              className={`${campo} h-24`}
              value={entrada}
              onChange={(e) => setEntrada(e.target.value)}
              placeholder={descricoes?.[tipo].pede ?? ''}
            />
            <div className="flex items-center gap-3">
              <button disabled={rodando || (tipo !== 'provocador' && !entrada.trim())} className={botaoPrimario}>
                {rodando ? 'Trabalhando...' : `Rodar ${descricoes?.[tipo].nome ?? ''}`}
              </button>
              {aviso && <span className="text-xs font-mono text-[#00d0fe]">{aviso}</span>}
            </div>
          </form>

          <div className="flex justify-between items-center mt-8 mb-2">
            <h2 className="text-[#ffb000] font-mono text-sm">HISTÓRICO ({execucoes.length})</h2>
            <a href={`/api/assistentes?project=${encodeURIComponent(activeProject.slug)}&formato=dossie`} className={linkAcao}>
              baixar dossiê .md
            </a>
          </div>
          <ul className="space-y-2">
            {execucoes.map((e) => (
              <li key={e.id} className="border border-[#262626] rounded">
                <button onClick={() => setAberta(aberta === e.id ? null : e.id)} className="w-full text-left p-3">
                  <div className="flex justify-between gap-3">
                    <span className="text-sm">
                      <span className="text-[#7a7a7a] font-mono text-xs mr-2">{descricoes?.[e.tipo]?.nome}</span>
                      {e.entrada || 'Tema e abordagem'}
                    </span>
                    {e.veredito && <span className={`text-xs font-mono ${COR_VEREDITO[e.veredito] ?? ''}`}>{e.veredito}</span>}
                  </div>
                  <div className="text-xs font-mono text-[#7a7a7a] mt-1">
                    {e.criadoEm.slice(0, 16).replace('T', ' ')} · motor {e.motor}
                  </div>
                </button>
                {aberta === e.id && (
                  <div className="px-3 pb-3 space-y-2">
                    <SeloVerificacao v={e.verificacao} />
                    <p className="text-sm whitespace-pre-wrap">{e.saida}</p>
                    {e.fontes.length > 0 && (
                      <div className="text-xs font-mono text-[#b4b5b5]">
                        {e.fontes.map((f, i) => (
                          <div key={i}>
                            [Fonte {i + 1}] {f.titulo}
                          </div>
                        ))}
                      </div>
                    )}
                    <button onClick={() => apagar(e.id)} className="text-xs font-mono text-[#ffb4ab] hover:underline">
                      apagar
                    </button>
                  </div>
                )}
              </li>
            ))}
            {!execucoes.length && <li className="text-xs font-mono text-[#7a7a7a]">Nenhum resultado ainda.</li>}
          </ul>
        </div>

        <div className="flex-1 p-6 overflow-y-auto">
          <h2 className={tituloSecao}>RELAÇÕES SUGERIDAS ({sugeridas.length})</h2>
          <p className="text-xs text-[#7a7a7a] mb-4">
            Ligações entre fontes encontradas por semelhança de conteúdo. Só entram no grafo como confirmadas depois que você
            aprova.
          </p>
          {sugeridas.length > 0 && (
            <div className="flex gap-2 mb-3">
              <button onClick={() => decidir('aprovar', [...marcadas])} disabled={!marcadas.size} className={botaoSecundario}>
                Aprovar marcadas ({marcadas.size})
              </button>
              <button onClick={() => decidir('rejeitar', [...marcadas])} disabled={!marcadas.size} className={botaoSecundario}>
                Rejeitar marcadas
              </button>
              <button
                onClick={() => decidir('aprovar', sugeridas.map((s) => s.id))}
                className={botaoSecundario}
              >
                Aprovar todas
              </button>
            </div>
          )}
          <ul className="space-y-1">
            {sugeridas.map((s) => (
              <li key={s.id} className="flex items-center gap-3 text-sm py-1">
                <input
                  type="checkbox"
                  checked={marcadas.has(s.id)}
                  onChange={(e) => {
                    const n = new Set(marcadas);
                    if (e.target.checked) n.add(s.id);
                    else n.delete(s.id);
                    setMarcadas(n);
                  }}
                />
                <span className="flex-1">
                  {s.origem} <span className="text-[#7a7a7a]">↔</span> {s.destino}
                </span>
                {s.strength !== undefined && (
                  <span className="text-xs font-mono text-[#7a7a7a]">{Math.round(s.strength * 100)}%</span>
                )}
              </li>
            ))}
            {!sugeridas.length && <li className="text-xs font-mono text-[#7a7a7a]">Nada para revisar.</li>}
          </ul>
        </div>
      </div>
    </>
  );
}
