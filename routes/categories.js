//config express + routeur + pool
const express = require('express');
const router = express.Router(); // créer un routeur avec methodes HTTP
const pool = require('../config/database');


// Route pour récuperer toutes les catégories
router.get('/', async (req, res) => {
    try {
        const result = await pool.query(
            'SELECT id, name FROM categories ORDER BY name ASC'
        );

        res.json(result.rows);

    } catch (error) {
        console.error('Erreur lors de la récupération des catégories :', error.message);

        res.status(500).json({ //erreur dans server 500
            success: false,
            message: 'Impossible de récupérer les catégories.'
        });
    }
});

module.exports = router;



