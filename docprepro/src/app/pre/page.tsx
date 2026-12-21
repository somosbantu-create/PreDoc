'use client'

import { useCallback, useEffect, useState } from 'react';
import TopBar from '@/components/TopBar';
import FichaProjeto from '@/components/pre/FichaProjeto';
import Prontidao from '@/components/pre/Prontidao';
import { useActiveProject } from '@/hooks/useActiveProject';
import {
  ESTADOS_ACESSO_LOCACAO,
  ESTADOS_ACESSO_PESSOA,
  ROTULO_ESTADO,
  type FichaEditavel,
  type Locacao,
  type Pessoa,
} from '@/lib/modelo';

type Aba = 'projeto' | 'pessoa' | 'locacao' | 'tratamento' | 'prontidao';

const campo =
  'w-full bg-[#1a1a1a] border border-[#262626] rounded text-sm p-2 text-[#e5e2e1] focus:border-[#ffb000] focus:outline-none';
const rotulo = 'text-xs text-[#b4b5b5] font-mono block mb-1';

const COR_ESTADO: Record<string, string> = {
  a_contatar: 'text-[#b4b5b5]',
  a_verificar: 'text-[#b4b5b5]',
  contatado: 'text-[#00d0fe]',
  pre_entrevista: 'text-[#00d0fe]',
  visitado: 'text-[#00d0fe]',
  autorizado: 'text-[#7ee787]',
  recusou: 'text-[#ffb4ab]',
};

export default function PreProducaoPage() {
  const { activeProject } = useActiveProject();
  const [aba, setAba] = useState<Aba>('projeto');

  return (
    <>
      <TopBar title="Pré-produção" />
      <div className="h-full bg-[#0e0e0e] text-[#e5e2e1] flex flex-col overflow-hidden">
        <div className="flex border-b border-[#262626] px-6">
          {(
            [
              ['projeto', 'Projeto'],
              ['pessoa', 'Pessoas'],
              ['locacao', 'Locações'],
              ['tratamento', 'Tratamento'],
              ['prontidao', 'Prontidão de filmagem'],
            ] as [Aba, string][]
          ).map(([id, nome]) => (
            <button
              key={id}
              onClick={() => setAba(id)}
              className={`px-4 py-3 text-sm font-mono border-b-2 ${
                aba === id ? 'border-[#ffb000] text-[#ffb000]' : 'border-transparent text-[#b4b5b5] hover:text-[#e5e2e1]'
              }`}
            >
              {nome}
            </button>
          ))}
        </div>
        {!activeProject ? (
          <p className="p-6 text-xs font-mono text-[#ffb4ab]">Selecione ou crie um projeto no topo da tela.</p>
        ) : aba === 'projeto' ? (
          <FichaProjeto projeto={activeProject.slug} />
        ) : aba === 'prontidao' ? (
          <Prontidao projeto={activeProject.slug} />
        ) : aba === 'tratamento' ? (
          <Tratamento projeto={activeProject.slug} />
        ) : (
          <Fichas key={aba} projeto={activeProject.slug} tipo={aba} />
        )}
      </div>
    </>
  );
}

// ---------- Pessoas e locações ----------

