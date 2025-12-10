const pool = require('../config/database');

const createCandidate = async (req, res) => {
  try {
    const { categoria_id, nombre, descripcion, foto_url, orden } = req.body;

    if (!categoria_id || !nombre) {
      return res.status(400).json({ error: 'categoria_id y nombre son requeridos' });
    }

    const connection = await pool.getConnection();

    const [categories] = await connection.query(
      'SELECT id FROM categorias WHERE id = ?',
      [categoria_id]
    );

    if (categories.length === 0) {
      connection.release();
      return res.status(404).json({ error: 'Categoría no encontrada' });
    }

    const [result] = await connection.query(
      'INSERT INTO candidatos (categoria_id, nombre, descripcion, foto_url, orden) VALUES (?, ?, ?, ?, ?)',
      [categoria_id, nombre, descripcion || null, foto_url || null, orden || 0]
    );

    connection.release();

    res.status(201).json({
      id: result.insertId,
      categoria_id,
      nombre,
      descripcion: descripcion || null,
      foto_url: foto_url || null,
      orden: orden || 0
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error al crear candidato' });
  }
};

const updateCandidate = async (req, res) => {
  try {
    const { id } = req.params;
    const { nombre, descripcion, foto_url, orden } = req.body;

    const connection = await pool.getConnection();

    const [candidates] = await connection.query(
      'SELECT * FROM candidatos WHERE id = ?',
      [id]
    );

    if (candidates.length === 0) {
      connection.release();
      return res.status(404).json({ error: 'Candidato no encontrado' });
    }

    const candidate = candidates[0];
    const updatedNombre = nombre !== undefined ? nombre : candidate.nombre;
    const updatedDescripcion = descripcion !== undefined ? descripcion : candidate.descripcion;
    const updatedFotoUrl = foto_url !== undefined ? foto_url : candidate.foto_url;
    const updatedOrden = orden !== undefined ? orden : candidate.orden;

    await connection.query(
      'UPDATE candidatos SET nombre = ?, descripcion = ?, foto_url = ?, orden = ? WHERE id = ?',
      [updatedNombre, updatedDescripcion || null, updatedFotoUrl || null, updatedOrden, id]
    );

    connection.release();

    res.json({
      id,
      categoria_id: candidate.categoria_id,
      nombre: updatedNombre,
      descripcion: updatedDescripcion,
      foto_url: updatedFotoUrl,
      orden: updatedOrden
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error al actualizar candidato' });
  }
};

const deleteCandidate = async (req, res) => {
  try {
    const { id } = req.params;

    const connection = await pool.getConnection();

    const [candidates] = await connection.query(
      'SELECT * FROM candidatos WHERE id = ?',
      [id]
    );

    if (candidates.length === 0) {
      connection.release();
      return res.status(404).json({ error: 'Candidato no encontrado' });
    }

    await connection.query('DELETE FROM candidatos WHERE id = ?', [id]);
    connection.release();

    res.json({ message: 'Candidato eliminado' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error al eliminar candidato' });
  }
};

module.exports = {
  createCandidate,
  updateCandidate,
  deleteCandidate
};
