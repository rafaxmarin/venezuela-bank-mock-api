import type { MockTransaction, TransactionKind } from './transactions.service.js';

interface SeedTxRow {
  idx: number;
  bancoCodigo: '0105' | '0134' | '0102';
  cedula: string;
  telefono: string;
  amount: number;
  balanceBefore: number;
  trxDate: string;
  hour: string;
  trxStatus?: 'approved' | 'rejected' | 'reversed';
  cardNumberMasked?: string;
  accountNumberMasked?: string;
}

function buildKindBatch(
  tipo: TransactionKind,
  trxType: string,
  paymentMethod: string,
  refPrefix: string,
  authPrefix: string,
  direction: 'debit' | 'credit',
  rows: SeedTxRow[],
): MockTransaction[] {
  return rows.map((r) => {
    const num = String(r.idx).padStart(2, '0');
    const balanceAfter =
      direction === 'debit'
        ? Number((r.balanceBefore - r.amount).toFixed(2))
        : Number((r.balanceBefore + r.amount).toFixed(2));

    return {
      id: `tx-${tipo}-${num}`,
      bancoCodigo: r.bancoCodigo,
      tipo,
      trxType,
      paymentMethod,
      paymentReference: `${refPrefix}${num}00${r.idx}`,
      authorizationCode: `${authPrefix}${num}9`,
      invoiceNumber: `FAC-${tipo.toUpperCase()}-${num}`,
      cedula: r.cedula,
      telefono: r.telefono,
      originMobileNumber: '04140009999',
      cardNumberMasked: r.cardNumberMasked ?? '',
      accountNumberMasked: r.accountNumberMasked ?? '',
      currency: 'ves',
      amount: r.amount,
      balanceBefore: r.balanceBefore,
      balanceAfter,
      trxStatus: r.trxStatus ?? 'approved',
      trxDate: r.trxDate,
      processingDate: `${r.trxDate}T${r.hour}:00.000Z`,
    };
  });
}

