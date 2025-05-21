const express = require('express');
const expressLayouts = require('express-ejs-layouts');
const bodyParser = require('body-parser')
const app = express();
const port = 6789;
const session = require('express-session');
const cookieParser=require('cookie-parser');
app.use(cookieParser());
app.use(session({
    secret: 'cheie-secreta',
    resave: false,
    saveUninitialized: true
}));
// directorul 'views' va conține fișierele .ejs (html + js executat la server)
app.set('view engine', 'ejs');
// suport pentru layout-uri - implicit fișierul care reprezintă template-ul site-ului este views / layout.ejs
app.use(expressLayouts);
// directorul 'public' va conține toate resursele accesibile direct de către client(e.g., fișiere css, javascript, imagini)
app.use(express.static('public'))
// corpul mesajului poate fi interpretat ca json; datele de la formular se găsesc în format json în req.body
app.use(bodyParser.json());
// utilizarea unui algoritm de deep parsing care suportă obiecte în obiecte
app.use(bodyParser.urlencoded({ extended: true }));
// la accesarea din browser adresei http://localhost:6789/ se va returna textul 'HelloWorld'
// proprietățile obiectului Request - req - https://expressjs.com/en/api.html#req
// proprietățile obiectului Response - res - https://expressjs.com/en/api.html#res
app.get('/', (req, res) => {
    res.render('index', { utilizator: req.session.utilizator });
});

app.post('/', (req, res) => {
    if (req.body.utilizator) {
        req.session.utilizator = req.body.utilizator;
    }
    res.redirect('/');
});

app.get('/delogare', (req, res) => {
    req.session.destroy(() => {
        res.redirect('/');
    });
});

app.get('/autentificare', (req, res) => {
    res.render('autentificare');
});

app.post('/verificare-autentificare', (req, res) => {
    const { utilizator, parola } = req.body;
    res.render('verificare-autentificare', { utilizator, parola });
    res.cookie('utilizator', utilizator, { httpOnly: true });
});

// la accesarea din browser adresei http://localhost:6789/chestionar se va apela funcția specificată
const fs = require('fs').promises;
const path = require('path');

app.get('/chestionar', async (req, res) => {
    try {
        const data = await fs.readFile(path.join(__dirname, 'intrebari.json'), 'utf8');
        const listaIntrebari = JSON.parse(data);
        res.render('chestionar', { intrebari: listaIntrebari });
    } catch (err) {
        console.error('Eroare la citirea fișierului intrebari.json:', err);
        res.status(500).send('Eroare internă la citirea întrebărilor.');
    }
});


// în fișierul views/chestionar.ejs este accesibilă variabila 'intrebari' care conține vectorul de întrebări

app.post('/rezultat-chestionar', async (req, res) => {
    try {
        const data = await fs.readFile(path.join(__dirname, 'intrebari.json'), 'utf8');
        const listaIntrebari = JSON.parse(data);

        let raspunsuriCorecte = 0;

        listaIntrebari.forEach((intrebare, index) => {
            const raspunsUtilizator = req.body[`intrebare-${index}`];
            const variantaCorecta = intrebare.variante[intrebare.corect];

            if (raspunsUtilizator === variantaCorecta) {
                raspunsuriCorecte++;
            }
        });

        res.render('rezultat-chestionar', {
            raspunsuriCorecte,
            totalIntrebari: listaIntrebari.length
        });
    } catch (err) {
        console.error('Eroare la citirea fișierului intrebari.json:', err);
        res.status(500).send('Eroare internă la procesarea răspunsurilor.');
    }
});


app.listen(port, () => console.log(`Serverul rulează la adresa http://localhost:
:${port}/`));