import { TaxBracket } from './types';

// Tabela INSS 2026 (Projeção com base no reajuste de 3,9%)
// Teto: R$ 8.475,55
// Salário Mínimo: R$ 1.621,00
export const INSS_TABLE: TaxBracket[] = [
  { limit: 1621.00, rate: 0.075, deduction: 0 },
  { limit: 2902.84, rate: 0.09, deduction: 24.32 },
  { limit: 4354.27, rate: 0.12, deduction: 111.40 },
  { limit: 8475.55, rate: 0.14, deduction: 198.49 },
];
export const INSS_CEILING = 8475.55;
export const MINIMUM_WAGE = 1621.00;

// Tabela IRRF (Mantida a vigente - atualização geralmente em Maio/Fev)
export const IRRF_TABLE: TaxBracket[] = [
  { limit: 2259.20, rate: 0, deduction: 0 },
  { limit: 2826.65, rate: 0.075, deduction: 169.44 },
  { limit: 3751.05, rate: 0.15, deduction: 381.44 },
  { limit: 4664.68, rate: 0.225, deduction: 662.77 },
  { limit: null, rate: 0.275, deduction: 896.00 },
];

export const DEDUCTION_PER_DEPENDENT = 189.59;
export const SIMPLIFIED_DISCOUNT = 564.80; 

export const EMPLOYER_FGTS_RATE = 0.08;
export const EMPLOYER_INSS_PATRONAL_RATE = 0.20; // 20% sobre a folha (Lucro Real/Presumido)
export const VACATION_PROVISION_RATE = 1/12 * 1.3333; // 1/12 + 1/3
export const THIRTEENTH_PROVISION_RATE = 1/12; // 1/12