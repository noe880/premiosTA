const express = require('express');
const router = express.Router();
const categoriesController = require('../controllers/categoriesController');
const votesController = require('../controllers/votesController');
const { voteLimiter } = require('../middleware/rateLimiter');

router.get('/categories', categoriesController.getCategories);
router.get('/categories/:id', categoriesController.getCategoryById);
router.post('/vote', voteLimiter, votesController.vote);
// Results are admin-only. Endpoints moved to /api/admin (protected).

module.exports = router;
