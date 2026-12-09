import { OpenAPIHono, createRoute, type z } from '@hono/zod-openapi';
import { decryptMercantil, encryptMercantil } from './mercantil.crypto.js';
import {
  MercantilC2PRequestSchema,
  MercantilC2PSuccessResponseSchema,
  MercantilCardPayRequestSchema,
  MercantilCardPaySuccessResponseSchema,
  MercantilCardSearchRequestSchema,
  MercantilCardSearchSuccessResponseSchema,
  MercantilEncryptToolRequestSchema,
  MercantilEncryptToolResponseSchema,
  MercantilErrorResponseSchema,
  MercantilGetAuthRequestSchema,
  MercantilGetAuthSuccessResponseSchema,
  MercantilHeadersSchema,
  MercantilScpRequestSchema,
  MercantilScpSuccessResponseSchema,
  MercantilSearchRequestSchema,
  MercantilSearchSuccessResponseSchema,
  MercantilTransferSearchRequestSchema,
  MercantilTransferSearchSuccessResponseSchema,
} from './mercantil.schema.js';
import {
  processMercantilC2P,
  processMercantilCardPay,
  processMercantilGetAuth,
  processMercantilScp,
  searchMercantilCardPayments,
  searchMercantilMobilePayment,
  searchMercantilTransfers,
  validateMercantilClientId,
  type MercantilServiceResult,
} from './mercantil.service.js';

const MERCANTIL_TAG = ['Banco Mercantil (0105)'];

function buildMercantilPostRoute<
  TReq extends z.ZodTypeAny,
  TRes extends z.ZodTypeAny,
>(opts: {
  path: string;
  summary: string;
  description: string;
  requestSchema: TReq;
  successSchema: TRes;
  successDescription: string;
  includeWriteErrors?: boolean;
}) {
  return createRoute({
    method: 'post',
    path: opts.path,
    tags: MERCANTIL_TAG,
    summary: opts.summary,
    description: opts.description,
    request: {
      headers: MercantilHeadersSchema,
      body: {
        content: {
          'application/json': {
            schema: opts.requestSchema,
          },
        },
      },
    },
    responses: {
      200: {
        description: opts.successDescription,
        content: { 'application/json': { schema: opts.successSchema } },
      },
      ...(opts.includeWriteErrors
        ? {
            400: {
              description: 'Fondos insuficientes (51) o error de validación',
              content: {
                'application/json': { schema: MercantilErrorResponseSchema },
              },
            },
            403: {
              description: 'Cuenta bloqueada o restringida (62)',
              content: {
                'application/json': { schema: MercantilErrorResponseSchema },
              },
            },
          }
        : {}),
      401: {
        description: 'X-IBM-Client-Id inválido o ausente',
        content: {
          'application/json': { schema: MercantilErrorResponseSchema },
        },
      },
      404: {
        description: 'Cliente o transacción no encontrada (14)',
        content: {
          'application/json': { schema: MercantilErrorResponseSchema },
        },
      },
    },
  });
}

const scpRoute = buildMercantilPostRoute({
  path: '/mercantil-banco/sandbox/v1/mobile-payment/scp',
  summary: 'Solicitud de Clave de Pago (SCP)',
  description:
    'Simula /mobile-payment/scp de Banco Mercantil para generar una clave temporal OTP previa al pago C2P.',
  requestSchema: MercantilScpRequestSchema,
  successSchema: MercantilScpSuccessResponseSchema,
  successDescription: 'Clave de pago generada correctamente',
  includeWriteErrors: true,
});

const c2pRoute = buildMercantilPostRoute({
  path: '/mercantil-banco/sandbox/v1/payment/c2p',
  summary: 'Ejecutar pago móvil C2P, vuelto o anulación (Mercantil)',
  description:
    'Simula /payment/c2p de Banco Mercantil. Soporta trx_type: compra (débito), vuelto (abono P2P) y anulacion (reverso por payment_reference).',
  requestSchema: MercantilC2PRequestSchema,
  successSchema: MercantilC2PSuccessResponseSchema,
  successDescription: 'Transacción C2P/P2P procesada y registrada en Appwrite/Memoria',
  includeWriteErrors: true,
});

const searchRoute = buildMercantilPostRoute({
  path: '/mercantil-banco/sandbox/v1/mobile-payment/search',
  summary: 'Buscar / validar pago móvil (Mercantil)',
  description:
    'Simula /mobile-payment/search de Banco Mercantil consultando las transacciones C2P/P2P registradas.',
  requestSchema: MercantilSearchRequestSchema,
  successSchema: MercantilSearchSuccessResponseSchema,
  successDescription: 'Resultado de búsqueda encontrado',
});

const getAuthRoute = buildMercantilPostRoute({
  path: '/mercantil-banco/sandbox/v1/payment/getauth',
  summary: 'Solicitar autenticación para pago con tarjeta (GetAuth)',
  description:
    'Simula /payment/getauth de Banco Mercantil (trx_type: solaut) para obtener autorización/OTP antes de pagar con TDD.',
  requestSchema: MercantilGetAuthRequestSchema,
  successSchema: MercantilGetAuthSuccessResponseSchema,
  successDescription: 'Autenticación generada correctamente',
  includeWriteErrors: true,
});

