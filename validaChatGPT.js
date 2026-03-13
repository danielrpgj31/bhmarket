const OpenAI = require('openai');

const openai = new OpenAI({ apiKey: '' });
const ASSISTANT_ID = 'asst_di7n8BjdvqQFf9yS6r0c3QOn';

async function conversarComAssistente(perguntaCliente) {
    try {
        // 1. Criar uma Thread (A IA lembrará do contexto aqui)
        const thread = await openai.beta.threads.create();

        // 2. Adicionar a mensagem do cliente à Thread
        await openai.beta.threads.messages.create(thread.id, {
            role: "user",
            content: perguntaCliente
        });

        // 3. Executar o Assistente (Run)
        // Ele vai ler seus arquivos de padaria e instruções automaticamente
        const run = await openai.beta.threads.runs.createAndPoll(thread.id, {
            assistant_id: ASSISTANT_ID,
        });

        // 4. Se a execução terminou, buscar a resposta
        if (run.status === 'completed') {
            const mensagens = await openai.beta.threads.messages.list(thread.id);
            
            // A última mensagem da IA é sempre a primeira da lista (index 0)
            const respostaIA = mensagens.data[0].content[0].text.value;
            
            console.log("Resposta da Padaria:");
            console.log(respostaIA);
        } else {
            console.log("Status da execução:", run.status);
        }

    } catch (error) {
        console.error("Erro:", error);
    }
}

conversarComAssistente("Ola, 1 pacote de pão doce de 100g. Qual o valor?");