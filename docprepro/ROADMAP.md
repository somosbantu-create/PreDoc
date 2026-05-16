# Roadmap: AutoCorteBR (Fases 2 e 3)

## Objetivo
Implementar o motor de coleta de conhecimento (Fase 2) e o orquestrador de IA para geração de documentos/roteiros (Fase 3).

## Instruções para o Executor (Jules)
1. **Leia**: Todo o conteúdo deste arquivo.
2. **Execute**: Implemente a tarefa de prioridade 1 abaixo.
3. **Atualize**: Ao finalizar, marque o item como `[x]` e remova a linha da tarefa concluída para manter o roadmap limpo.
4. **Branch**: Trabalhe diretamente na `main` ou crie branches curtos de feature que sejam deletados imediatamente após o merge.

---

## Roadmap de Execução

### Fase 2: Motor de Coleta (Prioridade Máxima)
- [ ] **Fonte 1 (YouTube)**: Implementar integração com YouTube Data API para extração de transcrições e metadados.
- [ ] **Fonte 2 (Scraping)**: Configurar FireCrawl ou Crawlee para raspagem de sites sem API.
- [ ] **Fonte 3 (Acadêmico/Histórico)**: 
  - [ ] Implementar integração com **arXiv API** (busca de papers).
  - [ ] Implementar integração com **Crossref/Semantic Scholar API** (fontes acadêmicas).
  - [ ] Implementar script de consulta para sites governamentais/cartorários (conforme viabilidade de cada portal).
- [ ] **Persistência**: Estruturar banco no Supabase para armazenar os documentos/transcrições coletados com metadados (tags, data, fonte, link).

### Fase 3: Motor de Inteligência e RAG (AnythingLLM/Estruturado)
- [ ] **RAG Engine**: Configurar orquestrador (LlamaIndex) para ler documentos do Supabase.
- [ ] **Estruturador de Docs**: Criar templates de rascunhos (Roteiro, Edital, Pitch-Deck).
- [ ] **Interface de Edição**: Permitir edição dos documentos gerados via app.
