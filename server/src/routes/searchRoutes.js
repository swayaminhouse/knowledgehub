const express = require('express');
const router = express.Router();
const searchController = require('../controllers/searchController');
const { authenticate } = require('../middleware/authMiddleware');

router.use(authenticate);

router.get('/', searchController.searchResources);

module.exports = router;
