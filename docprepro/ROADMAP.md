# Roadmap DocPrePro

Este documento centraliza a "verdade" do desenvolvimento, unificando as especificações iniciais com os recursos de inteligência e coleta.

## Fase 0: Fundamentação (Atual)
- [x] Bootstrapping Next.js (App Router), Tailwind, Supabase.
- [x] UI/UX Skeleton (Design System Cinematic Industrial).
- [x] Atualizar ROADMAP.md com a visão expandida.

## Pivot de Arquitetura (Fase 1.5): Armazenamento 100% local
O backend deixou de usar Supabase (Postgres + pgvector) e passou a persistir tudo em arquivos locais
(`markdown` + `JSON`) sob `DOCPREPRO_DATA_DIR` (default `~/DocPrePro`), organizados por projeto:
`projects/<slug>/{documents,graph,embeddings,canvas}`. Motivo: uso solo, sem necessidade de serviço
hospedado, e formato legível/editável diretamente por qualquer agente de código apontado para a pasta
do projeto. `supabase/migrations/` fica no repo como histórico, sem ser mais referenciada pelo app.

## Fase 1: A Estrutura de Conhecimento (Core do Graph & Persistence)
- [x] Schema de grafo local: `graph/nodes.json` e `graph/edges.json` por projeto (`src/lib/graph.ts`).
- [x] Persistência do Canvas (Tldraw sincronizado via API com `canvas/canvas.json` por projeto).
- [x] CRUD completo em `lib/graph.ts` (create/update/delete de nós e edges) para o Knowledge Graph.
- [x] Escopo por projeto: `documents`, `graph_nodes`/`graph_edges` e `canvas` isolados por pasta de projeto
      (seletor de projeto no TopBar, persistido em localStorage).

## Fase 2: O Motor de Coleta (Fonte de Dados)
- [x] Fonte 1 (YouTube): Extração de transcrições e metadados.
- [x] Fonte 2 (Scraping): Raspagem de sites via Cheerio.
- [x] Fonte 3 (Acadêmico): Integração com arXiv.
- [x] Persistência: documentos salvos como `.md` com frontmatter, por projeto.
- [x] AutoLink (Embeddings): Durante a ingestão no YouTube/Scraper/Acadêmico, o backend gera embedding
      (Gemini `text-embedding-004`), cria um Nó no Grafo e sugere edges por similaridade de cosseno
      acima de um threshold configurável (`AUTOLINK_THRESHOLD`).

## Fase 3: Camada Cognitiva (A "IA de Edição")
- [x] RAG Engine Mock: Geração de templates (Roteiro, Pitch Deck) baseada nos documentos coletados
      (mantido como "export de prompt", agora escopado por projeto).
- [x] RAG Real: modo "Análise Livre" em `/docs` faz busca por similaridade nos embeddings do projeto,
      monta contexto e responde via Gemini citando as fontes (`/api/rag`).
- [ ] Fact-Checking Agent: Rota/Interface que avalia claims contra os nós/documentos do projeto (mock
      de veredito ainda de pé, precisa virar avaliação real por LLM).
- [ ] Generative Pitch Deck: O Pitch Deck consome clusters de nós do grafo para sugerir os slides de
      Contexto Histórico e Personagens de forma orgânica.
