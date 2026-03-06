import "dotenv/config";
import express from "express";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

const app = express();
app.use(express.json());

const FRONTEND_URL = process.env.FRONTEND_URL ?? "http://localhost:4200";
const JWT_SECRET = process.env.JWT_SECRET ?? "dev_jwt_secret_change_me";
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN ?? "7d";

app.use((req, res, next) => {
  if (req.headers.origin === FRONTEND_URL) {
    res.header("Access-Control-Allow-Origin", FRONTEND_URL);
  }

  res.header("Vary", "Origin");
  res.header("Access-Control-Allow-Methods", "GET,POST,PUT,DELETE,OPTIONS");
  res.header("Access-Control-Allow-Headers", "Content-Type, Authorization");

  if (req.method === "OPTIONS") return res.sendStatus(204);
  next();
});

mongoose
  .connect(process.env.MONGODB_URI, { dbName: "controleFinanceiro" })
  .then(() => console.log("Conectado ao MongoDB"))
  .catch((err) => console.error("Erro na conexão:", err.message));

const userSchema = new mongoose.Schema(
  {
    nome: { type: String, required: true, trim: true, minlength: 2, maxlength: 120 },
    email: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      unique: true,
      match: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
    },
    senhaHash: { type: String, required: true },
    plano: { type: String, required: true, enum: ["normal", "pro"], default: "normal" },
  },
  { collection: "usuarios", timestamps: true },
);

const movimentacaoSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, required: true, index: true, ref: "User" },
    tipo: {
      type: String,
      required: true,
      enum: ["entrada", "saida"],
      lowercase: true,
      trim: true,
    },
    categoria: { type: String, required: true, trim: true, minlength: 2 },
    valor: { type: Number, required: true, min: 0.01 },
    data: { type: Date, required: true },
    descricao: { type: String, default: "", trim: true, maxlength: 200 },
  },
  { collection: "financeiro", timestamps: true },
);

movimentacaoSchema.index({ userId: 1, tipo: 1 });
movimentacaoSchema.index({ userId: 1, data: -1, createdAt: -1 });

const User = mongoose.model("User", userSchema, "usuarios");
const Movimentacao = mongoose.model("Movimentacao", movimentacaoSchema, "financeiro");

function criarToken(user) {
  return jwt.sign(
    { sub: String(user._id), nome: user.nome, email: user.email, plano: user.plano },
    JWT_SECRET,
    { expiresIn: JWT_EXPIRES_IN },
  );
}

function toUserPublic(user) {
  return {
    id: String(user._id),
    nome: user.nome,
    email: user.email,
    plano: user.plano,
  };
}

function authMiddleware(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith("Bearer ")) {
    return res.status(401).json({ error: "Token não informado" });
  }

  const token = authHeader.slice(7);

  try {
    const payload = jwt.verify(token, JWT_SECRET);
    req.user = {
      id: payload.sub,
      nome: payload.nome,
      email: payload.email,
      plano: payload.plano,
    };
    next();
  } catch {
    return res.status(401).json({ error: "Token inválido ou expirado" });
  }
}

app.get("/", (req, res) => res.json({ msg: "API RODOOO ;D" }));

app.post("/auth/register", async (req, res) => {
  try {
    const nome = String(req.body?.nome ?? "").trim();
    const email = String(req.body?.email ?? "").trim().toLowerCase();
    const senha = String(req.body?.senha ?? "");
    const plano = "normal";

    if (nome.length < 2) {
      return res.status(400).json({ error: "Nome deve ter ao menos 2 caracteres" });
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({ error: "E-mail inválido" });
    }

    if (senha.length < 6) {
      return res.status(400).json({ error: "Senha deve ter ao menos 6 caracteres" });
    }

    const usuarioExistente = await User.findOne({ email });
    if (usuarioExistente) {
      return res.status(409).json({ error: "E-mail já cadastrado" });
    }

    const senhaHash = await bcrypt.hash(senha, 10);
    const user = await User.create({ nome, email, senhaHash, plano });

    const token = criarToken(user);
    return res.status(201).json({ token, user: toUserPublic(user) });
  } catch (err) {
    return res.status(400).json({ error: err.message });
  }
});

app.post("/auth/login", async (req, res) => {
  try {
    const email = String(req.body?.email ?? "").trim().toLowerCase();
    const senha = String(req.body?.senha ?? "");

    const user = await User.findOne({ email });
    if (!user) {
      return res.status(401).json({ error: "Credenciais inválidas" });
    }

    const senhaConfere = await bcrypt.compare(senha, user.senhaHash);
    if (!senhaConfere) {
      return res.status(401).json({ error: "Credenciais inválidas" });
    }

    const token = criarToken(user);
    return res.json({ token, user: toUserPublic(user) });
  } catch (err) {
    return res.status(400).json({ error: err.message });
  }
});

app.get("/auth/me", authMiddleware, async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ error: "Usuário não encontrado" });
    return res.json({ user: toUserPublic(user) });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

