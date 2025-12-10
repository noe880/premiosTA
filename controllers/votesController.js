const pool = require('../config/database');
const { getClientIP, getUserFingerprint } = require('../utils/helpers');

const vote = async (req, res) => {
  try {
    const { categoria_id, candidato_id } = req.body;
    const cookieId = req.cookies?.cookie_id || req.body.cookie_id;

    if (!categoria_id || !candidato_id) {
      return res.status(400).json({ error: 'categoria_id y candidato_id son requeridos' });
    }

    const connection = await pool.getConnection();
    const clientIP = getClientIP(req);
    const userAgent = req.headers['user-agent'] || 'unknown';

    const [categoria] = await connection.query(
      'SELECT id FROM categorias WHERE id = ?',
      [categoria_id]
    );

    if (categoria.length === 0) {
      connection.release();
      return res.status(404).json({ error: 'Categoría no encontrada' });
    }

    const [candidato] = await connection.query(
      'SELECT id FROM candidatos WHERE id = ? AND categoria_id = ?',
      [candidato_id, categoria_id]
    );

    if (candidato.length === 0) {
      connection.release();
      return res.status(404).json({ error: 'Candidato no encontrado en esta categoría' });
    }

    const [blocked] = await connection.query(
      'SELECT id FROM bloqueos_ip WHERE ip = ?',
      [clientIP]
    );

    if (blocked.length > 0) {
      connection.release();
      return res.status(403).json({ error: 'Tu IP ha sido bloqueada' });
    }

    const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);

    if (cookieId) {
      const [votes] = await connection.query(
        'SELECT COUNT(*) as count FROM votos WHERE cookie_id = ? AND categoria_id = ? AND created_at > ?',
        [cookieId, categoria_id, oneHourAgo]
      );

      if (votes[0].count > 0) {
        connection.release();
        return res.status(429).json({ error: 'Ya has votado en esta categoría' });
      }
    }

    const [ipVotes] = await connection.query(
      'SELECT COUNT(*) as count FROM votos WHERE ip = ? AND categoria_id = ? AND created_at > ?',
      [clientIP, categoria_id, oneHourAgo]
    );

    if (ipVotes[0].count >= 5) {
      connection.release();
      return res.status(429).json({ error: 'Demasiados votos desde tu IP en esta categoría' });
    }

    const [result] = await connection.query(
      'INSERT INTO votos (categoria_id, candidato_id, ip, cookie_id, user_agent) VALUES (?, ?, ?, ?, ?)',
      [categoria_id, candidato_id, clientIP, cookieId || null, userAgent]
    );

    connection.release();

    res.status(201).json({
      id: result.insertId,
      categoria_id,
      candidato_id,
      message: 'Voto registrado exitosamente'
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error al registrar voto' });
  }
};

const getResults = async (req, res) => {
  try {
    const connection = await pool.getConnection();

    const [categories] = await connection.query(
      'SELECT id, nombre, descripcion FROM categorias ORDER BY id'
    );

    const resultsWithVotes = await Promise.all(
      categories.map(async (cat) => {
        const [votes] = await connection.query(
          `SELECT 
            v.candidato_id, 
            c.nombre, 
            c.foto_url,
            COUNT(*) as votos
          FROM votos v
          JOIN candidatos c ON v.candidato_id = c.id
          WHERE v.categoria_id = ?
          GROUP BY v.candidato_id
          ORDER BY votos DESC`,
          [cat.id]
        );

        const totalVotes = votes.reduce((sum, v) => sum + v.votos, 0);
        const votesWithPercentage = votes.map(v => ({
          ...v,
          porcentaje: totalVotes > 0 ? ((v.votos / totalVotes) * 100).toFixed(2) : 0
        }));

        return {
          ...cat,
          total_votos: totalVotes,
          resultados: votesWithPercentage
        };
      })
    );

    connection.release();
    res.json(resultsWithVotes);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error al obtener resultados' });
  }
};

const getResultsByCategory = async (req, res) => {
  try {
    const { id } = req.params;
    const connection = await pool.getConnection();

    const [categories] = await connection.query(
      'SELECT id, nombre, descripcion FROM categorias WHERE id = ?',
      [id]
    );

    if (categories.length === 0) {
      connection.release();
      return res.status(404).json({ error: 'Categoría no encontrada' });
    }

    const [votes] = await connection.query(
      `SELECT 
        v.candidato_id, 
        c.nombre, 
        c.foto_url,
        COUNT(*) as votos
      FROM votos v
      JOIN candidatos c ON v.candidato_id = c.id
      WHERE v.categoria_id = ?
      GROUP BY v.candidato_id
      ORDER BY votos DESC`,
      [id]
    );

    const totalVotes = votes.reduce((sum, v) => sum + v.votos, 0);
    const votesWithPercentage = votes.map(v => ({
      ...v,
      porcentaje: totalVotes > 0 ? ((v.votos / totalVotes) * 100).toFixed(2) : 0
    }));

    connection.release();

    res.json({
      ...categories[0],
      total_votos: totalVotes,
      resultados: votesWithPercentage
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error al obtener resultados' });
  }
};

module.exports = {
  vote,
  getResults,
  getResultsByCategory
};
