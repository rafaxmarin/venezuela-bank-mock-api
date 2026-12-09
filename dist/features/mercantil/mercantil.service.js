import crypto from 'node:crypto';
import { creditAccount, debitAccount, findAccount, } from '../mock-accounts/accounts.service.js';
import { markTransactionReversed, maskNumber, queryTransactions, recordTransaction, } from '../mock-accounts/transactions.service.js';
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
function mercantilError(httpStatus, errorCode, description, merchantIdentify) {
    return {
        httpStatus,
        bankStatusCode: errorCode,
        body: {
            processing_date: nowIso(),
            merchant_identify: merchantIdentify,
            error_list: [{ error_code: errorCode, description }],
        },
    };
}
function mapAccountFailureToMercantilError(reason, merchantIdentify) {
    if (reason === 'NOT_FOUND') {
        return mercantilError(404, '14', 'Cliente o tarjeta inválida / no encontrada', merchantIdentify);
    }
    if (reason === 'BLOCKED') {
        return mercantilError(403, '62', 'Cuenta restringida o bloqueada', merchantIdentify);
    }
    if (reason === 'INSUFFICIENT_FUNDS') {
        return mercantilError(400, '51', 'Fondos insuficientes', merchantIdentify);
    }
    return mercantilError(400, '13', 'Monto inválido para la transacción', merchantIdentify);
}
export async function processMercantilScp(payload) {
    const cedulaResult = tryDecryptMercantil(payload.transaction_scpInfo.destination_id);
    const phoneResult = tryDecryptMercantil(payload.transaction_scpInfo.destination_mobile_number);
    const account = await findAccount({
        bancoCodigo: '0105',
        cedula: cedulaResult.value,
        telefono: phoneResult.value,
    });
    if (!account) {
        return mercantilError(404, '14', 'Cliente no encontrado en Banco Mercantil', payload.merchant_identify);
    }
    if (account.estado === 'BLOQUEADA') {
        return mercantilError(403, '62', 'Cuenta restringida o bloqueada', payload.merchant_identify);
    }
    const otpCode = generateNumericRef(8);
    return {
        httpStatus: 200,
        bankStatusCode: '00',
        body: {
            processing_date: nowIso(),
            merchant_identify: payload.merchant_identify,
            transaction_scp_response: {
                trx_status: 'approved',
                twofactor_auth: otpCode,
                destination_id: account.cedula,
                destination_mobile_number: account.telefono,
                expires_in_seconds: 300,
                decrypted_fields: cedulaResult.wasEncrypted || phoneResult.wasEncrypted,
            },
        },
    };
}
export async function processMercantilC2P(payload) {
    const trx = payload.transaction_c2p;
    const trxType = trx.trx_type ?? 'compra';
    const paymentMethod = trx.payment_method ?? (trxType === 'vuelto' ? 'p2p' : 'c2p');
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
    if (trxType === 'anulacion') {
        const refToReverse = trx.payment_reference?.trim();
        if (!refToReverse) {
            return mercantilError(400, '12', 'payment_reference es requerido para anulacion', payload.merchant_identify);
        }
        const matches = await queryTransactions({
            bancoCodigo: '0105',
            paymentReference: refToReverse,
        });
        const original = matches.find((t) => t.tipo === 'c2p');
        if (!original) {
            return mercantilError(404, '14', 'Transacción original C2P no encontrada para anular', payload.merchant_identify);
        }
        if (original.trxStatus === 'reversed') {
            return mercantilError(400, '12', 'La transacción ya fue anulada previamente', payload.merchant_identify);
        }
        const creditResult = await creditAccount({
            bancoCodigo: '0105',
            cedula: cedulaResult.value || original.cedula,
            telefono: destPhoneResult.value || original.telefono,
            amount: original.amount,
        });
        if (!creditResult.ok) {
            return mapAccountFailureToMercantilError(creditResult.reason, payload.merchant_identify);
        }
        await markTransactionReversed(original.id);
        const authorizationCode = generateNumericRef(6);
        const revRef = generateNumericRef(10);
        await recordTransaction({
            bancoCodigo: '0105',
            tipo: 'anulacion',
            trxType: 'anulacion',
            paymentMethod,
            paymentReference: revRef,
            authorizationCode,
            invoiceNumber: trx.invoice_number || original.invoiceNumber,
            cedula: creditResult.account.cedula,
            telefono: creditResult.account.telefono,
            originMobileNumber: originPhoneResult.value,
            currency: trx.currency,
            amount: original.amount,
            balanceBefore: creditResult.previousBalance,
            balanceAfter: creditResult.newBalance,
            trxStatus: 'approved',
        });
        return {
            httpStatus: 200,
            bankStatusCode: '00',
            reference: revRef,
            remainingBalance: creditResult.newBalance,
            body: {
                processing_date: nowIso(),
                merchant_identify: payload.merchant_identify,
                transaction_c2p_response: {
                    trx_status: 'approved',
                    trx_type: 'anulacion',
                    payment_method: paymentMethod,
                    payment_reference: revRef,
                    authorization_code: authorizationCode,
                    invoice_number: trx.invoice_number || original.invoiceNumber,
                    amount: original.amount,
                    currency: trx.currency.toUpperCase(),
                    destination_id: creditResult.account.cedula,
                    remaining_balance: creditResult.newBalance,
                    decrypted_fields: decryptedFields,
                },
            },
        };
    }
    const balanceResult = trxType === 'vuelto'
        ? await creditAccount({
            bancoCodigo: '0105',
            cedula: cedulaResult.value,
            telefono: destPhoneResult.value || originPhoneResult.value,
            amount: trx.amount,
        })
        : await debitAccount({
            bancoCodigo: '0105',
            cedula: cedulaResult.value,
            telefono: destPhoneResult.value || originPhoneResult.value,
            amount: trx.amount,
        });
    if (!balanceResult.ok) {
        return mapAccountFailureToMercantilError(balanceResult.reason, payload.merchant_identify);
    }
    const paymentReference = trx.payment_reference?.trim() || generateNumericRef(10);
    const authorizationCode = generateNumericRef(6);
    const invoiceNumber = trx.invoice_number || '';
    await recordTransaction({
        bancoCodigo: '0105',
        tipo: trxType === 'vuelto' ? 'vuelto' : 'c2p',
        trxType,
        paymentMethod,
        paymentReference,
        authorizationCode,
        invoiceNumber,
        cedula: balanceResult.account.cedula,
        telefono: balanceResult.account.telefono,
        originMobileNumber: originPhoneResult.value,
        currency: trx.currency,
        amount: trx.amount,
        balanceBefore: balanceResult.previousBalance,
        balanceAfter: balanceResult.newBalance,
        trxStatus: 'approved',
    });
    return {
        httpStatus: 200,
        bankStatusCode: '00',
        reference: paymentReference,
        remainingBalance: balanceResult.newBalance,
        body: {
            processing_date: nowIso(),
            merchant_identify: payload.merchant_identify,
            transaction_c2p_response: {
                trx_status: 'approved',
                trx_type: trxType,
                payment_method: paymentMethod,
                payment_reference: paymentReference,
                authorization_code: authorizationCode,
                invoice_number: invoiceNumber,
                amount: trx.amount,
                currency: trx.currency.toUpperCase(),
                destination_id: balanceResult.account.cedula,
                remaining_balance: balanceResult.newBalance,
                decrypted_fields: decryptedFields,
            },
        },
    };
}
export async function processMercantilGetAuth(payload) {
    const cedulaResult = tryDecryptMercantil(payload.transaction_authInfo.customer_id);
    const cardResult = tryDecryptMercantil(payload.transaction_authInfo.card_number);
    const account = await findAccount({
        bancoCodigo: '0105',
        cedula: cedulaResult.value,
    });
    if (!account) {
        return mercantilError(404, '14', 'Tarjetahabiente no encontrado en Banco Mercantil', payload.merchant_identify);
    }
    if (account.estado === 'BLOQUEADA') {
        return mercantilError(403, '62', 'Tarjeta o cuenta bloqueada', payload.merchant_identify);
    }
    const authorizationCode = generateNumericRef(6);
    return {
        httpStatus: 200,
        bankStatusCode: '00',
        body: {
            processing_date: nowIso(),
            merchant_identify: payload.merchant_identify,
            authentication_info: {
                trx_status: 'approved',
                trx_type: payload.transaction_authInfo.trx_type,
                payment_method: payload.transaction_authInfo.payment_method,
                authorization_code: authorizationCode,
                twofactor_auth: '00001111',
                card_number_masked: maskNumber(cardResult.value),
                customer_id: account.cedula,
            },
        },
    };
}
export async function processMercantilCardPay(payload) {
    const trx = payload.transaction;
    const cedulaResult = tryDecryptMercantil(trx.customer_id);
    const cardResult = tryDecryptMercantil(trx.card_number);
    const cvvResult = tryDecryptMercantil(trx.cvv);
    const otpResult = trx.twofactor_auth
        ? tryDecryptMercantil(trx.twofactor_auth)
        : { value: '', wasEncrypted: false };
    const decryptedFields = cedulaResult.wasEncrypted ||
        cardResult.wasEncrypted ||
        cvvResult.wasEncrypted ||
        otpResult.wasEncrypted;
    const debitResult = await debitAccount({
        bancoCodigo: '0105',
        cedula: cedulaResult.value,
        amount: trx.amount,
    });
    if (!debitResult.ok) {
        return mapAccountFailureToMercantilError(debitResult.reason, payload.merchant_identify);
    }
    const paymentReference = generateNumericRef(10);
    const authorizationCode = generateNumericRef(6);
    const invoiceNumber = trx.invoice_number || `FAC-${generateNumericRef(5)}`;
    const cardMasked = maskNumber(cardResult.value);
    await recordTransaction({
        bancoCodigo: '0105',
        tipo: trx.payment_method,
        trxType: trx.trx_type,
        paymentMethod: trx.payment_method,
        paymentReference,
        authorizationCode,
        invoiceNumber,
        cedula: debitResult.account.cedula,
        telefono: debitResult.account.telefono,
        cardNumberMasked: cardMasked,
        currency: trx.currency,
        amount: trx.amount,
        balanceBefore: debitResult.previousBalance,
        balanceAfter: debitResult.newBalance,
        trxStatus: 'approved',
    });
    return {
        httpStatus: 200,
        bankStatusCode: '00',
        reference: paymentReference,
        remainingBalance: debitResult.newBalance,
        body: {
            processing_date: nowIso(),
            merchant_identify: payload.merchant_identify,
            transaction_response: {
                trx_status: 'approved',
                trx_type: trx.trx_type,
                payment_method: trx.payment_method,
                payment_reference: paymentReference,
                authorization_code: authorizationCode,
                invoice_number: invoiceNumber,
                amount: trx.amount,
                currency: trx.currency.toUpperCase(),
                card_number_masked: cardMasked,
                customer_id: debitResult.account.cedula,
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
    const realMatches = await queryTransactions({
        bancoCodigo: '0105',
        paymentMethods: ['c2p', 'p2p'],
        telefono: account?.telefono || phone,
        paymentReference: payload.search_by.payment_reference?.trim() || undefined,
        trxDate: payload.search_by.trx_date?.trim() || undefined,
        amount: payload.search_by.amount,
    });
    if (realMatches.length > 0) {
        return {
            httpStatus: 200,
            bankStatusCode: '00',
            reference: realMatches[0].paymentReference,
            remainingBalance: account?.saldoActual,
            body: {
                processing_date: nowIso(),
                merchant_identify: payload.merchant_identify,
                search_list: realMatches.map((tx) => ({
                    trx_status: tx.trxStatus,
                    trx_type: tx.trxType,
                    payment_method: tx.paymentMethod,
                    payment_reference: tx.paymentReference,
                    amount: tx.amount,
                    currency: tx.currency.toUpperCase(),
                    trx_date: tx.trxDate,
                    destination_mobile_number: tx.telefono,
                    account_status: account?.estado || 'ACTIVA',
                })),
            },
        };
    }
    if (!account) {
        return mercantilError(404, '14', 'Transacción o cliente no encontrado en Banco Mercantil', payload.merchant_identify);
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
                    trx_type: 'compra',
                    payment_method: 'c2p',
                    payment_reference: paymentReference,
                    amount: payload.search_by.amount ?? 0,
                    currency: payload.search_by.currency.toUpperCase(),
                    trx_date: payload.search_by.trx_date || nowIso().slice(0, 10),
                    destination_mobile_number: account.telefono,
                    account_status: account.estado,
                },
            ],
        },
    };
}
export async function searchMercantilCardPayments(payload) {
    const { procesing_date, invoice_number, payment_reference } = payload.search_by;
    const allCardTxs = await queryTransactions({
        bancoCodigo: '0105',
        paymentMethods: ['tdd', 'tdc'],
        trxDate: procesing_date?.trim() || undefined,
        invoiceNumber: invoice_number?.trim() || undefined,
        paymentReference: payment_reference?.trim() || undefined,
    });
    return {
        httpStatus: 200,
        bankStatusCode: '00',
        body: {
            processing_date: nowIso(),
            merchant_identify: payload.merchant_identify,
            search_list: allCardTxs.map((tx) => ({
                trx_status: tx.trxStatus,
                payment_method: tx.paymentMethod,
                payment_reference: tx.paymentReference,
                authorization_code: tx.authorizationCode,
                invoice_number: tx.invoiceNumber,
                amount: tx.amount,
                currency: tx.currency.toUpperCase(),
                procesing_date: tx.trxDate,
                card_number_masked: tx.cardNumberMasked,
                customer_id: tx.cedula,
            })),
        },
    };
}
export async function searchMercantilTransfers(payload) {
    const { account, issuerCustomerId, trxDate, paymentReference, amount } = payload.transferSearchBy;
    const cedula = tryDecryptMercantil(issuerCustomerId).value;
    const accountDecrypted = tryDecryptMercantil(account).value;
    const foundAccount = await findAccount({
        bancoCodigo: '0105',
        cedula,
    });
    if (!foundAccount) {
        return {
            httpStatus: 404,
            bankStatusCode: '14',
            body: {
                processingDate: nowIso(),
                merchantIdentify: payload.merchantIdentify,
                error_list: [
                    {
                        error_code: '14',
                        description: 'Cliente o cuenta emisora no encontrada en Banco Mercantil',
                    },
                ],
            },
        };
    }
    const matches = await queryTransactions({
        bancoCodigo: '0105',
        tipo: 'transferencia',
        cedula: foundAccount.cedula,
        trxDate: trxDate?.trim() || undefined,
        paymentReference: paymentReference?.trim() || undefined,
        amount,
    });
    return {
        httpStatus: 200,
        bankStatusCode: '00',
        body: {
            processingDate: nowIso(),
            merchantIdentify: payload.merchantIdentify,
            transferSearchList: matches.map((tx) => ({
                trxStatus: tx.trxStatus,
                paymentReference: tx.paymentReference,
                issuerCustomerId: tx.cedula,
                accountMasked: tx.accountNumberMasked || maskNumber(accountDecrypted),
                amount: tx.amount,
                currency: tx.currency.toUpperCase(),
                trxDate: tx.trxDate,
            })),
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
        'POST /api/mercantil-banco/sandbox/v1/mobile-payment/scp',
        'POST /api/mercantil-banco/sandbox/v1/payment/c2p',
        'POST /api/mercantil-banco/sandbox/v1/mobile-payment/search',
        'POST /api/mercantil-banco/sandbox/v1/payment/getauth',
        'POST /api/mercantil-banco/sandbox/v1/payment/pay',
        'POST /api/mercantil-banco/sandbox/v1/payment/search',
        'POST /api/mercantil-banco/sandbox/v1/payment/transfer-search',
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
                trx_type: 'compra',
                payment_method: 'c2p',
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
