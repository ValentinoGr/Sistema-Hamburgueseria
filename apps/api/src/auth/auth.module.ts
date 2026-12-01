// Módulo de autenticación: registra JwtModule, el controller, el service y los guards.
import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import { AuthController } from './auth.controller.js';
import { AuthService } from './auth.service.js';

@Module({
  imports: [
    // Configura la firma de los tokens con los datos del .env
    JwtModule.registerAsync({
      global: true, // JwtService disponible en toda la API (lo usan los guards)
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        secret: config.getOrThrow<string>('JWT_SECRET'),
        signOptions: {
          // El .env siempre devuelve texto: "43200" -> 43200 segundos (12 horas)
          expiresIn: Number(config.getOrThrow<string>('JWT_EXPIRA_SEGUNDOS')),
        },
      }),
    }),
  ],
  controllers: [AuthController],
  providers: [AuthService],
})
export class AuthModule {}
