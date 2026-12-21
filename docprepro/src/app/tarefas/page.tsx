'use client'

import { useCallback, useEffect, useMemo, useState } from 'react';
import TopBar from '@/components/TopBar';
import { useActiveProject } from '@/hooks/useActiveProject';
import { botaoPrimario, botaoSecundario, campo, rotulo } from '@/components/ui';
import type { TarefaProjeto } from '@/lib/modelo';

type Visao = 'quadro' | 'tabela' | 'linha' | 'minhas';

const ESTADOS: { id: TarefaProjeto['estado']; nome: string }[] = [
  { id: 'a_fazer', nome: 'A fazer' },
  { id: 'fazendo', nome: 'Fazendo' },
  { id: 'revisao', nome: 'Em revisão' },
  { id: 'bloqueada', nome: 'Bloqueada' },
  { id: 'feito', nome: 'Feito' },
];
const ETAPAS: { id: TarefaProjeto['etapa']; nome: string }[] = [
  { id: 'pre', nome: 'Pré-produção' },
  { id: 'producao', nome: 'Produção' },
  { id: 'pos', nome: 'Pós-produção' },
];
const nomeEstado = (id: string) => ESTADOS.find((e) => e.id === id)?.nome ?? id;
const hoje = () => new Date().toISOString().slice(0, 10);
const DIA = 86_400_000;

function Responsavel({ t }: { t: TarefaProjeto }) {
  if (!t.responsavel) return <span className="text-[#7a7a7a]">sem responsável</span>;
  return (
    <span className={t.responsavel.tipo === 'assistente' ? 'text-[#00d0fe]' : 'text-[#e5e2e1]'}>
      {t.responsavel.tipo === 'assistente' ? '◆ ' : '● '}
      {t.responsavel.nome}
    </span>
  );
}

