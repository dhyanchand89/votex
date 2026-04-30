const express = require('express');
const router = express.Router();
const { register, login, verifyVoter } = require('../controllers/authController');

router.post('/register', register);
router.post('/login', login);
router.post('/verify-voter', verifyVoter);

module.exports = router;
