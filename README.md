

# Rodando a Solução

Script Node.js simples que faz uma chamada à API Chat Completions da OpenAI e imprime a resposta.

## Requisitos
- Node.js 18+ (ou ambiente com fetch global disponível)
- Uma chave da OpenAI exportada como variável de ambiente: `OPENAI_API_KEY`

## Infraestrutura
- API Chat Completions: https://platform.openai.com/docs/guides/chat
- Webhook Whatsapp

Configurar Empresa no https://business.facebook.com/
Configurar webhook no https://developers.facebook.com/
Token de Acesso Permanente https://developers.facebook.com/documentation/business-messaging/whatsapp/get-started#1--acquire-an-access-token-using-a-system-user-or-facebook-login

## Dev e Instalação do Webhook

Para uma solução completa e profissional, você precisa de um servidor que faça três coisas: **validar o Webhook** (exigência da Meta), **receber a mensagem** e **responder via API**.

Abaixo, preparei o código em **Node.js** usando `express` e `axios`.

### 1. Preparação do Ambiente

No seu terminal, instale as dependências:

```bash
npm install express axios body-parser dotenv

```

### 2. O Código Completo (`server.js`)

```javascript
require('dotenv').config();
const express = require('express');
const bodyParser = require('body-parser');
const axios = require('axios');

const app = express().use(bodyParser.json());

// --- VARIÁVEIS DE AMBIENTE ---
const TOKEN_WHATSAPP = process.env.WHATSAPP_TOKEN; // Token Permanente da Meta
const PHONE_NUMBER_ID = process.env.PHONE_NUMBER_ID; // ID do seu número no painel
const VERIFY_TOKEN = process.env.VERIFY_TOKEN; // Senha que você inventa no painel Meta

// 1. VALIDAÇÃO DO WEBHOOK (Obrigatório para a Meta)
// Ocorre apenas quando você clica em "Verificar e Salvar" no painel da Meta
app.get('/webhook', (req, res) => {
    const mode = req.query['hub.mode'];
    const token = req.query['hub.verify_token'];
    const challenge = req.query['hub.challenge'];

    if (mode && token === VERIFY_TOKEN) {
        console.log("WEBHOOK_VERIFIED");
        res.status(200).send(challenge);
    } else {
        res.sendStatus(403);
    }
});

// 2. RECEBIMENTO DE MENSAGENS
app.post('/webhook', async (req, res) => {
    // A Meta envia um POST para cá toda vez que algo acontece (mensagem lida, enviada, recebida)
    const body = req.body;

    if (body.object === 'whatsapp_business_account') {
        if (body.entry && body.entry[0].changes && body.entry[0].changes[0].value.messages) {
            
            const message = body.entry[0].changes[0].value.messages[0];
            const from = message.from; // Número do cliente
            const msgBody = message.text ? message.text.body : null;

            if (msgBody) {
                console.log(`Mensagem recebida de ${from}: ${msgBody}`);
                
                // AQUI VOCÊ CHAMARIA A FUNÇÃO DA OPENAI (visto anteriormente)
                const respostaIA = `Olá! Você disse: "${msgBody}". Como posso ajudar a Padaria hoje?`;
                
                await sendWhatsAppMessage(from, respostaIA);
            }
        }
        res.sendStatus(200); // Responda sempre 200 para a Meta não reenviar a mensagem
    } else {
        res.sendStatus(404);
    }
});

// 3. FUNÇÃO PARA ENVIAR MENSAGEM (POST para a Meta)
async function sendWhatsAppMessage(to, text) {
    try {
        await axios({
            method: "POST",
            url: `https://graph.facebook.com/v21.0/${PHONE_NUMBER_ID}/messages`,
            data: {
                messaging_product: "whatsapp",
                to: to,
                type: "text",
                text: { body: text }
            },
            headers: {
                "Authorization": `Bearer ${TOKEN_WHATSAPP}`,
                "Content-Type": "application/json"
            }
        });
        console.log("Mensagem enviada com sucesso!");
    } catch (error) {
        console.error("Erro ao enviar para o WhatsApp:", error.response ? error.response.data : error.message);
    }
}

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Servidor Webhook ativo na porta ${PORT}`));

```

---

### 3. Como colocar isso para funcionar (2026 Style)

Para a Meta conseguir falar com o seu computador local (teste), você precisa de uma URL pública segura (HTTPS).

1. **Use o Ngrok:** No terminal, rode `ngrok http 3000`.
2. **Copie a URL Forwarding:** Será algo como `https://1234-abcd.ngrok-free.app`.
3. **No Painel Meta for Developers:**
* Vá em **WhatsApp > Configuração**.
* Em **URL de retorno**, cole a URL do Ngrok + `/webhook` (Ex: `https://.../webhook`).
* Em **Token de verificação**, coloque a mesma senha que definiu no código (`VERIFY_TOKEN`).
* Em **Campos de Webhook**, clique em gerenciar e assine o campo `messages`.



---

### 4. Checklist Final de Sucesso

* **Status 200:** Sempre retorne `res.sendStatus(200)` rápido. Se o seu servidor demorar para processar a IA, a Meta achará que o Webhook falhou e enviará a mesma mensagem várias vezes.
* **Tratamento de Erros:** O código acima foca no texto. Se o cliente enviar um áudio ou imagem, o campo `message.text` será nulo. Em produção, você precisará tratar `message.type === 'audio'`, etc.

**Este código é a "ponte" que faltava. Quer que eu ajude agora a mesclar este servidor com a lógica do Assistente OpenAI para que ele responda automaticamente?**

## Prototipação integração Whatsapp Webhook + LLM OpenAI

1. Exporte sua chave:

```bash
export OPENAI_API_KEY="sua_chave_aqui"
```

2. Rode o script:

```bash
npm run validate
# ou
# rodando com uma pergunta personalizada
node validaChatGPT.js "Qual a previsão do tempo hoje?"

# se você quiser usar um assistant criado na plataforma OpenAI (opcional)
export OPENAI_ASSISTANT_ID="seu_assistant_id"
node validaChatGPT.js "Pergunta para o assistant"
```

Observações
- O script checa se `OPENAI_API_KEY` está definida e aborta com uma mensagem amigável caso não esteja.
- Por segurança, não armazene chaves diretamente no código.
