const router = require('express').Router();
const c = require('../controllers/timetableController');
const auth = require('../middleware/auth');

router.use(auth);
router.post('/generate', c.generate);
router.delete('/clear', c.deleteAll);
router.get('/faculty/:facultyId', c.getByFaculty);
router.get('/:classId', c.getByClass);
router.patch('/:classId/:day/:period', c.updateSlot);

module.exports = router;
