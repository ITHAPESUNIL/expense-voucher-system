const express = require('express');
const router = express.Router();
const { authenticate, authorize } = require('../middleware/auth');
const upload = require('../middleware/upload');
const ctrl = require('../controllers/voucherController');

router.use(authenticate);

// Employee routes
router.post('/', authorize('employee'), upload.single('employeeSignature'), ctrl.createVoucher);
router.put('/:id', authorize('employee'), upload.single('employeeSignature'), ctrl.updateVoucher);
router.delete('/:id', authorize('employee'), ctrl.deleteVoucher);
router.post('/:id/submit', authorize('employee'), ctrl.submitVoucher);
router.get('/mine', authorize('employee'), ctrl.getMyVouchers);

// Director & Accounts shared routes
router.get('/', authorize('director', 'accounts'), ctrl.getAllVouchers);
router.get('/pending', authorize('director'), ctrl.getPendingVouchers);

// Director-only actions
router.post('/:id/approve', authorize('director'), upload.single('directorSignature'), ctrl.approveVoucher);
router.post('/:id/reject', authorize('director'), ctrl.rejectVoucher);

// Shared: view a single voucher (visibility enforced in controller)
router.get('/:id', ctrl.getVoucherById);

module.exports = router;
