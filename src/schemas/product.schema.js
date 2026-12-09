import { z } from "zod";

const numericInput = z.union([z.number(), z.string().trim().min(1)])
    .transform(Number);

export const productSchema = z.object({
    name: z.string().trim().min(3, "El nombre del producto debe tener al menos 3 caracteres"),
    price: numericInput.pipe(z.number("Precio inválido")
        .min(0.01, "El precio debe ser de al menos 0.01")),
    quantity: numericInput.pipe(z.number("Cantidad inválida")
        .int("La cantidad debe ser un número entero")
        .min(0, "La cantidad debe ser mayor o igual a 0")),
});

export const productUpdateSchema = productSchema.partial();
