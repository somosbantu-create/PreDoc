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

## Armazenamento no Drive com espelho local (21/12/2026)
Cada documentário é uma pasta em `DOCPREPRO_DATA_DIR` (hoje `H:\Meu Drive\Documentarios`, conta pessoal):
`<AAAA>_<nome>/{00_projeto,01_pesquisa,02_captacao,03_montagem,04_saidas}`. Só `00_projeto` (fichas,
fontes, tratamento, tarefas, grafo, índices) fica marcada como disponível off-line no Drive para computador;
mídias ficam só na nuvem e o acervo as abre sob demanda. Projeto reconhecido pelo `00_projeto/PROJECT.yaml`
(sem índice central, para evitar conflito de sincronização); `projetos.csv` na raiz só recebe linhas novas.
Gravação atômica (temporário + renomear), aviso de cópias em conflito no Painel, dossiê com data invertida
no nome e nota de índice no segundo cérebro (`DOCPREPRO_VAULT_DIR/1_Projects`). Backup dos dados: histórico
de versões do Drive; `scripts/backup-projetos.ps1` vale só para a pasta antiga no C:.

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

## Plano 2026-12: assistente central de documentário
O plano vigente (fases 0 a 4) e a crítica que o embasa ficam fora do repo, em Claude Docs.
- [x] Fase 0: dependências, commit do pivot local, `motores.yaml` com Ollama local
      (embeddinggemma + qwen3:8b) e fallback para APIs, Whisper na GPU, telas-maquete fora do menu,
      backup da pasta de projetos em repositório privado (`scripts/backup-projetos.ps1`).
- [ ] Fase 1 (pré-produção): projeto.md com tema, pergunta e abordagem; Pesquisador, Checador e
      Provocador (método Espiral); dossiê de pesquisa e documento de alinhamento; fichas com
      proveniência; quadro de tarefas básico. Teste de modelos: 10 perguntas de pesquisa avaliadas.
  - [x] Modelo de dados único em `src/lib/modelo.ts` (ficha, relação, tarefa); relações do AutoLink
        nascem `sugerida`.
  - [x] Tela `/pre`: pessoas e locações como fichas com estado de acesso e termo de imagem e voz
        (`fichas/pessoas`, `fichas/locacoes`).
  - [x] Tratamento vivo (`tratamento.md` + histórico) montado das fichas e tarefas, exportável
        em formato de edital; rascunho por seção com o modelo local (sensível).
  - [x] Citações conferidas por código (`src/lib/citacoes.ts`) no RAG e nos rascunhos.
  - [x] Ficha do projeto (`projeto.md`: tema, pergunta, abordagem, modos de Nichols, público,
        formato, entrega, editais), lida pelos assistentes e pelo tratamento.
  - [x] Assistentes Pesquisador, Checador e Provocador (`src/lib/assistentes.ts`), tela `/pesquisa`,
        histórico em `assistentes/`, dossiê em .md; cada execução vira tarefa "em revisão".
  - [x] Relações do AutoLink aprovadas ou rejeitadas em lote (`/api/relacoes`).
  - [x] Quadro de tarefas `/tarefas`: quadro, tabela, linha do tempo e minhas tarefas; lista-modelo
        de 12 tarefas da pré.
  - [x] Prontidão de filmagem (aba em `/pre`): bloqueio sem termo de imagem e voz.
  - [x] Painel do projeto com números reais; fonte "nota ou texto colado"; menu em português.
  - [x] Motor local com `num_ctx` e limite de resposta (antes o Ollama cortava prompts em 4096 tokens).
  - [x] Grafo e acervo (`/graph`, `src/lib/acervo.ts`): fontes, pessoas, locações, mídias da pasta
        `midia/`, conceitos e resultados de assistentes num só grafo 3D ou lista; clique abre o
        visualizador (texto, link, YouTube, imagem, áudio, vídeo com Range, PDF, fichas); relações
        tipadas criadas e removidas no visualizador; envio de mídias.
  - [ ] Teste de modelos com gabarito de 10 perguntas; calendário; arrastar no quadro.
- [ ] Fase 2 (produção): quadro com linha do tempo e calendário, cronograma, ordens do dia,
      checklists e autorizações, roteiros de entrevista, resumo diário.
- [ ] Fase 3 (pós): pipeline do material bruto (transcrição, decupagem, ligação), XML para o
      Premiere, motion, rodadas de revisão. Gabarito de 20 trechos decupados à mão.
- [ ] Fase 4 (condicional): assistente central, tarefas agendadas, MCP, ArtCraft.
