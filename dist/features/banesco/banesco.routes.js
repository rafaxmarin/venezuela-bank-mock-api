import { OpenAPIHono, createRoute } from '@hono/zod-openapi';
import { BanescoConfirmacionRequestSchema, BanescoHeadersSchema, BanescoResponseSchema, BanescoVueltoRequestSchema, } from './banesco.schema.js';
import { confirmarPagoBanesco, procesarVueltoBanesco, validateBanescoBearer, } from './banesco.service.js';
const confirmacionRoute = createRoute({
    method: 'post',
    path: '/banesco/sandbox/v1/confirmacion',
    tags: ['Banesco (0134)'],
    summary: 'Confirmar / validar pago móvil (Banesco)',
    description: 'Simula el endpoint oficial de confirmación de pago móvil de Banesco validando token Bearer, identidad del cliente y disponibilidad de saldo.',
    request: {
        headers: BanescoHeadersSchema,
        body: {
            content: {
                'application/json': {
                    schema: BanescoConfirmacionRequestSchema,
                },
            },
        },
    },
    responses: {
        200: {
            description: 'Confirmación exitosa (00)',
            content: { 'application/json': { schema: BanescoResponseSchema } },
        },
        400: {
            description: 'Fondos insuficientes (51) o monto inválido',
            content: { 'application/json': { schema: BanescoResponseSchema } },
        },
        401: {
            description: 'Token Bearer inválido o ausente (01)',
            content: { 'application/json': { schema: BanescoResponseSchema } },
        },
        403: {
            description: 'Cuenta bloqueada (62)',
            content: { 'application/json': { schema: BanescoResponseSchema } },
        },
        404: {
            description: 'Cliente o transacción no encontrada (14)',
            content: { 'application/json': { schema: BanescoResponseSchema } },
        },
    },
});
const vueltoRoute = createRoute({
    method: 'post',
    path: '/banesco/sandbox/v1/vuelto',
    tags: ['Banesco (0134)'],
    summary: 'Procesar débito / vuelto C2P (Banesco)',
    description: 'Simula el endpoint de vuelto/débito de Banesco descontando el saldo disponible del cliente de prueba.',
    request: {
        headers: BanescoHeadersSchema,
        body: {
            content: {
                'application/json': {
                    schema: BanescoVueltoRequestSchema,
                },
            },
        },
    },
    responses: {
        200: {
            description: 'Vuelto procesado exitosamente (00)',
            content: { 'application/json': { schema: BanescoResponseSchema } },
        },
        400: {
            description: 'Fondos insuficientes (51) o monto inválido',
            content: { 'application/json': { schema: BanescoResponseSchema } },
        },
        401: {
            description: 'Token Bearer inválido o ausente (01)',
            content: { 'application/json': { schema: BanescoResponseSchema } },
        },
        403: {
            description: 'Cuenta bloqueada (62)',
            content: { 'application/json': { schema: BanescoResponseSchema } },
        },
        404: {
            description: 'Cliente no encontrado (14)',
            content: { 'application/json': { schema: BanescoResponseSchema } },
        },
    },
});
export const banescoRoutes = new OpenAPIHono();
banescoRoutes.openapi(confirmacionRoute, async (c) => {
    const headers = c.req.valid('header');
    if (!validateBanescoBearer(headers.authorization)) {
        return c.json({
            codigoRespuesta: '01',
            mensaje: 'Authorization Bearer token inválido o ausente',
            referencia: null,
            moneda: 'VES',
            fechaHora: new Date().toISOString(),
        }, 401);
    }
    const body = c.req.valid('json');
    const result = await confirmarPagoBanesco(body);
    return c.json(result.body, result.httpStatus);
});
banescoRoutes.openapi(vueltoRoute, async (c) => {
    const headers = c.req.valid('header');
    if (!validateBanescoBearer(headers.authorization)) {
        return c.json({
            codigoRespuesta: '01',
            mensaje: 'Authorization Bearer token inválido o ausente',
            referencia: null,
            moneda: 'VES',
            fechaHora: new Date().toISOString(),
        }, 401);
    }
    const body = c.req.valid('json');
    const result = await procesarVueltoBanesco(body);
    return c.json(result.body, result.httpStatus);
});
