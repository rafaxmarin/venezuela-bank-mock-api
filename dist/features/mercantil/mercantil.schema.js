import { z } from '@hono/zod-openapi';
export const MercantilHeadersSchema = z.object({
    'x-ibm-client-id': z.string().min(1).openapi({
        description: 'Identificador de cliente asignado por el portal de desarrolladores de Banco Mercantil',
        example: 'sandbox-mercantil-client-id',
    }),
});
export const MerchantIdentifySchema = z.object({
    integratorId: z.union([z.number(), z.string()]).openapi({ example: 1 }),
    merchantId: z.union([z.number(), z.string()]).openapi({ example: 150332 }),
    terminalId: z.string().openapi({ example: 'TERM001' }),
});
export const ClientIdentifySchema = z.object({
    ipaddress: z.string().optional().default('127.0.0.1').openapi({ example: '190.120.10.5' }),
    browser_agent: z.string().optional().default('Mozilla/5.0').openapi({ example: 'Chrome 120.0' }),
    mobile: z
        .object({
        manufacturer: z.string().optional(),
        model: z.string().optional(),
        os_version: z.string().optional(),
        location: z
            .object({
            lat: z.number().optional(),
            lng: z.number().optional(),
        })
            .optional(),
    })
        .optional(),
});
export const MercantilC2PRequestSchema = z.object({
    merchant_identify: MerchantIdentifySchema,
    client_identify: ClientIdentifySchema,
    transaction_c2p: z.object({
        amount: z.number().positive().openapi({ example: 250.5 }),
        currency: z.string().default('ves').openapi({ example: 'ves' }),
        destination_bank_id: z.union([z.number(), z.string()]).default(105).openapi({ example: 105 }),
        destination_id: z.string().min(4).openapi({
            description: 'Cédula del pagador (texto plano o cifrado AES-128-ECB Base64)',
            example: 'V12345678',
        }),
        origin_mobile_number: z.string().optional().openapi({
            description: 'Teléfono origen del comercio o pagador (texto plano o cifrado AES-128-ECB Base64)',
            example: '04141234567',
        }),
        destination_mobile_number: z.string().min(7).openapi({
            description: 'Teléfono afiliado a Pago Móvil del pagador (texto plano o cifrado AES-128-ECB Base64)',
            example: '04141234567',
        }),
        payment_reference: z.string().optional().openapi({ example: '0000123456' }),
        twofactor_auth: z.string().optional().openapi({
            description: 'Clave temporal OTP C2P (texto plano o cifrado AES-128-ECB Base64)',
            example: '12345678',
        }),
    }),
});
export const MercantilSearchRequestSchema = z.object({
    merchant_identify: MerchantIdentifySchema,
    client_identify: ClientIdentifySchema,
    search_by: z.object({
        amount: z.number().positive().openapi({ example: 250.5 }),
        currency: z.string().default('ves').openapi({ example: 'ves' }),
        destination_mobile_number: z.string().min(7).openapi({ example: '04141234567' }),
        origin_mobile_number: z.string().optional().openapi({ example: '04141234567' }),
        payment_reference: z.string().optional().openapi({ example: '98765432' }),
        trx_date: z.string().optional().openapi({ example: '2026-12-07' }),
    }),
});
export const MercantilErrorItemSchema = z.object({
    error_code: z.string().openapi({ example: '51' }),
    description: z.string().openapi({ example: 'Fondos insuficientes' }),
});
export const MercantilC2PSuccessResponseSchema = z.object({
    processing_date: z.string(),
    merchant_identify: MerchantIdentifySchema,
    transaction_c2p_response: z.object({
        trx_status: z.literal('approved'),
        payment_reference: z.string(),
        authorization_code: z.string(),
        amount: z.number(),
        currency: z.string(),
        destination_id: z.string(),
        remaining_balance: z.number(),
        decrypted_fields: z.boolean(),
    }),
});
export const MercantilErrorResponseSchema = z.object({
    processing_date: z.string(),
    merchant_identify: MerchantIdentifySchema.optional(),
    error_list: z.array(MercantilErrorItemSchema),
});
export const MercantilSearchSuccessResponseSchema = z.object({
    processing_date: z.string(),
    merchant_identify: MerchantIdentifySchema,
    search_list: z.array(z.object({
        trx_status: z.enum(['approved', 'rejected']),
        payment_reference: z.string(),
        amount: z.number(),
        currency: z.string(),
        trx_date: z.string(),
        destination_mobile_number: z.string(),
        account_status: z.enum(['ACTIVA', 'BLOQUEADA']),
    })),
});
export const MercantilEncryptToolRequestSchema = z.object({
    action: z.enum(['encrypt', 'decrypt']).default('encrypt'),
    text: z.string().min(1).openapi({ example: 'V12345678' }),
    secret_key: z.string().optional().openapi({
        description: 'Opcional. Por defecto usa MERCANTIL_SECRET_KEY del entorno.',
    }),
});
export const MercantilEncryptToolResponseSchema = z.object({
    action: z.enum(['encrypt', 'decrypt']),
    algorithm: z.literal('AES-128-ECB/PKCS5Padding'),
    encoding: z.literal('base64'),
    input: z.string(),
    output: z.string(),
});
