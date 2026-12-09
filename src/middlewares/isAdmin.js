import User from '../models/user.models.js';
import Role from '../models/roles.models.js';
import dotenv from 'dotenv';

// Configuramos las variables de entorno
dotenv.config();

// Obtenemos el rol del usuario para el administrador
const roleAdmin = process.env.SETUP_ROLE_ADMIN;

export const isAdmin = async (req, res, next) => {
  try {
    const userFound = await User.findById(req.user.id);
    if (!userFound) // No se encontró el ID del usuario en la BD
      return res.status(401)
        .json({ message: ["No autorizado, Usuario no encontrado"] });

    // Obtenemos el rol del usuario que inició sesión y comprobamos que sea administrador
    const role = await Role.findById({ _id: userFound.role });
    if (!role) // No se encuentra el rol del usuario
      return res.status(401) // Retornamos error al obtener el rol
        .json({ message: ['No autorizado, el rol para el usuario no está definido'] });

    if (role.role != roleAdmin)
      return res.status(401) // Retornamos error al obtener el rol
        .json({ message: ['No autorizado'] });

    next();
  } catch (error) {
    return res.status(401)
      .json({ message: ['No autorizado'] });
  }
}; // Fin de isAdmin