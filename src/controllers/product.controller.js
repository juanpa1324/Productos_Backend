import Product from "../models/product.models.js";
import { v2 as cloudinary } from "cloudinary";

const ownedProduct = (req) => ({ _id: req.params.id, user: req.user.id });
const notFound = (res) => res.status(404).json({ message: ["Producto no encontrado"] });

async function removeImage(publicId) {
    if (!publicId) return;
    try {
        await cloudinary.uploader.destroy(publicId);
    } catch {
        console.error("No se pudo eliminar una imagen de Cloudinary");
    }
}

function imagePublicId(product) {
    if (product.imagePublicId) return product.imagePublicId;
    // Los productos anteriores al cambio almacenan únicamente la URL de Cloudinary.
    return product.image?.match(/^https:\/\/res\.cloudinary\.com\/[^/]+\/image\/upload\/v\d+\/(.+)\.[a-z0-9]+$/i)?.[1];
}

export const getProducts = async (req, res) => {
    try {
        res.json(await Product.find({ user: req.user.id }));
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: ["Error al obtener los productos"] });
    }
};

export const createProduct = async (req, res) => {
    try {
        const product = await Product.create({
            ...req.body,
            image: req.image,
            imagePublicId: req.imagePublicId,
            user: req.user.id,
        });
        res.json(product);
    } catch (error) {
        await removeImage(req.imagePublicId);
        console.error(error);
        res.status(500).json({ message: ["Error al crear el producto"] });
    }
};

export const getProductById = async (req, res) => {
    try {
        const product = await Product.findOne(ownedProduct(req));
        if (!product) return notFound(res);
        res.json(product);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: ["Error al obtener el producto"] });
    }
};

export const updateProductWithoutImage = async (req, res) => {
    try {
        const { name, price, quantity } = req.body;
        const product = await Product.findOneAndUpdate(
            ownedProduct(req), { $set: { name, price, quantity } },
            { returnDocument: "after", runValidators: true },
        );
        if (!product) return notFound(res);
        res.json(product);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: ["Error al actualizar el producto"] });
    }
};

export const updateProductWithImage = async (req, res) => {
    let previous;
    try {
        previous = await Product.findOneAndUpdate(ownedProduct(req), {
            $set: { ...req.body, image: req.image, imagePublicId: req.imagePublicId },
        }, { returnDocument: "before", runValidators: true });
    } catch (error) {
        await removeImage(req.imagePublicId);
        console.error(error);
        return res.status(500).json({ message: ["Error al actualizar el producto"] });
    }

    if (!previous) {
        await removeImage(req.imagePublicId);
        return notFound(res);
    }

    await removeImage(imagePublicId(previous));
    res.json({ ...previous.toObject(), ...req.body, image: req.image, imagePublicId: req.imagePublicId });
};

export const deleteProduct = async (req, res) => {
    try {
        const product = await Product.findOneAndDelete(ownedProduct(req));
        if (!product) return notFound(res);
        await removeImage(imagePublicId(product));
        res.json(product);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: ["Error al eliminar el producto"] });
    }
};

export const getAllProducts = async (_req, res) => {
    try {
        const products = await Product.find().select("name price quantity image");
        res.json(products);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: ["Error al obtener los productos"] });
    }
};
