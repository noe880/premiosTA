const express = require('express');
const router = express.Router();
const { checkAdminAuth } = require('../middleware/auth');
const categoriesController = require('../controllers/categoriesController');
const candidatesController = require('../controllers/candidatesController');
const votesController = require('../controllers/votesController');
const pool = require('../config/database');
const { getClientIP } = require('../utils/helpers');


router.post('/categories', categoriesController.createCategory);
router.post('/candidates', candidatesController.createCandidate);
router.put('/candidates/:id', candidatesController.updateCandidate);
router.delete('/candidates/:id', candidatesController.deleteCandidate);

router.post('/block-ip', async (req, res) => {
  try {
    const { ip, razon } = req.body;

    if (!ip) {
      return res.status(400).json({ error: 'IP es requerida' });
    }

    const connection = await pool.getConnection();
    await connection.query(
      'INSERT INTO bloqueos_ip (ip, razon) VALUES (?, ?)',
      [ip, razon || null]
    );
    connection.release();

    res.status(201).json({ message: 'IP bloqueada' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error al bloquear IP' });
  }
});

router.get('/blocked-ips', async (req, res) => {
  try {
    const connection = await pool.getConnection();
    const [ips] = await connection.query(
      'SELECT ip, razon, created_at FROM bloqueos_ip ORDER BY created_at DESC'
    );
    connection.release();
    res.json(ips);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error al obtener IPs bloqueadas' });
  }
});

// Admin-only results endpoints
router.get('/results', votesController.getResults);
router.get('/results/:id', votesController.getResultsByCategory);

router.delete('/block-ip/:ip', async (req, res) => {
  try {
    const { ip } = req.params;

    const connection = await pool.getConnection();
    await connection.query('DELETE FROM bloqueos_ip WHERE ip = ?', [ip]);
    connection.release();

    res.json({ message: 'Bloqueo removido' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error al remover bloqueo' });
  }
});

router.get('/votes-by-ip', async (req, res) => {
  try {
    const connection = await pool.getConnection();
    const [votes] = await connection.query(
      `SELECT 
        ip, 
        COUNT(*) as total_votos,
        COUNT(DISTINCT categoria_id) as categorias_votadas,
        COUNT(DISTINCT DATE(created_at)) as dias_activos
      FROM votos
      GROUP BY ip
      ORDER BY total_votos DESC
      LIMIT 20`
    );
    connection.release();
    res.json(votes);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error al obtener votos por IP' });
  }
});

module.exports = router;
