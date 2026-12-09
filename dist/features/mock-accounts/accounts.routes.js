import { OpenAPIHono, createRoute, z } from '@hono/zod-openapi';
import { getStorageMode, listAccounts, resetAccounts, } from './accounts.service.js';
import { queryTransactions } from './transactions.service.js';
const MockAccountSchema = z.object({
    id: z.string().openapi({ example: 'mercantil-v12345678' }),
    cedula: z.string().openapi({ example: 'V12345678' }),
    telefono: z.string().openapi({ example: '04141234567' }),
    bancoCodigo: z.enum(['0105', '0134', '0102']).openapi({ example: '0105' }),
    bancoNombre: z.string().openapi({ example: 'Banco Mercantil' }),
    titular: z.string().openapi({ example: 'Carlos Eduardo Mendoza' }),
    saldoInicial: z.number().openapi({ example: 15000 }),
    saldoActual: z.number().openapi({ example: 15000 }),
    estado: z.enum(['ACTIVA', 'BLOQUEADA']).openapi({ example: 'ACTIVA' }),
});
const AccountsListResponseSchema = z.object({
    storage: z.enum(['appwrite', 'memory']).openapi({ example: 'memory' }),
    total: z.number().openapi({ example: 4 }),
    clientes: z.array(MockAccountSchema),
});
const ResetResponseSchema = z.object({
    message: z.string().openapi({ example: 'Saldos de prueba restaurados correctamente.' }),
    storage: z.enum(['appwrite', 'memory']),
    clientes: z.array(MockAccountSchema),
});
const listAccountsRoute = createRoute({
    method: 'get',
    path: '/mock/clientes',
    tags: ['Clientes de Prueba'],
    summary: 'Listar saldos actuales de clientes de prueba',
    description: 'Devuelve el catálogo de clientes bancarios de prueba precargados junto con su saldo disponible actual y estado.',
    responses: {
        200: {
            description: 'Lista de clientes de prueba y sus saldos actuales',
            content: {
                'application/json': {
                    schema: AccountsListResponseSchema,
                },
            },
        },
    },
});
const resetAccountsRoute = createRoute({
    method: 'post',
    path: '/mock/clientes/reset',
    tags: ['Clientes de Prueba'],
    summary: 'Restaurar saldos iniciales de prueba',
    description: 'Reinicia el saldo actual y estado de todos los clientes de prueba a sus valores iniciales.',
    responses: {
        200: {
            description: 'Saldos restaurados',
            content: {
                'application/json': {
                    schema: ResetResponseSchema,
                },
            },
        },
    },
});
const MockTransactionSchema = z.object({
    id: z.string(),
    bancoCodigo: z.string(),
    tipo: z.enum(['c2p', 'vuelto', 'anulacion', 'tdd', 'tdc', 'transferencia']),
    trxType: z.string(),
    paymentMethod: z.string(),
    paymentReference: z.string(),
    authorizationCode: z.string(),
    invoiceNumber: z.string(),
    cedula: z.string(),
    telefono: z.string(),
    originMobileNumber: z.string(),
    cardNumberMasked: z.string(),
    accountNumberMasked: z.string(),
    currency: z.string(),
    amount: z.number(),
    balanceBefore: z.number(),
    balanceAfter: z.number(),
    trxStatus: z.enum(['approved', 'rejected', 'reversed']),
    trxDate: z.string(),
    processingDate: z.string(),
});
const TransactionsListResponseSchema = z.object({
    storage: z.enum(['appwrite', 'memory']),
    total: z.number(),
    transacciones: z.array(MockTransactionSchema),
});
const listTransactionsRoute = createRoute({
    method: 'get',
    path: '/mock/transacciones',
    tags: ['Clientes de Prueba'],
    summary: 'Consultar historial de transacciones (Appwrite / Memoria)',
    description: 'Permite consultar transacciones individuales o filtradas (por banco, tipo, referencia, cédula, teléfono, fecha o estado) para conciliación y dashboards.',
    request: {
        query: z.object({
            bancoCodigo: z.string().optional(),
            tipo: z
                .enum(['c2p', 'vuelto', 'anulacion', 'tdd', 'tdc', 'transferencia'])
                .optional(),
            paymentReference: z.string().optional(),
            cedula: z.string().optional(),
            telefono: z.string().optional(),
            trxDate: z.string().optional(),
            trxStatus: z.enum(['approved', 'rejected', 'reversed']).optional(),
        }),
    },
    responses: {
        200: {
            description: 'Lista de transacciones registradas',
            content: {
                'application/json': {
                    schema: TransactionsListResponseSchema,
                },
            },
        },
    },
});
export const accountsRoutes = new OpenAPIHono();
accountsRoutes.openapi(listAccountsRoute, async (c) => {
    const clientes = await listAccounts();
    return c.json({
        storage: getStorageMode(),
        total: clientes.length,
        clientes,
    }, 200);
});
accountsRoutes.openapi(resetAccountsRoute, async (c) => {
    const clientes = await resetAccounts();
    return c.json({
        message: 'Saldos de prueba restaurados correctamente.',
        storage: getStorageMode(),
        clientes,
    }, 200);
});
accountsRoutes.openapi(listTransactionsRoute, async (c) => {
    const query = c.req.valid('query');
    const transacciones = await queryTransactions(query);
    return c.json({
        storage: getStorageMode(),
        total: transacciones.length,
        transacciones,
    }, 200);
});
