import { Router } from "express";
import { authRequired } from "../middlewares/validateToken.js";
import {
    getProducts,
    getProductById,
    createProduct,
    updateProductWithImage,
    updateProductWithoutImage,
    deleteProduct,
    getAllProducts
} from "../controllers/product.controller.js";
import { validateSchema } from "../middlewares/validateSchema.js";
import { productSchema, productUpdateSchema } from "../schemas/product.schema.js";
import { parseProductImage, uploadToCloudinary } from "../middlewares/uploadImage.js";
import { isAdmin } from "../middlewares/isAdmin.js";
import { validateId } from "../middlewares/validateId.js";

const router = Router();

//Ruta para obtener todos los productos para la compra
router.get('/getallproducts', getAllProducts);

//Ruta para obtener todos los productos
router.get('/products', authRequired, isAdmin, getProducts);

//Ruta para crear un producto
router.post('/products', authRequired, isAdmin, parseProductImage, validateSchema(productSchema), uploadToCloudinary, createProduct);

//Ruta para obtener un producto por Id
router.get('/products/:id', authRequired, validateId(), isAdmin, getProductById);

//Ruta para eliminar un producto
router.delete('/products/:id', authRequired, validateId(), isAdmin, deleteProduct);

//Ruta para actualizar un producto sin actualizar la imagen
router.put('/products/:id', authRequired, validateId(), isAdmin, validateSchema(productUpdateSchema), updateProductWithoutImage);

//Ruta para actualizar un producto y CAMBIAR la imagen
router.put('/products/updatewithimage/:id', authRequired, validateId(), isAdmin, parseProductImage, validateSchema(productSchema), uploadToCloudinary, updateProductWithImage);

export default router;
