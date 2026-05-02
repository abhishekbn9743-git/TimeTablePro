const router = require('express').Router();
const { getAll, bulkUpdate } = require('../controllers/timeSlotController');
const auth = require('../middleware/auth');

router.use(auth);
router.get('/', getAll);
router.put('/', bulkUpdate);

module.exports = router;