const cardPayRoute = buildMercantilPostRoute({
  path: '/mercantil-banco/sandbox/v1/payment/pay',
  summary: 'Ejecutar pago con tarjeta de débito (TDD) o crédito (TDC)',
  description:
    'Simula /payment/pay de Banco Mercantil para pagos con TDD o TDC con débito real de saldo y registro de transacción.',
  requestSchema: MercantilCardPayRequestSchema,
  successSchema: MercantilCardPaySuccessResponseSchema,
  successDescription: 'Pago con tarjeta aprobado y saldo debitado',
  includeWriteErrors: true,
});

const cardSearchRoute = buildMercantilPostRoute({
  path: '/mercantil-banco/sandbox/v1/payment/search',
  summary: 'Buscar pagos con tarjetas (td-search)',
  description:
    'Simula /payment/search de Banco Mercantil para consultar transacciones TDD/TDC registradas.',
  requestSchema: MercantilCardSearchRequestSchema,
  successSchema: MercantilCardSearchSuccessResponseSchema,
  successDescription: 'Resultados de búsqueda de pagos con tarjeta',
});

const transferSearchRoute = buildMercantilPostRoute({
  path: '/mercantil-banco/sandbox/v1/payment/transfer-search',
  summary: 'Buscar transferencias recibidas (transfer-search)',
  description:
    'Simula /payment/transfer-search de Banco Mercantil utilizando el formato exacto camelCase del playground oficial.',
  requestSchema: MercantilTransferSearchRequestSchema,
  successSchema: MercantilTransferSearchSuccessResponseSchema,
  successDescription: 'Resultados de búsqueda de transferencias',
});

const encryptToolRoute = createRoute({
  method: 'post',
  path: '/mercantil-banco/sandbox/tools/encrypt',
  tags: MERCANTIL_TAG,
  summary: 'Herramienta AES-128-ECB Base64 (apimercantil)',
  description:
    'Cifra o descifra cadenas usando exactamente el algoritmo de apimercantil (AES-128-ECB + PKCS5Padding + SHA-256[:16]).',
  request: {
    body: {
      content: {
        'application/json': {
          schema: MercantilEncryptToolRequestSchema,
        },
      },
    },
  },
  responses: {
    200: {
      description: 'Resultado de cifrado o descifrado',
      content: {
        'application/json': { schema: MercantilEncryptToolResponseSchema },
      },
    },
  },
});

export const mercantilRoutes = new OpenAPIHono();

async function handleMercantilPost<TBody>(
  clientId: string | undefined,
  body: TBody,
  handler: (payload: TBody) => Promise<MercantilServiceResult>,
): Promise<{ status: 200 | 400 | 401 | 403 | 404; body: Record<string, unknown> }> {
  if (!validateMercantilClientId(clientId)) {
    return {
      status: 401,
      body: {
        processing_date: new Date().toISOString(),
        error_list: [
          {
            error_code: '01',
            description: 'X-IBM-Client-Id inválido o no autorizado',
          },
        ],
      },
    };
  }
  const result = await handler(body);
  return { status: result.httpStatus, body: result.body };
}

mercantilRoutes.openapi(scpRoute, async (c) => {
  const res = await handleMercantilPost(
    c.req.valid('header')['x-ibm-client-id'],
    c.req.valid('json'),
    processMercantilScp,
  );
  return c.json(res.body as never, res.status as never);
});

mercantilRoutes.openapi(c2pRoute, async (c) => {
  const res = await handleMercantilPost(
    c.req.valid('header')['x-ibm-client-id'],
    c.req.valid('json'),
    processMercantilC2P,
  );
  return c.json(res.body as never, res.status as never);
});

mercantilRoutes.openapi(searchRoute, async (c) => {
  const res = await handleMercantilPost(
    c.req.valid('header')['x-ibm-client-id'],
    c.req.valid('json'),
    searchMercantilMobilePayment,
  );
  return c.json(res.body as never, res.status as never);
});

mercantilRoutes.openapi(getAuthRoute, async (c) => {
  const res = await handleMercantilPost(
    c.req.valid('header')['x-ibm-client-id'],
    c.req.valid('json'),
    processMercantilGetAuth,
  );
  return c.json(res.body as never, res.status as never);
});

mercantilRoutes.openapi(cardPayRoute, async (c) => {
  const res = await handleMercantilPost(
    c.req.valid('header')['x-ibm-client-id'],
    c.req.valid('json'),
    processMercantilCardPay,
  );
  return c.json(res.body as never, res.status as never);
});

mercantilRoutes.openapi(cardSearchRoute, async (c) => {
  const res = await handleMercantilPost(
    c.req.valid('header')['x-ibm-client-id'],
    c.req.valid('json'),
    searchMercantilCardPayments,
  );
  return c.json(res.body as never, res.status as never);
});

mercantilRoutes.openapi(transferSearchRoute, async (c) => {
  const res = await handleMercantilPost(
    c.req.valid('header')['x-ibm-client-id'],
    c.req.valid('json'),
    searchMercantilTransfers,
  );
  return c.json(res.body as never, res.status as never);
});

mercantilRoutes.openapi(encryptToolRoute, async (c) => {
  const { action, text, secret_key } = c.req.valid('json');
  const output =
    action === 'encrypt'
      ? encryptMercantil(text, secret_key)
      : decryptMercantil(text, secret_key);

  return c.json(
    {
      action,
      algorithm: 'AES-128-ECB/PKCS5Padding' as const,
      encoding: 'base64' as const,
      input: text,
      output,
    },
    200,
  );
});
