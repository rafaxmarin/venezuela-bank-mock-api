import { z } from '@hono/zod-openapi';

export const BdvHeadersSchema = z.object({
  'x-api-key': z.string().min(1).optional().openapi({
    description: 'Clave API de Banco de Venezuela (opcional en sandbox)',
    example: 'sandbox-bdv-api-key',
  }),
});

export const BdvValidarRequestSchema = z.object({
  cedulaPagador: z.string().min(4).openapi({ example: 'V14725836' }),
  telefonoPagador: z.string().min(7).openapi({ example: '04164725836' }),
  telefonoDestino: z.string().min(7).optional().openapi({ example: '04140000000' }),
  importe: z.number().positive().openapi({ example: 250.0 }),
  referencia: z.string().optional().openapi({ example: '00123456' }),
  fechaPago: z.string().optional().openapi({ example: '2026-12-08' }),
});

export const BdvCobrarRequestSchema = z.object({
  cedulaPagador: z.string().min(4).openapi({ example: 'V14725836' }),
  telefonoPagador: z.string().min(7).openapi({ example: '04164725836' }),
  importe: z.number().positive().openapi({ example: 250.0 }),
  concepto: z.string().optional().default('Pago Móvil C2P BDV').openapi({
    example: 'Pago de servicio',
  }),
  claveOtp: z.string().optional().openapi({ example: '654321' }),
});

export const BdvResponseSchema = z.object({
  code: z.enum(['1000', '1001', '1014', '1051', '1062']).openapi({
    example: '1000',
  }),
  status: z.enum(['APPROVED', 'REJECTED']),
  message: z.string().openapi({ example: 'Transacción aprobada por Banco de Venezuela' }),
  data: z
    .object({
      referencia: z.string().nullable(),
      importe: z.number().optional(),
      moneda: z.literal('VES'),
      saldoDisponible: z.number().optional(),
      fechaOperacion: z.string(),
    })
    .optional(),
});

export type BdvValidarRequest = z.infer<typeof BdvValidarRequestSchema>;
export type BdvCobrarRequest = z.infer<typeof BdvCobrarRequestSchema>;
