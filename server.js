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