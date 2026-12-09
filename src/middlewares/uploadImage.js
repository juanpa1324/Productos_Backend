import multer from "multer";
import { v2 as cloudinary } from "cloudinary";
import { fileTypeFromBuffer } from "file-type";
import sharp from "sharp";

const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 5 * 1024 * 1024, fields: 4 },
}).single("image");
const allowedFormats = ["jpg", "png", "webp"];

export const parseProductImage = (req, res, next) => {
    upload(req, res, (error) => {
        if (error) {
            const message = error.code === "LIMIT_FILE_SIZE"
                ? "La imagen supera el máximo de 5 MB"
                : "Error al recibir la imagen";
            return res.status(400).json({ message: [message] });
        }
        if (!req.file) {
            return res.status(400).json({ message: ["Selecciona una imagen para el producto"] });
        }
        next();
    });
};

export const uploadToCloudinary = async (req, res, next) => {
    let dataUri;
    try {
        const type = await fileTypeFromBuffer(req.file.buffer);
        if (!type || !allowedFormats.includes(type.ext)) {
            return res.status(400).json({ message: ["Solo se permiten imágenes JPEG, PNG o WebP"] });
        }
        const cleanImage = await sharp(req.file.buffer, { limitInputPixels: 4096 * 4096 })
            .rotate().toBuffer();
        dataUri = `data:${type.mime};base64,${cleanImage.toString("base64")}`;
    } catch {
        return res.status(400).json({ message: ["La imagen no se pudo procesar"] });
    }

    try {
        const result = await cloudinary.uploader.upload(dataUri, {
            resource_type: "image",
            allowed_formats: allowedFormats,
        });
        req.image = result.secure_url;
        req.imagePublicId = result.public_id;
    } catch {
        return res.status(502).json({ message: ["La imagen no se pudo guardar"] });
    }
    next();
};
