// Decorador @Publico(): el endpoint (o el controller entero) no necesita login.
// Toda la API está protegida por defecto: lo público se marca a mano.
import { SetMetadata } from '@nestjs/common';

export const ES_PUBLICO = 'esPublico';

export const Publico = () => SetMetadata(ES_PUBLICO, true);
