import mongoose from "mongoose";
import dotenv from "dotenv";

dotenv.config();

export const connectDB = async () => {
    if (process.env.RENDER === "true" && !process.env.MONGODB_URL) {
        throw new Error("Configura MONGODB_URL en Render");
    }
    try {
        const url = process.env.MONGODB_URL || "mongodb://127.0.0.1/sistema";
        await mongoose.connect(url);
        console.log("Base de datos conectada");
    } catch (error) {
        throw new Error("Error al conectar a la base de datos", { cause: error.name });
    }
};