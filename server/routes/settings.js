const router = require('express').Router();
const auth = require('../middleware/auth');
const c = require('../controllers/settingsController');

router.use(auth);

router.get('/', c.getAll);
router.put('/', c.bulkUpsert);
router.delete('/:key', c.remove);

module.exports = router;

