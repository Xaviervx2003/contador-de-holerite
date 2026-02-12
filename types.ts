export interface InssStep {
  range: string;
  rate: number;
  calculatedValue: number;
}

export interface IrrfData {
  method: 'SIMPLIFIED' | 'LEGAL';
  baseSalary: number;
  deductionAmount: number;
  rate: number;
  quotaDeduction: number;
}

// --- EMPLOYEE SIDE ---
export interface JobEntry {
  id: string;
  name: string;
  grossSalary: number;
  overtimeValue: number;
  dependents: number;
  discountVt: number;
  discountVr: number;
  otherDiscounts: number;
}

export interface JobResult {
  jobId: string;
  jobName: string;
  baseSalary: number; // Added for Payslip
  overtimeValue: number; // Added for Payslip
  grossTotal: number;
  inss: number;
  irrf: number;
  netSalary: number;
  discounts: {
    inss: number;
    irrf: number;
    vt: number;
    vr: number;
    others: number;
  };
  irrfData: IrrfData;
}

export interface CalculationResult {
  jobs: JobResult[];
  totalGross: number;
  totalNet: number;
  totalInss: number;
  totalIrrf: number;
  inssSteps: InssStep[];
  effectiveRate: number;
}

// --- EMPLOYER SIDE ---

export type TaxRegime = 'SIMPLES_ISENTO' | 'SIMPLES_ANEXO_IV' | 'LUCRO_REAL_PRESUMIDO';

export interface EmployerConfig {
  regime: TaxRegime;
  fap: number; // Fator Acidentário de Prevenção (0.5 a 2.0)
  rat: number; // Risco Ambiental do Trabalho (1, 2 ou 3%)
  terceiros: number; // Outras Entidades (ex: 5.8%)
}

export interface EmployeeInput {
  id: string;
  name: string;
  baseSalary: number;
  overtimeValue: number;
  hasVt: boolean;
  vtDailyCost: number; // Custo unitário da passagem
  vtDays: number;      // Dias trabalhados
  hasVr: boolean;
  vrMonthlyCost: number; // Custo total mensal para a empresa
  vrCoparticipation: number; // Valor descontado do funcionário
}

export interface EmployeeCostDetail {
  id: string;
  name: string;
  remuneration: number;
  // Encargos Diretos
  fgts: number;
  inssPatronal: number; // CPP + RAT ajustado + Terceiros
  // Provisões (Férias + 1/3 + 13º)
  provisions: number;
  // Encargos sobre Provisões (O "custo escondido")
  chargesOnProvisions: number;
  // Benefícios (Custo Líquido para empresa)
  vtCost: number;
  vrCost: number;
  // Total
  totalCost: number;
}

export interface EmployerCostResult {
  employees: EmployeeCostDetail[];
  config: EmployerConfig;
  totalPayroll: number; // Soma dos salários/remunerações
  totalTaxes: number; // FGTS + INSS Patronal Total
  totalProvisions: number; // Soma das provisões + encargos sobre elas
  totalBenefits: number; // Soma VT + VR
  grandTotal: number; // Custo total da folha
}

export enum TabOption {
  EMPLOYEE = 'EMPLOYEE',
  EMPLOYER = 'EMPLOYER'
}

export interface TaxBracket {
  limit: number | null;
  rate: number;
  deduction: number;
}