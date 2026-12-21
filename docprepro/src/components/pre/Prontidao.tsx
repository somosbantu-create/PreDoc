'use client'

import { useEffect, useState } from 'react';
import { bloqueioDeFilmagem, ROTULO_ESTADO, type Locacao, type Pessoa } from '@/lib/modelo';
import { tituloSecao } from '@/components/ui';

// Checklist de filmagem: quem e onde já pode ser filmado, e o que falta.
export default function Prontidao({ projeto }: { projeto: string }) {
  const [pessoas, setPessoas] = useState<Pessoa[]>([]);
  const [locacoes, setLocacoes] = useState<Locacao[]>([]);

  useEffect(() => {
    let vivo = true;
    const q = encodeURIComponent(projeto);
    Promise.all([
      fetch(`/api/fichas?project=${q}&tipo=pessoa`).then((r) => r.json()),
      fetch(`/api/fichas?project=${q}&tipo=locacao`).then((r) => r.json()),
    ]).then(([p, l]) => {
      if (!vivo) return;
      if (p.success) setPessoas(p.fichas);
      if (l.success) setLocacoes(l.fichas);
    });
    return () => {
      vivo = false;
    };
  }, [projeto]);

  const linha = (nome: string, pronto: boolean, motivo: string | null, estado: string) => (
    <li key={nome} className="flex items-start gap-3 py-2 border-b border-[#1f1f1f]">
      <span className={`font-mono text-sm ${pronto ? 'text-[#7ee787]' : 'text-[#ffb4ab]'}`}>{pronto ? '✓' : '✗'}</span>
      <div className="flex-1">
        <div className="text-sm">{nome}</div>
        <div className="text-xs font-mono text-[#7a7a7a]">
          {ROTULO_ESTADO[estado]}
          {motivo ? ` · ${motivo}` : ''}
        </div>
      </div>
    </li>
  );

  const pessoasProntas = pessoas.filter((p) => !bloqueioDeFilmagem(p)).length;
  const locProntas = locacoes.filter((l) => l.estadoAcesso === 'autorizado').length;

  return (
    <div className="flex-1 overflow-y-auto p-6 grid grid-cols-1 lg:grid-cols-2 gap-8">
      <section>
        <h2 className={tituloSecao}>
          PESSOAS PRONTAS PARA FILMAR: {pessoasProntas} DE {pessoas.length}
        </h2>
        <ul>
          {pessoas.map((p) => {
            const b = bloqueioDeFilmagem(p);
            return linha(p.titulo, !b, b, p.estadoAcesso);
          })}
          {!pessoas.length && <li className="text-xs font-mono text-[#7a7a7a]">Nenhuma pessoa cadastrada.</li>}
        </ul>
      </section>
      <section>
        <h2 className={tituloSecao}>
          LOCAÇÕES AUTORIZADAS: {locProntas} DE {locacoes.length}
        </h2>
        <ul>
          {locacoes.map((l) =>
            linha(l.titulo, l.estadoAcesso === 'autorizado', l.estadoAcesso === 'autorizado' ? null : 'Falta autorização do local.', l.estadoAcesso)
          )}
          {!locacoes.length && <li className="text-xs font-mono text-[#7a7a7a]">Nenhuma locação cadastrada.</li>}
        </ul>
      </section>
    </div>
  );
}
