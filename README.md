<div align="center">

<p>
<a href="https://cdn.jsdelivr.net/gh/okisantt/bloco_afazeres@main/docs/demo.mp4"><picture>
<source media="(prefers-reduced-motion: reduce)" srcset="docs/inicio.webp">
<img src="docs/demo.webp" width="100%" alt="Demonstração do Bloco de Afazeres: nova tarefa, conclusão com desfazer, hábito marcado, meta atingida e tema escuro">
</picture></a>
</p>

# Bloco de Afazeres

**Tarefas, metas e hábitos em um lugar só.<br>Roda no seu computador e guarda tudo em um arquivo.**

[Vídeo (29 s)](https://cdn.jsdelivr.net/gh/okisantt/bloco_afazeres@main/docs/demo.mp4) &nbsp;|&nbsp; [Telas](#telas) &nbsp;|&nbsp; [Como rodar](#como-rodar) &nbsp;|&nbsp; [Decisões](#decisões) &nbsp;|&nbsp; [In English](#in-english)

![React 19](https://img.shields.io/badge/React_19-20232a?logo=react) ![Express 5](https://img.shields.io/badge/Express_5-000?logo=express) ![TypeScript](https://img.shields.io/badge/TypeScript-3178c6?logo=typescript&logoColor=white) ![SQLite](https://img.shields.io/badge/SQLite-003b57?logo=sqlite&logoColor=white) [![CI](https://github.com/okisantt/bloco_afazeres/actions/workflows/ci.yml/badge.svg)](https://github.com/okisantt/bloco_afazeres/actions/workflows/ci.yml)

</div>

## O que faz

- **Tarefas** com prioridade, prazo, busca e filtros. Concluiu ou apagou sem querer? Tem **Desfazer**.
- **Metas** com alvo numérico, progresso e prazo.
- **Hábitos** diários ou semanais, com sequência e histórico de 28 dias.
- **Início** que junta o que vence hoje, os hábitos do dia e as metas abertas.
- Tema claro e escuro, no computador e no celular.

Não tem conta, nuvem nem telemetria. Seus dados ficam em `backend/data/app.db`, que nunca vai para o Git.

## Telas

<table>
<tr>
<td width="50%"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/inicio-escuro.webp"><img src="docs/inicio.webp" alt="Página inicial com resumo do dia"></picture><br><sub><b>Início.</b> O dia em uma tela.</sub></td>
<td width="50%" valign="top"><img src="docs/tarefas.webp" alt="Lista de tarefas com prioridades e prazos"><br><sub><b>Tarefas.</b> O prazo aparece em palavras: hoje, amanhã, 2 dias de atraso.</sub></td>
</tr>
<tr>
<td valign="top"><img src="docs/metas.webp" alt="Metas com anéis de progresso"><br><sub><b>Metas.</b> O valor pode ser digitado ou ajustado de um em um.</sub></td>
<td><picture><source media="(prefers-color-scheme: dark)" srcset="docs/habitos-escuro.webp"><img src="docs/habitos.webp" alt="Hábitos com sequência de dias"></picture><br><sub><b>Hábitos.</b> Esqueceu de marcar ontem? Clique no dia.</sub></td>
</tr>
</table>

<div align="center">
<img src="docs/celular-inicio.webp" width="260" alt="Início no celular"> &nbsp; <img src="docs/celular-habitos.webp" width="260" alt="Hábitos no celular">
</div>

## Como rodar

Precisa do Node.js 22.13 ou mais novo. Não precisa instalar banco de dados.

```bash
git clone https://github.com/okisantt/bloco_afazeres.git
cd bloco_afazeres
npm install
npm run build
npm start
```

Abra <http://localhost:3001>. Para mexer no código, use `npm run dev` e abra <http://localhost:5173>.

## Estrutura

```text
backend/    API REST em Express, validação com Zod e SQLite embutido no Node
  src/db.ts          migrações numeradas
  src/validation.ts  formatos aceitos e mensagens de erro
  src/routes/        tarefas, metas e hábitos
frontend/   React com Vite e Tailwind CSS
  src/lib/           datas, sequências e chamadas à API
  src/pages/         uma página por seção
```

| Rota | Para quê |
| --- | --- |
| `GET` `POST` `/api/tasks`, `PATCH` `DELETE` `/api/tasks/:id` | Tarefas |
| `GET` `POST` `/api/goals`, `PATCH` `DELETE` `/api/goals/:id` | Metas |
| `GET` `POST` `/api/habits`, `PATCH` `DELETE` `/api/habits/:id` | Hábitos |
| `PUT` `DELETE` `/api/habits/:id/checkins/:dia` | Marcar e desmarcar um dia |

## Decisões

- **O dia vira à meia-noite daqui.** Datas são texto `AAAA-MM-DD` no fuso de quem usa. Em UTC, um hábito marcado às 21h30 cairia no dia seguinte e quebraria a sequência.
- **Sequência semanal conta semanas.** Marcar três vezes na mesma semana vale uma semana.
- **API sem senha, mas fechada.** Ela só escuta em `127.0.0.1`, não envia cabeçalhos CORS e recusa pedidos com outro `Host`. Assim, um site aberto no navegador não consegue ler suas tarefas.
- **Banco que se atualiza.** Quem usava a versão 0.1 mantém as tarefas: a migração roda ao abrir.

## Testes

```bash
npm test            # 17 testes da API e das regras de data
npm run typecheck
```

Os testes da API sobem o servidor com um banco em memória. Um deles abre um banco da versão 0.1 e confere que nada se perdeu. Tudo roda no GitHub Actions a cada push.

## In English

A personal organizer for tasks, goals and habits that runs on your own machine. React and Vite on the front end, Express 5 with Node's built-in SQLite on the back end, one file for all your data, no account and no telemetry. The API listens on localhost only, sends no CORS headers and rejects foreign `Host` headers. To run it: `npm install`, `npm run build`, `npm start`, then open <http://localhost:3001>. The interface is in Brazilian Portuguese.
