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
export const MercantilScpRequestSchema = z.object({
    merchant_identify: MerchantIdentifySchema,
    client_identify: ClientIdentifySchema,
    transaction_scpInfo: z.object({
        destination_id: z.string().min(4).openapi({
            description: 'Cédula del cliente (texto plano o cifrado AES-128-ECB Base64)',
            example: 'V12345678',
        }),
        destination_mobile_number: z.string().min(7).openapi({
            description: 'Teléfono afiliado a Pago Móvil (texto plano o cifrado AES-128-ECB Base64)',
            example: '04141234567',
        }),
    }),
});
export const MercantilScpSuccessResponseSchema = z.object({
    processing_date: z.string(),
    merchant_identify: MerchantIdentifySchema,
    transaction_scp_response: z.object({
        trx_status: z.literal('approved'),
        twofactor_auth: z.string(),
        destination_id: z.string(),
        destination_mobile_number: z.string(),
        expires_in_seconds: z.number(),
        decrypted_fields: z.boolean(),
    }),
});
export const MercantilC2PRequestSchema = z.object({
    merchant_identify: MerchantIdentifySchema,
    client_identify: ClientIdentifySchema,
    transaction_c2p: z.object({
        amount: z.number().positive().openapi({ example: 250.5 }),
        currency: z.string().default('ves').openapi({ example: 'ves' }),
        destination_bank_id: z.union([z.number(), z.string()]).default(105).openapi({ example: 105 }),
        destination_id: z.string().min(4).openapi({
            description: 'Cédula del pagador/beneficiario (texto plano o cifrado AES-128-ECB Base64)',
            example: 'V12345678',
        }),
        origin_mobile_number: z.string().optional().openapi({
            description: 'Teléfono origen del comercio o pagador (texto plano o cifrado AES-128-ECB Base64)',
            example: '04141234567',
        }),
        destination_mobile_number: z.string().min(7).openapi({
            description: 'Teléfono afiliado a Pago Móvil (texto plano o cifrado AES-128-ECB Base64)',
            example: '04141234567',
        }),
        payment_reference: z.string().optional().openapi({
            description: 'Referencia de la transacción (requerida para trx_type = "anulacion")',
            example: '0000123456',
        }),
        trx_type: z
            .enum(['compra', 'anulacion', 'vuelto'])
            .optional()
            .default('compra')
            .openapi({ example: 'compra' }),
        payment_method: z
            .enum(['c2p', 'p2p'])
            .optional()
            .default('c2p')
            .openapi({ example: 'c2p' }),
        invoice_number: z.string().optional().openapi({ example: 'FAC-1001' }),
        twofactor_auth: z.string().optional().openapi({
            description: 'Clave temporal OTP C2P (solo para compra, texto plano o cifrado AES-128-ECB Base64)',
            example: '00001111',
        }),
    }),
});
export const MercantilSearchRequestSchema = z.object({
    merchant_identify: MerchantIdentifySchema,
    client_identify: ClientIdentifySchema,
    search_by: z.object({
        amount: z.number().positive().optional().openapi({ example: 250.5 }),
        currency: z.string().default('ves').openapi({ example: 'ves' }),
        destination_mobile_number: z.string().min(7).openapi({ example: '04141234567' }),
        origin_mobile_number: z.string().optional().openapi({ example: '04141234567' }),
        payment_reference: z.string().optional().openapi({ example: '98765432' }),
        trx_date: z.string().optional().openapi({ example: '2026-12-08' }),
    }),
});
export const MercantilGetAuthRequestSchema = z.object({
    merchant_identify: MerchantIdentifySchema,
    client_identify: ClientIdentifySchema,
    transaction_authInfo: z.object({
        trx_type: z.literal('solaut').optional().default('solaut').openapi({ example: 'solaut' }),
        payment_method: z.enum(['tdd', 'tdc']).optional().default('tdd').openapi({ example: 'tdd' }),
        customer_id: z.string().min(4).openapi({
            description: 'Cédula del tarjetahabiente (texto plano o cifrado AES-128-ECB Base64)',
            example: 'V12345678',
        }),
        card_number: z.string().min(8).openapi({
            description: 'Número de tarjeta (texto plano o cifrado AES-128-ECB Base64)',
            example: '5018123456789012',
        }),
    }),
});
export const MercantilGetAuthSuccessResponseSchema = z.object({
    processing_date: z.string(),
    merchant_identify: MerchantIdentifySchema,
    authentication_info: z.object({
        trx_status: z.literal('approved'),
        trx_type: z.string(),
        payment_method: z.string(),
        authorization_code: z.string(),
        twofactor_auth: z.string(),
        card_number_masked: z.string(),
        customer_id: z.string(),
    }),
});
export const MercantilCardPayRequestSchema = z.object({
    merchant_identify: MerchantIdentifySchema,
    client_identify: ClientIdentifySchema,
    transaction: z.object({
        trx_type: z.literal('compra').optional().default('compra').openapi({ example: 'compra' }),
        payment_method: z.enum(['tdd', 'tdc']).openapi({ example: 'tdd' }),
        customer_id: z.string().min(4).openapi({ example: 'V12345678' }),
        card_number: z.string().min(8).openapi({ example: '5018123456789012' }),
        expiration_date: z.string().min(4).openapi({ example: '2028/12' }),
        cvv: z.string().min(3).openapi({ example: '123' }),
        currency: z.string().optional().default('ves').openapi({ example: 'ves' }),
        amount: z.number().positive().openapi({ example: 180.0 }),
        invoice_number: z.string().optional().openapi({ example: 'FAC-2001' }),
        account_type: z.enum(['CA', 'CC']).optional().openapi({
            description: 'Requerido para TDD: CA (Ahorro) o CC (Corriente)',
            example: 'CC',
        }),
        twofactor_auth: z.string().optional().openapi({
            description: 'OTP obtenido en getauth (para TDD)',
            example: '00001111',
        }),
    }),
});
export const MercantilCardPaySuccessResponseSchema = z.object({
    processing_date: z.string(),
    merchant_identify: MerchantIdentifySchema,
    transaction_response: z.object({
        trx_status: z.literal('approved'),
        trx_type: z.string(),
        payment_method: z.enum(['tdd', 'tdc']),
        payment_reference: z.string(),
        authorization_code: z.string(),
        invoice_number: z.string(),
        amount: z.number(),
        currency: z.string(),
        card_number_masked: z.string(),
        customer_id: z.string(),
        remaining_balance: z.number(),
        decrypted_fields: z.boolean(),
    }),
});
export const MercantilCardSearchRequestSchema = z.object({
    merchant_identify: MerchantIdentifySchema,
    client_identify: ClientIdentifySchema,
    search_by: z.object({
        search_criteria: z.string().optional().default('all').openapi({ example: 'all' }),
        procesing_date: z.string().optional().openapi({ example: '2026-12-08' }),
        invoice_number: z.string().optional().openapi({ example: 'FAC-2001' }),
        payment_reference: z.string().optional().openapi({ example: '1234567890' }),
    }),
});
export const MercantilCardSearchSuccessResponseSchema = z.object({
    processing_date: z.string(),
    merchant_identify: MerchantIdentifySchema,
    search_list: z.array(z.object({
        trx_status: z.enum(['approved', 'rejected', 'reversed']),
        payment_method: z.string(),
        payment_reference: z.string(),
        authorization_code: z.string(),
        invoice_number: z.string(),
        amount: z.number(),
        currency: z.string(),
        procesing_date: z.string(),
        card_number_masked: z.string(),
        customer_id: z.string(),
    })),
});
export const MercantilTransferSearchRequestSchema = z.object({
    merchantIdentify: MerchantIdentifySchema,
    clientIdentify: z.object({
        ipAddress: z.string().optional().default('127.0.0.1'),
        browserAgent: z.string().optional().default('Chrome 18.1.3'),
        mobile: z
            .object({
            manufacturer: z.string().optional(),
        })
            .optional(),
    }),
    transferSearchBy: z.object({
        account: z.string().min(4).openapi({
            description: 'Número de cuenta (texto plano o cifrado AES-128-ECB Base64)',
            example: '01050012345678901234',
        }),
        issuerCustomerId: z.string().min(4).openapi({
            description: 'Cédula del emisor (texto plano o cifrado AES-128-ECB Base64)',
            example: 'V12345678',
        }),
        trxDate: z.string().optional().openapi({ example: '2026-12-08' }),
        issuerBankId: z.union([z.number(), z.string()]).optional().openapi({ example: 105 }),
        transactionType: z.union([z.number(), z.string()]).optional().openapi({ example: 1 }),
        paymentReference: z.string().optional().openapi({ example: '1234567890' }),
        amount: z.number().positive().optional().openapi({ example: 500.0 }),
    }),
});
export const MercantilTransferSearchSuccessResponseSchema = z.object({
    processingDate: z.string(),
    merchantIdentify: MerchantIdentifySchema,
    transferSearchList: z.array(z.object({
        trxStatus: z.enum(['approved', 'rejected', 'reversed']),
        paymentReference: z.string(),
        issuerCustomerId: z.string(),
        accountMasked: z.string(),
        amount: z.number(),
        currency: z.string(),
        trxDate: z.string(),
    })),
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
        trx_type: z.enum(['compra', 'anulacion', 'vuelto']),
        payment_method: z.enum(['c2p', 'p2p']),
        payment_reference: z.string(),
        authorization_code: z.string(),
        invoice_number: z.string(),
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
        trx_status: z.enum(['approved', 'rejected', 'reversed']),
        trx_type: z.string(),
        payment_method: z.string(),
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
