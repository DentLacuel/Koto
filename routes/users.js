//config express + routeur + pool
const express = require("express");
const router = express.Router();
const pool = require('../config/database');

//route pour récuperer quelques éléments de users
router.get('/', async (req, res) => {

    try{
        const result = await pool.query(
            `SELECT
                id,
                first_name,
                last_name,
                university,
                email
            FROM users 
                ORDER BY id ASC`
        );

        res.json(result.rows);
    }

    catch (error){
        console.error(`Erreur lors de la récupération des éléments users. ${error.message}`);
        res.json({
            success: false,
            message: 'Impossible de récuperer les éléments de users'
        });
    }
});


module.exports = router;