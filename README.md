# AuroraToalhas

Controle de toalhas para condomínio, criado a partir de uma necessidade real da operação.

## O problema

Na rotina de um condomínio, o controle de toalhas feito de forma manual é fácil de perder: fica difícil saber o que saiu, o que voltou e onde está cada item. Este projeto nasceu dessa necessidade prática da operação, para organizar esse controle em uma aplicação web simples, em vez de depender de anotações soltas.

## O que o projeto faz

Aplicação web de controle de toalhas para condomínio, com dados persistidos no Firebase/Firestore (o repositório inclui `firebase-applet-config.json` e `firestore.rules`).

## Stack

- React 19 + TypeScript
- Vite 6
- Tailwind CSS 4
- Firebase / Firestore
- lucide-react (ícones) e motion (animações)

## Como rodar localmente

Pré-requisito: Node.js.

```bash
npm install
npm run dev
```

O servidor de desenvolvimento sobe com Vite na porta 3000 (`vite --port=3000 --host=0.0.0.0`).

Outros comandos do `package.json`:

```bash
npm run build    # build de produção
npm run preview  # pré-visualizar o build
npm run lint     # checagem de tipos (tsc --noEmit)
```

Variáveis de ambiente: veja o arquivo `.env.example` do repositório.

## Contexto do autor

Projeto de Adilson de Lima Santos, profissional de Suporte de TI N1/N2 / Service Desk que automatiza rotinas com Python, PowerShell e Bash e também desenvolve aplicações web para problemas reais da operação.

Perfil: https://github.com/Adilson-ls
