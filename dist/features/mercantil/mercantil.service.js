import crypto from 'node:crypto';
import { debitAccount, findAccount, } from '../mock-accounts/accounts.service.js';
import { tryDecryptMercantil } from './mercantil.crypto.js';
function generateNumericRef(length = 8) {
    const min = 10 ** (length - 1);
    const max = 10 ** length - 1;
    return String(crypto.randomInt(min, max));
}
function nowIso() {
    return new Date().toISOString();
}
export function validateMercantilClientId(clientId) {
    if (!clientId || !clientId.trim()) {
        return false;
    }
    const configured = process.env.MERCANTIL_CLIENT_ID?.trim();
    if (configured) {
        return clientId.trim() === configured;
    }
    return true;
}
export async function processMercantilC2P(payload) {
    const trx = payload.transaction_c2p;
    const cedulaResult = tryDecryptMercantil(trx.destination_id);
    const destPhoneResult = tryDecryptMercantil(trx.destination_mobile_number);
    const originPhoneResult = trx.origin_mobile_number
        ? tryDecryptMercantil(trx.origin_mobile_number)
        : { value: '', wasEncrypted: false };
    if (trx.twofactor_auth) {
        tryDecryptMercantil(trx.twofactor_auth);
    }
    const decryptedFields = cedulaResult.wasEncrypted ||
        destPhoneResult.wasEncrypted ||
        originPhoneResult.wasEncrypted;
    const debitResult = await debitAccount({
        bancoCodigo: '0105',
        cedula: cedulaResult.value,
        telefono: destPhoneResult.value || originPhoneResult.value,
        amount: trx.amount,
    });
    if (!debitResult.ok) {
        if (debitResult.reason === 'NOT_FOUND') {
            return {
                httpStatus: 404,
                bankStatusCode: '14',
                body: {
                    processing_date: nowIso(),
                    merchant_identify: payload.merchant_identify,
                    error_list: [
                        {
                            error_code: '14',
                            description: 'Cliente o tarjeta inválida / no encontrada',
                        },
                    ],
                },
            };
        }
        if (debitResult.reason === 'BLOCKED') {
            return {
                httpStatus: 403,
                bankStatusCode: '62',
                body: {
                    processing_date: nowIso(),
                    merchant_identify: payload.merchant_identify,
                    error_list: [
                        {
                            error_code: '62',
                            description: 'Cuenta restringida o bloqueada',
                        },
                    ],
                },
            };
        }
        if (debitResult.reason === 'INSUFFICIENT_FUNDS') {
            return {
                httpStatus: 400,
                bankStatusCode: '51',
                body: {
                    processing_date: nowIso(),
                    merchant_identify: payload.merchant_identify,
                    error_list: [
                        {
                            error_code: '51',
                            description: 'Fondos insuficientes',
                        },
                    ],
                },
            };
        }
        return {
            httpStatus: 400,
            bankStatusCode: '13',
            body: {
                processing_date: nowIso(),
                merchant_identify: payload.merchant_identify,
                error_list: [
                    {
                        error_code: '13',
                        description: 'Monto inválido para la transacción',
                    },
                ],
            },
        };
    }
    const paymentReference = trx.payment_reference?.trim() || generateNumericRef(10);
    const authorizationCode = generateNumericRef(6);
    return {
        httpStatus: 200,
        bankStatusCode: '00',
        reference: paymentReference,
        remainingBalance: debitResult.newBalance,
        body: {
            processing_date: nowIso(),
            merchant_identify: payload.merchant_identify,
            transaction_c2p_response: {
                trx_status: 'approved',
                payment_reference: paymentReference,
                authorization_code: authorizationCode,
                amount: trx.amount,
                currency: trx.currency.toUpperCase(),
                destination_id: debitResult.account.cedula,
                remaining_balance: debitResult.newBalance,
                decrypted_fields: decryptedFields,
            },
        },
    };
}
export async function searchMercantilMobilePayment(payload) {
    const phone = tryDecryptMercantil(payload.search_by.destination_mobile_number).value;
    const account = await findAccount({
        bancoCodigo: '0105',
        telefono: phone,
    });
    if (!account) {
        return {
            httpStatus: 404,
            bankStatusCode: '14',
            body: {
                processing_date: nowIso(),
                merchant_identify: payload.merchant_identify,
                error_list: [
                    {
                        error_code: '14',
                        description: 'Transacción o cliente no encontrado en Banco Mercantil',
                    },
                ],
            },
        };
    }
    const paymentReference = payload.search_by.payment_reference?.trim() || generateNumericRef(8);
    return {
        httpStatus: 200,
        bankStatusCode: '00',
        reference: paymentReference,
        remainingBalance: account.saldoActual,
        body: {
            processing_date: nowIso(),
            merchant_identify: payload.merchant_identify,
            search_list: [
                {
                    trx_status: account.estado === 'ACTIVA' ? 'approved' : 'rejected',
                    payment_reference: paymentReference,
                    amount: payload.search_by.amount,
                    currency: payload.search_by.currency.toUpperCase(),
                    trx_date: payload.search_by.trx_date || nowIso().slice(0, 10),
                    destination_mobile_number: account.telefono,
                    account_status: account.estado,
                },
            ],
        },
    };
}
export const mercantilBankAdapter = {
    code: '0105',
    name: 'Banco Mercantil',
    shortName: 'Mercantil',
    supportsC2P: true,
    supportsValidate: true,
    sandboxEndpoints: [
        'POST /api/mercantil-banco/sandbox/v1/payment/c2p',
        'POST /api/mercantil-banco/sandbox/v1/mobile-payment/search',
        'POST /api/mercantil-banco/sandbox/tools/encrypt',
    ],
    async processC2P(req) {
        const result = await processMercantilC2P({
            merchant_identify: {
                integratorId: 1,
                merchantId: req.merchantId || '150332',
                terminalId: req.terminalId || 'TERM001',
            },
            client_identify: {
                ipaddress: '127.0.0.1',
                browser_agent: 'Unified-V1-Gateway',
            },
            transaction_c2p: {
                amount: req.amount,
                currency: 'ves',
                destination_bank_id: 105,
                destination_id: req.cedula,
                origin_mobile_number: req.telefono,
                destination_mobile_number: req.telefono,
                twofactor_auth: req.otp || '12345678',
            },
        });
        const isApproved = result.httpStatus === 200;
        const errorList = result.body.error_list;
        return {
            ok: isApproved,
            httpStatus: result.httpStatus === 401 ? 400 : result.httpStatus,
            bankCode: '0105',
            bankName: 'Banco Mercantil',
            status: isApproved ? 'APPROVED' : 'REJECTED',
            bankStatusCode: result.bankStatusCode,
            message: isApproved
                ? 'Pago C2P aprobado por Banco Mercantil'
                : errorList?.[0]?.description || 'Transacción rechazada por Banco Mercantil',
            reference: result.reference,
            amount: req.amount,
            remainingBalance: result.remainingBalance,
            rawBankResponse: result.body,
        };
    },
    async validatePayment(req) {
        const result = await searchMercantilMobilePayment({
            merchant_identify: {
                integratorId: 1,
                merchantId: '150332',
                terminalId: 'TERM001',
            },
            client_identify: {
                ipaddress: '127.0.0.1',
                browser_agent: 'Unified-V1-Gateway',
            },
            search_by: {
                amount: req.amount ?? 100,
                currency: 'ves',
                destination_mobile_number: req.telefono,
                payment_reference: req.reference,
            },
        });
        const isApproved = result.httpStatus === 200;
        const errorList = result.body.error_list;
        return {
            ok: isApproved,
            httpStatus: result.httpStatus === 401 ? 400 : result.httpStatus,
            bankCode: '0105',
            bankName: 'Banco Mercantil',
            status: isApproved ? 'APPROVED' : 'REJECTED',
            bankStatusCode: result.bankStatusCode,
            message: isApproved
                ? 'Validación exitosa en Banco Mercantil'
                : errorList?.[0]?.description || 'No encontrado en Banco Mercantil',
            reference: result.reference,
            amount: req.amount,
            remainingBalance: result.remainingBalance,
            rawBankResponse: result.body,
        };
    },
};
