import { OpenAPIHono, createRoute, z } from '@hono/zod-openapi';
import { getBankAdapter, listRegisteredBanks, } from '../shared-payments/bank.registry.js';
const BankMetadataSchema = z.object({
    code: z.string().openapi({ example: '0105' }),
    name: z.string().openapi({ example: 'Banco Mercantil' }),
    shortName: z.string().openapi({ example: 'Mercantil' }),
    supportsC2P: z.boolean(),
    supportsValidate: z.boolean(),
    sandboxEndpoints: z.array(z.string()),
});
const UnifiedC2PRequestSchema = z.object({
    bankCode: z.string().min(4).max(4).openapi({
        description: 'Código SUDEBAN del banco (0105 Mercantil, 0134 Banesco)',
        example: '0105',
    }),
    cedula: z.string().min(4).openapi({ example: 'V12345678' }),
    telefono: z.string().min(7).openapi({ example: '04141234567' }),
    amount: z.number().positive().openapi({ example: 150.25 }),
    concept: z.string().optional().openapi({ example: 'Compra en tienda' }),
    otp: z.string().optional().openapi({ example: '12345678' }),
    merchantId: z.string().optional(),
    terminalId: z.string().optional(),
});
const UnifiedValidateRequestSchema = z.object({
    bankCode: z.string().min(4).max(4).openapi({
        description: 'Código SUDEBAN del banco (0105 Mercantil, 0134 Banesco)',
        example: '0134',
    }),
    cedula: z.string().min(4).openapi({ example: 'V11223344' }),
    telefono: z.string().min(7).openapi({ example: '04121122334' }),
    amount: z.number().positive().optional().openapi({ example: 200.0 }),
    reference: z.string().optional().openapi({ example: '84920173' }),
});
const UnifiedPaymentResponseSchema = z.object({
    ok: z.boolean(),
    bankCode: z.string(),
    bankName: z.string(),
    status: z.enum(['APPROVED', 'REJECTED']),
    bankStatusCode: z.string(),
    message: z.string(),
    reference: z.string().optional(),
    amount: z.number().optional(),
    remainingBalance: z.number().optional(),
    rawBankResponse: z.record(z.unknown()),
});
const UnsupportedBankErrorSchema = z.object({
    ok: z.literal(false),
    error: z.string(),
    supportedBanks: z.array(z.string()),
});
const listBanksRoute = createRoute({
    method: 'get',
    path: '/v1/bancos',
    tags: ['Gateway Unificado (v1)'],
    summary: 'Listar bancos soportados por el Mock Server',
    description: 'Devuelve todos los bancos registrados dinámicamente por código SUDEBAN en bank.registry.ts.',
    responses: {
        200: {
            description: 'Lista de bancos disponibles',
            content: {
                'application/json': {
                    schema: z.object({
                        total: z.number(),
                        bancos: z.array(BankMetadataSchema),
                    }),
                },
            },
        },
    },
});
const unifiedC2PRoute = createRoute({
    method: 'post',
    path: '/v1/pagos/c2p',
    tags: ['Gateway Unificado (v1)'],
    summary: 'Procesar pago C2P unificado por código SUDEBAN',
    description: 'Enruta dinámicamente el cobro C2P al adaptador del banco correspondiente (0105 Mercantil, 0134 Banesco) y descuenta el saldo de prueba.',
    request: {
        body: {
            content: {
                'application/json': {
                    schema: UnifiedC2PRequestSchema,
                },
            },
        },
    },
    responses: {
        200: {
            description: 'Pago C2P aprobado',
            content: { 'application/json': { schema: UnifiedPaymentResponseSchema } },
        },
        400: {
            description: 'Pago rechazado por fondos insuficientes o datos inválidos',
            content: { 'application/json': { schema: UnifiedPaymentResponseSchema } },
        },
        403: {
            description: 'Cuenta bloqueada',
            content: { 'application/json': { schema: UnifiedPaymentResponseSchema } },
        },
        404: {
            description: 'Banco no soportado o cliente no encontrado',
            content: {
                'application/json': {
                    schema: z.union([UnifiedPaymentResponseSchema, UnsupportedBankErrorSchema]),
                },
            },
        },
    },
});
const unifiedValidateRoute = createRoute({
    method: 'post',
    path: '/v1/pagos/validar',
    tags: ['Gateway Unificado (v1)'],
    summary: 'Validar pago móvil unificado por código SUDEBAN',
    description: 'Enruta dinámicamente la validación de pago móvil al adaptador del banco seleccionado.',
    request: {
        body: {
            content: {
                'application/json': {
                    schema: UnifiedValidateRequestSchema,
                },
            },
        },
    },
    responses: {
        200: {
            description: 'Validación aprobada',
            content: { 'application/json': { schema: UnifiedPaymentResponseSchema } },
        },
        400: {
            description: 'Fondos insuficientes o error de validación',
            content: { 'application/json': { schema: UnifiedPaymentResponseSchema } },
        },
        403: {
            description: 'Cuenta bloqueada',
            content: { 'application/json': { schema: UnifiedPaymentResponseSchema } },
        },
        404: {
            description: 'Banco no soportado o cliente no encontrado',
            content: {
                'application/json': {
                    schema: z.union([UnifiedPaymentResponseSchema, UnsupportedBankErrorSchema]),
                },
            },
        },
    },
});
export const v1Routes = new OpenAPIHono();
v1Routes.openapi(listBanksRoute, (c) => {
    const bancos = listRegisteredBanks();
    return c.json({ total: bancos.length, bancos }, 200);
});
v1Routes.openapi(unifiedC2PRoute, async (c) => {
    const body = c.req.valid('json');
    const adapter = getBankAdapter(body.bankCode);
    if (!adapter) {
        return c.json({
            ok: false,
            error: `Banco con código SUDEBAN '${body.bankCode}' no está registrado.`,
            supportedBanks: listRegisteredBanks().map((b) => b.code),
        }, 404);
    }
    const result = await adapter.processC2P(body);
    const { httpStatus, ...responsePayload } = result;
    return c.json(responsePayload, httpStatus);
});
v1Routes.openapi(unifiedValidateRoute, async (c) => {
    const body = c.req.valid('json');
    const adapter = getBankAdapter(body.bankCode);
    if (!adapter) {
        return c.json({
            ok: false,
            error: `Banco con código SUDEBAN '${body.bankCode}' no está registrado.`,
            supportedBanks: listRegisteredBanks().map((b) => b.code),
        }, 404);
    }
    const result = await adapter.validatePayment(body);
    const { httpStatus, ...responsePayload } = result;
    return c.json(responsePayload, httpStatus);
});
