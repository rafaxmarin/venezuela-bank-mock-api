import crypto from 'node:crypto';
import { debitAccount, findAccount, } from '../mock-accounts/accounts.service.js';
function generateBanescoRef() {
    return String(crypto.randomInt(10000000, 99999999));
}
export function validateBanescoBearer(authHeader) {
    if (!authHeader)
        return false;
    const match = /^Bearer\s+(.+)$/i.exec(authHeader.trim());
    if (!match || !match[1]?.trim())
        return false;
    const configuredToken = process.env.BANESCO_API_TOKEN?.trim();
    if (configuredToken) {
        return match[1].trim() === configuredToken;
    }
    return true;
}
export async function confirmarPagoBanesco(payload) {
    const fechaHora = new Date().toISOString();
    const account = await findAccount({
        bancoCodigo: '0134',
        cedula: payload.cedulaPagador,
        telefono: payload.telefonoPagador,
    });
    if (!account) {
        return {
            httpStatus: 404,
            body: {
                codigoRespuesta: '14',
                mensaje: 'Cliente o transacción no encontrada en Banesco',
                referencia: payload.referencia ?? null,
                moneda: 'VES',
                fechaHora,
            },
        };
    }
    if (account.estado === 'BLOQUEADA') {
        return {
            httpStatus: 403,
            body: {
                codigoRespuesta: '62',
                mensaje: 'Cuenta bloqueada o restringida en Banesco',
                referencia: payload.referencia ?? null,
                moneda: 'VES',
                fechaHora,
            },
        };
    }
    if (account.saldoActual < payload.monto) {
        return {
            httpStatus: 400,
            body: {
                codigoRespuesta: '51',
                mensaje: 'Fondos insuficientes',
                referencia: payload.referencia ?? null,
                monto: payload.monto,
                moneda: 'VES',
                saldoDisponible: account.saldoActual,
                fechaHora,
            },
        };
    }
    const referencia = payload.referencia?.trim() || generateBanescoRef();
    return {
        httpStatus: 200,
        body: {
            codigoRespuesta: '00',
            mensaje: 'Transacción exitosa',
            referencia,
            monto: payload.monto,
            moneda: 'VES',
            saldoDisponible: account.saldoActual,
            fechaHora,
        },
    };
}
export async function procesarVueltoBanesco(payload) {
    const fechaHora = new Date().toISOString();
    const debitResult = await debitAccount({
        bancoCodigo: '0134',
        cedula: payload.cedulaCliente,
        telefono: payload.telefonoCliente,
        amount: payload.monto,
    });
    if (!debitResult.ok) {
        if (debitResult.reason === 'NOT_FOUND') {
            return {
                httpStatus: 404,
                body: {
                    codigoRespuesta: '14',
                    mensaje: 'Cliente o transacción no encontrada en Banesco',
                    referencia: payload.referencia ?? null,
                    moneda: 'VES',
                    fechaHora,
                },
            };
        }
        if (debitResult.reason === 'BLOCKED') {
            return {
                httpStatus: 403,
                body: {
                    codigoRespuesta: '62',
                    mensaje: 'Cuenta bloqueada o restringida en Banesco',
                    referencia: payload.referencia ?? null,
                    moneda: 'VES',
                    fechaHora,
                },
            };
        }
        if (debitResult.reason === 'INSUFFICIENT_FUNDS') {
            return {
                httpStatus: 400,
                body: {
                    codigoRespuesta: '51',
                    mensaje: 'Fondos insuficientes',
                    referencia: payload.referencia ?? null,
                    monto: payload.monto,
                    moneda: 'VES',
                    saldoDisponible: debitResult.account?.saldoActual,
                    fechaHora,
                },
            };
        }
        return {
            httpStatus: 400,
            body: {
                codigoRespuesta: '13',
                mensaje: 'Monto inválido para procesar el vuelto',
                referencia: payload.referencia ?? null,
                moneda: 'VES',
                fechaHora,
            },
        };
    }
    const referencia = payload.referencia?.trim() || generateBanescoRef();
    return {
        httpStatus: 200,
        body: {
            codigoRespuesta: '00',
            mensaje: 'Transacción exitosa',
            referencia,
            monto: payload.monto,
            moneda: 'VES',
            saldoDisponible: debitResult.newBalance,
            fechaHora,
        },
    };
}
export const banescoBankAdapter = {
    code: '0134',
    name: 'Banesco Banco Universal',
    shortName: 'Banesco',
    supportsC2P: true,
    supportsValidate: true,
    sandboxEndpoints: [
        'POST /api/banesco/sandbox/v1/confirmacion',
        'POST /api/banesco/sandbox/v1/vuelto',
    ],
    async processC2P(req) {
        const result = await procesarVueltoBanesco({
            cedulaCliente: req.cedula,
            telefonoCliente: req.telefono,
            monto: req.amount,
            concepto: req.concept || 'Pago C2P Unificado',
        });
        const isApproved = result.httpStatus === 200;
        return {
            ok: isApproved,
            httpStatus: result.httpStatus === 401 ? 400 : result.httpStatus,
            bankCode: '0134',
            bankName: 'Banesco Banco Universal',
            status: isApproved ? 'APPROVED' : 'REJECTED',
            bankStatusCode: result.body.codigoRespuesta,
            message: result.body.mensaje,
            reference: result.body.referencia ?? undefined,
            amount: req.amount,
            remainingBalance: result.body.saldoDisponible,
            rawBankResponse: result.body,
        };
    },
    async validatePayment(req) {
        const result = await confirmarPagoBanesco({
            bancoOrigen: '0134',
            cedulaPagador: req.cedula,
            telefonoPagador: req.telefono,
            monto: req.amount ?? 1,
            referencia: req.reference,
        });
        const isApproved = result.httpStatus === 200;
        return {
            ok: isApproved,
            httpStatus: result.httpStatus === 401 ? 400 : result.httpStatus,
            bankCode: '0134',
            bankName: 'Banesco Banco Universal',
            status: isApproved ? 'APPROVED' : 'REJECTED',
            bankStatusCode: result.body.codigoRespuesta,
            message: result.body.mensaje,
            reference: result.body.referencia ?? undefined,
            amount: result.body.monto,
            remainingBalance: result.body.saldoDisponible,
            rawBankResponse: result.body,
        };
    },
};
