export type AccountStatus = 'ACTIVA' | 'BLOQUEADA';
export type SupportedBankCode = '0105' | '0134' | '0102';

export interface MockAccount {
  id: string;
  cedula: string;
  telefono: string;
  bancoCodigo: SupportedBankCode;
  bancoNombre: string;
  titular: string;
  saldoInicial: number;
  saldoActual: number;
  estado: AccountStatus;
}

export const INITIAL_MOCK_ACCOUNTS: readonly MockAccount[] = [
  // ================= BANCO MERCANTIL (0105) - 4 clientes =================
  {
    id: 'mercantil-v12345678',
    cedula: 'V12345678',
    telefono: '04141234567',
    bancoCodigo: '0105',
    bancoNombre: 'Banco Mercantil',
    titular: 'Carlos Eduardo Mendoza',
    saldoInicial: 15000.0,
    saldoActual: 15000.0,
    estado: 'ACTIVA',
  },
  {
    id: 'mercantil-v87654321',
    cedula: 'V87654321',
    telefono: '04247654321',
    bancoCodigo: '0105',
    bancoNombre: 'Banco Mercantil',
    titular: 'María Fernanda Rojas',
    saldoInicial: 5000.0,
    saldoActual: 5000.0,
    estado: 'BLOQUEADA',
  },
  {
    id: 'mercantil-v15432198',
    cedula: 'V15432198',
    telefono: '04145432198',
    bancoCodigo: '0105',
    bancoNombre: 'Banco Mercantil',
    titular: 'Luis Alejandro Herrera',
    saldoInicial: 8500.0,
    saldoActual: 8500.0,
    estado: 'ACTIVA',
  },
  {
    id: 'mercantil-v20987654',
    cedula: 'V20987654',
    telefono: '04240987654',
    bancoCodigo: '0105',
    bancoNombre: 'Banco Mercantil',
    titular: 'Valentina Sofía Castillo',
    saldoInicial: 95.0,
    saldoActual: 95.0,
    estado: 'ACTIVA',
  },

  // ================= BANESCO (0134) - 4 clientes =================
  {
    id: 'banesco-v11223344',
    cedula: 'V11223344',
    telefono: '04121122334',
    bancoCodigo: '0134',
    bancoNombre: 'Banesco Banco Universal',
    titular: 'José Antonio Bolívar',
    saldoInicial: 25000.0,
    saldoActual: 25000.0,
    estado: 'ACTIVA',
  },
  {
    id: 'banesco-v99887766',
    cedula: 'V99887766',
    telefono: '04169988776',
    bancoCodigo: '0134',
    bancoNombre: 'Banesco Banco Universal',
    titular: 'Ana Lucía Pérez',
    saldoInicial: 120.5,
    saldoActual: 120.5,
    estado: 'ACTIVA',
  },
  {
    id: 'banesco-v18345612',
    cedula: 'V18345612',
    telefono: '04128345612',
    bancoCodigo: '0134',
    bancoNombre: 'Banesco Banco Universal',
    titular: 'Ricardo Andrés Gómez',
    saldoInicial: 12400.0,
    saldoActual: 12400.0,
    estado: 'ACTIVA',
  },
  {
    id: 'banesco-v22446688',
    cedula: 'V22446688',
    telefono: '04262446688',
    bancoCodigo: '0134',
    bancoNombre: 'Banesco Banco Universal',
    titular: 'Gabriela Beatriz Morales',
    saldoInicial: 3200.0,
    saldoActual: 3200.0,
    estado: 'BLOQUEADA',
  },

  // ================= BANCO DE VENEZUELA (0102) - 4 clientes =================
  {
    id: 'bdv-v14725836',
    cedula: 'V14725836',
    telefono: '04164725836',
    bancoCodigo: '0102',
    bancoNombre: 'Banco de Venezuela',
    titular: 'Miguel Ángel Navarro',
    saldoInicial: 18500.0,
    saldoActual: 18500.0,
    estado: 'ACTIVA',
  },
  {
    id: 'bdv-v19283746',
    cedula: 'V19283746',
    telefono: '04269283746',
    bancoCodigo: '0102',
    bancoNombre: 'Banco de Venezuela',
    titular: 'Camila Andrea Silva',
    saldoInicial: 6400.75,
    saldoActual: 6400.75,
    estado: 'ACTIVA',
  },
  {
    id: 'bdv-v25112233',
    cedula: 'V25112233',
    telefono: '04145112233',
    bancoCodigo: '0102',
    bancoNombre: 'Banco de Venezuela',
    titular: 'Diego Armando Vargas',
    saldoInicial: 75.25,
    saldoActual: 75.25,
    estado: 'ACTIVA',
  },
  {
    id: 'bdv-v16998877',
    cedula: 'V16998877',
    telefono: '04126998877',
    bancoCodigo: '0102',
    bancoNombre: 'Banco de Venezuela',
    titular: 'Patricia Elena Márquez',
    saldoInicial: 4100.0,
    saldoActual: 4100.0,
    estado: 'BLOQUEADA',
  },
];
