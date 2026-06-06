// =====================================================
// api/index.js — Servidor Back-end (Vercel Serverless)
// =====================================================
// Responsável por:
//  1. Criar cobranças Pix via RiseBots
//  2. Receber webhooks de confirmação de pagamento
//  3. Registrar vendas em payments.log
// =====================================================

require("dotenv").config();
const express = require("express");
const axios = require("axios");
const cors = require("cors");
const fs = require("fs");
const path = require("path");

const app = express();
app.use(express.json());
app.use(cors());

// ─────────────────────────────────────────────
// ⚙️  CONFIGURAÇÃO — insira sua API Key aqui
//     ou defina a variável RISEBOTS_API_KEY no
//     painel da Vercel (Settings → Environment)
// ─────────────────────────────────────────────
const RISEBOTS_API_KEY = process.env.RISEBOTS_API_KEY || "SUA_API_KEY_AQUI";
const RISEBOTS_BASE_URL =
  process.env.RISEBOTS_BASE_URL || "https://app.risebots.io/api";

// Caminho do log de pagamentos (em /tmp na Vercel — persiste durante a sessão)
const LOG_PATH = path.join("/tmp", "payments.log");

// ─────────────────────────────────────────────
// 📋  Utilitário: escrever no log
// ─────────────────────────────────────────────
function appendLog(entry) {
  const line = `[${new Date().toISOString()}] ${JSON.stringify(entry)}\n`;
  try {
    fs.appendFileSync(LOG_PATH, line, "utf8");
  } catch (err) {
    console.error("Erro ao escrever no log:", err.message);
  }
}

// ─────────────────────────────────────────────
// 🏷️  POST /api/create-payment
//     Recebe: { ebookId, title, price, buyerName, buyerCpf, buyerEmail }
//     Retorna: { txid, qrcode, qrcodeBase64, copyPaste, expiresAt }
// ─────────────────────────────────────────────
app.post("/api/create-payment", async (req, res) => {
  try {
    const { ebookId, title, price, buyerName, buyerCpf, buyerEmail } = req.body;

    if (!ebookId || !price) {
      return res.status(400).json({ error: "Campos obrigatórios ausentes." });
    }

    // ── Montagem do payload para a RiseBots ──
    // Ajuste os campos conforme a documentação da sua conta RiseBots
    const payload = {
      valor: parseFloat(price).toFixed(2),         // valor em reais (ex: "5.90")
      descricao: `E-book: ${title}`,               // descrição da cobrança
      expiracao: 3600,                             // expirar em 1 hora (segundos)
      devedor: {
        nome: buyerName || "Comprador",
        cpf: buyerCpf || "00000000000",
        email: buyerEmail || "",
      },
      // URL de retorno para o webhook (defina WEBHOOK_URL no .env)
      webhookUrl: `${process.env.WEBHOOK_URL || ""}/api/webhook`,
      metadata: { ebookId },
    };

    // ── Chamada à API da RiseBots ──
    // 🔑 A API Key é enviada no header Authorization
    const response = await axios.post(
      `${RISEBOTS_BASE_URL}/pix/cobranca`,  // endpoint — confirme na doc da RiseBots
      payload,
      {
        headers: {
          Authorization: `Bearer ${RISEBOTS_API_KEY}`,
          "Content-Type": "application/json",
        },
        timeout: 15000,
      }
    );

    const data = response.data;

    // Registra a criação da cobrança no log
    appendLog({
      event: "PAYMENT_CREATED",
      txid: data.txid,
      ebookId,
      title,
      price,
    });

    // Retorna os dados necessários para exibir o QR Code no front-end
    return res.json({
      success: true,
      txid: data.txid,
      qrcode: data.qrcode,           // imagem QR Code (base64 ou URL)
      qrcodeBase64: data.imagemQrcode || data.qrcodeBase64 || null,
      copyPaste: data.pixCopiaECola || data.payload || null,
      expiresAt: data.calendario?.expiracao || 3600,
    });
  } catch (err) {
    console.error("Erro ao criar cobrança:", err.response?.data || err.message);
    return res.status(500).json({
      error: "Falha ao criar cobrança Pix. Verifique sua API Key e tente novamente.",
      detail: err.response?.data || err.message,
    });
  }
});

// ─────────────────────────────────────────────
// 🔔  POST /api/webhook
//     Recebe notificações de pagamento da RiseBots
//     Registra no payments.log
// ─────────────────────────────────────────────
app.post("/api/webhook", (req, res) => {
  try {
    const body = req.body;
    console.log("Webhook recebido:", JSON.stringify(body));

    // Verifica se o pagamento foi confirmado
    // Ajuste o campo conforme o payload real da RiseBots
    const isPaid =
      body.status === "CONCLUIDA" ||
      body.status === "PAGO" ||
      body.pago === true;

    if (isPaid) {
      appendLog({
        event: "PAYMENT_CONFIRMED",
        txid: body.txid || body.id,
        valor: body.valor || body.value,
        metadata: body.metadata || {},
        raw: body,
      });
    } else {
      appendLog({
        event: "WEBHOOK_RECEIVED",
        status: body.status,
        txid: body.txid || body.id,
        raw: body,
      });
    }

    return res.status(200).json({ received: true });
  } catch (err) {
    console.error("Erro no webhook:", err.message);
    return res.status(500).json({ error: "Erro interno no webhook." });
  }
});

// ─────────────────────────────────────────────
// 📊  GET /api/logs
//     Retorna os últimos registros do log
//     (proteja esta rota em produção!)
// ─────────────────────────────────────────────
app.get("/api/logs", (req, res) => {
  try {
    if (!fs.existsSync(LOG_PATH)) {
      return res.json({ logs: [] });
    }
    const content = fs.readFileSync(LOG_PATH, "utf8");
    const lines = content.trim().split("\n").filter(Boolean).slice(-50); // últimas 50
    return res.json({ logs: lines });
  } catch (err) {
    return res.status(500).json({ error: "Não foi possível ler o log." });
  }
});

// ─────────────────────────────────────────────
// 🚀  Inicialização (apenas em dev local)
// ─────────────────────────────────────────────
const PORT = process.env.PORT || 3000;
if (process.env.NODE_ENV !== "production") {
  app.listen(PORT, () => {
    console.log(`✅ Servidor rodando em http://localhost:${PORT}`);
  });
}

// Exporta para a Vercel usar como serverless function
module.exports = app;
