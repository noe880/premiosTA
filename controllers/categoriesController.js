const pool = require('../config/database');

const getCategories = async (req, res) => {
  try {
    const connection = await pool.getConnection();
    const [categories] = await connection.query(
      'SELECT id, nombre, descripcion, created_at FROM categorias ORDER BY id'
    );

    const categoriesWithCandidates = await Promise.all(
      categories.map(async (cat) => {
        const [candidates] = await connection.query(
          'SELECT id, nombre, descripcion, foto_url, orden FROM candidatos WHERE categoria_id = ? ORDER BY orden',
          [cat.id]
        );
        return {
          ...cat,
          candidatos: candidates
        };
      })
    );

    connection.release();
    res.json(categoriesWithCandidates);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error al obtener categorías' });
  }
};

const getCategoryById = async (req, res) => {
  try {
    const { id } = req.params;
    const connection = await pool.getConnection();

    const [categories] = await connection.query(
      'SELECT id, nombre, descripcion, created_at FROM categorias WHERE id = ?',
      [id]
    );

    if (categories.length === 0) {
      connection.release();
      return res.status(404).json({ error: 'Categoría no encontrada' });
    }

    const [candidates] = await connection.query(
      'SELECT id, nombre, descripcion, foto_url, orden FROM candidatos WHERE categoria_id = ? ORDER BY orden',
      [id]
    );

    connection.release();
    res.json({
      ...categories[0],
      candidatos: candidates
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error al obtener categoría' });
  }
};

const createCategory = async (req, res) => {
  try {
    const { nombre, descripcion } = req.body;

    if (!nombre) {
      return res.status(400).json({ error: 'El nombre es requerido' });
    }

    const connection = await pool.getConnection();
    const [result] = await connection.query(
      'INSERT INTO categorias (nombre, descripcion) VALUES (?, ?)',
      [nombre, descripcion || null]
    );
    connection.release();

    res.status(201).json({
      id: result.insertId,
      nombre,
      descripcion: descripcion || null,
      candidatos: []
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error al crear categoría' });
  }
};

module.exports = {
  getCategories,
  getCategoryById,
  createCategory
};
