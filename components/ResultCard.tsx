import React, { useState } from 'react';
import { CalculationResult, EmployerCostResult, JobResult } from '../types';
import { PayslipModal } from './PayslipModal';
import { AccountingModal } from './AccountingModal';
import { 
  ArrowDownCircle, 
  DollarSign, 
  Briefcase, 
  ChevronDown, 
  ChevronUp, 
  Calculator,
  Building,
  Users,
  PieChart as PieIcon,
  HelpCircle,
  Landmark,
  FileText,
  BookOpen
} from 'lucide-react';

interface ResultCardProps {
  employeeResult?: CalculationResult;
  employerResult?: EmployerCostResult;
  type: 'employee' | 'employer';
}

const formatCurrency = (val: number) => {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(val);
};

const formatPercent = (val: number) => {
  return new Intl.NumberFormat('pt-BR', { style: 'percent', minimumFractionDigits: 1, maximumFractionDigits: 2 }).format(val);
};

export const ResultCard: React.FC<ResultCardProps> = ({ employeeResult, employerResult, type }) => {
  const [showDetails, setShowDetails] = useState(false);
  const [selectedJobForPayslip, setSelectedJobForPayslip] = useState<JobResult | null>(null);
  const [selectedJobForAccounting, setSelectedJobForAccounting] = useState<JobResult | null>(null);

  // --- EMPLOYEE VIEW ---
  if (type === 'employee' && employeeResult) {
    const { jobs, inssSteps } = employeeResult;

    return (
      <div className="space-y-6">
        {/* Global Summary Card */}
        <div className="bg-white rounded-2xl shadow-xl border border-slate-100 overflow-hidden">
          <div className="bg-gradient-to-br from-emerald-500 to-emerald-700 p-6 text-white relative overflow-hidden">
            <div className="absolute top-0 right-0 p-4 opacity-10">
              <DollarSign className="w-32 h-32 -rotate-12" />
            </div>
            
            <h3 className="text-emerald-100 text-sm font-semibold uppercase tracking-wider mb-1">Resultado Consolidado (Total)</h3>
            <div className="flex flex-col md:flex-row md:items-end gap-2">
              <span className="text-4xl md:text-5xl font-bold">{formatCurrency(employeeResult.totalNet)}</span>
              <span className="text-emerald-100 font-medium mb-1">Líquido Total</span>
            </div>
             <div className="mt-4 flex gap-4 text-sm bg-white/10 p-3 rounded-lg backdrop-blur-sm w-fit">
              <div>
                <span className="block text-emerald-200 text-xs">Total Bruto (+ Extras)</span>
                <span className="font-semibold">{formatCurrency(employeeResult.totalGross)}</span>
              </div>
              <div className="w-px bg-white/20"></div>
               <div>
                <span className="block text-emerald-200 text-xs">Descontos Totais</span>
                <span className="font-semibold text-red-200">
                    - {formatCurrency(employeeResult.totalGross - employeeResult.totalNet)}
                </span>
              </div>
            </div>
          </div>

          <div className="bg-slate-50 border-b border-slate-200">
             <button 
              onClick={() => setShowDetails(!showDetails)}
              className="w-full py-3 px-6 flex items-center justify-center gap-2 text-sm font-medium text-slate-600 hover:text-emerald-600 hover:bg-slate-100 transition-colors"
            >
              {showDetails ? 'Ocultar Detalhes Globais' : 'Ver Cálculo do INSS Global'}
              {showDetails ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </button>
             {showDetails && (
              <div className="p-6 animate-in slide-in-from-top-4 duration-300">
                <h4 className="flex items-center gap-2 font-bold text-slate-800 mb-4">
                    <Calculator className="w-5 h-5 text-emerald-600" />
                    INSS Acumulado (Soma das Empresas)
                </h4>
                <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
                    <table className="w-full text-sm text-left">
                    <thead className="bg-slate-100 text-slate-600">
                        <tr>
                        <th className="px-4 py-2">Faixa Salarial</th>
                        <th className="px-4 py-2">Alíquota</th>
                        <th className="px-4 py-2 text-right">Valor</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                        {inssSteps.map((step, idx) => (
                        <tr key={idx}>
                            <td className="px-4 py-2 text-slate-600">{step.range}</td>
                            <td className="px-4 py-2 text-slate-600">{formatPercent(step.rate)}</td>
                            <td className="px-4 py-2 text-right font-medium text-slate-800">
                            {formatCurrency(step.calculatedValue)}
                            </td>
                        </tr>
                        ))}
                        <tr className="bg-slate-50 font-bold">
                        <td colSpan={2} className="px-4 py-2 text-slate-800">Total INSS Retido</td>
                        <td className="px-4 py-2 text-right text-red-600">{formatCurrency(employeeResult.totalInss)}</td>
                        </tr>
                    </tbody>
                    </table>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Individual Job Cards */}
        <h3 className="text-lg font-bold text-slate-800 flex items-center gap-2">
            <Building className="w-5 h-5 text-slate-500" />
            Detalhamento por Empresa
        </h3>
        
        <div className="grid grid-cols-1 gap-4">
            {jobs.map((job, index) => (
                <div key={job.jobId} className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden relative">
                    <div className="bg-slate-50 px-6 py-3 border-b border-slate-200 flex justify-between items-center">
                        <div className="flex items-center gap-2">
                            <span className="bg-emerald-100 text-emerald-700 text-xs font-bold px-2 py-1 rounded-md">
                                {index + 1}
                            </span>
                            <span className="font-semibold text-slate-700">{job.jobName}</span>
                        </div>
                        <span className="text-sm font-bold text-emerald-600">
                            Líquido: {formatCurrency(job.netSalary)}
                        </span>
                    </div>
                    <div className="p-6">
                         {/* IRRF Warning Banner - Educational */}
                         {job.irrfData.method === 'SIMPLIFIED' && job.discounts.irrf > 0 && (
                            <div className="mb-4 bg-blue-50 border border-blue-100 rounded-lg p-3 text-xs text-blue-800 flex items-start gap-2">
                                <InfoIcon className="w-4 h-4 shrink-0 mt-0.5" />
                                <p>
                                    <strong>Benefício da Lei 14.663/23:</strong> O desconto simplificado de <strong>R$ 564,80</strong> foi aplicado ao cálculo do seu IRRF pois é mais vantajoso que a soma das suas deduções legais (INSS + Dependentes). Isso aumentou seu salário líquido.
                                </p>
                            </div>
                        )}

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-4 text-sm mb-4">
                            <div className="flex justify-between border-b border-slate-100 pb-1">
                                <span className="text-slate-500">Salário + Extras</span>
                                <span className="font-medium text-slate-800">{formatCurrency(job.grossTotal)}</span>
                            </div>
                            <div className="flex justify-between border-b border-slate-100 pb-1 text-red-600">
                                <span className="flex items-center gap-1"><ArrowDownCircle className="w-3 h-3"/> INSS</span>
                                <span className="font-medium">- {formatCurrency(job.discounts.inss)}</span>
                            </div>
                            <div className="flex justify-between border-b border-slate-100 pb-1 text-red-600">
                                <span className="flex items-center gap-1"><ArrowDownCircle className="w-3 h-3"/> IRRF ({job.irrfData.method === 'SIMPLIFIED' ? 'Simpl.' : 'Legal'})</span>
                                <span className="font-medium">- {formatCurrency(job.discounts.irrf)}</span>
                            </div>
                            {job.discounts.vt > 0 && (
                                <div className="flex justify-between border-b border-slate-100 pb-1 text-orange-600">
                                    <span className="flex items-center gap-1"><ArrowDownCircle className="w-3 h-3"/> Vale Transporte</span>
                                    <span className="font-medium">- {formatCurrency(job.discounts.vt)}</span>
                                </div>
                            )}
                            {job.discounts.vr > 0 && (
                                <div className="flex justify-between border-b border-slate-100 pb-1 text-orange-600">
                                    <span className="flex items-center gap-1"><ArrowDownCircle className="w-3 h-3"/> Vale Refeição</span>
                                    <span className="font-medium">- {formatCurrency(job.discounts.vr)}</span>
                                </div>
                            )}
                        </div>
                        
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                            <button 
                                onClick={() => setSelectedJobForPayslip(job)}
                                className="w-full flex items-center justify-center gap-2 bg-slate-800 text-white text-sm font-bold py-3 px-4 rounded-xl hover:bg-slate-700 transition-colors shadow-sm"
                            >
                                <FileText className="w-4 h-4" />
                                Ver Holerite
                            </button>
                             <button 
                                onClick={() => setSelectedJobForAccounting(job)}
                                className="w-full flex items-center justify-center gap-2 bg-white text-slate-700 border border-slate-300 text-sm font-bold py-3 px-4 rounded-xl hover:bg-slate-50 hover:border-slate-400 transition-all shadow-sm group"
                            >
                                <BookOpen className="w-4 h-4 text-emerald-600 group-hover:scale-110 transition-transform" />
                                Ver Contabilização
                            </button>
                        </div>
                    </div>
                </div>
            ))}
        </div>
        
        {/* Render Modals */}
        {selectedJobForPayslip && (
            <PayslipModal 
                job={selectedJobForPayslip} 
                onClose={() => setSelectedJobForPayslip(null)} 
            />
        )}
        {selectedJobForAccounting && (
            <AccountingModal 
                job={selectedJobForAccounting} 
                onClose={() => setSelectedJobForAccounting(null)} 
            />
        )}
      </div>
    );
  }

  // --- EMPLOYER VIEW ---
  if (type === 'employer' && employerResult) {
    const multiplier = employerResult.totalPayroll > 0 
        ? (employerResult.grandTotal / employerResult.totalPayroll).toFixed(2) 
        : '0.00';
    
    // Labels for Regime
    const regimeLabels = {
        'SIMPLES_ISENTO': 'Simples Nacional (Isento CPP)',
        'SIMPLES_ANEXO_IV': 'Simples Nacional (Anexo IV)',
        'LUCRO_REAL_PRESUMIDO': 'Lucro Real / Presumido'
    };

    // Calculate specific aggregate totals from the employee list to separate taxes
    const totalInssPatronal = employerResult.employees.reduce((acc, curr) => acc + curr.inssPatronal, 0);
    const totalFgts = employerResult.employees.reduce((acc, curr) => acc + curr.fgts, 0);

    return (
      <div className="space-y-6">
        {/* Main Cost Card */}
        <div className="bg-white rounded-2xl shadow-xl border border-slate-100 overflow-hidden">
         {/* Header / Hero Section */}
         <div className="bg-gradient-to-br from-blue-600 to-blue-800 p-6 text-white relative overflow-hidden">
          <div className="absolute top-0 right-0 p-4 opacity-10">
            <Briefcase className="w-32 h-32 rotate-12" />
          </div>
          
          <h3 className="text-blue-100 text-sm font-semibold uppercase tracking-wider mb-1">Custo Total da Folha</h3>
          <div className="flex flex-col md:flex-row md:items-end gap-2">
            <span className="text-4xl md:text-5xl font-bold">{formatCurrency(employerResult.grandTotal)}</span>
          </div>
          
          <div className="flex flex-wrap gap-3 mt-4">
             <div className="bg-white/10 p-2 px-3 rounded-lg backdrop-blur-sm">
                <span className="text-blue-100 text-xs block">Multiplicador da Folha</span>
                <span className="font-bold text-white text-sm">{multiplier}x o salário</span>
            </div>
            <div className="bg-white/10 p-2 px-3 rounded-lg backdrop-blur-sm">
                <span className="text-blue-100 text-xs block">Funcionários</span>
                <span className="font-bold text-white text-sm">{employerResult.employees.length}</span>
            </div>
            <div className="bg-white/10 p-2 px-3 rounded-lg backdrop-blur-sm">
                <span className="text-blue-100 text-xs block">Regime</span>
                <span className="font-bold text-white text-sm">{regimeLabels[employerResult.config.regime]}</span>
            </div>
          </div>
        </div>

        {/* Global Breakdown */}
        <div className="p-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4 border-b border-slate-100">
             <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                <div className="text-slate-400 mb-2"><DollarSign className="w-5 h-5"/></div>
                <p className="text-xs text-slate-500 uppercase font-bold">Salários + Extras</p>
                <p className="text-lg font-bold text-slate-700">{formatCurrency(employerResult.totalPayroll)}</p>
             </div>
             
             {/* New Card: INSS Patronal */}
             <div className="p-4 rounded-xl bg-indigo-50 border border-indigo-100">
                <div className="text-indigo-400 mb-2"><Landmark className="w-5 h-5"/></div>
                <p className="text-xs text-indigo-500 uppercase font-bold">INSS Patronal</p>
                <p className="text-lg font-bold text-indigo-700">{formatCurrency(totalInssPatronal)}</p>
                <p className="text-[10px] text-indigo-400 mt-1">CPP + RAT + Terceiros</p>
             </div>

             <div className="p-4 rounded-xl bg-red-50 border border-red-100">
                <div className="text-red-400 mb-2"><PieIcon className="w-5 h-5"/></div>
                <p className="text-xs text-red-500 uppercase font-bold">FGTS (8%)</p>
                <p className="text-lg font-bold text-red-700">{formatCurrency(totalFgts)}</p>
             </div>

             <div className="p-4 rounded-xl bg-orange-50 border border-orange-100">
                <div className="text-orange-400 mb-2"><HelpCircle className="w-5 h-5"/></div>
                <p className="text-xs text-orange-500 uppercase font-bold">Provisões (Férias/13º)</p>
                <p className="text-lg font-bold text-orange-700">{formatCurrency(employerResult.totalProvisions)}</p>
                <p className="text-[10px] text-orange-500 mt-1">*Inclui encargos sobre provisões</p>
             </div>
             <div className="p-4 rounded-xl bg-purple-50 border border-purple-100">
                <div className="text-purple-400 mb-2"><Users className="w-5 h-5"/></div>
                <p className="text-xs text-purple-500 uppercase font-bold">Benefícios (VT/VR)</p>
                <p className="text-lg font-bold text-purple-700">{formatCurrency(employerResult.totalBenefits)}</p>
             </div>
        </div>
        
        {/* Toggle Details */}
        <div className="bg-slate-50">
             <button 
              onClick={() => setShowDetails(!showDetails)}
              className="w-full py-3 px-6 flex items-center justify-center gap-2 text-sm font-medium text-slate-600 hover:text-blue-600 hover:bg-slate-100 transition-colors"
            >
              {showDetails ? 'Ocultar Detalhes por Funcionário' : 'Ver Custo por Funcionário'}
              {showDetails ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </button>
        </div>
      </div>

      {/* Employee List Breakdown */}
      {showDetails && (
        <div className="space-y-4 animate-in slide-in-from-top-4 duration-300">
            <h3 className="text-lg font-bold text-slate-800 flex items-center gap-2">
                <Users className="w-5 h-5 text-slate-500" />
                Detalhamento por Colaborador
            </h3>
            {employerResult.employees.map((emp, idx) => (
                <div key={emp.id} className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-sm">
                    <div className="bg-slate-50 px-4 py-3 border-b border-slate-100 flex justify-between items-center">
                        <div className="flex items-center gap-2">
                             <span className="bg-blue-100 text-blue-700 text-xs font-bold px-2 py-1 rounded-md">
                                {idx + 1}
                            </span>
                            <span className="font-bold text-slate-700">{emp.name}</span>
                        </div>
                        <span className="font-bold text-blue-700">{formatCurrency(emp.totalCost)}</span>
                    </div>
                    <div className="p-4 grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                        <div>
                            <span className="block text-xs text-slate-400 uppercase">Remuneração</span>
                            <span className="font-medium text-slate-700">{formatCurrency(emp.remuneration)}</span>
                        </div>
                        <div>
                            <span className="block text-xs text-slate-400 uppercase">FGTS (8%)</span>
                            <span className="font-medium text-slate-700">{formatCurrency(emp.fgts)}</span>
                        </div>
                         <div>
                            <span className="block text-xs text-slate-400 uppercase">INSS Patronal</span>
                            <span className="font-medium text-slate-700">{formatCurrency(emp.inssPatronal)}</span>
                        </div>
                         <div>
                            <span className="block text-xs text-slate-400 uppercase">Provisões + Encargos</span>
                            <span className="font-medium text-slate-700">{formatCurrency(emp.provisions + emp.chargesOnProvisions)}</span>
                        </div>
                        {(emp.vtCost > 0 || emp.vrCost > 0) && (
                            <div className="col-span-2 md:col-span-4 border-t border-slate-50 pt-2 mt-1">
                                <span className="text-xs text-slate-400 mr-2">Benefícios (Custo Empresa):</span>
                                <span className="text-slate-600">
                                    {emp.vtCost > 0 && `VT: ${formatCurrency(emp.vtCost)} `}
                                    {emp.vrCost > 0 && `VR: ${formatCurrency(emp.vrCost)}`}
                                </span>
                            </div>
                        )}
                    </div>
                </div>
            ))}
        </div>
      )}
      </div>
    );
  }

  return null;
};

// Helper Icon for Banner
function InfoIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg
      {...props}
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <circle cx="12" cy="12" r="10" />
      <path d="M12 16v-4" />
      <path d="M12 8h.01" />
    </svg>
  )
}