const express = require('express');
const mysql = require('mysql2');
const cors = require('cors');

const app = express();
const port = 5000;

// Middleware
app.use(cors());
app.use(express.json());

// Connexion à la base MySQL
const db = mysql.createConnection({
  host: 'localhost',
  user: 'root', // à adapter selon votre config
  password: '', // à adapter selon votre config
  database: 'eglise_rama' // à créer dans MySQL
});

db.connect((err) => {
  if (err) {
    console.error('Erreur de connexion à MySQL :', err);
    return;
  }
  console.log('Connecté à MySQL');
});

// Route pour inscription
app.post('/inscription', (req, res) => {
  const { nom, prenom, email, telephone, adresse, adressePhysique, categorie, sexe } = req.body;
  const sql = 'INSERT INTO membres (nom, prenom, email, telephone, adresse, adressePhysique, categorie, sexe) VALUES (?, ?, ?, ?, ?, ?, ?, ?)';
  db.query(sql, [nom, prenom, email, telephone, adresse, adressePhysique, categorie, sexe], (err, result) => {
    if (err) {
      console.error('Erreur lors de l\'insertion :', err);
      return res.status(500).json({ error: 'Erreur lors de l\'inscription' });
    }
    res.json({ message: 'Inscription réussie', id: result.insertId });
  });
});


// Route pour récupérer tous les membres
app.get('/membres', (req, res) => {
  db.query('SELECT * FROM membres ORDER BY date_inscription DESC', (err, results) => {
    if (err) {
      console.error('Erreur lors de la récupération des membres :', err);
      return res.status(500).json({ error: 'Erreur lors de la récupération des membres' });
    }
    res.json(results);
  });
});

app.listen(port, () => {
  console.log(`Serveur Node.js démarré sur http://localhost:${port}`);
});
