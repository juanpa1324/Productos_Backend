import mongoose from "mongoose";
import Order from "../models/order.models.js";
import Product from "../models/product.models.js";

class OrderError extends Error {
    constructor(status, message) {
        super(message);
        this.status = status;
    }
}

function respondError(res, error) {
    if (error instanceof OrderError) {
        return res.status(error.status).json({ message: [error.message] });
    }
    console.error("Operación de pedidos fallida:", error.name, error.code);
    return res.status(500).json({ message: ["No se pudo completar la operación del pedido"] });
}

export async function createOrder(req, res) {
    const { items, payment, requestId } = req.body;
    const user = req.user.id;
    const requestFilter = { user, requestId };

    try {
        const { order, created } = await mongoose.connection.transaction(async (session) => {
            if (requestId) {
                const existing = await Order.findOne(requestFilter).session(session);
                if (existing) return { order: existing, created: false };
            }

            const products = await Product.find({ _id: { $in: items.map(({ productId }) => productId) } })
                .select("name price").session(session);
            const productsById = new Map(products.map((product) => [String(product._id), product]));
            const orderItems = [];
            let subtotalCents = 0;
            let totalProducts = 0;

            for (const { productId, quantity } of items) {
                const product = productsById.get(productId);
                if (!product) throw new OrderError(409, "Un producto del pedido ya no está disponible");
                const reserved = await Product.updateOne(
                    { _id: productId, quantity: { $gte: quantity } },
                    { $inc: { quantity: -quantity } },
                    { session },
                );
                if (!reserved.modifiedCount) throw new OrderError(409, `Existencias insuficientes para ${product.name}`);
                const priceCents = Math.round(product.price * 100);
                subtotalCents += priceCents * quantity;
                totalProducts += quantity;
                orderItems.push({ productId, name: product.name, price: priceCents / 100, quantity });
            }

            const ivaCents = Math.round(subtotalCents * 0.16);
            const [order] = await Order.create([{
                user,
                requestId,
                items: orderItems,
                totalProducts,
                subtotal: subtotalCents / 100,
                iva: ivaCents / 100,
                total: (subtotalCents + ivaCents) / 100,
                payment: payment.paymentMethod === "card"
                    ? { method: "card", lastFour: payment.cardDetails.cardNumber, shippingAddress: payment.shippingAddress }
                    : { method: "pickup", userName: payment.userName },
            }], { session });
            return { order, created: true };
        });

        return res.status(created ? 201 : 200).json(order);
    } catch (error) {
        if (requestId && error.code === 11000) {
            try {
                const existing = await Order.findOne(requestFilter);
                if (existing) return res.json(existing);
            } catch (lookupError) {
                return respondError(res, lookupError);
            }
        }
        return respondError(res, error);
    }
}

export async function getOrders(req, res) {
    try {
        const filter = req.orderAdmin ? {} : { user: req.user.id };
        let query = Order.find(filter).sort({ createdAt: -1 });
        if (req.orderAdmin) query = query.populate("user", "username");
        return res.json(await query);
    } catch (error) {
        return respondError(res, error);
    }
}

const orderFilter = (req) => req.orderAdmin
    ? { _id: req.params.id }
    : { _id: req.params.id, user: req.user.id };

export async function getOrderById(req, res) {
    try {
        const order = await Order.findOne(orderFilter(req));
        if (!order) throw new OrderError(404, "Pedido no encontrado");
        return res.json(order);
    } catch (error) {
        return respondError(res, error);
    }
}

export async function updateOrderStatus(req, res) {
    const { status } = req.body;
    try {
        if (!req.orderAdmin && status !== "cancelled") {
            throw new OrderError(403, "Solo puedes cancelar tus pedidos");
        }
        const order = await mongoose.connection.transaction(async (session) => {
            const current = await Order.findOne(orderFilter(req)).session(session);
            if (!current) throw new OrderError(404, "Pedido no encontrado");
            if (current.status === status) return current;
            if (current.status === "cancelled" || current.status === "delivered") {
                throw new OrderError(409, "El estado del pedido no permite ese cambio");
            }
            current.status = status;
            await current.save({ session });

            if (status === "cancelled") {
                for (const item of current.items) {
                    await Product.updateOne({ _id: item.productId }, { $inc: { quantity: item.quantity } }, { session });
                }
            }
            return current;
        });
        return res.json(order);
    } catch (error) {
        return respondError(res, error);
    }
}

export async function deleteOrder(req, res) {
    try {
        const order = await Order.findOneAndDelete({ ...orderFilter(req), status: "cancelled" });
        if (!order) throw new OrderError(404, "No se encontró un pedido cancelado con ese ID");
        return res.sendStatus(204);
    } catch (error) {
        return respondError(res, error);
    }
}
