import { z } from "zod";
import { isObjectId } from "../middlewares/validateId.js";
import { orderStatuses } from "../models/order.models.js";

const name = z.string().trim().min(2).max(50);

const shippingAddress = z.object({
    name: name.regex(/^[\p{L}\p{M} ]+$/u),
    address: z.string().trim().min(10).max(200).regex(/^[\p{L}\p{M}\p{N} .,#-]+$/u),
    phone: z.string().trim().min(7, "El teléfono es demasiado corto.").max(20, "El teléfono supera 20 caracteres.")
    .regex(/^\+?[\d ()-]+$/, "Formato de teléfono inválido.")
    .refine((phone) => phone.replace(/\D/g, "").length >= 7, "Ingresa al menos 7 dígitos."),
});

const payment = z.discriminatedUnion("paymentMethod", [
    z.object({
        paymentMethod: z.literal("card"),
        cardDetails: z.object({ cardNumber: z.string().regex(/^\d{4}$/, "Se requieren los últimos cuatro dígitos") }),
        shippingAddress,
    }),
    z.object({ paymentMethod: z.literal("pickup"), userName: name.min(3) }),
]);

export const orderSchema = z.object({
    requestId: z.uuid().optional(),
    items: z.array(z.object({
        productId: z.string().refine(isObjectId, "ID de producto inválido").transform((id) => id.toLowerCase()),
        quantity: z.number().int().positive(),
    })).min(1, "El pedido debe tener productos").max(100)
        .refine((items) => new Set(items.map(({ productId }) => productId)).size === items.length,
            "El pedido contiene productos repetidos"),
    payment,
});

export const orderStatusSchema = z.object({ status: z.enum(orderStatuses) });
