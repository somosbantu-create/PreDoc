'use client'

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { botaoSecundario, campo, rotulo } from '@/components/ui';
import { ROTULO_ESTADO } from '@/lib/modelo';

export type ItemLeve = { id: string; tipo: string; titulo: string; resumo: string; url?: string | null; sensivel?: boolean };
export type Relacao = { id: string; origem: string; destino: string; tipo: string; estado: 'sugerida' | 'aprovada'; forca?: number };
type TipoRelacao = { id: string; nome: string };

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Detalhe = Record<string, any> & { tipo: string; titulo: string };

export const COR_TIPO: Record<string, string> = {
  texto: '#e8c170',
  link: '#8ab4f8',
  video_online: '#ff6b6b',
  pessoa: '#ffb000',
  locacao: '#7ee787',
  imagem: '#d2a8ff',
  audio: '#00d0fe',
  video: '#ff8f5a',
  pdf: '#f0e68c',
  arquivo: '#8b8b8b',
  conceito: '#ffffff',
  pasta: '#6f7b8a',
  assistente: '#5a6cff',
};

export const NOME_TIPO: Record<string, string> = {
  texto: 'Texto',
  link: 'Link',
  video_online: 'Vídeo online',
  pessoa: 'Pessoa',
  locacao: 'Locação',
  imagem: 'Imagem',
  audio: 'Áudio',
  video: 'Vídeo',
  pdf: 'PDF',
  arquivo: 'Arquivo',
  conceito: 'Conceito',
  pasta: 'Pasta',
  assistente: 'Assistente',
};

