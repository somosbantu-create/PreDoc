'use client'

import { useEffect, useState } from 'react';
import { botaoPrimario, campo, rotulo } from '@/components/ui';

type Modo = { id: string; nome: string; dica: string };
type Ficha = {
  tema: string;
  pergunta: string;
  abordagem: string;
  modos: string[];
  publico: string;
  formato: string;
  duracao: string;
  prazoEntrega: string | null;
  equipe: string;
  editais: string;
  notas: string;
  atualizadoEm: string | null;
};

export default function FichaProjeto({ projeto }: { projeto: string }) {
  const [ficha, setFicha] = useState<Ficha | null>(null);
  const [modos, setModos] = useState<Modo[]>([]);
  const [aviso, setAviso] = useState('');

  useEffect(() => {
    let vivo = true;
    fetch(`/api/projeto-ficha?project=${encodeURIComponent(projeto)}`)
      .then((r) => r.json())
      .then((r) => {
        if (!vivo || !r.success) return;
        setFicha(r.ficha);
        setModos(r.modos);
      });
    return () => {
      vivo = false;
    };
  }, [projeto]);

  if (!ficha) return <p className="p-6 text-xs font-mono text-[#b4b5b5]">Carregando...</p>;

  const mudar = (patch: Partial<Ficha>) => {
    setFicha({ ...ficha, ...patch });
    setAviso('');
  };

  const salvar = async () => {
    const r = await fetch('/api/projeto-ficha', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ project: projeto, ...ficha }),
    }).then((x) => x.json());
    setAviso(r.success ? 'Ficha salva. Os assistentes já leem esta versão.' : `Erro: ${r.error}`);
  };

  const texto = (k: keyof Ficha, titulo: string, dica: string, alto = false) => (
    <div>
      <label className={rotulo}>{titulo}</label>
      <p className="text-xs text-[#7a7a7a] mb-1">{dica}</p>
      {alto ? (
        <textarea className={`${campo} h-24`} value={(ficha[k] as string) ?? ''} onChange={(e) => mudar({ [k]: e.target.value })} />
      ) : (
        <input className={campo} value={(ficha[k] as string) ?? ''} onChange={(e) => mudar({ [k]: e.target.value })} />
      )}
    </div>
  );

  return (
    <div className="flex-1 overflow-y-auto p-6">
      <div className="max-w-3xl space-y-5">
        <p className="text-sm text-[#b4b5b5]">
          O ponto de partida do filme. O tratamento, o Pesquisador e o Provocador partem daqui.
        </p>
        {texto('tema', 'TEMA', 'Sobre o que é o filme, em poucas palavras.')}
        {texto('pergunta', 'PERGUNTA DO FILME', 'A pergunta que o filme persegue e que a pesquisa precisa responder.', true)}
        {texto('abordagem', 'ABORDAGEM', 'Como o filme vai olhar: ponto de vista, relação com as pessoas, tom.', true)}
        <div>
          <label className={rotulo}>MODOS DOCUMENTAIS (Bill Nichols; podem se combinar)</label>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-2 mt-1">
            {modos.map((m) => {
              const ativo = ficha.modos.includes(m.id);
              return (
                <button
                  key={m.id}
                  title={m.dica}
                  onClick={() => mudar({ modos: ativo ? ficha.modos.filter((x) => x !== m.id) : [...ficha.modos, m.id] })}
                  className={`text-left p-2 rounded border text-sm ${
                    ativo ? 'border-[#ffb000] text-[#ffb000]' : 'border-[#262626] text-[#b4b5b5] hover:border-[#4a4a4a]'
                  }`}
                >
                  <div>{m.nome}</div>
                  <div className="text-xs text-[#7a7a7a]">{m.dica}</div>
                </button>
              );
            })}
          </div>
        </div>
        <div className="grid grid-cols-3 gap-4">
          {texto('formato', 'FORMATO', 'Curta, média, longa ou série.')}
          {texto('duracao', 'DURAÇÃO', 'Ex.: 26 min, 4 × 26 min.')}
          <div>
            <label className={rotulo}>ENTREGA</label>
            <p className="text-xs text-[#7a7a7a] mb-1">Data final prevista.</p>
            <input
              type="date"
              className={campo}
              value={ficha.prazoEntrega ?? ''}
              onChange={(e) => mudar({ prazoEntrega: e.target.value || null })}
            />
          </div>
        </div>
        {texto('publico', 'PÚBLICO', 'Para quem é o filme e onde ele vai passar.')}
        {texto('equipe', 'EQUIPE', 'Quem está no projeto e em que função.')}
        {texto('editais', 'EDITAIS E PARCEIROS EM VISTA', 'Editais, fundos, canais ou coprodutores e seus prazos.', true)}
        {texto('notas', 'NOTAS LIVRES', 'Ideias, referências de filmes, dúvidas.', true)}
        <div className="flex items-center gap-3">
          <button onClick={salvar} className={botaoPrimario}>
            Salvar ficha
          </button>
          {aviso && <span className="text-xs font-mono text-[#00d0fe]">{aviso}</span>}
        </div>
      </div>
    </div>
  );
}
