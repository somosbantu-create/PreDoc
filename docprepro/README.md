# DocPrePro (DocMind + Hermes)

Bem-vindo ao **DocPrePro**, a plataforma definitiva de pré-produção para documentaristas, desenhada para acelerar a fase de pesquisa, estruturação e concepção de ideias usando Inteligência Artificial.

Este projeto é composto por duas partes integradas:
1. **DocMind (Painel Web)**: A interface gráfica Next.js onde a mágica visual acontece.
2. **Hermes (Bot Telegram)**: O agente assistente focado na entrada rápida de dados, ideias e execução de comandos.

---

## Recursos Principais (Dashboards)

A interface Web (DocMind) possui várias áreas projetadas para diferentes etapas da pré-produção:

*   **`/dashboard` (Visão Geral):** O centro de controle do seu projeto.
*   **`/canvas` (Whiteboard):** Um quadro branco interativo infinito para esboçar ideias e conexões (integrado ao Tldraw).
*   **`/graph` (Knowledge Graph visual):** Uma visão em rede (grafo 3D) de todas as suas pesquisas, nós e documentos.
*   **`/pitch-deck` (Pitch Deck):** Geração e visualização de apresentações e propostas para vender seu documentário.
*   **`/budget` (Orçamento):** Controle de custos e orçamento da produção.
*   **`/timeline` (Cronograma):** Linha do tempo interativa para estruturar eventos e datas do roteiro/produção.
*   **`/transcriptions` (Transcrições):** Área para visualizar e buscar em transcrições (como vídeos do YouTube processados).
*   **`/docs` e `/roadmap`:** Documentação do projeto e próximos passos do desenvolvimento.

---

## A Porta de Entrada: Agente Hermes

O **Hermes** é nosso bot de Telegram, criado para que você não precise abrir o painel web sempre que tiver uma ideia na rua. Ele funciona através da rota `/api/hermes` no nosso backend e pode:

*   Adicionar notas e ideias instantaneamente.
*   Acionar agentes de IA em segundo plano (Scraping, RAG, Fact-checking).
*   Receber links do YouTube e enviar para o motor de transcrição.
*   *(O código fonte do Hermes será gerenciado separadamente e se conectará via `DOCMIND_API_URL`)*.

---

## Como Executar (Docker Compose)

O sistema está preparado para rodar via Docker Compose, o que garante que o Banco de Dados (Supabase remoto), o Painel Web e o Bot do Telegram operem em harmonia.

### Pré-requisitos
*   [Docker](https://docs.docker.com/get-docker/) e Docker Compose instalados.
*   Variáveis de ambiente do Supabase (`NEXT_PUBLIC_SUPABASE_URL` e `NEXT_PUBLIC_SUPABASE_ANON_KEY`).
*   Token do Bot do Telegram (`TELEGRAM_BOT_TOKEN`).

### Passo a Passo

1. Na raiz do repositório (onde fica o `docker-compose.yml`), crie um arquivo `.env` (se não for passar as variáveis de outra forma) com suas credenciais:
   ```env
   NEXT_PUBLIC_SUPABASE_URL=sua_url_aqui
   NEXT_PUBLIC_SUPABASE_ANON_KEY=sua_key_aqui
   TELEGRAM_BOT_TOKEN=seu_token_do_telegram_aqui
   ```

2. Suba a infraestrutura:
   ```bash
   docker-compose up --build -d
   ```

3. Acesse o Painel:
   Abra o navegador em `http://localhost:3000` para ver o DocMind em ação.

*(Nota: O serviço `hermes` no `docker-compose.yml` está como um placeholder. Assim que o repositório/código do Hermes estiver acoplado, basta descomentar a seção de `build`).*