export default function Visualizador({
  projeto,
  item,
  itens,
  relacoes,
  tiposRelacao,
  aoMudar,
  aoSelecionar,
  aoFechar,
}: {
  projeto: string;
  item: ItemLeve;
  itens: ItemLeve[];
  relacoes: Relacao[];
  tiposRelacao: TipoRelacao[];
  aoMudar: () => void;
  aoSelecionar: (id: string) => void;
  aoFechar: () => void;
}) {
  const [detalhe, setDetalhe] = useState<Detalhe | null>(null);
  const [erro, setErro] = useState('');
  const [alvo, setAlvo] = useState('');
  const [tipoRel, setTipoRel] = useState('relacionado');

  useEffect(() => {
    let vivo = true;
    fetch(`/api/acervo?project=${encodeURIComponent(projeto)}&id=${encodeURIComponent(item.id)}`)
      .then((r) => r.json())
      .then((r) => {
        if (!vivo) return;
        if (r.success) {
          setDetalhe(r.item);
          setErro('');
        } else setErro(r.error);
      });
    return () => {
      vivo = false;
    };
  }, [projeto, item.id]);

  const minhas = relacoes.filter((r) => r.origem === item.id || r.destino === item.id);
  const nome = (id: string) => itens.find((i) => i.id === id)?.titulo ?? id;
  const nomeRel = (t: string) => (t === 'na_pasta' ? 'na pasta' : tiposRelacao.find((x) => x.id === t)?.nome ?? t);

  const ligar = async () => {
    if (!alvo) return;
    await fetch('/api/acervo', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ project: projeto, acao: 'ligar', origem: item.id, destino: alvo, tipo: tipoRel }),
    });
    setAlvo('');
    aoMudar();
  };
  const desligar = async (id: string) => {
    await fetch(`/api/acervo?project=${encodeURIComponent(projeto)}&relacao=${id}`, { method: 'DELETE' });
    aoMudar();
  };
  const tirarFonte = async () => {
    if (!confirm(`Tirar "${item.titulo}" das fontes do projeto? A ficha vai para a pasta .trash e pode ser recuperada.`)) return;
    const r = await fetch(`/api/acervo?project=${encodeURIComponent(projeto)}&fonte=${encodeURIComponent(item.id)}`, {
      method: 'DELETE',
    }).then((x) => x.json());
    if (!r.success) return setErro(r.error);
    aoFechar();
    aoMudar();
  };
  const aprovar = async (id: string) => {
    await fetch('/api/relacoes', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ project: projeto, acao: 'aprovar', ids: [id] }),
    });
    aoMudar();
  };

  return (
    <div className="w-[440px] shrink-0 bg-[#131313] border-l border-[#262626] flex flex-col overflow-hidden">
      <div className="p-4 border-b border-[#262626] flex justify-between gap-3">
        <div>
          <div className="text-xs font-mono mb-1" style={{ color: COR_TIPO[item.tipo] }}>
            {NOME_TIPO[item.tipo] ?? item.tipo}
            {item.sensivel ? ' · sensível' : ''}
          </div>
          <h3 className="text-sm font-semibold break-words">{item.titulo}</h3>
        </div>
        <button onClick={aoFechar} className="text-[#7a7a7a] hover:text-[#e5e2e1] text-lg leading-none" aria-label="Fechar">
          ×
        </button>
      </div>

      <div className="flex-1 overflow-y-auto overflow-x-hidden p-4 space-y-4">
        {erro && <p className="text-xs font-mono text-[#ffb4ab]">{erro}</p>}
        {!detalhe && !erro && <p className="text-xs font-mono text-[#7a7a7a]">Abrindo...</p>}
        {detalhe && <Conteudo d={detalhe} />}
        {detalhe?.origem && (
          <button onClick={tirarFonte} className="text-xs font-mono text-[#7a7a7a] hover:text-[#ffb4ab]">
            tirar das fontes
          </button>
        )}

        <section>
          <h4 className="text-xs font-mono text-[#ffb000] mb-2">RELAÇÕES ({minhas.length})</h4>
          <ul className="space-y-1">
            {minhas.map((r) => {
              const outro = r.origem === item.id ? r.destino : r.origem;
              return (
                <li key={r.id} className="text-sm flex items-start gap-2">
                  <span className="text-xs font-mono text-[#7a7a7a] shrink-0 mt-0.5">
                    {r.origem === item.id ? nomeRel(r.tipo) : `← ${nomeRel(r.tipo)}`}
                  </span>
                  <button onClick={() => aoSelecionar(outro)} className="text-left hover:text-[#ffb000] flex-1 break-words">
                    {nome(outro)}
                  </button>
                  {r.estado === 'sugerida' && (
                    <button onClick={() => aprovar(r.id)} className="text-xs font-mono text-[#7ee787] hover:underline shrink-0">
                      aprovar
                    </button>
                  )}
                  {!r.id.startsWith('estrutura:') && (
                    <button onClick={() => desligar(r.id)} className="text-xs font-mono text-[#7a7a7a] hover:text-[#ffb4ab] shrink-0">
                      ×
                    </button>
                  )}
                </li>
              );
            })}
            {!minhas.length && <li className="text-xs font-mono text-[#7a7a7a]">Sem relações.</li>}
          </ul>
          <div className="mt-3 space-y-2">
            <label className={rotulo}>LIGAR A</label>
            <div className="flex gap-2">
              <select className={`${campo} w-36`} value={tipoRel} onChange={(e) => setTipoRel(e.target.value)}>
                {tiposRelacao.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.nome}
                  </option>
                ))}
              </select>
              <select className={campo} value={alvo} onChange={(e) => setAlvo(e.target.value)}>
                <option value="">escolha um item...</option>
                {itens
                  .filter((i) => i.id !== item.id)
                  .map((i) => (
                    <option key={i.id} value={i.id}>
                      {NOME_TIPO[i.tipo]}: {i.titulo.slice(0, 60)}
                    </option>
                  ))}
              </select>
            </div>
            <button onClick={ligar} disabled={!alvo} className={botaoSecundario}>
              Criar relação
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}

