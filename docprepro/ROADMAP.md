# Roadmap DocPrePro

Este documento centraliza a "verdade" do desenvolvimento, unificando as especificações iniciais com os recursos de inteligência e coleta.

## Fase 0: Fundamentação (Atual)
- [x] Bootstrapping Next.js (App Router), Tailwind, Supabase.
- [x] UI/UX Skeleton (Design System Cinematic Industrial).
- [x] Atualizar ROADMAP.md com a visão expandida.

## Fase 1: A Estrutura de Conhecimento (Core do Graph & Persistence)
- [ ] Supabase Schema: `graph_nodes` e `graph_edges`.
- [ ] Persistência do Canvas (Tldraw sincronizado via API com Supabase).
- [ ] CRUD via Supabase em `lib/graph.ts` para suportar Knowledge Graph semântico.

## Fase 2: O Motor de Coleta (Fonte de Dados)
- [x] Fonte 1 (YouTube): Extração de transcrições e metadados.
- [x] Fonte 2 (Scraping): Raspagem de sites via Cheerio.
- [x] Fonte 3 (Acadêmico): Integração com arXiv.
- [x] Persistência: Tabela `documents` no Supabase configurada.
- [ ] AutoLink (Embeddings): Durante a ingestão no YouTube/Scraper, o backend automaticamente cria um Nó no Grafo (`graph_nodes`).

## Fase 3: Camada Cognitiva (A "IA de Edição")
- [x] RAG Engine Mock: Geração de templates (Roteiro, Pitch Deck) baseada nos documentos coletados.
- [ ] Fact-Checking Agent: Rota/Interface que avalia claims contra os nós/documentos do Supabase.
- [ ] Generative Pitch Deck: O Pitch Deck consome clusters de nós do grafo para sugerir os slides de Contexto Histórico e Personagens de forma orgânica.
