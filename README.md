# 📚 E-Book Hub — Loja de E-books com Pix

Site de alta conversão para venda de e-books com integração Pix via **RiseBots**, deploy otimizado para **Vercel**.

---

## 🗂️ Estrutura de Pastas

```
PROJETO/
├── api/
│   └── index.js          ← Back-end Node.js (Serverless na Vercel)
├── public/
│   ├── index.html         ← Página principal
│   ├── css/
│   │   └── style.css      ← Estilos (Dark Mode + Glassmorphism)
│   └── js/
│       ├── catalog.js     ← 300 e-books em JSON
│       └── app.js         ← Lógica front-end + animações GSAP
├── .env.example           ← Modelo de variáveis de ambiente
├── .gitignore
├── package.json
├── vercel.json            ← Configuração de rotas da Vercel
└── README.md
```

---

## ⚡ Deploy na Vercel (Passo a Passo)

### 1. Instalar dependências localmente (opcional, para testar)
```bash
npm install
```

### 2. Configurar variáveis de ambiente
Copie o `.env.example` para `.env`:
```bash
cp .env.example .env
```
Edite o `.env` e insira sua API Key da RiseBots:
```
RISEBOTS_API_KEY=sua_chave_aqui
WEBHOOK_URL=https://seu-site.vercel.app
```

### 3. Deploy na Vercel

**Opção A — Via CLI:**
```bash
npm install -g vercel
vercel login
vercel --prod
```

**Opção B — Via GitHub:**
1. Faça upload da pasta `PROJETO` para um repositório GitHub
2. Acesse [vercel.com](https://vercel.com) → "New Project"
3. Importe o repositório
4. Configure as variáveis de ambiente no painel:
   - `RISEBOTS_API_KEY` → sua chave da RiseBots
   - `WEBHOOK_URL` → URL do seu site após deploy

---

## 🔑 Configurando a API RiseBots

1. Acesse [app.risebots.io](https://app.risebots.io)
2. Crie uma conta ou faça login
3. Gere sua API Key em **Configurações → API**
4. No painel da Vercel, vá em **Settings → Environment Variables**
5. Adicione `RISEBOTS_API_KEY` com o valor da sua chave
6. **Redeploy** o projeto

> ⚠️ **IMPORTANTE**: O endpoint `/api/pix/cobranca` pode variar conforme a documentação da RiseBots. Verifique no painel deles qual é o endpoint correto e ajuste em `api/index.js`.

---

## 🛒 Como Funciona

1. Usuário navega pelo catálogo de 300 e-books
2. Filtra por categoria ou pesquisa por título
3. Clica em "Comprar" → modal abre
4. Insere nome e e-mail (opcional)
5. Clica "Gerar QR Code Pix"
6. Front-end chama `/api/create-payment`
7. Back-end cria cobrança na RiseBots e retorna QR Code
8. Usuário paga com Pix
9. RiseBots chama o webhook `/api/webhook`
10. Pagamento é registrado em `payments.log`

---

## 🎨 Tecnologias

| Tecnologia | Uso |
|---|---|
| HTML5 + CSS3 | Estrutura e estilos |
| Tailwind CSS | Classes utilitárias |
| GSAP 3 | Animações (stagger, magnético, transições) |
| Lucide Icons | Ícones da interface |
| Node.js + Express | Back-end serverless |
| Axios | Requisições HTTP no servidor |
| RiseBots API | Geração de cobranças Pix |

---

## 📝 Logs de Pagamento

Os pagamentos são registrados em `/tmp/payments.log` na Vercel.

Acesse os logs em: `GET /api/logs`

> **Nota**: Na Vercel, `/tmp` é efêmero (limpo a cada deploy). Para persistência permanente, integre com um banco de dados (Supabase, PlanetScale, etc.).

---

## 🚀 Personalização

### Alterar preço dos e-books
Em `public/js/catalog.js`, linha 6:
```js
const PRICE = "5.90"; // ← Altere aqui
```

### Adicionar/editar e-books
No arquivo `public/js/catalog.js`, edite o array `CATALOG_DATA`.

### Alterar cores do tema
Em `public/css/style.css`, edite as variáveis CSS na seção `:root`.

---

## 📞 Suporte

Problemas com a integração RiseBots? Consulte a [documentação oficial](https://app.risebots.io/docs).
