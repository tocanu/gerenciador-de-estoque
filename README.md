# Gerenciador de Estoque — Hering

Sistema completo para loja de roupas: venda, estoque, clientes e dinheiro em um lugar só.
Roda no próprio computador da loja, sem internet, e foi feito para ficar aberto o dia todo num notebook simples.

## O que ele faz

- **Vender (PDV):** leitor de código de barras, busca, atalhos de teclado, desconto, pagamento dividido, troco e cupom (não fiscal)
- **Caixa:** abertura, sangria, suprimento e fechamento com conferência
- **Trocas e devoluções:** vale-troca, estorno e cancelamento
- **Produtos:** grade de cor e tamanho, código de barras automático e etiquetas
- **Estoque:** movimentações, ajustes, estoque baixo, inventário e auditoria de diferenças
- **Compras e fornecedores:** custo médio com frete, parcelas e comparação de preços
- **Clientes e crediário:** limite, parcelas, juros, multa, carnê e cobrança por WhatsApp
- **Promoções, financeiro e relatórios:** contas, fluxo de caixa, resultado, encalhados e sugestão de compra
- **Usuários:** dono (administrador) e vendedor, com limite de desconto
- **Backup:** cópia diária no computador e, se configurar, no OneDrive, pendrive ou outra pasta

Não emite NFC-e nem outro documento fiscal.

## Instalar no notebook

1. Instale o [Node.js](https://nodejs.org) 24 ou mais novo.
2. Baixe esta pasta (`git clone` ou o ZIP do GitHub).
3. Abra **Iniciar Estoque.bat**. A primeira vez precisa de internet e demora mais, porque ele instala e monta o sistema.
4. No primeiro acesso, crie o usuário do dono.

A janela preta precisa ficar aberta (pode minimizar): se ela fechar, o sistema para.

**Abrir junto com o Windows:** aperte `Win + R`, digite `shell:startup` e coloque ali um atalho do `Iniciar Estoque.bat`.
**Não dormir:** em Configurações > Sistema > Energia, deixe a suspensão em "Nunca" quando estiver na tomada.

## Trazer os produtos da versão antiga

Abra o sistema novo no mesmo navegador e no mesmo endereço (`http://localhost:5173`) em que usava o antigo e entre como dono. Se houver produtos antigos, ele pergunta se quer trazer. Os dados antigos não são apagados.

## Atualizar

Feche a janela preta e rode na pasta do sistema:

```
git pull
npm install
npm run build
```

Depois abra o `Iniciar Estoque.bat`.

## Onde ficam os dados

Em `dados/`, dentro da pasta do sistema. Ela não vai para o GitHub. Não apague essa pasta, e configure um backup fora do computador em **Configurações > Backup**.

O sistema só responde no próprio computador; outros aparelhos da rede não conseguem abrir.

## Para desenvolver

| Comando | O que faz |
| --- | --- |
| `npm run dev` | Abre com recarga automática, usando `dados-dev/` |
| `npm test` | Testes das regras da loja, do servidor e da importação |
| `npm run lint` | Confere o código |
| `npm run build` | Monta a versão final em `dist/` |
| `npm start` | Roda a versão final |

React e Vite na tela; Node com SQLite embutido no servidor.

## Créditos

As regras e as telas foram adaptadas do [LojaUp](https://github.com/pixel444-dev/LojaUp) (licença MIT, em `LICENSE-LojaUp.txt`).
Projeto independente, sem vínculo oficial com a Cia. Hering.
