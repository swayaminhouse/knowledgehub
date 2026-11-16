const express = require('express');
const router = express.Router();
const noteController = require('../controllers/noteController');
const { authenticate } = require('../middleware/authMiddleware');

router.use(authenticate);

router.get('/', noteController.listNotes);
router.post('/', noteController.createNote);
router.get('/:id', noteController.getNoteById);
router.patch('/:id', noteController.updateNote);
router.delete('/:id', noteController.deleteNote);

module.exports = router;