function Fichas({ projeto, tipo }: { projeto: string; tipo: 'pessoa' | 'locacao' }) {
  const [fichas, setFichas] = useState<FichaEditavel[]>([]);
  const [selecionada, setSelecionada] = useState<FichaEditavel | null>(null);
  const [novoTitulo, setNovoTitulo] = useState('');
  const [aviso, setAviso] = useState('');
  const estados = tipo === 'pessoa' ? ESTADOS_ACESSO_PESSOA : ESTADOS_ACESSO_LOCACAO;

  const [versao, setVersao] = useState(0);
  const carregar = useCallback(() => setVersao((v) => v + 1), []);

  useEffect(() => {
    let vivo = true;
    fetch(`/api/fichas?project=${encodeURIComponent(projeto)}&tipo=${tipo}`)
      .then((x) => x.json())
      .then((r) => {
        if (vivo && r.success) setFichas(r.fichas);
      });
    return () => {
      vivo = false;
    };
  }, [projeto, tipo, versao]);

  const criar = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!novoTitulo.trim()) return;
    const r = await fetch('/api/fichas', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ project: projeto, tipo, titulo: novoTitulo }),
    }).then((x) => x.json());
    if (r.success) {
      setNovoTitulo('');
      setSelecionada(r.ficha);
      carregar();
    }
  };

  const salvar = async () => {
    if (!selecionada) return;
    const r = await fetch('/api/fichas', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ project: projeto, ...selecionada }),
    }).then((x) => x.json());
    setAviso(r.success ? 'Salvo.' : `Erro: ${r.error}`);
    if (r.success) {
      setSelecionada(r.ficha);
      carregar();
    }
  };

  const apagar = async () => {
    if (!selecionada || !confirm(`Apagar a ficha de ${selecionada.titulo}?`)) return;
    await fetch(`/api/fichas?project=${encodeURIComponent(projeto)}&tipo=${tipo}&id=${selecionada.id}`, { method: 'DELETE' });
    setSelecionada(null);
    carregar();
  };

  const contagem = estados.map((e) => [e, fichas.filter((f) => f.estadoAcesso === e).length] as const);

  return (
    <div className="flex flex-1 overflow-hidden">
      <div className="w-1/3 border-r border-[#262626] p-6 flex flex-col bg-[#131313] overflow-y-auto">
        <div className="text-xs font-mono text-[#b4b5b5] mb-4 flex flex-wrap gap-x-3 gap-y-1">
          {contagem.map(([e, n]) => (
            <span key={e} className={COR_ESTADO[e]}>
              {ROTULO_ESTADO[e]}: {n}
            </span>
          ))}
        </div>
        <form onSubmit={criar} className="flex gap-2 mb-4">
          <input
            value={novoTitulo}
            onChange={(e) => setNovoTitulo(e.target.value)}
            placeholder={tipo === 'pessoa' ? 'Nome da pessoa' : 'Nome da locação'}
            className={campo}
          />
          <button className="bg-[#ffb000] text-[#0d0d0d] font-semibold px-3 rounded text-sm hover:bg-[#ffba43]">+</button>
        </form>
        <ul className="space-y-1">
          {fichas.map((f) => (
            <li key={f.id}>
              <button
                onClick={() => {
                  setSelecionada(f);
                  setAviso('');
                }}
                className={`w-full text-left px-3 py-2 rounded text-sm ${
                  selecionada?.id === f.id ? 'bg-[#262626]' : 'hover:bg-[#1a1c1c]'
                }`}
              >
                <div>{f.titulo}</div>
                <div className={`text-xs font-mono ${COR_ESTADO[f.estadoAcesso]}`}>
                  {ROTULO_ESTADO[f.estadoAcesso]}
                  {f.tipo === 'pessoa' && !f.termoImagemVoz.assinado && f.estadoAcesso !== 'recusou' && (
                    <span className="text-[#ffb4ab]"> · sem termo</span>
                  )}
                </div>
              </button>
            </li>
          ))}
          {!fichas.length && <li className="text-xs font-mono text-[#b4b5b5]">Nenhuma ficha ainda.</li>}
        </ul>
      </div>

      <div className="flex-1 p-6 overflow-y-auto">
        {!selecionada ? (
          <p className="text-sm text-[#b4b5b5]">
            {tipo === 'pessoa'
              ? 'Cadastre quem pode estar no filme e acompanhe o acesso: contato, pré-entrevista e autorização.'
              : 'Cadastre os lugares do filme e acompanhe a autorização de cada um.'}
          </p>
        ) : (
          <div className="space-y-4 max-w-2xl">
            <div>
              <label className={rotulo}>{tipo === 'pessoa' ? 'NOME' : 'LOCAÇÃO'}</label>
              <input
                className={campo}
                value={selecionada.titulo}
                onChange={(e) => setSelecionada({ ...selecionada, titulo: e.target.value })}
              />
            </div>
            <div>
              <label className={rotulo}>ESTADO DO ACESSO</label>
              <select
                className={campo}
                value={selecionada.estadoAcesso}
                onChange={(e) => setSelecionada({ ...selecionada, estadoAcesso: e.target.value } as FichaEditavel)}
              >
                {estados.map((e) => (
                  <option key={e} value={e}>
                    {ROTULO_ESTADO[e]}
                  </option>
                ))}
              </select>
            </div>
            {selecionada.tipo === 'pessoa' ? (
              <CamposPessoa p={selecionada} mudar={setSelecionada} />
            ) : (
              <CamposLocacao l={selecionada} mudar={setSelecionada} />
            )}
            <div>
              <label className={rotulo}>NOTAS (pesquisa, pré-entrevista, o que a pessoa ou o lugar traz ao filme)</label>
              <textarea
                className={`${campo} h-48`}
                value={selecionada.notas}
                onChange={(e) => setSelecionada({ ...selecionada, notas: e.target.value })}
              />
            </div>
            <label className="flex items-center gap-2 text-xs font-mono text-[#b4b5b5]">
              <input
                type="checkbox"
                checked={selecionada.sensivel}
                onChange={(e) => setSelecionada({ ...selecionada, sensivel: e.target.checked })}
              />
              Sensível: só modelos locais podem ler esta ficha
            </label>
            <div className="flex gap-3 items-center">
              <button onClick={salvar} className="bg-[#ffb000] text-[#0d0d0d] font-semibold px-4 py-2 rounded text-sm hover:bg-[#ffba43]">
                Salvar
              </button>
              <button onClick={apagar} className="text-xs font-mono text-[#ffb4ab] hover:underline">
                Apagar ficha
              </button>
              {aviso && <span className="text-xs font-mono text-[#00d0fe]">{aviso}</span>}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function CamposPessoa({ p, mudar }: { p: Pessoa; mudar: (f: FichaEditavel) => void }) {
  return (
    <>
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className={rotulo}>PAPEL NO FILME</label>
          <input
            className={campo}
            placeholder="personagem, especialista..."
            value={p.papel}
            onChange={(e) => mudar({ ...p, papel: e.target.value })}
          />
        </div>
        <div>
          <label className={rotulo}>CONTATO</label>
          <input className={campo} value={p.contato} onChange={(e) => mudar({ ...p, contato: e.target.value })} />
        </div>
      </div>
      <div className="flex items-center gap-4">
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={p.termoImagemVoz.assinado}
            onChange={(e) =>
              mudar({
                ...p,
                termoImagemVoz: {
                  assinado: e.target.checked,
                  data: e.target.checked ? p.termoImagemVoz.data ?? new Date().toISOString().slice(0, 10) : null,
                },
              })
            }
          />
          Termo de imagem e voz assinado
        </label>
        {p.termoImagemVoz.assinado && (
          <input
            type="date"
            className={`${campo} w-auto`}
            value={p.termoImagemVoz.data ?? ''}
            onChange={(e) => mudar({ ...p, termoImagemVoz: { assinado: true, data: e.target.value } })}
          />
        )}
      </div>
      {!p.termoImagemVoz.assinado && (
        <p className="text-xs font-mono text-[#ffb4ab]">Sem o termo assinado, a filmagem desta pessoa fica bloqueada no checklist.</p>
      )}
    </>
  );
}

function CamposLocacao({ l, mudar }: { l: Locacao; mudar: (f: FichaEditavel) => void }) {
  return (
    <div className="grid grid-cols-2 gap-4">
      <div>
        <label className={rotulo}>ENDEREÇO</label>
        <input className={campo} value={l.endereco} onChange={(e) => mudar({ ...l, endereco: e.target.value })} />
      </div>
      <div>
        <label className={rotulo}>RESPONSÁVEL PELA AUTORIZAÇÃO</label>
        <input className={campo} value={l.responsavel} onChange={(e) => mudar({ ...l, responsavel: e.target.value })} />
      </div>
    </div>
  );
}

// ---------- Tratamento vivo ----------

type Definicao = { id: string; titulo: string; dica: string };
type Verificacao = { citacoes: unknown[]; semCitacao: boolean; problemas: number; semTrecho: number; confiavel: boolean };

function Tratamento({ projeto }: { projeto: string }) {
  const [defs, setDefs] = useState<Definicao[]>([]);
  const [secoes, setSecoes] = useState<Record<string, string>>({});
  const [montado, setMontado] = useState('');
  const [aviso, setAviso] = useState('');
  const [rascunho, setRascunho] = useState<{ secao: string; texto: string; verificacao: Verificacao } | null>(null);
  const [gerando, setGerando] = useState<string | null>(null);

  const [versao, setVersao] = useState(0);
  const carregar = useCallback(() => setVersao((v) => v + 1), []);

  useEffect(() => {
    let vivo = true;
    fetch(`/api/tratamento?project=${encodeURIComponent(projeto)}`)
      .then((x) => x.json())
      .then((r) => {
        if (!vivo || !r.success) return;
        setDefs(r.definicoes);
        setSecoes(r.secoes);
        setMontado(r.montado);
      });
    return () => {
      vivo = false;
    };
  }, [projeto, versao]);

  const salvar = async () => {
    const r = await fetch('/api/tratamento', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ project: projeto, secoes }),
    }).then((x) => x.json());
    setAviso(r.success ? 'Salvo. Uma versão foi guardada no histórico.' : `Erro: ${r.error}`);
    carregar();
  };

  const pedirRascunho = async (secao: string) => {
    setGerando(secao);
    setRascunho(null);
    setAviso('Rascunhando com o modelo local...');
    const r = await fetch('/api/tratamento', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ project: projeto, secao }),
    }).then((x) => x.json());
    setGerando(null);
    if (r.success) {
      setRascunho({ secao, texto: r.rascunho, verificacao: r.verificacao });
      setAviso('');
    } else setAviso(`Erro: ${r.error}`);
  };

  return (
    <div className="flex flex-1 overflow-hidden">
      <div className="w-1/2 border-r border-[#262626] p-6 overflow-y-auto space-y-6">
        <p className="text-xs font-mono text-[#b4b5b5]">
          Escreva aqui as seções autorais. Personagens, locações, cronograma e referências são montados das fichas e tarefas.
        </p>
        {defs.map((d) => (
          <div key={d.id}>
            <div className="flex justify-between items-end mb-1">
              <label className={rotulo}>{d.titulo.toUpperCase()}</label>
              <button
                onClick={() => pedirRascunho(d.id)}
                disabled={gerando !== null}
                className="text-xs font-mono text-[#00d0fe] hover:underline disabled:opacity-40"
              >
                {gerando === d.id ? 'rascunhando...' : 'pedir rascunho'}
              </button>
            </div>
            <p className="text-xs text-[#7a7a7a] mb-1">{d.dica}</p>
            <textarea
              className={`${campo} h-28`}
              value={secoes[d.id] ?? ''}
              onChange={(e) => setSecoes({ ...secoes, [d.id]: e.target.value })}
            />
            {rascunho?.secao === d.id && (
              <div className="mt-2 border border-[#262626] rounded p-3 bg-[#131313]">
                <p className={`text-xs font-mono mb-2 ${rascunho.verificacao.confiavel ? 'text-[#7ee787]' : 'text-[#ffb4ab]'}`}>
                  {rascunho.verificacao.semCitacao
                    ? 'Rascunho sem citações de fonte. Confira cada fato antes de usar.'
                    : rascunho.verificacao.problemas
                      ? `${rascunho.verificacao.problemas} citação(ões) não conferem com as fontes. Corrija antes de usar.`
                      : rascunho.verificacao.semTrecho
                        ? `${rascunho.verificacao.semTrecho} citação(ões) sem trecho literal: a fonte existe, mas confira o que foi afirmado.`
                        : 'Todas as citações conferem com as fontes.'}
                </p>
                <p className="text-sm whitespace-pre-wrap">{rascunho.texto}</p>
                <div className="flex gap-3 mt-2">
                  <button
                    onClick={() => {
                      setSecoes({ ...secoes, [d.id]: rascunho.texto });
                      setRascunho(null);
                    }}
                    className="text-xs font-mono text-[#ffb000] hover:underline"
                  >
                    usar este rascunho
                  </button>
                  <button onClick={() => setRascunho(null)} className="text-xs font-mono text-[#b4b5b5] hover:underline">
                    descartar
                  </button>
                </div>
              </div>
            )}
          </div>
        ))}
        <div className="flex gap-3 items-center">
          <button onClick={salvar} className="bg-[#ffb000] text-[#0d0d0d] font-semibold px-4 py-2 rounded text-sm hover:bg-[#ffba43]">
            Salvar tratamento
          </button>
          {aviso && <span className="text-xs font-mono text-[#00d0fe]">{aviso}</span>}
        </div>
      </div>
      <div className="flex-1 p-6 overflow-y-auto">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-[#ffb000] font-mono text-sm">DOCUMENTO MONTADO (formato de edital)</h2>
          <a
            href={`/api/tratamento?project=${encodeURIComponent(projeto)}&formato=md`}
            className="text-xs font-mono text-[#00d0fe] hover:underline"
          >
            baixar .md
          </a>
        </div>
        <pre className="whitespace-pre-wrap text-sm font-sans text-[#e5e2e1]">{montado}</pre>
      </div>
    </div>
  );
}
