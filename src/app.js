import mongoose from "mongoose";
import express from 'express';
import morgan from 'morgan';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import dotenv from 'dotenv';
import { sanitizeMongoInput } from "express-v5-mongo-sanitize";
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';

import authRoutes from "./routes/auth.routes.js";
import productRoutes from "./routes/product.routes.js";
import orderRoutes from "./routes/order.routes.js";

//Configuramos la lectura de variables de ambiente para leer
//del BackEnd
dotenv.config();

const app = express();
if (process.env.RENDER === "true") app.set("trust proxy", 1);

app.get("/", (_req, res) => res.json({ service: "Productos API" }));
app.get("/health", (_req, res) => {
  const ready = mongoose.connection.readyState === 1;
  res.status(ready ? 200 : 503).json({ status: ready ? "ok" : "unavailable" });
});

app.use(helmet({ //Protege las aplicaciones web de ataques como XSS
  strictTransportSecurity: {
    maxAge: 31536000, //Le indica al navegador que durante el proximo año solo permita conexiones del dominio por https
    includeSubDomains: true //Que aplique la misma política en caso de que existan subdominios
  },
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"], //Todo lo que no tenga una directiva propia, imágenes, fuentes, solo se carguen desde el propio dominio
      scriptSrc: ["'self'"], //Bloquea los <scripts> que vengan de otros dominios, solo se permiten del mismo dominio (self)
      objectSrc: ["'none'"], //Prohibe <object> o <embed> para plugins antiguos que ejecutaban código
      baseUri: ["'self'"], //Impide que se inyecte una etiqueta <base> para cambiar rutas relativas de la página
      frameAncestors: ["'none'"], //Para prevenir ataques con <iframe> de clickjacking
    },
  },
  frameguard: { action: 'deny' }, // X-Frame-Options - Protección antigua contra Clickjacking
  noSniff: true, // X-Content-Type-Options - Protección por ejemplo, para prevenir que una imagen se ejecute como script
  referrerPolicy: { policy: 'strict-origin-when-cross-origin' }, //Protección contra carga de recursos externos desde otros dominios
}));

//No permitir el uso de camara, microfono y geolocalizacion
app.use((req, res, next) => {
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  next();
});

app.use(morgan('dev')); //Imprime a consola las peticiones a Request
app.use(express.json()); //Convierte las peticiones req a JSON
app.use(sanitizeMongoInput); //Sanitizar o limpiar las peticiones de mongodb
app.use(cookieParser()); //Convierte las cookies en un objeto JSON
const allowedOrigins = [
    process.env.BASE_URL_BACKEND,
    process.env.BASE_URL_FRONTEND,
    process.env.RENDER_EXTERNAL_URL,
].filter(Boolean);
app.use(cors({
    origin: allowedOrigins,
    methods: ['GET', 'POST', 'PUT', 'DELETE'],
    allowedHeaders: ['Content-Type'],
    credentials: true,
}));
app.use(express.urlencoded({ extended: false }));

//Configuración para prevenir múltiples peticiones al backend
const scanLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutos
  max: 100, // Máximo 100 peticiones por ventana
  message: { error: 'Demasiadas peticiones, intente más tarde' },
  standardHeaders: true, // Devuelve los headers de error
  legacyHeaders: false, // No devolver los headers de error
});
app.use(scanLimiter); //Agregamos el escaner a la app

app.use("/api", (req, res, next) => {
    res.set("Cache-Control", "no-store");
    const origin = req.get("Origin");
    if (process.env.RENDER === "true" && origin && !["GET", "HEAD", "OPTIONS"].includes(req.method)
        && !allowedOrigins.includes(origin)) {
        return res.status(403).json({ message: ["Origen no autorizado"] });
    }
    next();
});

//Indicamos al servidor que utilice el objeto authRoutes
app.use('/api/', authRoutes); // /api/login o /api/register
app.use('/api/', productRoutes);
app.use('/api/orders', orderRoutes);

app.use((_req, res) => res.status(404).json({ message: ["Ruta no encontrada"] }));
app.use((error, _req, res, next) => {
  if (res.headersSent) return next(error);
  const status = error.status >= 400 && error.status < 500 ? error.status : 500;
  res.status(status).json({ message: [status === 500 ? "Error interno del servidor" : "Solicitud inválida"] });
});

export default app;
