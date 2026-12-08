import crypto from 'node:crypto';
import { debitAccount, findAccount, } from '../mock-accounts/accounts.service.js';
function generateBdvReference() {
    return String(crypto.randomInt(100000000, 999999999));
}
export async function validarPagoBdv(payload) {
    const fechaOperacion = new Date().toISOString();
    const account = await findAccount({
        bancoCodigo: '0102',
        cedula: payload.cedulaPagador,
        telefono: payload.telefonoPagador,
    });
    if (!account) {
        return {
            httpStatus: 404,
            body: {
                code: '1014',
                status: 'REJECTED',
                message: 'Cliente o transacción no encontrada en Banco de Venezuela',
                data: {
                    referencia: payload.referencia ?? null,
                    moneda: 'VES',
                    fechaOperacion,
                },
            },
        };
    }
    if (account.estado === 'BLOQUEADA') {
        return {
            httpStatus: 403,
            body: {
                code: '1062',
                status: 'REJECTED',
                message: 'Cuenta bloqueada o restringida en Banco de Venezuela',
                data: {
                    referencia: payload.referencia ?? null,
                    moneda: 'VES',
                    fechaOperacion,
                },
            },
        };
    }
    if (account.saldoActual < payload.importe) {
        return {
            httpStatus: 400,
            body: {
                code: '1051',
                status: 'REJECTED',
                message: 'Fondos insuficientes',
                data: {
                    referencia: payload.referencia ?? null,
                    importe: payload.importe,
                    moneda: 'VES',
                    saldoDisponible: account.saldoActual,
                    fechaOperacion,
                },
            },
        };
    }
    return {
        httpStatus: 200,
        body: {
            code: '1000',
            status: 'APPROVED',
            message: 'Validación exitosa en Banco de Venezuela',
            data: {
                referencia: payload.referencia?.trim() || generateBdvReference(),
                importe: payload.importe,
                moneda: 'VES',
                saldoDisponible: account.saldoActual,
                fechaOperacion,
            },
        },
    };
}
export async function cobrarPagoBdv(payload) {
    const fechaOperacion = new Date().toISOString();
    const debitResult = await debitAccount({
        bancoCodigo: '0102',
        cedula: payload.cedulaPagador,
        telefono: payload.telefonoPagador,
        amount: payload.importe,
    });
    if (!debitResult.ok) {
        if (debitResult.reason === 'NOT_FOUND') {
            return {
                httpStatus: 404,
                body: {
                    code: '1014',
                    status: 'REJECTED',
                    message: 'Cliente no encontrado en Banco de Venezuela',
                    data: {
                        referencia: null,
                        moneda: 'VES',
                        fechaOperacion,
                    },
                },
            };
        }
        if (debitResult.reason === 'BLOCKED') {
            return {
                httpStatus: 403,
                body: {
                    code: '1062',
                    status: 'REJECTED',
                    message: 'Cuenta bloqueada o restringida en Banco de Venezuela',
                    data: {
                        referencia: null,
                        moneda: 'VES',
                        fechaOperacion,
                    },
                },
            };
        }
        if (debitResult.reason === 'INSUFFICIENT_FUNDS') {
            return {
                httpStatus: 400,
                body: {
                    code: '1051',
                    status: 'REJECTED',
                    message: 'Fondos insuficientes',
                    data: {
                        referencia: null,
                        importe: payload.importe,
                        moneda: 'VES',
                        saldoDisponible: debitResult.account?.saldoActual,
                        fechaOperacion,
                    },
                },
            };
        }
        return {
            httpStatus: 400,
            body: {
                code: '1001',
                status: 'REJECTED',
                message: 'Importe inválido para la operación',
                data: {
                    referencia: null,
                    moneda: 'VES',
                    fechaOperacion,
                },
            },
        };
    }
    return {
        httpStatus: 200,
        body: {
            code: '1000',
            status: 'APPROVED',
            message: 'Transacción aprobada por Banco de Venezuela',
            data: {
                referencia: generateBdvReference(),
                importe: payload.importe,
                moneda: 'VES',
                saldoDisponible: debitResult.newBalance,
                fechaOperacion,
            },
        },
    };
}
export const bdvBankAdapter = {
    code: '0102',
    name: 'Banco de Venezuela',
    shortName: 'BDV',
    supportsC2P: true,
    supportsValidate: true,
    sandboxEndpoints: [
        'POST /api/bdv/sandbox/v1/pagomovil/cobrar',
        'POST /api/bdv/sandbox/v1/pagomovil/validar',
    ],
    async processC2P(req) {
        const result = await cobrarPagoBdv({
            cedulaPagador: req.cedula,
            telefonoPagador: req.telefono,
            importe: req.amount,
            concepto: req.concept || 'Pago Móvil C2P BDV',
            claveOtp: req.otp,
        });
        const isApproved = result.httpStatus === 200;
        return {
            ok: isApproved,
            httpStatus: result.httpStatus,
            bankCode: '0102',
            bankName: 'Banco de Venezuela',
            status: isApproved ? 'APPROVED' : 'REJECTED',
            bankStatusCode: result.body.code,
            message: result.body.message,
            reference: result.body.data.referencia ?? undefined,
            amount: req.amount,
            remainingBalance: result.body.data.saldoDisponible,
            rawBankResponse: result.body,
        };
    },
    async validatePayment(req) {
        const result = await validarPagoBdv({
            cedulaPagador: req.cedula,
            telefonoPagador: req.telefono,
            importe: req.amount ?? 1,
            referencia: req.reference,
        });
        const isApproved = result.httpStatus === 200;
        return {
            ok: isApproved,
            httpStatus: result.httpStatus,
            bankCode: '0102',
            bankName: 'Banco de Venezuela',
            status: isApproved ? 'APPROVED' : 'REJECTED',
            bankStatusCode: result.body.code,
            message: result.body.message,
            reference: result.body.data.referencia ?? undefined,
            amount: result.body.data.importe,
            remainingBalance: result.body.data.saldoDisponible,
            rawBankResponse: result.body,
        };
    },
};
