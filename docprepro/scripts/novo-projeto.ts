// Cria um documentário pelo terminal, com o mesmo código que o app usa.
// Uso (na pasta docprepro):
//   npx --yes tsx@4 --env-file=.env scripts/novo-projeto.ts --titulo "Memória viva" [--cliente "Instituto X"] [--nome "Memoria viva"]
//     [--prazo 2027-03-10] [--tema "..."] [--pergunta "..."] [--briefing "..."]
//   npx --yes tsx@4 --env-file=.env scripts/novo-projeto.ts --adotar DOC-003_ABOLICIONISTAS [--titulo "Abolicionistas"]
// O agente de criar projeto (cofre: .aagent/skills/criar_projeto.md) chama isto pelo novo_projeto.ps1.
import { adotarProjeto, createProject } from '../src/lib/projects';
import { registrarNoEstudio, sincronizarEstudio } from '../src/lib/cofre';
import { getProjectRoot } from '../src/lib/data-dir';

function arg(nome: string): string | undefined {
  const i = process.argv.indexOf(`--${nome}`);
  return i > 0 ? process.argv[i + 1] : undefined;
}

async function main() {
  const titulo = arg('titulo');
  const adotar = arg('adotar');
  if (!titulo && !adotar) {
    console.error('Uso: --titulo "..." [--cliente] [--nome] [--prazo AAAA-MM-DD] [--tema] [--pergunta] [--briefing]  ou  --adotar DOC-NNN_NOME');
    process.exit(2);
  }
  const cliente = arg('cliente') ?? '';
  const opcoes = { cliente, nome: arg('nome'), prazo: arg('prazo'), tema: arg('tema'), pergunta: arg('pergunta'), briefing: arg('briefing') };
  const projeto = adotar ? await adotarProjeto(adotar, titulo, opcoes) : await createProject(titulo!, opcoes);
  await sincronizarEstudio(projeto.slug).catch((e) => console.error('Estúdio:', e));
  await registrarNoEstudio(projeto.slug, projeto.title, cliente).catch((e) => console.error('Registro:', e));
  console.log(`CRIADO ${projeto.slug.split('_')[0]} ${getProjectRoot(projeto.slug)}`);
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
