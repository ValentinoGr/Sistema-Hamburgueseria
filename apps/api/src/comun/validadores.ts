// Validadores propios para los DTOs (se usan igual que @IsInt, @IsString, etc.).
import { ValidateBy, type ValidationOptions } from 'class-validator';
import { esFechaValida } from './fechas.js';

const FORMATO_HORA = /^([01]\d|2[0-3]):[0-5]\d$/;

// Fecha de día comercial: "YYYY-MM-DD" y que exista en el calendario
export function EsFecha(opciones?: ValidationOptions): PropertyDecorator {
  return ValidateBy(
    {
      name: 'esFecha',
      validator: {
        validate: (valor: unknown) => typeof valor === 'string' && esFechaValida(valor),
        defaultMessage: () => 'La fecha tiene que tener el formato YYYY-MM-DD',
      },
    },
    opciones,
  );
}

// Hora "HH:mm" de 00:00 a 23:59
export function EsHora(opciones?: ValidationOptions): PropertyDecorator {
  return ValidateBy(
    {
      name: 'esHora',
      validator: {
        validate: (valor: unknown) => typeof valor === 'string' && FORMATO_HORA.test(valor),
        defaultMessage: () => 'La hora tiene que tener el formato HH:mm',
      },
    },
    opciones,
  );
}

// Saca los espacios de adelante y de atrás ("  Juan  " -> "Juan"). Se usa con @Transform(recortar).
export const recortar = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value;
