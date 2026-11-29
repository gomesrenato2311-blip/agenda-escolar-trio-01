// Agenda Escolar - servidor Node.js + Express + MySQL
require('dotenv').config();
const path = require('path');
const express = require('express');
const session = require('express-session');
const bcrypt = require('bcryptjs');
const pool = require('./db');

const app = express();
const PORT = process.env.PORT || 3000;

if (!process.env.SESSION_SECRET) {
  console.warn('Aviso: defina SESSION_SECRET no arquivo .env.');
}

app.disable('x-powered-by');
app.use(express.json({ limit: '10kb' }));
app.use(
  session({
    name: 'agenda.sid',
    secret: process.env.SESSION_SECRET || 'segredo-apenas-para-desenvolvimento',
    resave: false,
    saveUninitialized: false,
    cookie: { httpOnly: true, sameSite: 'lax', maxAge: 1000 * 60 * 60 * 2 } // 2 horas
  })
);

// Nada fica em cache: depois de "Sair", o botão Voltar não reabre a agenda.
app.use((req, res, next) => {
  res.set('Cache-Control', 'no-store');
  next();
});

/* ---------- Funções auxiliares e validações ---------- */

const TIPOS = ['Prova', 'Trabalho', 'Outra'];
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const corpo = (req) => (req.body && typeof req.body === 'object' ? req.body : {});
const texto = (v) => (typeof v === 'string' ? v.trim() : '');

