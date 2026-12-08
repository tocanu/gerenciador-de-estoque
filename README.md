# Gerenciador de Estoque — Hering

Sistema de controle de estoque para lojas Hering, construído com React + TypeScript + Tailwind CSS.

## Tecnologias

- **React 18** + **TypeScript**
- **Vite** — bundler e dev server
- **Tailwind CSS** — estilização com tema Hering
- **Lucide React** — ícones
- **localStorage** — persistência local dos dados

## Funcionalidades

- Cadastro, edição e exclusão de produtos
- Busca por nome, categoria ou código de barras
- Filtro rápido por categoria (chips)
- Ordenação por qualquer coluna da tabela
- Alerta visual de estoque baixo (por produto)
- Cards com resumo do estoque (produtos, itens, valor total)
- Modal de confirmação antes de excluir
- Toast de feedback para cada ação
- Tema claro e escuro

## Como rodar

```bash
npm install
npm run dev
```

Acesse `http://localhost:5173`.

## Testes e verificação

```bash
npm test
npm run lint
```

## Build de produção

```bash
npm run build
```

Valida os tipos TypeScript (`tsc -b`) e gera os arquivos em `dist/`.
