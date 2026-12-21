// Processa a fila de pedidos de documentário sem abrir o app.
// Uso (na pasta docprepro): npx --yes tsx@4 --env-file=.env scripts/processar-pedidos.ts
import { processarPedidos } from '../src/lib/pedidos';

processarPedidos()
  .then((criados) => console.log(criados.length ? criados.map((s) => `CRIADO ${s}`).join('\n') : 'Nenhum pedido na fila.'))
  .catch((e) => { console.error(e instanceof Error ? e.message : e); process.exit(1); });
