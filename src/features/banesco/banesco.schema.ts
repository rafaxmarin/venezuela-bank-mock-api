import { z } from '@hono/zod-openapi';

export const BanescoHeadersSchema = z.object({
  authorization: z.string().min(8).openapi({
    description: 'Token Bearer de autenticación de Banesco API',
    example: 'Bearer sandbox-banesco-bearer-token',
  }),
});

export const BanescoConfirmacionRequestSchema = z.object({
  bancoOrigen: z.string().default('0134').openapi({ example: '0134' }),
  cedulaPagador: z.string().min(4).openapi({ example: 'V11223344' }),
  telefonoPagador: z.string().min(7).openapi({ example: '04121122334' }),
  telefonoBeneficiario: z.string().min(7).optional().openapi({ example: '04140000000' }),
  monto: z.number().positive().openapi({ example: 350.75 }),
  referencia: z.string().optional().openapi({ example: '000987654' }),
  fechaPago: z.string().optional().openapi({ example: '2026-12-07' }),
});

export const BanescoVueltoRequestSchema = z.object({
  cedulaCliente: z.string().min(4).openapi({ example: 'V11223344' }),
  telefonoCliente: z.string().min(7).openapi({ example: '04121122334' }),
  monto: z.number().positive().openapi({ example: 150.0 }),
  concepto: z.string().optional().default('Vuelto / Pago Móvil C2P').openapi({
    example: 'Vuelto compra supermercado',
  }),
  referencia: z.string().optional().openapi({ example: 'VLT000123' }),
});

export const BanescoResponseSchema = z.object({
  codigoRespuesta: z.enum(['00', '01', '13', '14', '51', '62']).openapi({
    example: '00',
  }),
  mensaje: z.string().openapi({ example: 'Transacción exitosa' }),
  referencia: z.string().nullable().openapi({ example: '84920173' }),
  monto: z.number().optional().openapi({ example: 150.0 }),
  moneda: z.literal('VES'),
  saldoDisponible: z.number().optional().openapi({ example: 24850.0 }),
  fechaHora: z.string(),
});

export type BanescoConfirmacionRequest = z.infer<
  typeof BanescoConfirmacionRequestSchema
>;
export type BanescoVueltoRequest = z.infer<typeof BanescoVueltoRequestSchema>;
