const express = require('express');

const router = express.Router();

const resourceController = require('../controllers/resourceController');

const { authenticate, requireAdmin } = require('../middleware/authMiddleware');
const { upload } = require('../middleware/uploadMiddleware');

// All resource routes require authentication
router.use(authenticate);

// Specific actions first to avoid collision with :id
router.post(
    '/upload',
    upload.single('file'),
    resourceController.uploadResource
);

router.post(
    '/link',
    resourceController.createLinkResource
);

// Resource list and create
router.get('/', resourceController.listResources);

router.post('/', resourceController.createResource);

// Individual resource operations
router.get('/:id', resourceController.getResourceById);

router.patch(
    '/:id',
    upload.single('file'),
    resourceController.updateResource
);

// Only System Admin can delete resources
router.delete('/:id', requireAdmin, resourceController.deleteResource);

// File streaming / download
router.get('/:id/file', resourceController.getResourceFile);

// Access tracking
router.patch('/:id/accessed', resourceController.markAccessed);

module.exports = router;