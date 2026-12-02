import express from 'express';
import {
  getAdminOverview,
  getAdminUsers,
  createAdminUser,
  updateAdminUser,
  deleteAdminUser,
  getAdminTickets,
  updateTicketStatus,
  getPlatformSettings,
  updatePlatformSettings,
} from '../controllers/adminController.js';
import { protect } from '../middleware/authMiddleware.js';
import { authorize } from '../middleware/roleMiddleware.js';

const router = express.Router();

router.use(protect, authorize('admin'));

router.get('/overview', getAdminOverview);

router.route('/users')
  .get(getAdminUsers)
  .post(createAdminUser);

router.route('/users/:id')
  .put(updateAdminUser)
  .delete(deleteAdminUser);

router.get('/tickets', getAdminTickets);
router.patch('/tickets/:id', updateTicketStatus);

router.route('/settings')
  .get(getPlatformSettings)
  .put(updatePlatformSettings);

export default router;