export default function TarefasPage() {
  const { activeProject } = useActiveProject();
  const projeto = activeProject?.slug;
  const [tarefas, setTarefas] = useState<TarefaProjeto[]>([]);
  const [visao, setVisao] = useState<Visao>('quadro');
  const [eu, setEu] = useState('Vini');
  const [versao, setVersao] = useState(0);
  const recarregar = useCallback(() => setVersao((v) => v + 1), []);
  const [nova, setNova] = useState({ titulo: '', etapa: 'pre', quemTipo: 'pessoa', quemNome: 'Vini', inicio: '', prazo: '' });

  useEffect(() => {
    if (!projeto) return;
    let vivo = true;
    fetch(`/api/tarefas?project=${encodeURIComponent(projeto)}`)
      .then((r) => r.json())
      .then((r) => {
        if (vivo && r.success) setTarefas(r.tarefas);
      });
    return () => {
      vivo = false;
    };
  }, [projeto, versao]);

  const atualizar = async (id: string, patch: Partial<TarefaProjeto>) => {
    setTarefas((ts) => ts.map((t) => (t.id === id ? { ...t, ...patch } : t)));
    await fetch('/api/tarefas', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ project: projeto, id, ...patch }),
    });
  };

  const apagar = async (t: TarefaProjeto) => {
    if (!confirm(`Apagar a tarefa "${t.titulo}"?`)) return;
    await fetch(`/api/tarefas?project=${encodeURIComponent(projeto!)}&id=${t.id}`, { method: 'DELETE' });
    recarregar();
  };

  const criar = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nova.titulo.trim()) return;
    await fetch('/api/tarefas', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        project: projeto,
        titulo: nova.titulo,
        etapa: nova.etapa,
        responsavel: nova.quemNome.trim() ? { tipo: nova.quemTipo, nome: nova.quemNome.trim() } : null,
        inicio: nova.inicio || null,
        prazo: nova.prazo || null,
      }),
    });
    setNova({ ...nova, titulo: '' });
    recarregar();
  };

  const criarModelo = async () => {
    if (!confirm('Criar a lista-modelo de 12 tarefas da pré-produção, começando hoje? Você pode editar ou apagar depois.')) return;
    await fetch('/api/tarefas', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ project: projeto, modelo: 'pre', responsavel: { nome: eu } }),
    });
    recarregar();
  };

  const atrasada = (t: TarefaProjeto) => t.estado !== 'feito' && !!t.prazo && t.prazo < hoje();

  if (!activeProject) {
    return (
      <>
        <TopBar title="Tarefas" />
        <p className="p-6 text-xs font-mono text-[#ffb4ab]">Selecione ou crie um projeto no topo da tela.</p>
      </>
    );
  }

  return (
    <>
      <TopBar title="Tarefas" />
      <div className="h-full bg-[#0e0e0e] text-[#e5e2e1] flex flex-col overflow-hidden">
        <div className="flex items-center border-b border-[#262626] px-6">
          {(
            [
              ['quadro', 'Quadro'],
              ['tabela', 'Tabela'],
              ['linha', 'Linha do tempo'],
              ['minhas', 'Minhas tarefas'],
            ] as [Visao, string][]
          ).map(([id, nome]) => (
            <button
              key={id}
              onClick={() => setVisao(id)}
              className={`px-4 py-3 text-sm font-mono border-b-2 ${
                visao === id ? 'border-[#ffb000] text-[#ffb000]' : 'border-transparent text-[#b4b5b5] hover:text-[#e5e2e1]'
              }`}
            >
              {nome}
            </button>
          ))}
          <div className="flex-1" />
          <span className="text-xs font-mono text-[#7a7a7a] mr-4">
            ● pessoa <span className="text-[#00d0fe]">◆ assistente</span>
          </span>
          {tarefas.length === 0 && (
            <button onClick={criarModelo} className={botaoSecundario}>
              Começar com a lista-modelo da pré
            </button>
          )}
        </div>

        <form onSubmit={criar} className="flex flex-wrap items-end gap-2 px-6 py-3 border-b border-[#262626] bg-[#131313]">
          <div className="flex-1 min-w-[220px]">
            <label className={rotulo}>NOVA TAREFA</label>
            <input className={campo} value={nova.titulo} onChange={(e) => setNova({ ...nova, titulo: e.target.value })} placeholder="O que precisa ser feito" />
          </div>
          <div>
            <label className={rotulo}>ETAPA</label>
            <select className={campo} value={nova.etapa} onChange={(e) => setNova({ ...nova, etapa: e.target.value })}>
              {ETAPAS.map((e) => (
                <option key={e.id} value={e.id}>
                  {e.nome}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className={rotulo}>QUEM</label>
            <div className="flex gap-1">
              <select className={`${campo} w-28`} value={nova.quemTipo} onChange={(e) => setNova({ ...nova, quemTipo: e.target.value })}>
                <option value="pessoa">Pessoa</option>
                <option value="assistente">Assistente</option>
              </select>
              <input className={`${campo} w-32`} value={nova.quemNome} onChange={(e) => setNova({ ...nova, quemNome: e.target.value })} />
            </div>
          </div>
          <div>
            <label className={rotulo}>INÍCIO</label>
            <input type="date" className={campo} value={nova.inicio} onChange={(e) => setNova({ ...nova, inicio: e.target.value })} />
          </div>
          <div>
            <label className={rotulo}>PRAZO</label>
            <input type="date" className={campo} value={nova.prazo} onChange={(e) => setNova({ ...nova, prazo: e.target.value })} />
          </div>
          <button className={botaoPrimario}>Adicionar</button>
        </form>

        <div className="flex-1 overflow-auto p-6">
          {visao === 'quadro' && <Quadro tarefas={tarefas} atualizar={atualizar} atrasada={atrasada} />}
          {visao === 'tabela' && <Tabela tarefas={tarefas} atualizar={atualizar} apagar={apagar} atrasada={atrasada} />}
          {visao === 'linha' && <LinhaDoTempo tarefas={tarefas} />}
          {visao === 'minhas' && (
            <div>
              <div className="flex items-center gap-2 mb-4">
                <label className="text-xs font-mono text-[#b4b5b5]">EU SOU</label>
                <input className={`${campo} w-40`} value={eu} onChange={(e) => setEu(e.target.value)} />
              </div>
              <Tabela
                tarefas={tarefas.filter(
                  (t) =>
                    (t.responsavel?.tipo === 'pessoa' && t.responsavel.nome.toLowerCase() === eu.toLowerCase()) ||
                    // o que os assistentes entregam precisa da revisão de uma pessoa
                    (t.responsavel?.tipo === 'assistente' && t.estado === 'revisao')
                )}
                atualizar={atualizar}
                apagar={apagar}
                atrasada={atrasada}
              />
            </div>
          )}
        </div>
      </div>
    </>
  );
}

type PropsLista = {
  tarefas: TarefaProjeto[];
  atualizar: (id: string, patch: Partial<TarefaProjeto>) => void;
  atrasada: (t: TarefaProjeto) => boolean;
};

function Quadro({ tarefas, atualizar, atrasada }: PropsLista) {
  return (
    <div className="grid grid-cols-5 gap-4 min-w-[1000px]">
      {ESTADOS.map((col) => {
        const deste = tarefas.filter((t) => t.estado === col.id);
        return (
          <div key={col.id} className="bg-[#131313] rounded border border-[#262626] p-3">
            <h3 className="text-xs font-mono text-[#b4b5b5] mb-3">
              {col.nome.toUpperCase()} ({deste.length})
            </h3>
            <div className="space-y-2">
              {deste.map((t) => (
                <div key={t.id} className={`bg-[#1a1a1a] rounded p-2 border ${atrasada(t) ? 'border-[#ffb4ab]' : 'border-[#262626]'}`}>
                  <div className="text-sm mb-1">{t.titulo}</div>
                  <div className="text-xs font-mono flex justify-between gap-2">
                    <Responsavel t={t} />
                    {t.prazo && <span className={atrasada(t) ? 'text-[#ffb4ab]' : 'text-[#7a7a7a]'}>{t.prazo.slice(5)}</span>}
                  </div>
                  <select
                    value={t.estado}
                    onChange={(e) => atualizar(t.id, { estado: e.target.value as TarefaProjeto['estado'] })}
                    className="mt-2 w-full bg-transparent text-xs font-mono text-[#7a7a7a] border border-[#262626] rounded p-1"
                  >
                    {ESTADOS.map((e) => (
                      <option key={e.id} value={e.id}>
                        mover para: {e.nome}
                      </option>
                    ))}
                  </select>
                </div>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}

function Tabela({ tarefas, atualizar, apagar, atrasada }: PropsLista & { apagar: (t: TarefaProjeto) => void }) {
  const ordenadas = [...tarefas].sort((a, b) => (a.prazo ?? '9999') < (b.prazo ?? '9999') ? -1 : 1);
  const celula = 'bg-transparent border border-transparent hover:border-[#262626] rounded p-1 text-sm';
  return (
    <table className="w-full text-sm">
      <thead>
        <tr className="text-left text-xs font-mono text-[#b4b5b5] border-b border-[#262626]">
          <th className="py-2">Tarefa</th>
          <th>Etapa</th>
          <th>Responsável</th>
          <th>Estado</th>
          <th>Início</th>
          <th>Prazo</th>
          <th />
        </tr>
      </thead>
      <tbody>
        {ordenadas.map((t) => (
          <tr key={t.id} className="border-b border-[#1f1f1f]">
            <td className="py-1 pr-2">
              <input className={`${celula} w-full`} defaultValue={t.titulo} onBlur={(e) => e.target.value !== t.titulo && atualizar(t.id, { titulo: e.target.value })} />
            </td>
            <td>
              <select className={celula} value={t.etapa} onChange={(e) => atualizar(t.id, { etapa: e.target.value as TarefaProjeto['etapa'] })}>
                {ETAPAS.map((e) => (
                  <option key={e.id} value={e.id} className="bg-[#1a1a1a]">
                    {e.nome}
                  </option>
                ))}
              </select>
            </td>
            <td className="text-xs font-mono">
              <Responsavel t={t} />
            </td>
            <td>
              <select className={celula} value={t.estado} onChange={(e) => atualizar(t.id, { estado: e.target.value as TarefaProjeto['estado'] })}>
                {ESTADOS.map((e) => (
                  <option key={e.id} value={e.id} className="bg-[#1a1a1a]">
                    {e.nome}
                  </option>
                ))}
              </select>
            </td>
            <td>
              <input type="date" className={celula} value={t.inicio ?? ''} onChange={(e) => atualizar(t.id, { inicio: e.target.value || null })} />
            </td>
            <td>
              <input
                type="date"
                className={`${celula} ${atrasada(t) ? 'text-[#ffb4ab]' : ''}`}
                value={t.prazo ?? ''}
                onChange={(e) => atualizar(t.id, { prazo: e.target.value || null })}
              />
            </td>
            <td>
              <button onClick={() => apagar(t)} className="text-xs font-mono text-[#7a7a7a] hover:text-[#ffb4ab]">
                apagar
              </button>
            </td>
          </tr>
        ))}
        {!tarefas.length && (
          <tr>
            <td colSpan={7} className="py-4 text-xs font-mono text-[#7a7a7a]">
              Nenhuma tarefa aqui.
            </td>
          </tr>
        )}
      </tbody>
    </table>
  );
}

function LinhaDoTempo({ tarefas }: { tarefas: TarefaProjeto[] }) {
  const comData = tarefas.filter((t) => t.inicio || t.prazo);
  const escala = useMemo(() => {
    if (!comData.length) return null;
    const datas = comData.flatMap((t) => [t.inicio, t.prazo].filter(Boolean) as string[]).concat(hoje());
    const min = new Date(datas.reduce((a, b) => (a < b ? a : b)));
    const max = new Date(datas.reduce((a, b) => (a > b ? a : b)));
    min.setDate(1);
    max.setMonth(max.getMonth() + 1, 0);
    const total = Math.max(max.getTime() - min.getTime(), DIA);
    const meses: { nome: string; esq: number }[] = [];
    const m = new Date(min);
    while (m <= max) {
      meses.push({
        nome: m.toLocaleDateString('pt-BR', { month: 'short', year: '2-digit' }),
        esq: ((m.getTime() - min.getTime()) / total) * 100,
      });
      m.setMonth(m.getMonth() + 1);
    }
    return { min: min.getTime(), total, meses };
  }, [comData]);

  if (!escala) return <p className="text-xs font-mono text-[#7a7a7a]">Dê datas de início ou prazo às tarefas para vê-las na linha do tempo.</p>;
  const pos = (d: string) => ((new Date(d).getTime() - escala.min) / escala.total) * 100;
  const hojePos = pos(hoje());

  return (
    <div className="min-w-[900px]">
      <div className="relative h-6 ml-72 border-b border-[#262626]">
        {escala.meses.map((m) => (
          <span key={m.esq} className="absolute text-xs font-mono text-[#7a7a7a]" style={{ left: `${m.esq}%` }}>
            {m.nome}
          </span>
        ))}
      </div>
      {ETAPAS.map((etapa) => {
        const deste = comData
          .filter((t) => t.etapa === etapa.id)
          .sort((a, b) => ((a.inicio ?? a.prazo)! < (b.inicio ?? b.prazo)! ? -1 : 1));
        if (!deste.length) return null;
        return (
          <div key={etapa.id} className="mt-4">
            <h3 className="text-xs font-mono text-[#ffb000] mb-1">{etapa.nome.toUpperCase()}</h3>
            {deste.map((t) => {
              const ini = pos(t.inicio ?? t.prazo!);
              const fim = pos(t.prazo ?? t.inicio!);
              const largura = Math.max(fim - ini, 0.8);
              const cor =
                t.estado === 'feito'
                  ? 'bg-[#3a3a3a]'
                  : t.responsavel?.tipo === 'assistente'
                    ? 'bg-[#00d0fe]'
                    : t.estado === 'bloqueada' || (t.prazo && t.prazo < hoje())
                      ? 'bg-[#ffb4ab]'
                      : 'bg-[#ffb000]';
              return (
                <div key={t.id} className="flex items-center h-7">
                  <div className="w-72 pr-3 text-sm truncate" title={t.titulo}>
                    {t.titulo}
                  </div>
                  <div className="relative flex-1 h-full">
                    <div className="absolute top-0 bottom-0 w-px bg-[#ffb4ab]/50" style={{ left: `${hojePos}%` }} />
                    <div
                      className={`absolute top-1.5 h-4 rounded ${cor}`}
                      style={{ left: `${ini}%`, width: `${largura}%` }}
                      title={`${t.inicio ?? '?'} → ${t.prazo ?? '?'} · ${nomeEstado(t.estado)}`}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        );
      })}
      <p className="text-xs font-mono text-[#7a7a7a] mt-4">
        Linha vertical: hoje. Âmbar: pessoa · azul: assistente · vermelho: atrasada ou bloqueada · cinza: feita.
      </p>
    </div>
  );
}