// 8 transacciones de cada tipo (6 tipos × 8 = 48 transacciones de prueba)
export const INITIAL_MOCK_TRANSACTIONS: readonly MockTransaction[] = [
  ...buildKindBatch('c2p', 'compra', 'c2p', '105001', '201', 'debit', [
    { idx: 1, bancoCodigo: '0105', cedula: 'V12345678', telefono: '04141234567', amount: 120.5, balanceBefore: 15000, trxDate: '2026-12-01', hour: '10:15' },
    { idx: 2, bancoCodigo: '0105', cedula: 'V15432198', telefono: '04145432198', amount: 340.0, balanceBefore: 8500, trxDate: '2026-12-02', hour: '11:20' },
    { idx: 3, bancoCodigo: '0134', cedula: 'V11223344', telefono: '04121122334', amount: 450.75, balanceBefore: 25000, trxDate: '2026-12-03', hour: '14:05' },
    { idx: 4, bancoCodigo: '0102', cedula: 'V14725836', telefono: '04164725836', amount: 89.25, balanceBefore: 18500, trxDate: '2026-12-04', hour: '16:40' },
    { idx: 5, bancoCodigo: '0105', cedula: 'V12345678', telefono: '04141234567', amount: 215.0, balanceBefore: 14879.5, trxDate: '2026-12-05', hour: '09:10' },
    { idx: 6, bancoCodigo: '0134', cedula: 'V18345612', telefono: '04128345612', amount: 610.0, balanceBefore: 12400, trxDate: '2026-12-06', hour: '13:50' },
    { idx: 7, bancoCodigo: '0102', cedula: 'V19283746', telefono: '04269283746', amount: 175.5, balanceBefore: 6400.75, trxDate: '2026-12-07', hour: '17:25' },
    { idx: 8, bancoCodigo: '0105', cedula: 'V20987654', telefono: '04240987654', amount: 45.0, balanceBefore: 95, trxDate: '2026-12-08', hour: '18:05' },
  ]),

  ...buildKindBatch('vuelto', 'vuelto', 'p2p', '105002', '202', 'credit', [
    { idx: 1, bancoCodigo: '0105', cedula: 'V12345678', telefono: '04141234567', amount: 25.5, balanceBefore: 14664.5, trxDate: '2026-12-01', hour: '10:30' },
    { idx: 2, bancoCodigo: '0105', cedula: 'V15432198', telefono: '04145432198', amount: 60.0, balanceBefore: 8160, trxDate: '2026-12-02', hour: '11:45' },
    { idx: 3, bancoCodigo: '0105', cedula: 'V20987654', telefono: '04240987654', amount: 15.0, balanceBefore: 50, trxDate: '2026-12-03', hour: '12:15' },
    { idx: 4, bancoCodigo: '0134', cedula: 'V11223344', telefono: '04121122334', amount: 49.25, balanceBefore: 24549.25, trxDate: '2026-12-04', hour: '15:00' },
    { idx: 5, bancoCodigo: '0102', cedula: 'V14725836', telefono: '04164725836', amount: 10.75, balanceBefore: 18410.75, trxDate: '2026-12-05', hour: '16:20' },
    { idx: 6, bancoCodigo: '0105', cedula: 'V12345678', telefono: '04141234567', amount: 85.0, balanceBefore: 14690, trxDate: '2026-12-06', hour: '17:10' },
    { idx: 7, bancoCodigo: '0134', cedula: 'V99887766', telefono: '04169988776', amount: 30.0, balanceBefore: 120.5, trxDate: '2026-12-07', hour: '18:40' },
    { idx: 8, bancoCodigo: '0102', cedula: 'V25112233', telefono: '04145112233', amount: 12.5, balanceBefore: 75.25, trxDate: '2026-12-08', hour: '19:05' },
  ]),

  ...buildKindBatch('anulacion', 'anulacion', 'c2p', '105003', '203', 'credit', [
    { idx: 1, bancoCodigo: '0105', cedula: 'V12345678', telefono: '04141234567', amount: 120.5, balanceBefore: 14775, trxDate: '2026-12-01', hour: '12:00' },
    { idx: 2, bancoCodigo: '0105', cedula: 'V15432198', telefono: '04145432198', amount: 340.0, balanceBefore: 8220, trxDate: '2026-12-02', hour: '13:10' },
    { idx: 3, bancoCodigo: '0105', cedula: 'V20987654', telefono: '04240987654', amount: 45.0, balanceBefore: 65, trxDate: '2026-12-03', hour: '14:25' },
    { idx: 4, bancoCodigo: '0105', cedula: 'V12345678', telefono: '04141234567', amount: 95.0, balanceBefore: 14895.5, trxDate: '2026-12-04', hour: '15:30' },
    { idx: 5, bancoCodigo: '0134', cedula: 'V11223344', telefono: '04121122334', amount: 150.0, balanceBefore: 24598.5, trxDate: '2026-12-05', hour: '16:45' },
    { idx: 6, bancoCodigo: '0102', cedula: 'V14725836', telefono: '04164725836', amount: 89.25, balanceBefore: 18421.5, trxDate: '2026-12-06', hour: '17:50' },
    { idx: 7, bancoCodigo: '0105', cedula: 'V15432198', telefono: '04145432198', amount: 210.0, balanceBefore: 8560, trxDate: '2026-12-07', hour: '18:15' },
    { idx: 8, bancoCodigo: '0105', cedula: 'V12345678', telefono: '04141234567', amount: 50.0, balanceBefore: 14990.5, trxDate: '2026-12-08', hour: '19:30' },
  ]),

  ...buildKindBatch('tdd', 'compra', 'tdd', '105004', '204', 'debit', [
    { idx: 1, bancoCodigo: '0105', cedula: 'V12345678', telefono: '04141234567', amount: 180.0, balanceBefore: 15040.5, trxDate: '2026-12-01', hour: '09:15', cardNumberMasked: '************9012' },
    { idx: 2, bancoCodigo: '0105', cedula: 'V15432198', telefono: '04145432198', amount: 520.0, balanceBefore: 8770, trxDate: '2026-12-02', hour: '10:40', cardNumberMasked: '************4411' },
    { idx: 3, bancoCodigo: '0105', cedula: 'V12345678', telefono: '04141234567', amount: 95.5, balanceBefore: 14860.5, trxDate: '2026-12-03', hour: '11:55', cardNumberMasked: '************9012' },
    { idx: 4, bancoCodigo: '0105', cedula: 'V20987654', telefono: '04240987654', amount: 30.0, balanceBefore: 110, trxDate: '2026-12-04', hour: '14:20', cardNumberMasked: '************7788' },
    { idx: 5, bancoCodigo: '0105', cedula: 'V15432198', telefono: '04145432198', amount: 145.75, balanceBefore: 8250, trxDate: '2026-12-05', hour: '15:35', cardNumberMasked: '************4411' },
    { idx: 6, bancoCodigo: '0105', cedula: 'V12345678', telefono: '04141234567', amount: 410.0, balanceBefore: 14765, trxDate: '2026-12-06', hour: '16:50', cardNumberMasked: '************9012' },
    { idx: 7, bancoCodigo: '0105', cedula: 'V15432198', telefono: '04145432198', amount: 75.25, balanceBefore: 8104.25, trxDate: '2026-12-07', hour: '17:45', cardNumberMasked: '************4411' },
    { idx: 8, bancoCodigo: '0105', cedula: 'V12345678', telefono: '04141234567', amount: 260.0, balanceBefore: 14355, trxDate: '2026-12-08', hour: '20:10', cardNumberMasked: '************9012' },
  ]),

  ...buildKindBatch('tdc', 'compra', 'tdc', '105005', '205', 'debit', [
    { idx: 1, bancoCodigo: '0105', cedula: 'V12345678', telefono: '04141234567', amount: 890.0, balanceBefore: 14095, trxDate: '2026-12-01', hour: '13:05', cardNumberMasked: '************3301' },
    { idx: 2, bancoCodigo: '0105', cedula: 'V15432198', telefono: '04145432198', amount: 1250.0, balanceBefore: 8029, trxDate: '2026-12-02', hour: '14:15', cardNumberMasked: '************8820' },
    { idx: 3, bancoCodigo: '0105', cedula: 'V12345678', telefono: '04141234567', amount: 430.5, balanceBefore: 13205, trxDate: '2026-12-03', hour: '15:25', cardNumberMasked: '************3301' },
    { idx: 4, bancoCodigo: '0105', cedula: 'V15432198', telefono: '04145432198', amount: 310.0, balanceBefore: 6779, trxDate: '2026-12-04', hour: '16:35', cardNumberMasked: '************8820' },
    { idx: 5, bancoCodigo: '0105', cedula: 'V12345678', telefono: '04141234567', amount: 199.99, balanceBefore: 12774.5, trxDate: '2026-12-05', hour: '17:45', cardNumberMasked: '************3301' },
    { idx: 6, bancoCodigo: '0105', cedula: 'V15432198', telefono: '04145432198', amount: 640.0, balanceBefore: 6469, trxDate: '2026-12-06', hour: '18:55', cardNumberMasked: '************8820' },
    { idx: 7, bancoCodigo: '0105', cedula: 'V12345678', telefono: '04141234567', amount: 540.25, balanceBefore: 12574.51, trxDate: '2026-12-07', hour: '19:15', cardNumberMasked: '************3301' },
    { idx: 8, bancoCodigo: '0105', cedula: 'V15432198', telefono: '04145432198', amount: 185.0, balanceBefore: 5829, trxDate: '2026-12-08', hour: '21:00', cardNumberMasked: '************8820' },
  ]),

  ...buildKindBatch('transferencia', 'transferencia', 'transfer', '105006', '206', 'debit', [
    { idx: 1, bancoCodigo: '0105', cedula: 'V12345678', telefono: '04141234567', amount: 1500.0, balanceBefore: 12034.26, trxDate: '2026-12-01', hour: '08:30', accountNumberMasked: '****************1234' },
    { idx: 2, bancoCodigo: '0105', cedula: 'V15432198', telefono: '04145432198', amount: 950.0, balanceBefore: 5644, trxDate: '2026-12-02', hour: '09:45', accountNumberMasked: '****************5678' },
    { idx: 3, bancoCodigo: '0134', cedula: 'V11223344', telefono: '04121122334', amount: 2200.0, balanceBefore: 24748.5, trxDate: '2026-12-03', hour: '10:50', accountNumberMasked: '****************3344' },
    { idx: 4, bancoCodigo: '0102', cedula: 'V14725836', telefono: '04164725836', amount: 1100.0, balanceBefore: 18510.75, trxDate: '2026-12-04', hour: '11:15', accountNumberMasked: '****************5836' },
    { idx: 5, bancoCodigo: '0105', cedula: 'V12345678', telefono: '04141234567', amount: 780.5, balanceBefore: 10534.26, trxDate: '2026-12-05', hour: '13:20', accountNumberMasked: '****************1234' },
    { idx: 6, bancoCodigo: '0105', cedula: 'V15432198', telefono: '04145432198', amount: 420.0, balanceBefore: 4694, trxDate: '2026-12-06', hour: '14:40', accountNumberMasked: '****************5678' },
    { idx: 7, bancoCodigo: '0134', cedula: 'V18345612', telefono: '04128345612', amount: 1350.0, balanceBefore: 11790, trxDate: '2026-12-07', hour: '16:10', accountNumberMasked: '****************5612' },
    { idx: 8, bancoCodigo: '0105', cedula: 'V12345678', telefono: '04141234567', amount: 640.0, balanceBefore: 9753.76, trxDate: '2026-12-08', hour: '17:55', accountNumberMasked: '****************1234' },
  ]),
];
