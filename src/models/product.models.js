import mongoose from "mongoose";

const ProductSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true,
        trim: true,
        minlength: [3, "El nombre del producto debe tener al menos 3 caracteres"]
    },
    price: {
        type: Number,
        required: true,
        min: [0.01, "El precio debe ser de al menos 0.01"]
    },
    quantity: {
        type: Number,
        default: 0,
        required: true,
        min: [0, "La cantidad debe ser mayor o igual a 0"],
        validate: {
            validator: Number.isInteger,
            message: "La cantidad debe ser un número entero",
        }
    },
    image: {
        type: String,
        required: true
    },
    imagePublicId: String,
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true
    }
})

export default mongoose.model("Product", ProductSchema);