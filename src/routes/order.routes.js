import { Router } from "express";
import User from "../models/user.models.js";
import { authRequired } from "../middlewares/validateToken.js";
import { validateId } from "../middlewares/validateId.js";
import { validateSchema } from "../middlewares/validateSchema.js";
import { orderSchema, orderStatusSchema } from "../schemas/order.schema.js";
import {
    createOrder, getOrders, getOrderById, updateOrderStatus, deleteOrder,
} from "../controllers/order.controller.js";

const router = Router();

router.use(authRequired, async (req, res, next) => {
    const user = await User.findById(req.user.id).select("role").populate("role");
    const role = user?.role?.role;
    if (!role || ![process.env.SETUP_ROLE_ADMIN, process.env.SETUP_ROLE_USER].includes(role)) {
        return res.status(403).json({ message: ["No autorizado"] });
    }
    req.orderAdmin = role === process.env.SETUP_ROLE_ADMIN;
    next();
});

router.get("/", getOrders);
router.post("/", validateSchema(orderSchema), createOrder);
router.get("/:id", validateId(), getOrderById);
router.put("/:id", validateId(), validateSchema(orderStatusSchema), updateOrderStatus);
router.delete("/:id", validateId(), (req, res, next) => {
    if (!req.orderAdmin) return res.status(403).json({ message: ["No autorizado"] });
    next();
}, deleteOrder);

export default router;
