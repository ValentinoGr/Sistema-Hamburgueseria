// Prepara una base nueva (la de producción) SIN borrar nada:
//   1. crea la configuración del local si no existe (fila única, id 1)
//   2. crea el primer usuario ADMIN si no hay ningún ADMIN activo
// Si ya existen, no toca nada: se puede correr las veces que haga falta.
//
// Se corre desde apps/api, con la base de producción en DATABASE_URL (antes: npx prisma migrate deploy):
//   ADMIN_NOMBRE="Dueño" ADMIN_EMAIL="dueno@mail.com" ADMIN_PASSWORD="..." npm run inicializar
// El resto (productos, zonas, horarios, alias, otros usuarios) se carga después desde el panel de admin.

import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import bcrypt from 'bcryptjs';
import { PrismaClient, Rol } from '../src/generated/prisma/client.js';

const COSTO_BCRYPT = 10; // el mismo que usa la API (auth.service.ts)

function variableRequerida(nombre: string): string {
  const valor = process.env[nombre]?.trim();
  if (!valor) throw new Error(`Falta la variable ${nombre}`);
  return valor;
}

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: variableRequerida('DATABASE_URL') }) });

async function main() {
  // 1. Configuración del local (sin horarios: el local queda cerrado hasta cargarlos desde el admin)
  const configuracion = await prisma.configuracionLocal.findUnique({ where: { id: 1 } });
  if (configuracion) {
    console.log(`Configuración del local: ya existía ("${configuracion.nombreLocal}")`);
  } else {
    const nombreLocal = process.env.LOCAL_NOMBRE?.trim() || 'Mi hamburguesería';
    await prisma.configuracionLocal.create({ data: { id: 1, nombreLocal } });
    console.log(`Configuración del local: creada ("${nombreLocal}")`);
  }

  // 2. Primer ADMIN
  const admins = await prisma.usuario.count({ where: { rol: Rol.ADMIN, activo: true } });
  if (admins > 0) {
    console.log(`Usuario ADMIN: ya hay ${admins} activo(s), no se crea otro`);
    return;
  }
  const email = variableRequerida('ADMIN_EMAIL').toLowerCase();
  const password = variableRequerida('ADMIN_PASSWORD');
  if (password.length < 8) throw new Error('ADMIN_PASSWORD tiene que tener al menos 8 caracteres');
  await prisma.usuario.create({
    data: {
      nombre: variableRequerida('ADMIN_NOMBRE'),
      email,
      passwordHash: await bcrypt.hash(password, COSTO_BCRYPT),
      rol: Rol.ADMIN,
    },
  });
  console.log(`Usuario ADMIN: creado (${email})`);
}

try {
  await main();
} finally {
  await prisma.$disconnect();
}
