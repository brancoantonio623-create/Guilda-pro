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
    try {
        const user = db.prepare('SELECT * FROM oficiais WHERE login = ?').get(login);
        if (!user || !bcrypt.compareSync(senha, user.senha_hash)) {
            return res.status(401).json({ erro: 'Login inválido' });
        }
        req.session.userId = user.id; 
        req.session.login = user.login; 
        req.session.papel = user.papel;
        res.json({ sucesso: true, login: user.login, papel: user.papel });
    } catch (e) {
        res.status(500).json({ erro: e.message });
    }
});

app.post('/api/logout', (req, res) => { req.session.destroy(); res.json({ sucesso: true }); });
app.get('/api/me', (req, res) => { 
    if (req.session.userId) res.json({ logado: true, login: req.session.login }); 
    else res.json({ logado: false }); 
});

// API FREE FIRE - Região BR
app.get('/api/ff-player/:uid', requireAuth, async (req, res) => {
    try {
        const uid = req.params.uid;
        const response = await fetch(`https://ff-api.com/api/player/br/${uid}`, {
            method: 'GET',
            headers: { 
                'Accept': 'application/json',
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)'
            }
        });
        
        if (!response.ok) throw new Error('API retornou erro');

        const data = await response.json();
        
        if (!data || data.status !== 'success' || !data.data || !data.data.name) {
            return res.status(404).json({ sucesso: false, erro: 'Jogador não encontrado no servidor BR.' });
        }

        res.json({ 
            sucesso: true, 
            nome: data.data.name, 
            rank: data.data.rank || 'Sem Rank', 
            nivel: data.data.level || 0 
        });
    } catch (error) {
        res.status(404).json({ sucesso: false, erro: 'API offline. Digite manualmente.' });
    }
});

app.get('/api/membros', requireAuth, (req, res) => {
    try {
        const rows = db.prepare('SELECT * FROM membros ORDER BY nome ASC').all();
        res.json(rows);
    } catch (e) { res.status(500).json({ erro: e.message }); }
});

app.post('/api/membros', requireAuth, (req, res) => {
    const { nome, id_jogo, funcao } = req.body;
    try {
        const info = db.prepare('INSERT INTO membros (nome, id_jogo, funcao) VALUES (?, ?, ?)').run(nome, id_jogo, funcao || 'membro');
        res.json({ sucesso: true, id: info.lastInsertRowid });
    } catch (e) { res.status(500).json({ erro: e.message }); }
});

app.delete('/api/membros/:id', requireAuth, (req, res) => {
    try {
        db.prepare('DELETE FROM membros WHERE id = ?').run(req.params.id);
        res.json({ sucesso: true });
    } catch (e) { res.status(500).json({ erro: e.message }); }
});

app.get('/api/atividades', requireAuth, (req, res) => {
    try {
        const rows = db.prepare('SELECT * FROM atividades ORDER BY data DESC').all();
        res.json(rows);
    } catch (e) { res.status(500).json({ erro: e.message }); }
});

app.post('/api/atividades', requireAuth, (req, res) => {
    const { tipo, data, descricao, resultado, participacoes } = req.body;
    try {
        const info = db.prepare('INSERT INTO atividades (tipo, data, descricao, resultado, criado_por) VALUES (?, ?, ?, ?, ?)').run(tipo, data, descricao, resultado, req.session.userId);
        const atividadeId = info.lastInsertRowid;
        
        const regras = db.prepare('SELECT * FROM pontuacao_regras WHERE tipo_atividade = ?').all(tipo);
        const regraMap = {}; regras.forEach(r => regraMap[r.acontecimento] = r.pontos);
        
        const insertPart = db.prepare('INSERT INTO participacao (atividade_id, membro_id, presenca, kills, pontos_ganhos) VALUES (?, ?, ?, ?, ?)');
        
        const transaction = db.transaction((parts) => {
            for (const p of parts) {
                let pontos = p.presenca ? (regraMap['presenca'] || 0) : (regraMap['ausencia'] || 0);
                if (p.kills) pontos += (p.kills * (regraMap['kill'] || 0));
                if (resultado === 'vitoria' && p.presenca) pontos += (regraMap['vitoria'] || 0);
                else if (resultado === 'derrota' && p.presenca) pontos += (regraMap['derrota'] || 0);
                insertPart.run(atividadeId, p.membro_id, p.presenca ? 1 : 0, p.kills || 0, pontos);
            }
        });
        transaction(participacoes);
        
        res.json({ sucesso: true, id: atividadeId });
    } catch (e) { res.status(500).json({ erro: e.message }); }
});

app.get('/api/ranking', requireAuth, (req, res) => {
    try {
        const rows = db.prepare(`
            SELECT m.id, m.nome, m.funcao, COALESCE(SUM(p.pontos_ganhos), 0) as total_pontos 
            FROM membros m 
            LEFT JOIN participacao p ON m.id = p.membro_id 
            GROUP BY m.id 
            ORDER BY total_pontos DESC
        `).all();
        res.json(rows);
    } catch (e) { res.status(500).json({ erro: e.message }); }
});

app.get('/api/regras', requireAuth, (req, res) => {
    try {
        const rows = db.prepare('SELECT * FROM pontuacao_regras ORDER BY tipo_atividade, acontecimento').all();
        res.json(rows);
    } catch (e) { res.status(500).json({ erro: e.message }); }
});

app.put('/api/regras/:id', requireAuth, (req, res) => {
    try {
        db.prepare('UPDATE pontuacao_regras SET pontos = ? WHERE id = ?').run(req.body.pontos, req.params.id);
        res.json({ sucesso: true });
    } catch (e) { res.status(500).json({ erro: e.message }); }
});

app.get('/api/avisos', requireAuth, (req, res) => {
    try {
        const rows = db.prepare('SELECT * FROM avisos ORDER BY data DESC').all();
        res.json(rows);
    } catch (e) { res.status(500).json({ erro: e.message }); }
});

app.post('/api/avisos', requireAuth, (req, res) => {
    try {
        db.prepare('INSERT INTO avisos (texto) VALUES (?)').run(req.body.texto);
        res.json({ sucesso: true });
    } catch (e) { res.status(500).json({ erro: e.message }); }
});

app.listen(PORT, () => console.log(`Rodando na porta ${PORT}`));
