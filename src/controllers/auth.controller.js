import User from '../models/user.models.js';
import Role from '../models/roles.models.js';
import bcryptjs from 'bcryptjs';
import { createAccessToken } from '../libs/jwt.js';
import dotenv from 'dotenv';

//Configuramos las variables de entorno
dotenv.config();

//Obtenemos el rol del usuario para el registro de usuarios
const roleUser = process.env.SETUP_ROLE_USER;
//Obtenemos el rol de administrador para el login
const roleAdmin = process.env.SETUP_ROLE_ADMIN;

import jwt from 'jsonwebtoken';
import { TOKEN_SECRET } from '../config.js';

const local = process.env.ENVIRONMENT === "local";
const tokenCookie = { httpOnly: true, sameSite: local || process.env.COOKIE_SAME_SITE === "lax" ? "lax" : "none", secure: !local };

//Función para validar el token de inicio de sesión
export const verifyToken = async (req, res) => {
    try {
        const { token } = req.cookies;
        if (!token) //Si el token no existe en las cookies
            return res.status(401)
            .json({ message: ['No autorizado'] });

        const payload = jwt.verify(token, TOKEN_SECRET, { algorithms: ['HS256'] });

        //Buscamos el usuario del token en la base de datos y rellenamos también los datos del rol
        const userFound = await User.findById(payload.id)
            .populate('role');
        if (!userFound)
            //Si no se encuentra el usuario que viene en el token
            return res.status(401)
            .json({ message: ['No autorizado'] });

        if (!userFound.role) //No se encuentra el rol del usuario
            return res.status(401)
            .json({ message: ['No autorizado, error en la cuenta, contacta al administrador'] });

        let isAdmin = false;
        //Comprobamos si el rol del usuario es igual al rol administrador
        if (roleAdmin === userFound.role.role)
            isAdmin = true;

        //Retornamos los datos del usuario
        res.json({
            username: userFound.username,
            email: userFound.email,
            isAdmin
        })
    } catch (error) {
        return res.status(401)
        .json({ message: ['No autorizado'] })
    }//Fin de catch
}; //Fin de verifyToken

export const register = async (req, res) => {
    try {
        //desestructurar el objeto req.body
        const { username, email, password } = req.body;
        const userFound = await User.findOne({ email });
        if (userFound) {
            return res.status(400).json({ message: ['El email ya esta registrado'] });
        }
        //encriptar
        const passwordHash = await bcryptjs.hash(password, 10);

        //Obtenemos el rol por defecto para usuarios
        //Y lo agregamos al usuario para guardarlo en la db con ese rol
        const role = await Role.findOne({ role: roleUser });
        if (!role) //No se encuentra el rol de usuarios inicializado
            return res.status(400) //Retornamos error en el registro
                .json({ message: ["El rol para usuarios no está definido"] });

        const newUser = new User({
            username,
            email,
            password: passwordHash,
            role: role._id
        });
        const userSaved = await newUser.save();

        //Generamos la cookie de inicio de sesión
        const token = await createAccessToken({ id: userSaved._id });
        res.cookie("token", token, tokenCookie);

        res.json({
            username: userSaved.username,
            email: userSaved.email,
            isAdmin: false
        });
    } catch (error) {
        console.log(error);
        return res.status(400).json({ message: ["Error al registrar el usuario"] });
    }
};

export const login = async (req, res) => {
    try {
        //desestructurar el objeto req.body
        const { email, password } = req.body;
        //Buscar email en db
        const userFound = await User.findOne({ email });
        if (!userFound) {
            return res.status(400).json({ message: ["Usuario o contraseña incorrecta"] });
        }
        //comparar el password que envia el usuario con el de la db
        const isMatch = await bcryptjs.compare(password, userFound.password);
        if (!isMatch) {
            return res.status(400).json({ message: ["Usuario o contraseña incorrecta"] });
        }
        //crear el token
        const token = await createAccessToken({ id: userFound._id });

        //Obtenemos el rol del usuario, para comprobar si el usuario
        //que inicia sesión es administrador o usuario regular, además, de verificar
        //que el rol exista en la base de datos
        const role = await Role.findById({ _id: userFound.role });
        if (!role) //No se encuentra el rol de usuarios inicializados
            return res.status(400) //Retornamos error en el login
                .json({ message: ['El rol para el usuario no está definido'] });

        //Consultamos si el usuario es administrador o regular
        const roleAdminDB = await Role.findOne({ role: roleAdmin });
        let isAdmin = false;
        //Comprobamos si el rol del usuario es igual al rol administrador
        if (roleAdminDB && roleAdminDB.role === role.role)
            isAdmin = true;

        res.cookie("token", token, tokenCookie);
        res.json({
            username: userFound.username,
            email: userFound.email,
            isAdmin: isAdmin
        });
    } catch (error) {
        console.log(error);
        return res.status(400).json({ message: ["Error al iniciar sesion"] });
    }
};

export const profile = async (req, res) => {
    try {
        const userFound = await User.findById(req.user.id);

        if (!userFound) {
            return res.status(400).json({ message: ["Usuario no encontrado"] });
        }

        //Obtenemos el rol del usuario que inició sesión
        //y lo agregamos al return de los datos del usuario
        const role = await Role.findById({ _id: userFound.role });
        if (!role) //No se encuentra el rol de usuarios inicializados
            return res.status(400) //Retornamos error al obtener el rol en profile
                .json({ message: ['El rol para el usuario no está definido'] });

        res.json({
            username: userFound.username,
            email: userFound.email,
            role: role.role
        });
    } catch (error) {
        console.log(error);
        return res.status(500).json({ message: ["Error al obtener el perfil"] });
    }
};

export const logout = (req, res) => {
    res.clearCookie("token", tokenCookie);
    return res.sendStatus(200);
};
