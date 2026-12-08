export type BankCode = '0105' | '0134' | (string & {});

export interface UnifiedC2PRequest {
  bankCode: BankCode;
  cedula: string;
  telefono: string;
  amount: number;
  concept?: string;
  otp?: string;
  merchantId?: string;
  terminalId?: string;
}

export interface UnifiedValidateRequest {
  bankCode: BankCode;
  cedula: string;
  telefono: string;
  amount?: number;
  reference?: string;
}

export interface UnifiedPaymentResult {
  ok: boolean;
  httpStatus: 200 | 400 | 403 | 404;
  bankCode: string;
  bankName: string;
  status: 'APPROVED' | 'REJECTED';
  bankStatusCode: string;
  message: string;
  reference?: string;
  amount?: number;
  remainingBalance?: number;
  rawBankResponse: Record<string, unknown>;
}

export interface BankMetadata {
  code: string;
  name: string;
  shortName: string;
  supportsC2P: boolean;
  supportsValidate: boolean;
  sandboxEndpoints: string[];
}

export interface BankAdapter extends BankMetadata {
  processC2P(req: UnifiedC2PRequest): Promise<UnifiedPaymentResult>;
  validatePayment(req: UnifiedValidateRequest): Promise<UnifiedPaymentResult>;
}
