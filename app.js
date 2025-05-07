const express = require('express');
const expressLayouts = require('express-ejs-layouts');
const bodyParser = require('body-parser')
const app = express();
const port = 6789;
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
app.get('/', (req, res) => res.send('Bun venit! Parcurgeți chestionarul nostru accesând link-ul următor: <a href="/chestionar">Chestionar</a>'));
// la accesarea din browser adresei http://localhost:6789/chestionar se va apela funcția specificată
app.get('/chestionar', (req, res) => {
    const listaIntrebari = [
        {
            intrebare: 'Care dintre următoarele plante este cunoscută pentru efectul său calmant?',
            variante: ['Mentă', 'Mușețel', 'Urzică', 'Păpădie'],
            corect: 1
        },
        {
            intrebare: 'Ce plantă medicinală este folosită frecvent pentru tratarea răcelii?',
            variante: [ 'Busuioc', 'Cimbru', 'Echinacea', 'Lavandă'],
            corect: 2
        },
        {
            intrebare: 'Care plantă este utilizată pentru a îmbunătăți digestia?',
            variante: ['Ghimbir', 'Tei', 'Sunătoare', 'Rozmarin'],
            corect: 0
        },
        {
            intrebare: 'Ce plantă este folosită pentru a calma arsurile pielii?',
            variante: ['Aloe Vera', 'Menta', 'Pătrunjel', 'Cimbru'],
            corect: 0
        },
        {
            intrebare: 'Ce plantă este cunoscută pentru proprietățile sale antiinflamatoare?',
            variante: [ 'Lavandă', 'Mușețel', 'Rozmarin', 'Turmeric'],
            corect: 3
        },
        {
            intrebare: 'Care plantă este utilizată pentru a reduce stresul și anxietatea?',
            variante: ['Mentă', 'Valeriană', 'Busuioc', 'Tei' ],
            corect: 1
        },
        {
            intrebare: 'Ce plantă este folosită pentru a trata insomnia?',
            variante: ['Tei', 'Ghimbir', 'Rozmarin', 'Păpădie'],
            corect: 0
        },
        {
            intrebare: 'Care plantă este cunoscută pentru efectul său detoxifiant?',
            variante: ['Lavandă', 'Mentă', 'Cimbru', 'Păpădie'],
            corect: 3
        },
        {
            intrebare: 'Ce plantă este utilizată pentru a trata durerile de gât?',
            variante: ['Salvie', 'Busuioc', 'Sunătoare', 'Rozmarin'],
            corect: 0
        },
        {
            intrebare: 'Care plantă este folosită pentru a stimula sistemul imunitar?',
            variante: ['Mușețel', 'Lavandă', 'Echinacea', 'Tei'],
            corect: 2
        },
        {
            intrebare: 'Ce plantă este cunoscută pentru proprietățile sale antiseptice?',
            variante: ['Rozmarin', 'Pătrunjel', 'Cimbru', 'Mentă'],
            corect: 2
        },
        {
            intrebare: 'Care plantă este utilizată pentru a trata migrenele?',
            variante: ['Tei', 'Lavandă', 'Ghimbir', 'Sunătoare'],
            corect: 1
        },
        {
            intrebare: 'Ce plantă este folosită pentru a reduce febra?',
            variante: ['Salcie', 'Mentă', 'Busuioc', 'Rozmarin'],
            corect: 0
        },
        {
            intrebare: 'Care plantă este cunoscută pentru efectul său energizant?',
            variante: ['Tei', 'Mușețel', 'Lavandă', 'Ginseng'],
            corect: 3
        }
        //...
    ];
// în fișierul views/chestionar.ejs este accesibilă variabila 'intrebari' care conține vectorul de întrebări
    res.render('chestionar', { intrebari: listaIntrebari });
});
app.post('/rezultat-chestionar', (req, res) => {
    console.log(req.body);
    res.send("formular: " + JSON.stringify(req.body));
});
app.listen(port, () => console.log(`Serverul rulează la adresa http://localhost:
:${port}/`));