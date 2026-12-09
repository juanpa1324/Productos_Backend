import { Router } from "express";
import { login, register, profile, logout, verifyToken } from '../controllers/auth.controller.js';
import { authRequired } from "../middlewares/validateToken.js";
import { loginSchema, registerSchema } from "../schemas/auth.schemas.js";
import { validateSchema } from "../middlewares/validateSchema.js";

const router = Router();

router.post('/register', validateSchema(registerSchema), register);
router.post('/login', validateSchema(loginSchema), login);
router.get('/verify', verifyToken);
router.get('/profile', authRequired, profile);
router.post('/logout', logout);

export default router;