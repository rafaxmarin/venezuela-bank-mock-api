import { OpenAPIHono, createRoute } from '@hono/zod-openapi';
import { BdvCobrarRequestSchema, BdvHeadersSchema, BdvResponseSchema, BdvValidarRequestSchema, } from './bdv.schema.js';
import { cobrarPagoBdv, validarPagoBdv } from './bdv.service.js';
const validarRoute = createRoute({
    method: 'post',
    path: '/bdv/sandbox/v1/pagomovil/validar',
    tags: ['Banco de Venezuela (0102)'],
    summary: 'Validar pago móvil (BDV)',
    description: 'Valida la identidad y disponibilidad de saldo de un cliente de prueba en Banco de Venezuela (0102).',
    request: {
        headers: BdvHeadersSchema,
        body: {
            content: {
                'application/json': {
                    schema: BdvValidarRequestSchema,
                },
            },
        },
    },
    responses: {
        200: {
            description: 'Validación aprobada (1000)',
            content: { 'application/json': { schema: BdvResponseSchema } },
        },
        400: {
            description: 'Fondos insuficientes (1051)',
            content: { 'application/json': { schema: BdvResponseSchema } },
        },
        403: {
            description: 'Cuenta bloqueada (1062)',
            content: { 'application/json': { schema: BdvResponseSchema } },
        },
        404: {
            description: 'Cliente no encontrado (1014)',
            content: { 'application/json': { schema: BdvResponseSchema } },
        },
    },
});
const cobrarRoute = createRoute({
    method: 'post',
    path: '/bdv/sandbox/v1/pagomovil/cobrar',
    tags: ['Banco de Venezuela (0102)'],
    summary: 'Ejecutar cobro C2P (BDV)',
    description: 'Debita el monto indicado del saldo disponible del cliente de prueba en Banco de Venezuela (0102).',
    request: {
        headers: BdvHeadersSchema,
        body: {
            content: {
                'application/json': {
                    schema: BdvCobrarRequestSchema,
                },
            },
        },
    },
    responses: {
        200: {
            description: 'Cobro aprobado (1000)',
            content: { 'application/json': { schema: BdvResponseSchema } },
        },
        400: {
            description: 'Fondos insuficientes (1051) o importe inválido (1001)',
            content: { 'application/json': { schema: BdvResponseSchema } },
        },
        403: {
            description: 'Cuenta bloqueada (1062)',
            content: { 'application/json': { schema: BdvResponseSchema } },
        },
        404: {
            description: 'Cliente no encontrado (1014)',
            content: { 'application/json': { schema: BdvResponseSchema } },
        },
    },
});
export const bdvRoutes = new OpenAPIHono();
bdvRoutes.openapi(validarRoute, async (c) => {
    const body = c.req.valid('json');
    const result = await validarPagoBdv(body);
    return c.json(result.body, result.httpStatus);
});
bdvRoutes.openapi(cobrarRoute, async (c) => {
    const body = c.req.valid('json');
    const result = await cobrarPagoBdv(body);
    return c.json(result.body, result.httpStatus);
});
