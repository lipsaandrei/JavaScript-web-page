const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const expressLayouts = require('express-ejs-layouts');
const bodyParser = require('body-parser');
const session = require('express-session');
const cookieParser = require('cookie-parser');
const fs = require('fs').promises;
const path = require('path');

const app = express();
const port = 6789;
const dbPath = 'cumparaturi.db';

app.use(cookieParser());
app.use(session({
    secret: 'cheie-secreta',
    resave: false,
    saveUninitialized: true
}));

app.set('view engine', 'ejs');
app.use(expressLayouts);
app.use(express.static('public'));
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

app.use((req, res, next) => {
    res.locals.utilizator = req.session.utilizator;
    next();
});

// blocare temporară a IP-urilor care acceseaza resurse inexistente
const blocariIP = new Map();
app.use((req, res, next) => {
    const ip = req.ip;
    const expiraLa = blocariIP.get(ip);
    if (expiraLa && Date.now() < expiraLa) {
        return res.status(429).send("Acces blocat temporar.");
    } else if (expiraLa) {
        blocariIP.delete(ip);
    }
    next();
});

// Pagina principala
app.get('/', (req, res) => {
    const db = new sqlite3.Database(dbPath);
    db.all('SELECT * FROM produse', [], (err, randuri) => {
        db.close();
        if (err) return res.render('index', { produse: [], utilizator: req.session.utilizator });
        res.render('index', { produse: randuri, utilizator: req.session.utilizator });
    });
});

// Creare BD
app.get('/creare-bd', (req, res) => {
    const db = new sqlite3.Database(dbPath);
    db.serialize(() => {
        db.run(`CREATE TABLE IF NOT EXISTS produse (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            nume TEXT NOT NULL UNIQUE,
            pret REAL NOT NULL,
            cantitate INTEGER NOT NULL
        )`);
    });
    db.close();
    res.redirect('/');
});

app.get('/inserarebd', (req, res) => {
    const db = new sqlite3.Database(dbPath);
    const produse = [
        ['Ceai de tei', 10.5, 20],
        ['Ulei de mentă', 15.0, 10],
        ['Extract de sunătoare', 12.0, 15]
    ];
    db.serialize(() => {
        const stmt = db.prepare("INSERT OR IGNORE INTO produse (nume, pret, cantitate) VALUES (?, ?, ?)");
        produse.forEach(p => stmt.run(p));
        stmt.finalize();
    });
    db.close();
    res.redirect('/');
});

// Cos de cumparaturi
app.post('/adaugare_cos', (req, res) => {
    if (!req.session.utilizator) return res.status(401).send("Neautorizat");
    const id = req.body.id;
    req.session.cos = req.session.cos || [];
    req.session.cos.push(id);
    res.redirect('/');
});

app.get('/vizualizare-cos', (req, res) => {
    if (!req.session.utilizator || !req.session.cos || req.session.cos.length === 0) {
        return res.render('vizualizare-cos', { produse: [] });
    }

    const db = new sqlite3.Database(dbPath);
    const intrebari = req.session.cos.map(() => '?').join(',');
    db.all(`SELECT * FROM produse WHERE id IN (${intrebari})`, req.session.cos, (err, randuri) => {
        db.close();
        if (err) return res.render('vizualizare-cos', { produse: [] });
        res.render('vizualizare-cos', { produse: randuri });
    });
});

// Autentificare
app.get('/autentificare', (req, res) => {
    if (req.session.utilizator) return res.redirect('/');
    const eroare = req.session.eroare;
    delete req.session.eroare;
    res.render('autentificare', { eroare });
});

const incercari = {};

function verificaBlocareLogin(ip, username) {
    const entryIp = incercari[ip];
    const entryUser = incercari[username];

    // Blocat 3 secunde 
    if ((entryIp && entryIp.count >= 3 && entryIp.count < 5 && Date.now() - entryIp.last < 3000) ||
        (entryUser && entryUser.count >= 3 && entryUser.count < 5 && Date.now() - entryUser.last < 3000)) {
        return 3;
    }
    // Blocat 5 secunde 
    if ((entryIp && entryIp.count >= 5 && Date.now() - entryIp.last < 5000) ||
        (entryUser && entryUser.count >= 5 && Date.now() - entryUser.last < 5000)) {
        return 5;
    }
    return 0;
}

