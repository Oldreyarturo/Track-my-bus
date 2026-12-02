import { Router } from 'express';
import { authenticate } from '../middlewares/auth.middleware.js';
import * as ctrl from '../controllers/soporte.controller.js';

// Los permisos finos (dueno vs staff) se validan dentro del controlador
const router = Router();
router.get  ('/tickets',              authenticate, ctrl.listar);
router.post ('/tickets',              authenticate, ctrl.crear);
router.get  ('/tickets/:id',          authenticate, ctrl.detalle);
router.post ('/tickets/:id/mensajes', authenticate, ctrl.responder);
router.patch('/tickets/:id/estado',   authenticate, ctrl.cambiarEstado);
export default router;