app.post("/auth/upgrade-pro", authMiddleware, async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ error: "Usuário não encontrado" });

    if (user.plano !== "pro") {
      user.plano = "pro";
      await user.save();
    }

    const token = criarToken(user);
    return res.json({ token, user: toUserPublic(user) });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

app.post("/movimentacoes", authMiddleware, async (req, res) => {
  try {
    const payload = {
      tipo: req.body?.tipo,
      categoria: req.body?.categoria,
      valor: req.body?.valor,
      data: req.body?.data,
      descricao: req.body?.descricao,
      userId: req.user.id,
    };

    if (req.user.plano === "normal" && (payload.tipo === "entrada" || payload.tipo === "saida")) {
      const totalTipo = await Movimentacao.countDocuments({ userId: req.user.id, tipo: payload.tipo });
      if (totalTipo >= 2) {
        return res.status(403).json({
          error: `Plano normal permite no máximo 2 movimentações do tipo ${payload.tipo}`,
        });
      }
    }

    const mov = await Movimentacao.create(payload);
    return res.status(201).json(mov);
  } catch (err) {
    return res.status(400).json({ error: err.message });
  }
});

app.get("/movimentacoes", authMiddleware, async (req, res) => {
  try {
    const { tipo, categoria, dataInicio, dataFim } = req.query;

    const filtro = { userId: req.user.id };

    if (tipo) filtro.tipo = String(tipo).toLowerCase();
    if (categoria) filtro.categoria = categoria;

    if (dataInicio || dataFim) {
      filtro.data = {};
      if (dataInicio) filtro.data.$gte = new Date(String(dataInicio));
      if (dataFim) {
        const fim = new Date(String(dataFim));
        fim.setHours(23, 59, 59, 999);
        filtro.data.$lte = fim;
      }
    }

    const lista = await Movimentacao.find(filtro).sort({ data: -1, createdAt: -1 });
    return res.json(lista);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

app.get("/movimentacoes/:id", authMiddleware, async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ error: "ID inválido" });
    }

    const mov = await Movimentacao.findOne({ _id: req.params.id, userId: req.user.id });
    if (!mov) {
      return res.status(404).json({ error: "Movimentação não encontrada" });
    }

    return res.json(mov);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

app.put("/movimentacoes/:id", authMiddleware, async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ error: "ID inválido" });
    }

    const payload = {
      tipo: req.body?.tipo,
      categoria: req.body?.categoria,
      valor: req.body?.valor,
      data: req.body?.data,
      descricao: req.body?.descricao,
      userId: req.user.id,
    };

    const movAtual = await Movimentacao.findOne({ _id: req.params.id, userId: req.user.id });
    if (!movAtual) {
      return res.status(404).json({ error: "Movimentação não encontrada" });
    }

    if (req.user.plano === "normal" && (payload.tipo === "entrada" || payload.tipo === "saida")) {
      const tipoMudou = movAtual.tipo !== payload.tipo;
      if (tipoMudou) {
        const totalTipo = await Movimentacao.countDocuments({ userId: req.user.id, tipo: payload.tipo });
        if (totalTipo >= 2) {
          return res.status(403).json({
            error: `Plano normal permite no máximo 2 movimentações do tipo ${payload.tipo}`,
          });
        }
      }
    }

    const mov = await Movimentacao.findOneAndUpdate(
      { _id: req.params.id, userId: req.user.id },
      payload,
      { new: true, runValidators: true, overwrite: true },
    );

    return res.json(mov);
  } catch (err) {
    return res.status(400).json({ error: err.message });
  }
});

app.delete("/movimentacoes/:id", authMiddleware, async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ error: "ID inválido" });
    }

    const mov = await Movimentacao.findOneAndDelete({ _id: req.params.id, userId: req.user.id });
    if (!mov) {
      return res.status(404).json({ error: "Movimentação não encontrada" });
    }

    return res.json({ ok: true });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

app.get("/saldo", authMiddleware, async (req, res) => {
  try {
    const { dataInicio, dataFim } = req.query;

    const match = { userId: new mongoose.Types.ObjectId(req.user.id) };
    if (dataInicio || dataFim) {
      match.data = {};
      if (dataInicio) match.data.$gte = new Date(String(dataInicio));
      if (dataFim) {
        const fim = new Date(String(dataFim));
        fim.setHours(23, 59, 59, 999);
        match.data.$lte = fim;
      }
    }

    const resultado = await Movimentacao.aggregate([
      { $match: match },
      { $group: { _id: "$tipo", total: { $sum: "$valor" } } },
    ]);

    const totalEntradas = resultado.find((x) => x._id === "entrada")?.total ?? 0;
    const totalSaidas = resultado.find((x) => x._id === "saida")?.total ?? 0;

    return res.json({
      totalEntradas,
      totalSaidas,
      saldo: totalEntradas - totalSaidas,
    });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

app.listen(process.env.PORT, () =>
  console.log(`Porta do server -> http://localhost:${process.env.PORT}`),
);
