import { OpenAPIHono, createRoute } from '@hono/zod-openapi';
import { decryptMercantil, encryptMercantil } from './mercantil.crypto.js';
import { MercantilC2PRequestSchema, MercantilC2PSuccessResponseSchema, MercantilEncryptToolRequestSchema, MercantilEncryptToolResponseSchema, MercantilErrorResponseSchema, MercantilHeadersSchema, MercantilSearchRequestSchema, MercantilSearchSuccessResponseSchema, } from './mercantil.schema.js';
import { processMercantilC2P, searchMercantilMobilePayment, validateMercantilClientId, } from './mercantil.service.js';
const c2pRoute = createRoute({
    method: 'post',
    path: '/mercantil-banco/sandbox/v1/payment/c2p',
    tags: ['Banco Mercantil (0105)'],
    summary: 'Ejecutar pago móvil C2P (Mercantil)',
    description: 'Simula el endpoint oficial de cobro C2P de Banco Mercantil. Soporta campos sensibles cifrados en AES-128-ECB Base64 o en texto plano.',
    request: {
        headers: MercantilHeadersSchema,
        body: {
            content: {
                'application/json': {
                    schema: MercantilC2PRequestSchema,
                },
            },
        },
    },
    responses: {
        200: {
            description: 'Transacción C2P aprobada y saldo debitado',
            content: {
                'application/json': { schema: MercantilC2PSuccessResponseSchema },
            },
        },
        400: {
            description: 'Fondos insuficientes (51) o error de validación',
            content: {
                'application/json': { schema: MercantilErrorResponseSchema },
            },
        },
        401: {
            description: 'X-IBM-Client-Id inválido o ausente',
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
        404: {
            description: 'Cliente no encontrado (14)',
            content: {
                'application/json': { schema: MercantilErrorResponseSchema },
            },
        },
    },
});
const searchRoute = createRoute({
    method: 'post',
    path: '/mercantil-banco/sandbox/v1/mobile-payment/search',
    tags: ['Banco Mercantil (0105)'],
    summary: 'Buscar / validar pago móvil (Mercantil)',
    description: 'Simula la búsqueda de transacciones de pago móvil en el sandbox de Banco Mercantil.',
    request: {
        headers: MercantilHeadersSchema,
        body: {
            content: {
                'application/json': {
                    schema: MercantilSearchRequestSchema,
                },
            },
        },
    },
    responses: {
        200: {
            description: 'Resultado de búsqueda encontrado',
            content: {
                'application/json': { schema: MercantilSearchSuccessResponseSchema },
            },
        },
        401: {
            description: 'X-IBM-Client-Id inválido',
            content: {
                'application/json': { schema: MercantilErrorResponseSchema },
            },
        },
        404: {
            description: 'Transacción o cliente no encontrado (14)',
            content: {
                'application/json': { schema: MercantilErrorResponseSchema },
            },
        },
    },
});
const encryptToolRoute = createRoute({
    method: 'post',
    path: '/mercantil-banco/sandbox/tools/encrypt',
    tags: ['Banco Mercantil (0105)'],
    summary: 'Herramienta AES-128-ECB Base64 (apimercantil)',
    description: 'Cifra o descifra cadenas usando exactamente el algoritmo de apimercantil (AES-128-ECB + PKCS5Padding + SHA-256[:16]).',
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
mercantilRoutes.openapi(c2pRoute, async (c) => {
    const headers = c.req.valid('header');
    if (!validateMercantilClientId(headers['x-ibm-client-id'])) {
        return c.json({
            processing_date: new Date().toISOString(),
            error_list: [
                {
                    error_code: '01',
                    description: 'X-IBM-Client-Id inválido o no autorizado',
                },
            ],
        }, 401);
    }
    const body = c.req.valid('json');
    const result = await processMercantilC2P(body);
    return c.json(result.body, result.httpStatus);
});
mercantilRoutes.openapi(searchRoute, async (c) => {
    const headers = c.req.valid('header');
    if (!validateMercantilClientId(headers['x-ibm-client-id'])) {
        return c.json({
            processing_date: new Date().toISOString(),
            error_list: [
                {
                    error_code: '01',
                    description: 'X-IBM-Client-Id inválido o no autorizado',
                },
            ],
        }, 401);
    }
    const body = c.req.valid('json');
    const result = await searchMercantilMobilePayment(body);
    if (result.httpStatus === 200) {
        return c.json(result.body, 200);
    }
    return c.json(result.body, 404);
});
mercantilRoutes.openapi(encryptToolRoute, async (c) => {
    const { action, text, secret_key } = c.req.valid('json');
    const output = action === 'encrypt'
        ? encryptMercantil(text, secret_key)
        : decryptMercantil(text, secret_key);
    return c.json({
        action,
        algorithm: 'AES-128-ECB/PKCS5Padding',
        encoding: 'base64',
        input: text,
        output,
    }, 200);
});
