'use client'

import { useEffect, useState, useSyncExternalStore } from 'react';
import Link from 'next/link';
import TopBar from '@/components/TopBar';
import { useActiveProject } from '@/hooks/useActiveProject';
import type { TarefaProjeto } from '@/lib/modelo';

type Painel = {
  pasta: string;
  pastaDados: string;
  conflitos: string[];
  motores?: { motores: { nome: string; pronto: boolean; motivo: string | null }[]; buscaPronta: boolean; textoPronto: boolean };
  ficha: { tema: string; pergunta: string; preenchida: number; total: number; prazoEntrega: string | null };
  fontes: number;
  pessoas: { total: number; autorizadas: number; prontasParaFilmar: number };
  locacoes: { total: number; autorizadas: number };
  tratamento: { escritas: number; total: number };
  tarefas: { abertas: number; atrasadas: number; emRevisao: number; proximas: TarefaProjeto[] };
  assistentes: number;
  relacoesSugeridas: number;
};

export default function PainelPage() {
  const { activeProject } = useActiveProject();
  const projeto = activeProject?.slug;
  const [p, setP] = useState<Painel | null>(null);
  const dicaGuardada = useSyncExternalStore(
    () => () => {},
    () => localStorage.getItem('docprepro_dica_offline') === '1',
    () => true // no servidor não mostra a dica, para não piscar
  );
  const [dicaFechada, setDicaFechada] = useState(false);
  const dicaVista = dicaGuardada || dicaFechada;

  useEffect(() => {
    if (!projeto) return;
    let vivo = true;
    fetch(`/api/painel?project=${encodeURIComponent(projeto)}`)
      .then((r) => r.json())
      .then((r) => {
        if (vivo && r.success) setP(r);
      });
    return () => {
      vivo = false;
    };
  }, [projeto]);

  if (!activeProject) {
    return (
      <>
        <TopBar title="Painel" />
        <div className="p-8 h-full bg-[#0e0e0e] text-[#e5e2e1]">
          <h2 className="text-xl mb-2">Comece um projeto</h2>
          <p className="text-sm text-[#b4b5b5]">
            Use o seletor no topo da tela e escolha &quot;+ Novo projeto&quot;. O documentário vira um projeto do estúdio no Drive, com os dados espelhados no computador.
          </p>
        </div>
      </>
    );
  }

  const hoje = new Date().toISOString().slice(0, 10);

  return (
    <>
      <TopBar title="Painel" />
      <div className="p-8 h-full overflow-y-auto bg-[#0e0e0e] text-[#e5e2e1]">
        <div className="mb-8 max-w-3xl">
          <h2 className="text-2xl font-semibold">{activeProject.title}</h2>
          {p?.ficha.tema ? (
            <p className="text-[#b4b5b5] mt-1">{p.ficha.tema}</p>
          ) : (
            <p className="text-[#b4b5b5] mt-1">
              Sem tema ainda.{' '}
              <Link href="/pre" className="text-[#00d0fe] hover:underline">
                Preencher a ficha do projeto
              </Link>
            </p>
          )}
          {p?.ficha.pergunta && <p className="text-sm italic text-[#b4b5b5] mt-2">“{p.ficha.pergunta}”</p>}
          {p?.ficha.prazoEntrega && <p className="text-xs font-mono text-[#7a7a7a] mt-2">Entrega prevista: {p.ficha.prazoEntrega}</p>}
        </div>

        {p?.motores && (!p.motores.buscaPronta || !p.motores.textoPronto) && (
          <div className="mb-6 max-w-3xl border border-[#ffb4ab] rounded p-4 text-sm">
            <p className="text-[#ffb4ab] font-mono text-xs mb-2">
              {!p.motores.buscaPronta ? 'BUSCA E SUGESTÕES PARADAS' : 'ASSISTENTES PARADOS'}
            </p>
            <p className="mb-2">
              {!p.motores.buscaPronta
                ? 'Nenhum motor de busca está de pé. Dá para coletar fontes e escrever normalmente; a busca, as relações sugeridas e os assistentes voltam sozinhos quando o motor voltar.'
                : 'Nenhum motor de texto está de pé. A busca funciona, mas os assistentes da interface não respondem. Pela conversa do Claude Code eles seguem funcionando.'}
            </p>
            <ul className="font-mono text-xs text-[#b4b5b5]">
              {p.motores.motores
                .filter((m) => !m.pronto)
                .map((m) => (
                  <li key={m.nome}>
                    {m.nome}: {m.motivo}
                  </li>
                ))}
            </ul>
          </div>
        )}
        {p && p.conflitos.length > 0 && (
          <div className="mb-6 max-w-3xl border border-[#ffb4ab] rounded p-4 text-sm">
            <p className="text-[#ffb4ab] font-mono text-xs mb-2">CÓPIAS EM CONFLITO NO DRIVE</p>
            <p className="mb-2">O Drive criou cópias porque o mesmo arquivo foi editado em dois lugares. Compare e apague a que sobrar:</p>
            <ul className="font-mono text-xs text-[#b4b5b5]">
              {p.conflitos.map((c) => (
                <li key={c}>{c}</li>
              ))}
            </ul>
          </div>
        )}
        {p && !dicaVista && (
          <div className="mb-6 max-w-3xl border border-[#262626] rounded p-4 text-sm bg-[#131313]">
            <p className="text-[#00d0fe] font-mono text-xs mb-2">ESPELHO LOCAL</p>
            <p className="mb-1">
              No Explorador de Arquivos, clique com o botão direito na pasta abaixo e escolha{' '}
              <strong>Acesso off-line → Disponível off-line</strong>. Assim fichas e índices ficam no computador e as mídias seguem só na nuvem.
            </p>
            <p className="font-mono text-xs text-[#7a7a7a] break-all mb-2">{p.pastaDados}</p>
            <button
              onClick={() => {
                localStorage.setItem('docprepro_dica_offline', '1');
                setDicaFechada(true);
              }}
              className="text-xs font-mono text-[#00d0fe] hover:underline"
            >
              já fiz isso
            </button>
          </div>
        )}
        {p && (
          <>
            <h3 className="text-[#ffb000] text-sm font-mono mb-3">PRÉ-PRODUÇÃO</h3>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
              <Cartao href="/pre" titulo="Ficha do projeto" valor={`${p.ficha.preenchida}/${p.ficha.total}`} nota="campos principais" />
              <Cartao href="/docs" titulo="Fontes" valor={p.fontes} nota="coletadas" />
              <Cartao href="/pesquisa" titulo="Assistentes" valor={p.assistentes} nota="resultados no dossiê" />
              <Cartao href="/pre" titulo="Tratamento" valor={`${p.tratamento.escritas}/${p.tratamento.total}`} nota="seções escritas" />
              <Cartao href="/pre" titulo="Pessoas" valor={p.pessoas.total} nota={`${p.pessoas.autorizadas} autorizadas · ${p.pessoas.prontasParaFilmar} prontas para filmar`} />
              <Cartao href="/pre" titulo="Locações" valor={p.locacoes.total} nota={`${p.locacoes.autorizadas} autorizadas`} />
              <Cartao href="/pesquisa" titulo="Relações a revisar" valor={p.relacoesSugeridas} nota="sugeridas pelo AutoLink" alerta={p.relacoesSugeridas > 0} />
              <Cartao href="/tarefas" titulo="Tarefas abertas" valor={p.tarefas.abertas} nota={`${p.tarefas.atrasadas} atrasadas · ${p.tarefas.emRevisao} em revisão`} alerta={p.tarefas.atrasadas > 0} />
            </div>

            <h3 className="text-[#ffb000] text-sm font-mono mb-3">PRÓXIMOS PRAZOS</h3>
            <ul className="max-w-3xl">
              {p.tarefas.proximas.map((t) => (
                <li key={t.id} className="flex gap-4 py-2 border-b border-[#1f1f1f] text-sm">
                  <span className={`font-mono text-xs w-24 ${t.prazo! < hoje ? 'text-[#ffb4ab]' : 'text-[#7a7a7a]'}`}>{t.prazo}</span>
                  <span className="flex-1">{t.titulo}</span>
                  <span className={`text-xs font-mono ${t.responsavel?.tipo === 'assistente' ? 'text-[#00d0fe]' : 'text-[#b4b5b5]'}`}>
                    {t.responsavel?.nome ?? ''}
                  </span>
                </li>
              ))}
              {!p.tarefas.proximas.length && (
                <li className="text-xs font-mono text-[#7a7a7a]">
                  Sem prazos.{' '}
                  <Link href="/tarefas" className="text-[#00d0fe] hover:underline">
                    Montar o cronograma
                  </Link>
                </li>
              )}
            </ul>
          </>
        )}
      </div>
    </>
  );
}

function Cartao({ href, titulo, valor, nota, alerta }: { href: string; titulo: string; valor: string | number; nota: string; alerta?: boolean }) {
  return (
    <Link href={href} className={`bg-[#1a1a1a] p-5 rounded border hover:border-[#ffb000] transition-colors ${alerta ? 'border-[#ffb4ab]/60' : 'border-[#262626]'}`}>
      <h4 className="text-[#b4b5b5] text-xs font-mono mb-2">{titulo}</h4>
      <p className="text-3xl font-semibold">{valor}</p>
      <p className="text-xs text-[#7a7a7a] mt-1">{nota}</p>
    </Link>
  );
}
