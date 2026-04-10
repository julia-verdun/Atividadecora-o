// ── IMPORTAÇÕES ──────────────────────────────────────────────
const express    = require("express");
const mongoose   = require("mongoose");
const path       = require("path");

const ParadaCardiaca = require("./models/Paradascardiacas");
const Profissional   = require("./models/Profissional");

const app = express();

// ── MIDDLEWARE ────────────────────────────────────────────────
app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

// ── CONEXÃO MONGODB ───────────────────────────────────────────
mongoose.connect("mongodb://localhost:27017/Parada_cardiaca")
  .then(() => console.log("✅ Conectado ao MongoDB"))
  .catch((err) => console.log("❌ Erro ao conectar:", err));

// ════════════════════════════════════════════════════════════
// ROTAS — PARADA CARDÍACA
// ════════════════════════════════════════════════════════════

// ── INICIAR nova parada cardíaca ─────────────────────────────
// BUG CORRIGIDO: "await palavra.save()" → "await parada.save()"
app.post("/api/parada", async (req, res) => {
  try {
    const parada = new ParadaCardiaca({
      ...req.body,
      HorarioInicio: new Date(),
      status: "ativa"
    });

    await parada.save(); // CORRIGIDO: era "palavra.save()" — bug de nome de variável
    res.status(201).json(parada);
  } catch (erro) {
    res.status(400).json({ erro: erro.message });
  }
});

// ── BUSCAR todas as paradas ──────────────────────────────────
app.get("/api/parada", async (req, res) => {
  try {
    const paradas = await ParadaCardiaca.find()
      .populate("equipe", "nome cargo")
      .sort({ HorarioInicio: -1 });
    res.json(paradas);
  } catch (erro) {
    res.status(500).json({ erro: erro.message });
  }
});

// ── BUSCAR uma parada por ID ─────────────────────────────────
app.get("/api/parada/:id", async (req, res) => {
  try {
    const parada = await ParadaCardiaca.findById(req.params.id)
      .populate("equipe", "nome cargo registro");
    if (!parada) return res.status(404).json({ erro: "Parada não encontrada" });
    res.json(parada);
  } catch (erro) {
    res.status(500).json({ erro: erro.message });
  }
});

// ── ENCERRAR parada ──────────────────────────────────────────
app.patch("/api/parada/:id/encerrar", async (req, res) => {
  try {
    const parada = await ParadaCardiaca.findById(req.params.id);
    if (!parada) return res.status(404).json({ erro: "Parada não encontrada" });

    const horaPartida    = new Date();
    const duracaoMs      = horaPartida - parada.HorarioInicio;
    const duracaoMinutos = Math.round(duracaoMs / 60000);

    parada.horaPartida    = horaPartida;
    parada.duracaoMinutos = duracaoMinutos;
    parada.status         = "encerrada";
    parada.desfecho       = req.body.desfecho || "obito";

    await parada.save();
    res.json(parada);
  } catch (erro) {
    res.status(400).json({ erro: erro.message });
  }
});

// ── INICIAR ciclo de RCP ──────────────────────────────────────
app.post("/api/parada/:id/rcp/iniciar", async (req, res) => {
  try {
    const parada = await ParadaCardiaca.findById(req.params.id);
    if (!parada) return res.status(404).json({ erro: "Parada não encontrada" });

    const numeroCiclo = parada.ciclosRCP.length + 1;

    parada.ciclosRCP.push({
      numero: numeroCiclo,
      inicio: new Date(),
      responsavel: req.body.responsavel || "Não informado"
    });

    await parada.save();

    const cicloAtual = parada.ciclosRCP[parada.ciclosRCP.length - 1];

    // CORRIGIDO: retorna objeto nomeado (era array [parada, cicloAtual])
    res.status(200).json({ parada, cicloAtual });

  } catch (erro) {
    res.status(400).json({ erro: erro.message });
  }
});