app.post('/verificare-autentificare', async (req, res) => {
    const { utilizator, parola } = req.body;
    const ip = req.ip;

    const blocat = verificaBlocareLogin(ip, utilizator);
    if (blocat === 3) {
        req.session.eroare = 'Prea multe încercări! Așteptați 3 secunde.';
        return res.redirect('/autentificare');
    }
    if (blocat === 5) {
        req.session.eroare = 'Prea multe încercări! Așteptați 5 secunde.';
        return res.redirect('/autentificare');
    }

    try {
        const text = await fs.readFile(path.join(__dirname, 'utilizatori.json'), 'utf8');
        const utilizatori = JSON.parse(text);

        const user = utilizatori.find(u => u.utilizator === utilizator && u.parola === parola);
        if (user) {
            req.session.utilizator = {
                utilizator: user.utilizator,
                nume: user.nume,
                prenume: user.prenume,
                rol: user.rol || 'USER'
            };
            incercari[ip] = null;
            incercari[utilizator] = null;
            return res.redirect('/');
        }

        // Incrementare incercari
        incercari[ip] = { count: (incercari[ip]?.count || 0) + 1, last: Date.now() };
        incercari[utilizator] = { count: (incercari[utilizator]?.count || 0) + 1, last: Date.now() };
        req.session.eroare = 'Date incorecte!';
        res.redirect('/autentificare');

    } catch (err) {
        console.error('Eroare la autentificare:', err);
        res.status(500).send('Eroare internă.');
    }
});

app.get('/delogare', (req, res) => {
    req.session.destroy(err => {
        if (err) console.error('Eroare delogare:', err);
        res.redirect('/autentificare');
    });
});


function verificaAutentificare(req, res, next) {
    if (req.session.utilizator) next();
    else res.redirect('/autentificare');
}

function verificaAdmin(req, res, next) {
    if (req.session.utilizator?.rol === 'ADMIN') next();
    else res.status(403).send("Acces interzis.");
}

// Pagina admin
app.get('/admin', verificaAutentificare, verificaAdmin, (req, res) => {
    res.render('admin');
});

app.post('/admin/adauga-produs', verificaAutentificare, verificaAdmin, (req, res) => {
    const { nume, pret, cantitate } = req.body;
    const db = new sqlite3.Database(dbPath);
    const query = `INSERT INTO produse (nume, pret, cantitate) VALUES (?, ?, ?)`;
    db.run(query, [nume, pret, cantitate], function (err) {
        db.close();
        if (err) return res.status(500).send("Eroare la inserare produs.");
        res.redirect('/admin');
    });
});

// Chestionar
app.get('/chestionar', async (req, res) => {
    try {
        const data = await fs.readFile(path.join(__dirname, 'intrebari.json'), 'utf8');
        const listaIntrebari = JSON.parse(data);
        res.render('chestionar', { intrebari: listaIntrebari });
    } catch (err) {
        console.error(err);
        res.status(500).send('Eroare internă.');
    }
});

app.post('/rezultat-chestionar', async (req, res) => {
    try {
        const data = await fs.readFile(path.join(__dirname, 'intrebari.json'), 'utf8');
        const listaIntrebari = JSON.parse(data);
        let raspunsuriCorecte = 0;

        listaIntrebari.forEach((intrebare, index) => {
            const raspuns = req.body[`intrebare-${index}`];
            if (raspuns === intrebare.variante[intrebare.corect]) {
                raspunsuriCorecte++;
            }
        });

        res.render('rezultat-chestionar', {
            raspunsuriCorecte,
            totalIntrebari: listaIntrebari.length
        });
    } catch (err) {
        console.error(err);
        res.status(500).send('Eroare internă.');
    }
});

// 404 + blocare IP 5 secunde
app.use((req, res) => {
    blocariIP.set(req.ip, Date.now() + 5000);
    res.status(404).send("Resursa nu a fost găsită.");
});

// Pornire server
app.listen(port, () => {
    console.log(`Serverul rulează la: http://localhost:${port}/`);
});