function Conteudo({ d }: { d: Detalhe }) {
  switch (d.tipo) {
    case 'imagem':
      return (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={d.arquivo} alt={d.titulo} className="w-full rounded border border-[#262626]" />
      );
    case 'audio':
      return (
        <>
          <audio src={d.arquivo} controls className="w-full" />
          <Caminho d={d} />
        </>
      );
    case 'video':
      return (
        <>
          <video src={d.arquivo} controls className="w-full rounded bg-black" />
          {d.mime === 'video/quicktime' && (
            <p className="text-xs text-[#7a7a7a]">Arquivos .mov podem não tocar no navegador; o arquivo está na pasta abaixo.</p>
          )}
          <Caminho d={d} />
        </>
      );
    case 'pdf':
      return (
        <>
          <iframe src={d.arquivo} className="w-full h-[480px] rounded border border-[#262626] bg-white" title={d.titulo} />
          <LerPdf d={d} />
          <Caminho d={d} />
        </>
      );
    case 'arquivo':
      return (
        <>
          <a href={d.arquivo} className="text-sm text-[#00d0fe] hover:underline">
            Baixar arquivo
          </a>
          <Caminho d={d} />
        </>
      );
    case 'video_online':
      return (
        <>
          {d.videoId && (
            <iframe
              className="w-full aspect-video rounded"
              src={`https://www.youtube-nocookie.com/embed/${d.videoId}`}
              title={d.titulo}
              allow="encrypted-media; picture-in-picture"
              allowFullScreen
            />
          )}
          <Fonte d={d} />
        </>
      );
    case 'pasta':
      return (
        <>
          <pre className="text-xs font-mono text-[#b4b5b5] whitespace-pre-wrap break-all">{d.texto}</pre>
          <Caminho d={d} />
        </>
      );
    case 'texto':
    case 'link':
      return <Fonte d={d} />;
    case 'pessoa':
    case 'locacao': {
      const f = d.ficha;
      return (
        <div className="space-y-2 text-sm">
          <p className="font-mono text-xs text-[#b4b5b5]">Acesso: {ROTULO_ESTADO[f.estadoAcesso]}</p>
          {d.tipo === 'pessoa' && (
            <>
              {f.papel && <p>Papel: {f.papel}</p>}
              <p className={f.termoImagemVoz?.assinado ? 'text-[#7ee787]' : 'text-[#ffb4ab]'}>
                {f.termoImagemVoz?.assinado ? `Termo assinado em ${f.termoImagemVoz.data}` : 'Sem termo de imagem e voz'}
              </p>
            </>
          )}
          {d.tipo === 'locacao' && f.endereco && <p>Endereço: {f.endereco}</p>}
          {f.notas && <p className="whitespace-pre-wrap text-[#e5e2e1]">{f.notas}</p>}
          <Link href="/pre" className="text-xs font-mono text-[#00d0fe] hover:underline">
            editar em Pré-produção
          </Link>
        </div>
      );
    }
    case 'assistente': {
      const e = d.execucao;
      return (
        <div className="space-y-2 text-sm">
          {e.veredito && <p className="font-mono text-xs">Veredito: {e.veredito}</p>}
          <p className="whitespace-pre-wrap">{e.saida}</p>
          <Link href="/pesquisa" className="text-xs font-mono text-[#00d0fe] hover:underline">
            ver em Pesquisa
          </Link>
        </div>
      );
    }
    default:
      return <p className="text-sm text-[#b4b5b5]">Conceito do grafo. Ligue-o a fontes, pessoas e mídias.</p>;
  }
}

function Fonte({ d }: { d: Detalhe }) {
  return (
    <div className="space-y-2">
      {d.url && (
        <a href={d.url} target="_blank" rel="noreferrer" className="text-xs font-mono text-[#00d0fe] hover:underline break-all">
          {d.url}
        </a>
      )}
      <p className="text-xs font-mono text-[#7a7a7a]">
        {d.origem} · coletado em {String(d.criadoEm ?? '').slice(0, 10)}
      </p>
      <div className="text-sm whitespace-pre-wrap leading-relaxed max-h-[60vh] overflow-y-auto border border-[#262626] rounded p-3 bg-[#0e0e0e]">
        {d.texto}
      </div>
    </div>
  );
}

// Transforma o PDF da pasta em fonte pesquisável (texto por página, busca e assistentes).
function LerPdf({ d }: { d: Detalhe }) {
  const [estado, setEstado] = useState('');
  const ler = async () => {
    setEstado('Lendo o PDF...');
    const q = new URLSearchParams(String(d.arquivo).split('?')[1]);
    const r = await fetch('/api/pdf', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ project: q.get('project'), nome: q.get('nome') }),
    }).then((x) => x.json());
    setEstado(
      !r.success ? `Erro: ${r.error}` : r.jaExistia ? 'Este PDF já está nas fontes.' : `Virou fonte: ${r.paginas} páginas lidas.`
    );
  };
  return (
    <div className="flex items-center gap-3">
      <button onClick={ler} className="text-xs font-mono border border-[#262626] rounded px-2 py-1 hover:border-[#ffb000]">
        Ler como fonte
      </button>
      {estado && <span className="text-xs font-mono text-[#00d0fe]">{estado}</span>}
    </div>
  );
}

function Caminho({ d }: { d: Detalhe }) {
  return (
    <p className="text-xs font-mono text-[#7a7a7a] break-all">
      {(d.tamanho / 1_048_576).toFixed(1)} MB · {d.caminho}
    </p>
  );
}
