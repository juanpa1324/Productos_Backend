import { TOKEN_SECRET } from "../config.js";
import jwt from 'jsonwebtoken';
//validar token de sesion
//next indica que es middleware
export const authRequired = (req, res, next) => {
    //verificar token no alterado, valido en caducidad

    //imprimimos los headers de la peticion
    const {token} = req.cookies;
    if (!token) {
        return res.status(401).json({message:['No token, autorizacion denegada']})
    }
    jwt.verify(token, TOKEN_SECRET, (err, user)=> {
        if (err) {
            return res.status(403).json({message:['Token invalido']})
        }
        req.user=user;
        next(); //ultima instruccion a ejecutar
    });
}