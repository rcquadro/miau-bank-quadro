# Miau Bank — Assistente Financeiro Conversacional com MCP

Aplicação web em formato de chat que coloca o atendimento bancário dentro de uma conversa direta em português. O projeto demonstra, na prática, como o **Model Context Protocol (MCP)** funciona como uma camada padronizada ("tomada universal") entre modelos de IA, documentações técnicas (**Pluggy**) e provedores de dados financeiros (**Plaid Sandbox**).

- **Aplicação publicada:** [https://miau-bank-quadro.lovable.app/](https://miau-bank-quadro.lovable.app/)

> **Aviso:** Todos os dados financeiros, contas, cartões, saldos e transações exibidos na aplicação são **100% fictícios**, extraídos do ambiente de **Sandbox da Plaid** exclusivamente para fins de estudo e portfólio. A Plaid é utilizada aqui apenas como laboratório técnico e não representa o ecossistema regulado do Open Finance Brasil (que em produção exige consentimento formal, homologação e camadas rígidas de segurança).

---

## 1. Cenário de Negócio e Origem dos Dados

### Onde o cliente está
O cliente já está dentro do aplicativo do próprio banco digital — o **Miau Bank**, um banco digital com identidade *pet-friendly* pensado para descomplicar a rotina financeira sem jargões bancários. Em vez de navegar por múltiplos menus de extrato, fatura e resumo de conta, o correntista resolve suas dúvidas conversando diretamente com o assistente na tela principal.

### O que o assistente responde
Em linguagem natural e em português, o chat responde perguntas sobre:
- **Contas e saldos atuais/disponíveis** (conta corrente, poupança e cartões);
- **Extrato e histórico de transações** recentes;
- **Padrões de gasto e comportamento financeiro** (maiores saídas, gastos recorrentes e agrupamentos);
- **Conceitos de integração financeira** (como o funcionamento de um *Item* e o papel do saldo de cartão como dívida/passivo).

### De onde vem cada dado (Arquitetura da Etapa 1)

| Camada / Fonte | Tipo de Integração | Papel no Projeto |
| :--- | :--- | :--- |
| **Pluggy (`mcp.pluggy.ai`)** | MCP Server (`Streamable HTTP`) | Fonte oficial de documentação em tempo real durante o desenvolvimento para fundamentar conceitos do Open Finance no Brasil (ex.: definição de *Item*, conectores e ciclo de atualização). |
| **Plaid (`mcp-server-plaid`)** | MCP Server (`STDIO` via `uvx`) | Laboratório de dados bancários fictícios (Sandbox). Forneceu a criação do *Item* de teste, leitura de contas, saldos e transações reais de sandbox. |
| **Miau Bank Web App (Lovable)** | Dados locais estruturados (Etapa 1) | Consome de forma segura o *snapshot* validado e higienizado dos dados gerados no Sandbox da Plaid, garantindo respostas rápidas no frontend sem expor `client_id` ou `secret` no navegador. |

### Caminho de uma resposta (Da pergunta ao dado)
1. **Fase de Coleta e Modelagem (via MCP):** A IA aciona o servidor MCP da Pluggy para consolidar a semântica dos recursos financeiros e aciona o `mcp-server-plaid` no ambiente Sandbox para criar um *Item* de teste, consultar endpoints de contas/saldos (`/accounts/balance/get`) e listar movimentações (`/transactions/get`).
2. **Regras de Negócio Tratadas:**
   - **Sinal das transações na Plaid:** Diferente do extrato bancário tradicional brasileiro, na convenção da Plaid **valores positivos representam saídas (gastos/débitos)** e **valores negativos representam entradas (créditos/estornos)**.
   - **Saldo de cartão de crédito:** Contas do tipo `credit` retornam o saldo utilizado como um passivo (dívida acumulada na fatura atual), e não como dinheiro disponível para saque.
3. **Fase de Atendimento no App (Etapa 1):** Quando o usuário pergunta *"Qual é o meu saldo?"* no Miau Bank, o assistente interpreta a intenção, consulta a camada local abastecida pelos dados do Sandbox, diferencia saldo disponível em conta de saldo devedor no cartão e devolve a explicação formatada em português claro.

---

## 2. Como Configurar os Servidores MCP (Windows)

O guia original da aula foi construído em macOS. Abaixo está o passo a passo adaptado e validado para **Windows** (utilizando **Codex / VS Code / Cursor**).

### Pré-requisito: Instalar o `uv` (que fornece o `uvx`)
No **PowerShell**, execute:

```powershell
powershell -ExecutionPolicy ByPass -c "irm [https://astral.sh/uv/install.ps1](https://astral.sh/uv/install.ps1) | iex"
```

Feche e reabra o terminal e localize o caminho completo do executável `uvx.exe` (isso evita erros de `PATH` ao subir servidores STDIO no Windows):

```powershell
where.exe uvx
# Exemplo de retorno: C:\Users\SEU_USUARIO\.local\bin\uvx.exe
```

### Passo 1: Servidor MCP da Pluggy (Streamable HTTP)
A Pluggy disponibiliza um servidor MCP remoto para consulta à documentação, sem necessidade de chave de API.

- **Tipo:** `Streamable HTTP` (ou `http` / `url` conforme o arquivo de configuração do cliente)
- **URL:** `https://mcp.pluggy.ai/mcp`
- **Autenticação:** Nenhuma

**Validação realizada:** Verificação da conexão com `/mcp` e consulta à IA pedindo a explicação do conceito de **Item** na Pluggy com citação direta das fontes oficiais da documentação.

### Passo 2: Servidor MCP da Plaid (STDIO)
1. Crie uma conta gratuita no painel de desenvolvedor da [Plaid](https://dashboard.plaid.com/).
2. Acesse **Developers -> Keys** e copie o `Client ID` e o secret de **Sandbox**.
3. No arquivo de configuração MCP da sua ferramenta no Windows, registre os dois servidores conforme a estrutura abaixo (atenção às barras invertidas duplas `\\` no caminho do Windows):

```json
{
  "mcpServers": {
    "pluggy": {
      "url": "[https://mcp.pluggy.ai/mcp](https://mcp.pluggy.ai/mcp)"
    },
    "plaid": {
      "command": "C:\\Users\\SEU_USUARIO\\.local\\bin\\uvx.exe",
      "args": [
        "mcp-server-plaid"
      ],
      "env": {
        "PLAID_CLIENT_ID": "SEU_PLAID_CLIENT_ID_AQUI",
        "PLAID_SECRET": "SEU_PLAID_SANDBOX_SECRET_AQUI",
        "PLAID_ENV": "sandbox"
      }
    }
  }
}
```

> **Segurança:** Nunca versione seu arquivo real de configuração com as chaves preenchidas. Utilize apenas placeholders na documentação.

**Validação realizada:** Criação de um *Item* de teste no Sandbox da Plaid, leitura de contas, saldos e transações, e geração de tabelas analíticas identificando **três padrões de gasto** (respeitando a regra da Plaid em que valor positivo indica saída).

---

## 3. Especificação Enviada ao Lovable e Ajustes Posteriores

### Prompt Base (Adaptado das páginas 25 a 28 do Guia Prático)
A construção no Lovable seguiu a estratégia recomendada: envio inicial no **modo Chat** para alinhar dúvidas de arquitetura e escopo da **Etapa 1** antes da geração definitiva da interface.

Resumo da especificação adaptada para o cenário do **Miau Bank**:
- **Identidade e Contexto:** Criação do **Miau Bank**, um aplicativo web de banco digital com temática amigável (*pet-friendly*), trazendo um assistente financeiro integrado na tela principal que responde sempre em português do Brasil.
- **Escopo Técnico (Etapa 1 — Dados Locais):** Estruturação local dos dados reais extraídos previamente via MCP do Sandbox da Plaid (contas, saldos e transações), sem expor chaves sensíveis no frontend.
- **Regras de Resposta do Assistente:**
  - Interpretar corretamente que valores positivos nas transações da Plaid correspondem a saídas/gastos e negativos a entradas;
  - Explicar claramente a diferença entre saldo em conta (ativo disponível) e saldo de cartão de crédito (dívida/fatura acumulada);
  - Apresentar resumos claros, listas/tabelas legíveis e sugestões de perguntas rápidas para guiar o cliente.
- **Transparência:** Exibição explícita na interface informando que os dados pertencem a um ambiente fictício de testes.

### O que foi ajustado depois da primeira geração
1. **Identidade visual e tom de voz do Miau Bank:** Refinamento do layout, cores, cabeçalho e mensagens iniciais de boas-vindas para dar personalidade ao banco sem perder a clareza na leitura dos números.
2. **Atalhos de perguntas sugeridas (Quick Prompts):** Ajustes nos botões de sugestão rápida para cobrir diretamente consultas de saldo por conta, resumo de gastos e explicação da fatura do cartão.
3. **Formatação e aviso de Sandbox:** Melhoria na exibição de valores monetários/tabelas dentro dos balões de resposta do chat e destaque claro do aviso de dados fictícios na tela publicada.

---

## 4. Foco de Evolução Escolhido

Optei por consolidar uma **Etapa 1 completa, transparente e bem documentada com dados locais extraídos do Sandbox da Plaid**, priorizando:
- Fidelidade aos dados obtidos via MCP durante o laboratório prático;
- Tratamento correto das particularidades contábeis da API da Plaid (convenção de sinal invertido nas transações e natureza devedora das contas de crédito);
- Zero exposição de credenciais (`PLAID_CLIENT_ID` e `PLAID_SECRET`) no código-fonte exportado para o navegador;
- Experiência de uso fluida com prompts rápidos e respostas explicativas em português.

### Próximos Passos Planejados (Roadmap)
- **Etapa 2 (Backend Seguro):** Migrar o consumo para Edge Functions mantendo as chaves exclusivamente no servidor;
- **Conversão Cambial Declarada:** Exibir valores originais (USD) convertidos também em Reais (BRL) informando a cotação utilizada;
- **Notificações Ativas:** Recebimento de eventos via Webhook para alertar o correntista sobre novas movimentações.

---

## 5. Evidências de Funcionamento

### Consultas e Tabelas de Padrões de Gasto via MCP
![Tabelas geradas na IA via MCP](docs/evidencia-mcp-tabelas.png)

### Conversa no App Publicado (Miau Bank)
![Chat funcionando no Miau Bank](docs/evidencia-chat-app.png)

---

## 6. Estrutura do Repositório

- `src/` — Código-fonte do frontend React + TypeScript + Tailwind CSS gerado e refinado via Lovable (componentes do chat, interface do Miau Bank e base local de dados fictícios da Etapa 1).
- `public/` — Recursos estáticos públicos da aplicação.
- `docs/` — Capturas de tela comprovando a etapa de consulta via MCP e o funcionamento do assistente publicado.
- `README.md` — Documentação completa da arquitetura, configuração MCP e entrega do desafio.

---

Desenvolvido por **Ricardo Quadro** — Projeto prático de Assistente Financeiro com MCP (DIO).

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
