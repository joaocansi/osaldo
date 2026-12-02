import { z } from 'zod';

export const accountKindSchema = z.enum(['CHECKING', 'SAVINGS', 'CASH', 'INVESTMENT', 'OTHER']);
export const cardBrandSchema = z.enum([
  'MASTERCARD',
  'VISA',
  'ELO',
  'AMEX',
  'HIPERCARD',
  'OTHER',
]);
export const targetTypeSchema = z.enum(['ACCOUNT', 'CARD']);
export const directionSchema = z.enum(['INCOME', 'EXPENSE']);
export const txStatusSchema = z.enum(['POSTED', 'PENDING']);

export const createAccountSchema = z.object({
  name: z.string().min(2, 'Informe o nome da conta').max(80),
  institutionName: z.string().max(80).optional(),
  kind: accountKindSchema,
  initialBalance: z.number().finite(),
  currencyCode: z.string().length(3).optional(),
  color: z.string().max(20).optional(),
});

export const updateAccountSchema = z.object({
  name: z.string().min(2).max(80).optional(),
  institutionName: z.string().max(80).optional(),
  kind: accountKindSchema.optional(),
  balance: z.number().finite().optional(),
  color: z.string().max(20).optional(),
});

export const createCardSchema = z.object({
  name: z.string().min(2, 'Informe o nome do cartão').max(80),
  institutionName: z.string().max(80).optional(),
  brand: cardBrandSchema,
  lastFourDigits: z.string().max(10).optional(),
  creditLimit: z.number().finite().min(0, 'O limite deve ser maior ou igual a zero'),
  currentBalance: z.number().finite().min(0).optional(),
  closingDay: z.number().int().min(1).max(31).optional(),
  dueDay: z.number().int().min(1).max(31).optional(),
  currencyCode: z.string().length(3).optional(),
});

export const updateCardSchema = z.object({
  name: z.string().min(2).max(80).optional(),
  institutionName: z.string().max(80).optional(),
  brand: cardBrandSchema.optional(),
  lastFourDigits: z.string().max(10).optional(),
  creditLimit: z.number().finite().min(0).optional(),
  closingDay: z.number().int().min(1).max(31).optional(),
  dueDay: z.number().int().min(1).max(31).optional(),
});

export const createTransactionSchema = z.object({
  targetType: targetTypeSchema,
  targetId: z.string().min(1, 'Selecione a conta ou cartão'),
  date: z.string().min(8, 'Informe a data da transação'),
  description: z.string().min(2, 'Informe uma descrição').max(140),
  amount: z.number().finite().positive('O valor deve ser maior que zero'),
  direction: directionSchema,
  category: z.string().min(1).max(60),
  status: txStatusSchema.optional(),
  paymentMethod: z.string().max(60).optional(),
  installmentNumber: z.number().int().min(1).optional(),
  totalInstallments: z.number().int().min(1).optional(),
  notes: z.string().max(300).optional(),
});

export const connectSessionSchema = z.object({
  connectionId: z.string().optional(),
  clientUserId: z.string().optional(),
});

export const registerConnectionSchema = z.object({
  externalConnectionId: z
    .string()
    .min(4, 'Informe um identificador válido da conexão (Item ID).'),
});
