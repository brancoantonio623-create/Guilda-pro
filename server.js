const express = require('express');
const session = require('express-session');
const bcrypt = require('bcryptjs');
const path = require('path');
const db = require('./db');
const ffapi = require('shan-ffapi');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));

app.use(session({
    secret: 'guilda-pro-secret-key-2026',
    resave: false,
    saveUninitialized: true,
    cookie: { secure: false, maxAge: 24 * 60 * 60 * 1000 }
}));

const requireAuth = (req, res, next) => {
    if (req.session.userId) next();
    else res.status(401).json({ erro: 'Não autorizado' });
};

app.post('/api/login', (req, res) => {
    const { login, senha } = req.body;
    db.get(`SELECT * FROM oficiais WHERE login = ?`, [login], (err, user) => {
        if (err || !user || !bcrypt.compareSync(senha, user.senha_hash)) return res.status(401).json({ erro: 'Login inválido' });
        req.session.userId = user.id; req.session.login = user.login; req.session.papel = user.papel;
        res.json({ sucesso: true, login: user.login, papel: user.papel });
    });
});

app.post('/api/logout', (req, res) => { req.session.destroy(); res.json({ sucesso: true }); });
app.get('/api/me', (req, res) => { if (req.session.userId) res.json({ logado: true, login: req.session.login }); else res.json({ logado: false }); });

// API FREE FIRE
app.get('/api/ff-player/:uid', requireAuth, async (req, res) => {
    try {
        const playerInfo = await ffapi.getPlayerInfo(req.params.uid);
        res.json({ sucesso: true, nome: playerInfo.nickname, rank: playerInfo.rank || 'Sem Rank', nivel: playerInfo.level || 0 });
    } catch (error) {
const express = require('express');
const session = require('express-session');
const bcrypt = require('bcryptjs');
const path = require('path');
const db = require('./db');
const { FreeFireAPI } = require('shan-ffapi');

const ffapi = new FreeFireAPI();
const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));

app.use(session({
    secret: 'guilda-pro-secret-key-2026',
    resave: false,
    saveUninitialized: true,
    cookie: { secure: false, maxAge: 24 * 60 * 60 * 1000 }
}));

const requireAuth = (req, res, next) => {
    if (req.session.userId) next();
    else res.status(401).json({ erro: 'Não autorizado' });
};

app.post('/api/login', (req, res) => {
    const { login, senha } = req.body;
    db.get(`SELECT * FROM oficiais WHERE login = ?`, [login], (err, user) => {
        if (err || !user || !bcrypt.compareSync(senha, user.senha_hash)) {
            return res.status(401).json({ erro: 'Login inválido' });
        }
        req.session.userId = user.id; 
        req.session.login = user.login; 
        req.session.papel = user.papel;
        res.json({ sucesso: true, login: user.login, papel: user.papel });
    });
});

app.post('/api/logout', (req, res) => { req.session.destroy(); res.json({ sucesso: true }); });
app.get('/api/me', (req, res) => { 
    if (req.session.userId) res.json({ logado: true, login: req.session.login }); 
    else res.json({ logado: false }); 
});

// API FREE FIRE
app.get('/api/ff-player/:uid', requireAuth, async (req, res) => {
    try {
        const profile = await ffapi.getPlayerProfile(req.params.uid);
        res.json({ 
            sucesso: true, 
            nome: profile.basicinfo.nickname, 
            rank: profile.rankingleaderboardpos?.rank || 'Sem Rank', 
            nivel: profile.basicinfo.level || 0 
        });
    } catch (error) {
        res.status(404).json({ sucesso: false, erro: 'Jogador não encontrado ou API offline.' });
    }
});

app.get('/api/membros', requireAuth, (req, res) => {
    db.all(`SELECT * FROM membros ORDER BY nome ASC`, [], (err, rows) => res.json(rows));
});

app.post('/api/membros', requireAuth, (req, res) => {
    const { nome, id_jogo, funcao } = req.body;
    db.run(`INSERT INTO membros (nome, id_jogo, funcao) VALUES (?, ?, ?)`, [nome, id_jogo, funcao || 'membro'], function(err) {
        if (err) return res.status(500).json({ erro: err.message });
        res.json({ sucesso: true, id: this.lastID });
    });
});

const express = require('express');
const session = require('express-session');
const bcrypt = require('bcryptjs');
const path = require('path');
const db = require('./db');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));

app.use(session({
    secret: 'guilda-pro-secret-key-2026',
    resave: false,
    saveUninitialized: true,
    cookie: { secure: false, maxAge: 24 * 60 * 60 * 1000 }
}));

const requireAuth = (req, res, next) => {
    if (req.session.userId) next();
    else res.status(401).json({ erro: 'Não autorizado' });
};

app.post('/api/login', (req, res) => {
    const { login, senha } = req.body;
    db.get(`SELECT * FROM oficiais WHERE login = ?`, [login], (err, user) => {
        if (err || !user || !bcrypt.compareSync(senha, user.senha_hash)) {
            return res.status(401).json({ erro: 'Login inválido' });
        }
        req.session.userId = user.id; 
        req.session.login = user.login; 
        req.session.papel = user.papel;
        res.json({ sucesso: true, login: user.login, papel: user.papel });
    });
});

