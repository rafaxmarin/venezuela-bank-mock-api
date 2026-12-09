import 'dotenv/config';
import { AppwriteException, Client, Databases, Query } from 'node-appwrite';
import { INITIAL_MOCK_ACCOUNTS } from '../src/features/mock-accounts/accounts.data.js';
import { INITIAL_MOCK_TRANSACTIONS } from '../src/features/mock-accounts/transactions.data.js';

function getRequiredEnv(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) {
    throw new Error(`Falta la variable de entorno requerida: ${name}`);
  }
  return value;
}

async function waitForAttributes(
  databases: Databases,
  databaseId: string,
  collectionId: string,
  expectedKeys: string[],
): Promise<void> {
  const maxAttempts = 20;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    const { attributes } = await databases.listAttributes(databaseId, collectionId);
    const readyKeys = new Set(
      attributes
        .filter((attr) => attr.status === 'available')
        .map((attr) => attr.key),
    );

    if (expectedKeys.every((key) => readyKeys.has(key))) {
      return;
    }

    await new Promise((resolve) => setTimeout(resolve, 1000));
  }

  throw new Error(
    'Tiempo de espera agotado esperando a que los atributos en Appwrite estén disponibles.',
  );
}

async function main() {
  const endpoint = getRequiredEnv('APPWRITE_ENDPOINT');
  const projectId = getRequiredEnv('APPWRITE_PROJECT_ID');
  const apiKey = getRequiredEnv('APPWRITE_API_KEY');
  const databaseId = getRequiredEnv('APPWRITE_DATABASE_ID');
  const collectionId =
    process.env.APPWRITE_COLLECTION_ID?.trim() || 'cuentas_prueba';

  const client = new Client()
    .setEndpoint(endpoint)
    .setProject(projectId)
    .setKey(apiKey);

  const databases = new Databases(client);

  console.log(`Conectando a Appwrite (${endpoint})...`);

  let collectionExists = false;
  try {
    await databases.getCollection(databaseId, collectionId);
    collectionExists = true;
    console.log(`Colección '${collectionId}' ya existe.`);
  } catch (err) {
    if (err instanceof AppwriteException && err.code === 404) {
      collectionExists = false;
    } else {
      throw err;
    }
  }

  if (!collectionExists) {
    console.log(`Creando colección '${collectionId}'...`);
    await databases.createCollection(databaseId, collectionId, collectionId);
  }

  const existingAttrs = await databases.listAttributes(databaseId, collectionId);
  const existingKeys = new Set(existingAttrs.attributes.map((a) => a.key));

  const stringAttributes: Array<{ key: string; size: number }> = [
    { key: 'cedula', size: 32 },
    { key: 'telefono', size: 32 },
    { key: 'bancoCodigo', size: 10 },
    { key: 'bancoNombre', size: 100 },
    { key: 'titular', size: 120 },
    { key: 'estado', size: 20 },
  ];

  const floatAttributes = ['saldoInicial', 'saldoActual'];

  for (const attr of stringAttributes) {
    if (!existingKeys.has(attr.key)) {
      console.log(`Creando atributo String '${attr.key}'...`);
      await databases.createStringAttribute(
        databaseId,
        collectionId,
        attr.key,
        attr.size,
        true,
      );
    }
  }

  for (const key of floatAttributes) {
    if (!existingKeys.has(key)) {
      console.log(`Creando atributo Float '${key}'...`);
      await databases.createFloatAttribute(
        databaseId,
        collectionId,
        key,
        true,
      );
    }
  }

  const allKeys = [...stringAttributes.map((a) => a.key), ...floatAttributes];
  console.log('Esperando a que Appwrite active los atributos...');
  await waitForAttributes(databases, databaseId, collectionId, allKeys);

  const existingDocs = await databases.listDocuments(databaseId, collectionId);
  const existingDocIds = new Set(existingDocs.documents.map((doc) => doc.$id));
  let insertedCount = 0;

  for (const acc of INITIAL_MOCK_ACCOUNTS) {
    if (!existingDocIds.has(acc.id)) {
      await databases.createDocument(databaseId, collectionId, acc.id, {
        cedula: acc.cedula,
        telefono: acc.telefono,
        bancoCodigo: acc.bancoCodigo,
        bancoNombre: acc.bancoNombre,
        titular: acc.titular,
        saldoInicial: acc.saldoInicial,
        saldoActual: acc.saldoActual,
        estado: acc.estado,
      });
      insertedCount++;
    }
  }

  console.log(
    insertedCount > 0
      ? `Se insertaron ${insertedCount} cliente(s) nuevo(s). Total catálogo: ${INITIAL_MOCK_ACCOUNTS.length}.`
      : `Todos los ${INITIAL_MOCK_ACCOUNTS.length} clientes de prueba ya estaban registrados.`,
  );

  // Segunda colección: transacciones (historial para búsquedas y dashboard)
  const txCollectionId =
    process.env.APPWRITE_TRANSACTIONS_COLLECTION_ID?.trim() || 'transacciones';

  let txExists = false;
  try {
    await databases.getCollection(databaseId, txCollectionId);
    txExists = true;
    console.log(`Colección '${txCollectionId}' ya existe.`);
  } catch (err) {
    if (err instanceof AppwriteException && err.code === 404) {
      txExists = false;
    } else {
      throw err;
    }
  }

  if (!txExists) {
    console.log(`Creando colección '${txCollectionId}'...`);
    await databases.createCollection(databaseId, txCollectionId, txCollectionId);
  }

  const existingTxAttrs = await databases.listAttributes(databaseId, txCollectionId);
  const existingTxKeys = new Set(existingTxAttrs.attributes.map((a) => a.key));

  const txStringAttributes: Array<{ key: string; size: number; required: boolean }> = [
    { key: 'bancoCodigo', size: 10, required: true },
    { key: 'tipo', size: 30, required: true },
    { key: 'trxType', size: 30, required: true },
    { key: 'paymentMethod', size: 20, required: true },
    { key: 'paymentReference', size: 64, required: true },
    { key: 'authorizationCode', size: 32, required: true },
    { key: 'invoiceNumber', size: 64, required: false },
    { key: 'cedula', size: 32, required: true },
    { key: 'telefono', size: 32, required: false },
    { key: 'originMobileNumber', size: 32, required: false },
    { key: 'cardNumberMasked', size: 32, required: false },
    { key: 'accountNumberMasked', size: 32, required: false },
    { key: 'currency', size: 10, required: true },
    { key: 'trxStatus', size: 20, required: true },
    { key: 'trxDate', size: 20, required: true },
    { key: 'processingDate', size: 40, required: true },
  ];

  const txFloatAttributes = ['amount', 'balanceBefore', 'balanceAfter'];

  for (const attr of txStringAttributes) {
    if (!existingTxKeys.has(attr.key)) {
      console.log(`Creando atributo String '${attr.key}' en '${txCollectionId}'...`);
      await databases.createStringAttribute(
        databaseId,
        txCollectionId,
        attr.key,
        attr.size,
        attr.required,
      );
    }
  }

  for (const key of txFloatAttributes) {
    if (!existingTxKeys.has(key)) {
      console.log(`Creando atributo Float '${key}' en '${txCollectionId}'...`);
      await databases.createFloatAttribute(
        databaseId,
        txCollectionId,
        key,
        true,
      );
    }
  }

  const allTxKeys = [
    ...txStringAttributes.map((a) => a.key),
    ...txFloatAttributes,
  ];
  console.log(`Esperando a que Appwrite active los atributos de '${txCollectionId}'...`);
  await waitForAttributes(databases, databaseId, txCollectionId, allTxKeys);

  const existingTxDocs = await databases.listDocuments(databaseId, txCollectionId, [
    Query.limit(100),
  ]);
  const existingTxDocIds = new Set(existingTxDocs.documents.map((doc) => doc.$id));
  let insertedTxCount = 0;

  for (const tx of INITIAL_MOCK_TRANSACTIONS) {
    if (!existingTxDocIds.has(tx.id)) {
      await databases.createDocument(databaseId, txCollectionId, tx.id, {
        bancoCodigo: tx.bancoCodigo,
        tipo: tx.tipo,
        trxType: tx.trxType,
        paymentMethod: tx.paymentMethod,
        paymentReference: tx.paymentReference,
        authorizationCode: tx.authorizationCode,
        invoiceNumber: tx.invoiceNumber,
        cedula: tx.cedula,
        telefono: tx.telefono,
        originMobileNumber: tx.originMobileNumber,
        cardNumberMasked: tx.cardNumberMasked,
        accountNumberMasked: tx.accountNumberMasked,
        currency: tx.currency,
        amount: tx.amount,
        balanceBefore: tx.balanceBefore,
        balanceAfter: tx.balanceAfter,
        trxStatus: tx.trxStatus,
        trxDate: tx.trxDate,
        processingDate: tx.processingDate,
      });
      insertedTxCount++;
    }
  }

  console.log(
    insertedTxCount > 0
      ? `Se insertaron ${insertedTxCount} transacción(es) de prueba. Total semilla: ${INITIAL_MOCK_TRANSACTIONS.length}.`
      : `Todas las ${INITIAL_MOCK_TRANSACTIONS.length} transacciones de prueba ya estaban registradas.`,
  );

  console.log('¡Appwrite configurado correctamente!');
}

main().catch((error) => {
  console.error('Error configurando Appwrite:', error);
  process.exit(1);
});
