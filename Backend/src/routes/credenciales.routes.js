import { Router } from 'express';
import { authenticate, authorize } from '../middlewares/auth.middleware.js';
import * as ctrl from '../controllers/credenciales.controller.js';

const router = Router();
router.post ('/',            authenticate,                                ctrl.enviar);
router.get  ('/mia',         authenticate,                                ctrl.mia);
router.get  ('/',            authenticate, authorize('admin', 'operador'), ctrl.listar);
router.get  ('/:id/imagen',  authenticate,                                ctrl.imagen);
router.patch('/:id',         authenticate, authorize('admin', 'operador'), ctrl.revisar);
export default router;