function dataValida(s) {
  if (typeof s !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const [a, m, d] = s.split('-').map(Number);
  if (a < 2000 || a > 2100) return false;
  const dt = new Date(Date.UTC(a, m - 1, d));
  return dt.getUTCFullYear() === a && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

// RN03: título, tipo e data de entrega válida são obrigatórios; descrição é opcional.
function lerTarefa(b) {
  const titulo = texto(b.titulo);
  const tipo = texto(b.tipo);
  const dataEntrega = texto(b.dataEntrega);
  const descricao = texto(b.descricao);
  if (!titulo) return { erro: 'Informe o título da tarefa.' };
  if (titulo.length > 100) return { erro: 'O título deve ter no máximo 100 caracteres.' };
  if (!TIPOS.includes(tipo)) return { erro: 'Escolha o tipo: Prova, Trabalho ou Outra.' };
  if (!dataValida(dataEntrega)) return { erro: 'Informe uma data de entrega válida.' };
  if (descricao.length > 500) return { erro: 'A descrição deve ter no máximo 500 caracteres.' };
  return {
    dados: { titulo, tipo, dataEntrega, descricao: descricao || null, lembrete: b.lembrete === true ? 1 : 0 }
  };
}

const SELECT_TAREFA = `
  SELECT t.id, t.titulo, t.tipo, DATE_FORMAT(t.data_entrega, '%Y-%m-%d') AS data_entrega,
         t.descricao, t.lembrete, u.email AS destinatario
    FROM tarefas t
    JOIN usuarios u ON u.id = t.usuario_id`;

// RN06: o lembrete é uma simulação; a prévia mostra destinatário, título e data.
function formatarTarefa(l) {
  const lembrete = Number(l.lembrete) === 1;
  return {
    id: l.id,
    titulo: l.titulo,
    tipo: l.tipo,
    dataEntrega: l.data_entrega,
    descricao: l.descricao || '',
    lembrete,
    previaLembrete: lembrete
      ? { destinatario: l.destinatario, titulo: l.titulo, data: l.data_entrega }
      : null
  };
}

async function buscarTarefa(id, usuarioId) {
  const [rows] = await pool.execute(`${SELECT_TAREFA} WHERE t.id = ? AND t.usuario_id = ?`, [id, usuarioId]);
  return rows[0] ? formatarTarefa(rows[0]) : null;
}

function exigeLogin(req, res, next) {
  if (!req.session.usuarioId) {
    return res.status(401).json({ erro: 'Faça login para continuar.' });
  }
  next();
}

function lerId(req) {
  const id = Number(req.params.id);
  return Number.isInteger(id) && id > 0 ? id : null;
}

/* ---------- Cadastro, login e saída (RN01, RN02) ---------- */

app.post('/api/cadastro', async (req, res, next) => {
  try {
    const b = corpo(req);
    const nome = texto(b.nome);
    const email = texto(b.email).toLowerCase();
    const senha = typeof b.senha === 'string' ? b.senha : '';

    if (!nome || !email || !senha) {
      return res.status(400).json({ erro: 'Preencha nome, e-mail e senha.' });
    }
    if (nome.length > 100) return res.status(400).json({ erro: 'O nome deve ter no máximo 100 caracteres.' });
    if (email.length > 150 || !EMAIL_RE.test(email)) {
      return res.status(400).json({ erro: 'Informe um e-mail válido.' });
    }
    if (senha.length < 6 || senha.length > 72) {
      return res.status(400).json({ erro: 'A senha deve ter de 6 a 72 caracteres.' });
    }

    const senhaHash = await bcrypt.hash(senha, 10);
    try {
      await pool.execute('INSERT INTO usuarios (nome, email, senha_hash) VALUES (?, ?, ?)', [nome, email, senhaHash]);
    } catch (err) {
      if (err.code === 'ER_DUP_ENTRY') {
        return res.status(409).json({ erro: 'Este e-mail já está cadastrado.' });
      }
      throw err;
    }
    res.status(201).json({ mensagem: 'Cadastro realizado com sucesso!' });
  } catch (err) {
    next(err);
  }
});

app.post('/api/login', async (req, res, next) => {
  try {
    const b = corpo(req);
    const email = texto(b.email).toLowerCase();
    const senha = typeof b.senha === 'string' ? b.senha : '';
    if (!email || !senha) return res.status(400).json({ erro: 'Informe e-mail e senha.' });

    const [rows] = await pool.execute('SELECT id, nome, senha_hash FROM usuarios WHERE email = ?', [email]);
    const usuario = rows[0];
    const confere = usuario ? await bcrypt.compare(senha, usuario.senha_hash) : false;
    if (!confere) return res.status(401).json({ erro: 'E-mail ou senha incorretos.' });

    // Nova sessão a cada login (evita fixação de sessão).
    req.session.regenerate((err) => {
      if (err) return next(err);
      req.session.usuarioId = usuario.id;
      req.session.save((err2) => {
        if (err2) return next(err2);
        res.json({ nome: usuario.nome });
      });
    });
  } catch (err) {
    next(err);
  }
});

app.post('/api/logout', (req, res, next) => {
  req.session.destroy((err) => {
    if (err) return next(err);
    res.clearCookie('agenda.sid');
    res.json({ mensagem: 'Sessão encerrada.' });
  });
});

app.get('/api/me', exigeLogin, async (req, res, next) => {
  try {
    const [rows] = await pool.execute('SELECT nome, email FROM usuarios WHERE id = ?', [req.session.usuarioId]);
    if (!rows[0]) return res.status(401).json({ erro: 'Faça login para continuar.' });
    res.json(rows[0]);
  } catch (err) {
    next(err);
  }
});

/* ---------- Tarefas (RN03, RN04, RN05, RN06) ---------- */
// Toda consulta usa o usuario_id da SESSÃO (nunca um valor enviado pelo navegador).

app.get('/api/tarefas', exigeLogin, async (req, res, next) => {
  try {
    const [rows] = await pool.execute(
      `${SELECT_TAREFA} WHERE t.usuario_id = ? ORDER BY t.data_entrega ASC, t.id ASC`,
      [req.session.usuarioId]
    );
    res.json(rows.map(formatarTarefa));
  } catch (err) {
    next(err);
  }
});

app.post('/api/tarefas', exigeLogin, async (req, res, next) => {
  try {
    const { erro, dados } = lerTarefa(corpo(req));
    if (erro) return res.status(400).json({ erro });
    const [r] = await pool.execute(
      'INSERT INTO tarefas (usuario_id, titulo, tipo, data_entrega, descricao, lembrete) VALUES (?, ?, ?, ?, ?, ?)',
      [req.session.usuarioId, dados.titulo, dados.tipo, dados.dataEntrega, dados.descricao, dados.lembrete]
    );
    res.status(201).json(await buscarTarefa(r.insertId, req.session.usuarioId));
  } catch (err) {
    next(err);
  }
});

app.put('/api/tarefas/:id', exigeLogin, async (req, res, next) => {
  try {
    const id = lerId(req);
    if (!id) return res.status(400).json({ erro: 'Tarefa inválida.' });
    const { erro, dados } = lerTarefa(corpo(req));
    if (erro) return res.status(400).json({ erro });

    // Só altera se a tarefa for da conta em uso.
    if (!(await buscarTarefa(id, req.session.usuarioId))) {
      return res.status(404).json({ erro: 'Tarefa não encontrada.' });
    }
    await pool.execute(
      `UPDATE tarefas SET titulo = ?, tipo = ?, data_entrega = ?, descricao = ?, lembrete = ?
        WHERE id = ? AND usuario_id = ?`,
      [dados.titulo, dados.tipo, dados.dataEntrega, dados.descricao, dados.lembrete, id, req.session.usuarioId]
    );
    res.json(await buscarTarefa(id, req.session.usuarioId));
  } catch (err) {
    next(err);
  }
});

app.delete('/api/tarefas/:id', exigeLogin, async (req, res, next) => {
  try {
    const id = lerId(req);
    if (!id) return res.status(400).json({ erro: 'Tarefa inválida.' });
    const [r] = await pool.execute('DELETE FROM tarefas WHERE id = ? AND usuario_id = ?', [id, req.session.usuarioId]);
    if (r.affectedRows === 0) return res.status(404).json({ erro: 'Tarefa não encontrada.' });
    res.json({ mensagem: 'Tarefa excluída.' });
  } catch (err) {
    next(err);
  }
});

/* ---------- Páginas ---------- */

// A agenda só abre com login; sem login, volta para a tela de entrada.
app.get('/agenda.html', (req, res) => {
  if (!req.session.usuarioId) return res.redirect('/');
  res.sendFile(path.join(__dirname, 'public', 'agenda.html'));
});

app.use(express.static(path.join(__dirname, 'public')));

app.use('/api', (req, res) => res.status(404).json({ erro: 'Rota não encontrada.' }));

// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  if (err.type === 'entity.parse.failed') return res.status(400).json({ erro: 'Dados inválidos.' });
  console.error(err);
  res.status(500).json({ erro: 'Erro interno do servidor. Tente novamente.' });
});

// Testa a conexão com o MySQL antes de abrir o servidor.
pool
  .query('SELECT 1')
  .then(() => {
    app.listen(PORT, () => console.log(`Agenda Escolar em execução: http://localhost:${PORT}`));
  })
  .catch((err) => {
    console.error('Não foi possível conectar ao MySQL:', err.message);
    console.error('Confira o arquivo .env e se o script schema.sql foi executado.');
    process.exit(1);
  });
