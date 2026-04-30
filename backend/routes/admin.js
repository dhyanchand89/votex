const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const admin = require('../middleware/admin');
const {
  addCandidate,
  removeCandidate,
  startElection,
  endElection,
  recordResult,
  getEncryptedVotes,
  registerVoterOnChain,
  listVoters
} = require('../controllers/adminController');

router.use(auth, admin);

router.post('/candidates', addCandidate);
router.post('/candidates/remove', removeCandidate);
router.post('/election/start', startElection);
router.post('/election/end', endElection);
router.post('/results/record', recordResult);
router.get('/encrypted-votes', getEncryptedVotes);
router.post('/voters/register', registerVoterOnChain);
router.get('/voters', listVoters);

module.exports = router;
