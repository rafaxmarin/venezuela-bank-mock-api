import crypto from 'node:crypto';
import { Client, Databases, ID, Query, type Models } from 'node-appwrite';
import { INITIAL_MOCK_TRANSACTIONS } from './transactions.data.js';

export type TransactionKind =
  | 'c2p'
  | 'vuelto'
  | 'anulacion'
  | 'tdd'
  | 'tdc'
  | 'transferencia';

export type TransactionStatus = 'approved' | 'rejected' | 'reversed';

export interface MockTransaction {
  id: string;
  bancoCodigo: string;
  tipo: TransactionKind;
  trxType: string;
  paymentMethod: string;
  paymentReference: string;
  authorizationCode: string;
  invoiceNumber: string;
  cedula: string;
  telefono: string;
  originMobileNumber: string;
  cardNumberMasked: string;
  accountNumberMasked: string;
  currency: string;
  amount: number;
  balanceBefore: number;
  balanceAfter: number;
  trxStatus: TransactionStatus;
  trxDate: string;
  processingDate: string;
}

export interface CreateTransactionInput {
  bancoCodigo: string;
  tipo: TransactionKind;
  trxType: string;
  paymentMethod: string;
  paymentReference: string;
  authorizationCode: string;
  invoiceNumber?: string;
  cedula: string;
  telefono?: string;
  originMobileNumber?: string;
  cardNumberMasked?: string;
  accountNumberMasked?: string;
  currency?: string;
  amount: number;
  balanceBefore: number;
  balanceAfter: number;
  trxStatus?: TransactionStatus;
  trxDate?: string;
  processingDate?: string;
}

export interface TransactionFilter {
  bancoCodigo?: string;
  tipo?: TransactionKind;
  paymentMethods?: string[];
  paymentReference?: string;
  invoiceNumber?: string;
  cedula?: string;
  telefono?: string;
  trxDate?: string;
  trxStatus?: TransactionStatus;
  amount?: number;
  limit?: number;
}

interface AppwriteTxConfig {
  endpoint: string;
  projectId: string;
  apiKey: string;
  databaseId: string;
  collectionId: string;
}

type AppwriteTransactionDoc = Models.Document & Omit<MockTransaction, 'id'>;

const memoryTransactions: MockTransaction[] = INITIAL_MOCK_TRANSACTIONS.map(
  (tx) => ({ ...tx }),
);

function getAppwriteTxConfig(): AppwriteTxConfig | null {
  const endpoint = process.env.APPWRITE_ENDPOINT?.trim();
  const projectId = process.env.APPWRITE_PROJECT_ID?.trim();
  const apiKey = process.env.APPWRITE_API_KEY?.trim();
  const databaseId = process.env.APPWRITE_DATABASE_ID?.trim();
  const collectionId =
    process.env.APPWRITE_TRANSACTIONS_COLLECTION_ID?.trim() || 'transacciones';

  if (!endpoint || !projectId || !apiKey || !databaseId) {
    return null;
  }

  return { endpoint, projectId, apiKey, databaseId, collectionId };
}

function createDatabasesClient(config: AppwriteTxConfig): Databases {
  const client = new Client()
    .setEndpoint(config.endpoint)
    .setProject(config.projectId)
    .setKey(config.apiKey);
  return new Databases(client);
}

function mapDocToTransaction(doc: AppwriteTransactionDoc): MockTransaction {
  return {
    id: doc.$id,
    bancoCodigo: doc.bancoCodigo,
    tipo: doc.tipo,
    trxType: doc.trxType,
    paymentMethod: doc.paymentMethod,
    paymentReference: doc.paymentReference,
    authorizationCode: doc.authorizationCode,
    invoiceNumber: doc.invoiceNumber,
    cedula: doc.cedula,
    telefono: doc.telefono,
    originMobileNumber: doc.originMobileNumber,
    cardNumberMasked: doc.cardNumberMasked,
    accountNumberMasked: doc.accountNumberMasked,
    currency: doc.currency,
    amount: doc.amount,
    balanceBefore: doc.balanceBefore,
    balanceAfter: doc.balanceAfter,
    trxStatus: doc.trxStatus,
    trxDate: doc.trxDate,
    processingDate: doc.processingDate,
  };
}

export function maskNumber(value?: string, visibleTail = 4): string {
  const cleaned = (value ?? '').replace(/\s+/g, '');
  if (!cleaned) return '';
  if (cleaned.length <= visibleTail) return cleaned;
  return `${'*'.repeat(cleaned.length - visibleTail)}${cleaned.slice(-visibleTail)}`;
}

