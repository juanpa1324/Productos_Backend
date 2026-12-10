import mongoose from "mongoose";

export const orderStatuses = ["received", "confirmed", "cancelled", "delivered"];

const { Schema } = mongoose;
const itemSchema = new Schema({
    productId: { type: Schema.Types.ObjectId, ref: "Product", required: true },
    name: { type: String, required: true },
    price: { type: Number, required: true, min: 0.01 },
    quantity: { type: Number, required: true, min: 1 },
}, { _id: false });

const addressSchema = new Schema({
    name: { type: String, required: true },
    address: { type: String, required: true },
    phone: { type: String, required: true, trim: true, minlength: 7, maxlength: 20,
        match: /^\+?[\d ()-]+$/, validate: (value) => value.replace(/\D/g, "").length >= 7 },
}, { _id: false });

const paymentSchema = new Schema({
    method: { type: String, enum: ["card", "pickup", "transfer", "cash"], required: true },
    lastFour: { type: String, match: /^\d{4}$/, required() { return this.method === "card"; } },
    shippingAddress: { type: addressSchema, required() { return this.method === "card"; } },
    userName: { type: String, required() { return this.method === "pickup"; } },
}, { _id: false });

const orderSchema = new Schema({
    user: { type: Schema.Types.ObjectId, ref: "User", required: true },
    requestId: { type: String, select: false },
    items: { type: [itemSchema], required: true },
    totalProducts: { type: Number, required: true, min: 1 },
    subtotal: { type: Number, required: true, min: 0 },
    iva: { type: Number, required: true, min: 0 },
    total: { type: Number, required: true, min: 0 },
    payment: { type: paymentSchema, required: true },
    status: { type: String, enum: orderStatuses, default: "received" },
}, { timestamps: true, toJSON: { transform(_doc, result) { delete result.requestId; } } });

orderSchema.index({ user: 1, createdAt: -1 });
orderSchema.index({ user: 1, requestId: 1 }, {
    unique: true,
    partialFilterExpression: { requestId: { $type: "string" } },
});

export default mongoose.model("Order", orderSchema);
