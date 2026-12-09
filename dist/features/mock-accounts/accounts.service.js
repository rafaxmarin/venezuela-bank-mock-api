import { Client, Databases, Query } from 'node-appwrite';
import { INITIAL_MOCK_ACCOUNTS, } from './accounts.data.js';
const memoryStore = new Map(INITIAL_MOCK_ACCOUNTS.map((acc) => [acc.id, { ...acc }]));
function getAppwriteConfig() {
    const endpoint = process.env.APPWRITE_ENDPOINT?.trim();
    const projectId = process.env.APPWRITE_PROJECT_ID?.trim();
    const apiKey = process.env.APPWRITE_API_KEY?.trim();
    const databaseId = process.env.APPWRITE_DATABASE_ID?.trim();
    const collectionId = process.env.APPWRITE_COLLECTION_ID?.trim() || 'cuentas_prueba';
    if (!endpoint || !projectId || !apiKey || !databaseId) {
        return null;
    }
    return { endpoint, projectId, apiKey, databaseId, collectionId };
}
function createDatabasesClient(config) {
    const client = new Client()
        .setEndpoint(config.endpoint)
        .setProject(config.projectId)
        .setKey(config.apiKey);
    return new Databases(client);
}
function mapDocToAccount(doc) {
    return {
        id: doc.$id,
        cedula: doc.cedula,
        telefono: doc.telefono,
        bancoCodigo: doc.bancoCodigo,
        bancoNombre: doc.bancoNombre,
        titular: doc.titular,
        saldoInicial: Number(doc.saldoInicial),
        saldoActual: Number(doc.saldoActual),
        estado: doc.estado,
    };
}
function roundAmount(value) {
    return Math.round(value * 100) / 100;
}
export function normalizeCedula(raw) {
    if (!raw)
        return '';
    return raw.replace(/[\s-]/g, '').toUpperCase();
}
export function normalizePhone(raw) {
    if (!raw)
        return '';
    const digits = raw.replace(/\D/g, '');
    if (digits.startsWith('58') && digits.length === 12) {
        return `0${digits.slice(2)}`;
    }
    return digits;
}
async function ensureAppwriteSeeded(databases, config) {
    const existing = await databases.listDocuments(config.databaseId, config.collectionId, [Query.limit(1)]);
    if (existing.total > 0) {
        return;
    }
    for (const acc of INITIAL_MOCK_ACCOUNTS) {
        await databases.createDocument(config.databaseId, config.collectionId, acc.id, {
            cedula: acc.cedula,
            telefono: acc.telefono,
            bancoCodigo: acc.bancoCodigo,
            bancoNombre: acc.bancoNombre,
            titular: acc.titular,
            saldoInicial: acc.saldoInicial,
            saldoActual: acc.saldoActual,
            estado: acc.estado,
        });
    }
}
export function getStorageMode() {
    return getAppwriteConfig() ? 'appwrite' : 'memory';
}
export async function listAccounts() {
    const config = getAppwriteConfig();
    if (!config) {
        return Array.from(memoryStore.values()).map((acc) => ({ ...acc }));
    }
    const databases = createDatabasesClient(config);
    await ensureAppwriteSeeded(databases, config);
    const response = await databases.listDocuments(config.databaseId, config.collectionId, [Query.limit(100)]);
    return response.documents.map(mapDocToAccount);
}
export async function findAccount(params) {
    const accounts = await listAccounts();
    const targetCedula = normalizeCedula(params.cedula);
    const targetPhone = normalizePhone(params.telefono);
    const match = accounts.find((acc) => {
        if (acc.bancoCodigo !== params.bancoCodigo) {
            return false;
        }
        const cedulaMatches = targetCedula
            ? normalizeCedula(acc.cedula) === targetCedula
            : true;
        const phoneMatches = targetPhone
            ? normalizePhone(acc.telefono) === targetPhone
            : true;
        if (!targetCedula && !targetPhone) {
            return false;
        }
        return cedulaMatches && phoneMatches;
    });
    return match ?? null;
}
async function applyBalanceChange(params) {
    if (!Number.isFinite(params.amount) || params.amount <= 0) {
        return { ok: false, reason: 'INVALID_AMOUNT' };
    }
    const account = await findAccount({
        bancoCodigo: params.bancoCodigo,
        cedula: params.cedula,
        telefono: params.telefono,
    });
    if (!account) {
        return { ok: false, reason: 'NOT_FOUND' };
    }
    if (account.estado === 'BLOQUEADA') {
        return { ok: false, reason: 'BLOCKED', account };
    }
    const delta = roundAmount(params.amount);
    const previousBalance = roundAmount(account.saldoActual);
    if (params.mode === 'debit' && previousBalance < delta) {
        return { ok: false, reason: 'INSUFFICIENT_FUNDS', account };
    }
    const newBalance = roundAmount(params.mode === 'debit' ? previousBalance - delta : previousBalance + delta);
    const updatedAccount = {
        ...account,
        saldoActual: newBalance,
    };
    const config = getAppwriteConfig();
    if (!config) {
        memoryStore.set(updatedAccount.id, updatedAccount);
        return {
            ok: true,
            account: updatedAccount,
            previousBalance,
            newBalance,
        };
    }
    const databases = createDatabasesClient(config);
    await databases.updateDocument(config.databaseId, config.collectionId, updatedAccount.id, {
        saldoActual: newBalance,
    });
    return {
        ok: true,
        account: updatedAccount,
        previousBalance,
        newBalance,
    };
}
export async function debitAccount(params) {
    return applyBalanceChange({ ...params, mode: 'debit' });
}
export async function creditAccount(params) {
    return applyBalanceChange({ ...params, mode: 'credit' });
}
export async function resetAccounts() {
    const config = getAppwriteConfig();
    if (!config) {
        memoryStore.clear();
        for (const acc of INITIAL_MOCK_ACCOUNTS) {
            memoryStore.set(acc.id, { ...acc });
        }
        return listAccounts();
    }
    const databases = createDatabasesClient(config);
    await ensureAppwriteSeeded(databases, config);
    const existing = await databases.listDocuments(config.databaseId, config.collectionId, [Query.limit(100)]);
    const existingIds = new Set(existing.documents.map((d) => d.$id));
    for (const acc of INITIAL_MOCK_ACCOUNTS) {
        if (existingIds.has(acc.id)) {
            await databases.updateDocument(config.databaseId, config.collectionId, acc.id, {
                saldoActual: acc.saldoInicial,
                estado: acc.estado,
            });
        }
        else {
            await databases.createDocument(config.databaseId, config.collectionId, acc.id, {
                cedula: acc.cedula,
                telefono: acc.telefono,
                bancoCodigo: acc.bancoCodigo,
                bancoNombre: acc.bancoNombre,
                titular: acc.titular,
                saldoInicial: acc.saldoInicial,
                saldoActual: acc.saldoInicial,
                estado: acc.estado,
            });
        }
    }
    return listAccounts();
}