export async function recordTransaction(
  input: CreateTransactionInput,
): Promise<MockTransaction> {
  const now = new Date();
  const processingDate = input.processingDate || now.toISOString();
  const trxDate = input.trxDate || processingDate.slice(0, 10);

  const payload: Omit<MockTransaction, 'id'> = {
    bancoCodigo: input.bancoCodigo,
    tipo: input.tipo,
    trxType: input.trxType,
    paymentMethod: input.paymentMethod,
    paymentReference: input.paymentReference,
    authorizationCode: input.authorizationCode,
    invoiceNumber: input.invoiceNumber || '',
    cedula: input.cedula,
    telefono: input.telefono || '',
    originMobileNumber: input.originMobileNumber || '',
    cardNumberMasked: input.cardNumberMasked || '',
    accountNumberMasked: input.accountNumberMasked || '',
    currency: (input.currency || 'ves').toLowerCase(),
    amount: Number(input.amount.toFixed(2)),
    balanceBefore: Number(input.balanceBefore.toFixed(2)),
    balanceAfter: Number(input.balanceAfter.toFixed(2)),
    trxStatus: input.trxStatus || 'approved',
    trxDate,
    processingDate,
  };

  const config = getAppwriteTxConfig();
  if (!config) {
    const item: MockTransaction = {
      id: crypto.randomUUID(),
      ...payload,
    };
    memoryTransactions.unshift(item);
    return item;
  }

  try {
    const databases = createDatabasesClient(config);
    const created = await databases.createDocument<AppwriteTransactionDoc>(
      config.databaseId,
      config.collectionId,
      ID.unique(),
      payload,
    );
    return mapDocToTransaction(created);
  } catch (err) {
    console.warn(
      '[TransactionsService] No se pudo guardar en Appwrite, usando memoria:',
      err instanceof Error ? err.message : err,
    );
    const item: MockTransaction = {
      id: crypto.randomUUID(),
      ...payload,
    };
    memoryTransactions.unshift(item);
    return item;
  }
}

export async function queryTransactions(
  filter: TransactionFilter = {},
): Promise<MockTransaction[]> {
  const limit = Math.min(Math.max(filter.limit ?? 50, 1), 100);
  let items: MockTransaction[] = [];

  const config = getAppwriteTxConfig();
  if (!config) {
    items = [...memoryTransactions];
  } else {
    try {
      const databases = createDatabasesClient(config);
      const queries: string[] = [Query.orderDesc('processingDate'), Query.limit(100)];
      if (filter.bancoCodigo) queries.push(Query.equal('bancoCodigo', filter.bancoCodigo));
      if (filter.tipo) queries.push(Query.equal('tipo', filter.tipo));
      if (filter.paymentReference) {
        queries.push(Query.equal('paymentReference', filter.paymentReference));
      }
      if (filter.invoiceNumber) {
        queries.push(Query.equal('invoiceNumber', filter.invoiceNumber));
      }
      if (filter.trxDate) queries.push(Query.equal('trxDate', filter.trxDate));
      if (filter.trxStatus) queries.push(Query.equal('trxStatus', filter.trxStatus));

      const res = await databases.listDocuments<AppwriteTransactionDoc>(
        config.databaseId,
        config.collectionId,
        queries,
      );
      items = res.documents.map(mapDocToTransaction);
    } catch (err) {
      console.warn(
        '[TransactionsService] Error consultando Appwrite, usando memoria:',
        err instanceof Error ? err.message : err,
      );
      items = [...memoryTransactions];
    }
  }

  return items
    .filter((tx) => {
      if (filter.bancoCodigo && tx.bancoCodigo !== filter.bancoCodigo) return false;
      if (filter.tipo && tx.tipo !== filter.tipo) return false;
      if (
        filter.paymentMethods &&
        filter.paymentMethods.length > 0 &&
        !filter.paymentMethods.includes(tx.paymentMethod)
      ) {
        return false;
      }
      if (filter.paymentReference && tx.paymentReference !== filter.paymentReference) {
        return false;
      }
      if (filter.invoiceNumber && tx.invoiceNumber !== filter.invoiceNumber) {
        return false;
      }
      if (filter.cedula && tx.cedula.toUpperCase() !== filter.cedula.toUpperCase()) {
        return false;
      }
      if (filter.telefono && tx.telefono !== filter.telefono) return false;
      if (filter.trxDate && tx.trxDate !== filter.trxDate) return false;
      if (filter.trxStatus && tx.trxStatus !== filter.trxStatus) return false;
      if (
        typeof filter.amount === 'number' &&
        Math.abs(tx.amount - filter.amount) > 0.009
      ) {
        return false;
      }
      return true;
    })
    .slice(0, limit);
}

export async function markTransactionReversed(
  transactionId: string,
): Promise<void> {
  const config = getAppwriteTxConfig();
  if (!config) {
    const found = memoryTransactions.find((tx) => tx.id === transactionId);
    if (found) found.trxStatus = 'reversed';
    return;
  }

  try {
    const databases = createDatabasesClient(config);
    await databases.updateDocument(
      config.databaseId,
      config.collectionId,
      transactionId,
      { trxStatus: 'reversed' },
    );
  } catch (err) {
    console.warn(
      '[TransactionsService] No se pudo marcar anulada en Appwrite:',
      err instanceof Error ? err.message : err,
    );
  }
}
