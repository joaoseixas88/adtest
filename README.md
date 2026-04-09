# adtest

CLI em TypeScript para localizar testes Japa em projetos Adonis, permitir seleção interativa por arquivo e teste, e executar comandos `node ace test` por suíte.

## Requisitos

- Bun para desenvolvimento
- Node.js para executar a saída compilada

## Scripts

- `bun run test` — executa a suíte Jest
- `bun run build` — gera `dist/` compatível com Node
- `bun run dev` — executa a CLI com Bun
- `node dist/cli.js` — executa a CLI compilada

## Como usar

Execute a CLI na raiz do projeto Adonis:

```bash
adtest
```

ou:

```bash
bun run build
adtest
```

Fluxo atual:

1. encontra arquivos `tests/**/*.spec.ts` e `tests/**/*.test.ts`
2. extrai grupos `test.group('...')` e testes `test('...')`
3. permite selecionar arquivos
4. permite selecionar testes dos arquivos escolhidos
5. gera e executa comandos `node ace test <suite> ...`
6. continua executando as demais suítes mesmo se alguma falhar

## Navegação no prompt

- digite para filtrar os resultados
- `Alt+J` e `Alt+K` navegam pela lista
- `Tab` ou `Espaço` marcam itens
- `Enter` confirma:
  - se nada estiver marcado, confirma o item focado
  - se houver itens marcados, confirma todos os marcados

## Escopo do MVP

Suportado:

- `test.group('...')`
- `test('...')`
- testes fora de grupo
- múltiplos grupos no mesmo arquivo

Fora do escopo neste momento:

- `test.only(...)`
- `test.skip(...)`
- `test.group(...).tap(...)`
- nomes dinâmicos de grupos e testes
- wrappers customizados de teste

Quando uma dessas variantes fora do escopo aparecer, a CLI as ignora e continua processando os casos suportados.
