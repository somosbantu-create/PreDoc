// Roda uma vez quando o servidor do Next sobe.
export async function register() {
  if (process.env.NEXT_RUNTIME === 'nodejs') {
    const { iniciarFilaDePedidos } = await import('./lib/pedidos');
    iniciarFilaDePedidos();
  }
}
