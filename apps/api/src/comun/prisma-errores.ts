// Reconoce los errores conocidos de Prisma por su código.
// https://www.prisma.io/docs/orm/reference/error-reference

function codigoDeError(error: unknown): string | undefined {
  if (typeof error === 'object' && error !== null && 'code' in error) {
    const { code } = error as { code: unknown };
    return typeof code === 'string' ? code : undefined;
  }
  return undefined;
}

// P2002: se violó un @unique (por ejemplo, dos categorías con el mismo nombre)
export function esErrorDeUnico(error: unknown): boolean {
  return codigoDeError(error) === 'P2002';
}
