const express = require('express');
const nodemailer = require('nodemailer');

const app = express();
app.use(express.json());

// Chiave segreta per proteggere l'endpoint
const API_SECRET = process.env.BRIDGE_SECRET;

const transporter = nodemailer.createTransport({
  host: process.env.PEC_HOST,
  port: parseInt(process.env.PEC_PORT),
  secure: true, // SSL porta 465
  auth: {
    user: process.env.PEC_USER,
    pass: process.env.PEC_PASSWORD,
  },
  tls: {
    rejectUnauthorized: false // necessario per alcuni server PEC Aruba
  }
});

app.get('/health', (req, res) => {
  res.json({ status: 'ok' });
});

app.post('/send', async (req, res) => {
  // Verifica chiave segreta
  const authHeader = req.headers['x-api-key'];
  if (authHeader !== API_SECRET) {
    return res.status(401).json({ error: 'Non autorizzato' });
  }

  const { to, subject, body } = req.body;

  if (!to || !subject || !body) {
    return res.status(400).json({ error: 'Parametri mancanti: to, subject, body' });
  }

  try {
    await transporter.sendMail({
      from: `"LEM Linea Ecologica Mangia" <${process.env.PEC_USER}>`,
      to,
      subject,
      html: body,
    });

    console.log(`✅ PEC inviata a: ${to}`);
    res.json({ success: true, message: `PEC inviata a ${to}` });
  } catch (error) {
    console.error('❌ Errore invio PEC:', error.message);
    res.status(500).json({ error: error.message });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`🚀 PEC Bridge avviato su porta ${PORT}`);
});