// ── ENCERRAR ciclo de RCP ────────────────────────────────────
// BUG CORRIGIDO: "app.path(...)" → "app.patch(...)"
app.patch("/api/parada/:id/rcp/:cicloId/encerrar", async (req, res) => {
  try {
    const parada = await ParadaCardiaca.findById(req.params.id);
    if (!parada) return res.status(404).json({ erro: "Parada não encontrada" });

    const ciclo = parada.ciclosRCP.id(req.params.cicloId);
    if (!ciclo) return res.status(404).json({ erro: "Ciclo não encontrado" });

    const fim             = new Date();
    ciclo.fim             = fim;
    ciclo.duracaoSegundos = Math.round((fim - ciclo.inicio) / 1000);

    await parada.save();
    res.json({ ciclo, parada });
  } catch (erro) {
    res.status(400).json({ erro: erro.message });
  }
});

// ── REGISTRAR medicação ───────────────────────────────────────
app.post("/api/parada/:id/medicacao", async (req, res) => {
  try {
    const parada = await ParadaCardiaca.findById(req.params.id);
    if (!parada) return res.status(404).json({ erro: "Parada não encontrada" });

    const { nome, doseML, concentracaoMGML, usuario } = req.body;

    const doseMG = doseML && concentracaoMGML
      ? parseFloat((doseML * concentracaoMGML).toFixed(2))
      : null;

    parada.medicacoes.push({
      nome, doseML, doseMG, concentracaoMGML, usuario,
      horaAdministracao: new Date()
    });

    await parada.save();
    res.status(201).json(parada.medicacoes[parada.medicacoes.length - 1]);
  } catch (err) {
    res.status(400).json({ erro: err.message });
  }
});

// ── REGISTRAR desfibrilação ───────────────────────────────────
// BUG CORRIGIDO: rota era "/desfribrilacao" (digitação incorreta)
app.post("/api/parada/:id/desfibrilacao", async (req, res) => {
  try {
    const parada = await ParadaCardiaca.findById(req.params.id);
    if (!parada) return res.status(404).json({ erro: "Parada não encontrada" });

    const { joules, tipo, usuario } = req.body;

    parada.desfibrilacoes.push({
      joules,
      tipo: tipo || "bifasico",
      usuario,
      horario: new Date()
    });

    await parada.save();
    res.status(200).json(parada.desfibrilacoes[parada.desfibrilacoes.length - 1]);
  } catch (erro) {
    res.status(400).json({ erro: erro.message });
  }
});

// ── CRIAR profissional ────────────────────────────────────────
app.post("/api/profissional", async (req, res) => {
  try {
    const prof = new Profissional(req.body);
    await prof.save();
    res.status(201).json(prof);
  } catch (erro) {
    res.status(400).json({ erro: erro.message });
  }
});

// ── LISTAR profissionais ──────────────────────────────────────
app.get("/api/profissional", async (req, res) => {
  try {
    const profissionais = await Profissional.find({ ativo: true }).sort({ nome: 1 });
    res.json(profissionais);
  } catch (erro) {
    // BUG CORRIGIDO: era "res.json(400).json(...)" — encadeamento inválido
    res.status(400).json({ erro: erro.message });
  }
});

// ── ADICIONAR profissional à equipe ──────────────────────────
app.patch("/api/parada/:id/equipe", async (req, res) => {
  try {
    const parada = await ParadaCardiaca.findById(req.params.id);
    if (!parada) return res.status(404).json({ erro: "Parada não encontrada" });

    const { profissionalId } = req.body;

    if (!parada.equipe.includes(profissionalId)) {
      parada.equipe.push(profissionalId);
      await parada.save();
    }

    await parada.populate("equipe", "nome cargo");
    res.json(parada.equipe);
  } catch (err) {
    res.status(400).json({ erro: err.message });
  }
});

// ── INICIA O SERVIDOR ─────────────────────────────────────────
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`🚑 Servidor rodando na porta ${PORT}`);
  console.log(`   Acesse: http://localhost:${PORT}`);
});