app.post('/api/logout', (req, res) => { req.session.destroy(); res.json({ sucesso: true }); });
app.get('/api/me', (req, res) => { 
    if (req.session.userId) res.json({ logado: true, login: req.session.login }); 
    else res.json({ logado: false }); 
});

app.get('/api/ff-player/:uid', requireAuth, async (req, res) => {
    try {
        const { FreeFireAPI } = require('shan-ffapi');
        const ffapi = new FreeFireAPI();
        const profile = await ffapi.getPlayerProfile(req.params.uid);
        res.json({ 
            sucesso: true, 
            nome: profile.basicinfo.nickname, 
            rank: profile.rankingleaderboardpos?.rank || 'Sem Rank', 
            nivel: profile.basicinfo.level || 0 
        });
    } catch (error) {
        res.status(404).json({ sucesso: false, erro: 'Jogador não encontrado ou API offline.' });
    }
});

app.get('/api/membros', requireAuth, (req, res) => {
    db.all(`SELECT * FROM membros ORDER BY nome ASC`, [], (err, rows) => res.json(rows));
});

app.post('/api/membros', requireAuth, (req, res) => {
    const { nome, id_jogo, funcao } = req.body;
    db.run(`INSERT INTO membros (nome, id_jogo, funcao) VALUES (?, ?, ?)`, [nome, id_jogo, funcao || 'membro'], function(err) {
        if (err) return res.status(500).json({ erro: err.message });
        res.json({ sucesso: true, id: this.lastID });
    });
});

app.delete('/api/membros/:id', requireAuth, (req, res) => {
    db.run(`DELETE FROM membros WHERE id = ?`, [req.params.id], function(err) { res.json({ sucesso: true }); });
});

app.get('/api/atividades', requireAuth, (req, res) => {
    db.all(`SELECT * FROM atividades ORDER BY data DESC`, [], (err, rows) => res.json(rows));
});

app.post('/api/atividades', requireAuth, (req, res) => {
    const { tipo, data, descricao, resultado, participacoes } = req.body;
    db.run(`INSERT INTO atividades (tipo, data, descricao, resultado, criado_por) VALUES (?, ?, ?, ?, ?)`, [tipo, data, descricao, resultado, req.session.userId], function(err) {
        if (err) return res.status(500).json({ erro: err.message });
        const atividadeId = this.lastID;
        db.all(`SELECT * FROM pontuacao_regras WHERE tipo_atividade = ?`, [tipo], (err, regras) => {
            const regraMap = {}; regras.forEach(r => regraMap[r.acontecimento] = r.pontos);
            const stmt = db.prepare(`INSERT INTO participacao (atividade_id, membro_id, presenca, kills, pontos_ganhos) VALUES (?, ?, ?, ?, ?)`);
            participacoes.forEach(p => {
                let pontos = p.presenca ? (regraMap['presenca'] || 0) : (regraMap['ausencia'] || 0);
                if (p.kills) pontos += (p.kills * (regraMap['kill'] || 0));
                if (resultado === 'vitoria' && p.presenca) pontos += (regraMap['vitoria'] || 0);
                else if (resultado === 'derrota' && p.presenca) pontos += (regraMap['derrota'] || 0);
                stmt.run([atividadeId, p.membro_id, p.presenca ? 1 : 0, p.kills || 0, pontos]);
            });
            stmt.finalize();
            res.json({ sucesso: true, id: atividadeId });
        });
    });
});

app.get('/api/ranking', requireAuth, (req, res) => {
    db.all(`SELECT m.id, m.nome, m.funcao, COALESCE(SUM(p.pontos_ganhos), 0) as total_pontos FROM membros m LEFT JOIN participacao p ON m.id = p.membro_id GROUP BY m.id ORDER BY total_pontos DESC`, [], (err, rows) => res.json(rows));
});

app.get('/api/regras', requireAuth, (req, res) => {
    db.all(`SELECT * FROM pontuacao_regras ORDER BY tipo_atividade, acontecimento`, [], (err, rows) => res.json(rows));
});

app.put('/api/regras/:id', requireAuth, (req, res) => {
    db.run(`UPDATE pontuacao_regras SET pontos = ? WHERE id = ?`, [req.body.pontos, req.params.id], function(err) { res.json({ sucesso: true }); });
});

app.get('/api/avisos', requireAuth, (req, res) => {
    db.all(`SELECT * FROM avisos ORDER BY data DESC`, [], (err, rows) => res.json(rows));
});

app.post('/api/avisos', requireAuth, (req, res) => {
    db.run(`INSERT INTO avisos (texto) VALUES (?)`, [req.body.texto], function(err) { res.json({ sucesso: true }); });
});

app.listen(PORT, () => console.log(`Rodando na porta ${PORT}`));
