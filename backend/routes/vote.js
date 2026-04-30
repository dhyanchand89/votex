const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const admin = require('../middleware/admin');
const { demoPrepare, demoVote, encryptVote, decryptVotes, getCandidates, getResults, saveReceipt, auditTrail } = require('../controllers/voteController');

router.post('/demo-prepare', demoPrepare);
router.post('/demo-vote', demoVote);
router.post('/encrypt-vote', encryptVote);
router.post('/decrypt-votes', auth, admin, decryptVotes);
router.get('/candidates', getCandidates);
router.get('/results', getResults);
router.post('/receipt', saveReceipt);
router.get('/audit-trail', auth, admin, auditTrail);

module.exports = router;
