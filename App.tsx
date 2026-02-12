import React, { useState, useEffect, useCallback } from 'react';
import { 
  Calculator, 
  User, 
  Building2, 
  Loader2, 
  Info,
  Sparkles,
  ArrowRight,
  Plus,
  Trash2,
  Settings,
  X
} from 'lucide-react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend } from 'recharts';
import { 
    TabOption, 
    CalculationResult, 
    EmployerCostResult, 
    InssStep, 
    IrrfData, 
    JobEntry, 
    JobResult,
    EmployeeInput,
    EmployerConfig,
    TaxRegime,
    EmployeeCostDetail
} from './types';
import { 
  INSS_TABLE, 
  IRRF_TABLE, 
  DEDUCTION_PER_DEPENDENT, 
  SIMPLIFIED_DISCOUNT, 
  INSS_CEILING,
  VACATION_PROVISION_RATE,
  THIRTEENTH_PROVISION_RATE
} from './constants';
import { ResultCard } from './components/ResultCard';
import { getFinancialAdvice } from './services/geminiService';

const App: React.FC = () => {
  // Global State
  const [activeTab, setActiveTab] = useState<TabOption>(TabOption.EMPLOYEE);
  
  // --- EMPLOYEE TAB STATE (Sou Funcionario) ---
  const [jobs, setJobs] = useState<JobEntry[]>([
    { id: '1', name: 'Empresa Principal', grossSalary: 0, overtimeValue: 0, dependents: 0, discountVt: 0, discountVr: 0, otherDiscounts: 0 }
  ]);
  const [employeeResult, setEmployeeResult] = useState<CalculationResult | null>(null);

  // --- EMPLOYER TAB STATE (Sou Empresa) ---
  const [employerConfig, setEmployerConfig] = useState<EmployerConfig>({
      regime: 'SIMPLES_ISENTO',
      fap: 1.0,
      rat: 2.0,
      terceiros: 5.8
  });

  const [employees, setEmployees] = useState<EmployeeInput[]>([
      { 
          id: '1', 
          name: 'Funcionário 1', 
          baseSalary: 0, 
          overtimeValue: 0, 
          hasVt: false, 
          vtDailyCost: 0, 
          vtDays: 22, 
          hasVr: false, 
          vrMonthlyCost: 0, 
          vrCoparticipation: 0 
      }
  ]);
  const [employerResult, setEmployerResult] = useState<EmployerCostResult | null>(null);
  const [showEmployerSettings, setShowEmployerSettings] = useState<boolean>(false);

  // AI State
  const [aiAdvice, setAiAdvice] = useState<string>('');
  const [isLoadingAi, setIsLoadingAi] = useState<boolean>(false);
  const [showAiModal, setShowAiModal] = useState<boolean>(false);

  // --- HELPERS: Employee Tab ---
  const addJob = () => {
    setJobs(prev => [...prev, {
      id: Date.now().toString(),
      name: `Empresa ${prev.length + 1}`,
      grossSalary: 0,
      overtimeValue: 0,
      dependents: 0,
      discountVt: 0,
      discountVr: 0,
      otherDiscounts: 0
    }]);
  };

  const removeJob = (id: string) => {
    if (jobs.length > 1) setJobs(prev => prev.filter(j => j.id !== id));
  };

  const updateJob = (id: string, field: keyof JobEntry, value: number | string) => {
    setJobs(prev => prev.map(job => job.id === id ? { ...job, [field]: value } : job));
  };

  // --- HELPERS: Employer Tab ---
  const addEmployee = () => {
      setEmployees(prev => [...prev, {
          id: Date.now().toString(),
          name: `Funcionário ${prev.length + 1}`,
          baseSalary: 0,
          overtimeValue: 0,
          hasVt: false,
          vtDailyCost: 0,
          vtDays: 22,
          hasVr: false,
          vrMonthlyCost: 0,
          vrCoparticipation: 0
      }]);
  };

  const removeEmployee = (id: string) => {
      if (employees.length > 1) setEmployees(prev => prev.filter(e => e.id !== id));
  };

  const updateEmployee = (id: string, field: keyof EmployeeInput, value: any) => {
      setEmployees(prev => prev.map(e => e.id === id ? { ...e, [field]: value } : e));
  };

  // --- CALCULATION LOGIC ---

  // 1. Employee Calculation (Sou Funcionario)
  const calculateInssOnRange = (startRange: number, endRange: number): { value: number, steps: InssStep[] } => {
    let tax = 0;
    const steps: InssStep[] = [];
    let previousLimit = 0;
    for (const bracket of INSS_TABLE) {
       const bracketLimit = bracket.limit || INSS_CEILING;
       const overlapStart = Math.max(previousLimit, startRange);
       const overlapEnd = Math.min(bracketLimit, endRange);
       if (overlapEnd > overlapStart) {
          const taxableAmount = overlapEnd - overlapStart;
          const taxStep = taxableAmount * bracket.rate;
          tax += taxStep;
          steps.push({
             range: `De R$ ${overlapStart.toFixed(2)} até R$ ${overlapEnd.toFixed(2)}`,
             rate: bracket.rate,
             calculatedValue: taxStep
          });
       }
       previousLimit = bracketLimit;
    }
    return { value: tax, steps };
  };

  const calculateEmployeeSide = useCallback(() => {
    const calculatedJobs: JobResult[] = [];
    let cumulativeInssBase = 0;
    let globalInssSteps: InssStep[] = [];
    let totalGross = 0;
    let totalNet = 0;
    let totalInss = 0;
    let totalIrrf = 0;

    for (const job of jobs) {
       const grossTotal = Number(job.grossSalary) + Number(job.overtimeValue);
       
       if (grossTotal <= 0) {
           calculatedJobs.push({
               jobId: job.id,
               jobName: job.name,
               baseSalary: 0,
               overtimeValue: 0,
               grossTotal: 0,
               inss: 0,
               irrf: 0,
               netSalary: 0,
               discounts: { inss: 0, irrf: 0, vt: 0, vr: 0, others: 0 },
               irrfData: { method: 'SIMPLIFIED', baseSalary: 0, deductionAmount: 0, rate: 0, quotaDeduction: 0 }
           });
           continue;
       }

       // INSS
       const startBase = cumulativeInssBase;
       let endBase = startBase + grossTotal;
       if (endBase > INSS_CEILING) endBase = INSS_CEILING;
       const effectiveInssBase = Math.max(0, endBase - startBase);
       const inssResult = calculateInssOnRange(startBase, startBase + effectiveInssBase);
       const inssValue = inssResult.value;
       globalInssSteps = [...globalInssSteps, ...inssResult.steps];
       cumulativeInssBase += effectiveInssBase;

       // IRRF
       const legalBase = grossTotal - inssValue - (Number(job.dependents) * DEDUCTION_PER_DEPENDENT); 
       const simplifiedBase = grossTotal - SIMPLIFIED_DISCOUNT;
       
       const calculateIrrf = (base: number) => {
           for (const bracket of IRRF_TABLE) {
               if (bracket.limit === null || base <= bracket.limit) {
                   return {
                       tax: Math.max(0, (base * bracket.rate) - bracket.deduction),
                       rate: bracket.rate,
                       deduction: bracket.deduction
                   };
               }
           }
           return { tax: 0, rate: 0, deduction: 0 };
       };
       const legalRes = calculateIrrf(Math.max(0, legalBase));
       const simpleRes = calculateIrrf(Math.max(0, simplifiedBase));

       let irrfValue = 0;
       let irrfData: IrrfData;
       if (simpleRes.tax < legalRes.tax) {
           irrfValue = simpleRes.tax;
           irrfData = { method: 'SIMPLIFIED', baseSalary: Math.max(0, simplifiedBase), rate: simpleRes.rate, quotaDeduction: simpleRes.deduction, deductionAmount: SIMPLIFIED_DISCOUNT };
       } else {
           irrfValue = legalRes.tax;
           irrfData = { method: 'LEGAL', baseSalary: Math.max(0, legalBase), rate: legalRes.rate, quotaDeduction: legalRes.deduction, deductionAmount: Number(job.dependents) * DEDUCTION_PER_DEPENDENT };
       }

       const net = grossTotal - inssValue - irrfValue - Number(job.discountVt) - Number(job.discountVr) - Number(job.otherDiscounts);
       
       calculatedJobs.push({
           jobId: job.id, 
           jobName: job.name, 
           baseSalary: Number(job.grossSalary),
           overtimeValue: Number(job.overtimeValue),
           grossTotal, 
           inss: inssValue, 
           irrf: irrfValue, 
           netSalary: net,
           discounts: { inss: inssValue, irrf: irrfValue, vt: Number(job.discountVt), vr: Number(job.discountVr), others: Number(job.otherDiscounts) },
           irrfData
       });
       totalGross += grossTotal; totalNet += net; totalInss += inssValue; totalIrrf += irrfValue;
    }

    setEmployeeResult({ jobs: calculatedJobs, totalGross, totalNet, totalInss, totalIrrf, inssSteps: globalInssSteps, effectiveRate: totalGross > 0 ? ((totalInss + totalIrrf) / totalGross) * 100 : 0 });
  }, [jobs]);

  // 2. Employer Calculation (Sou Empresa)
  const calculateEmployerSide = useCallback(() => {
    const calcEmployees: EmployeeCostDetail[] = [];
    let grandTotalPayroll = 0;
    let grandTotalTaxes = 0;
    let grandTotalProvisions = 0;
    let grandTotalBenefits = 0;

    // Determine Rates based on Regime
    let patronalRate = 0; // CPP
    let ratRate = 0;
    let terceirosRate = 0;

    if (employerConfig.regime === 'SIMPLES_ISENTO') {
        // Anexo I, II, III, V
        patronalRate = 0;
        ratRate = 0;
        terceirosRate = 0;
    } else {
        // Anexo IV or Lucro Real/Presumido
        patronalRate = 0.20; // 20%
        // RAT adjusted by FAP
        ratRate = (employerConfig.rat / 100) * employerConfig.fap;
        
        if (employerConfig.regime === 'SIMPLES_ANEXO_IV') {
             terceirosRate = 0; // Usually exempt
        } else {
             terceirosRate = employerConfig.terceiros / 100;
        }
    }

    const totalPatronalPercent = patronalRate + ratRate + terceirosRate;
    const fgtsRate = 0.08;

    for (const emp of employees) {
        const remuneration = Number(emp.baseSalary) + Number(emp.overtimeValue);
        
        if (remuneration <= 0) continue;

        // 1. Encargos Diretos (sobre a folha do mês)
        const fgts = remuneration * fgtsRate;
        const inssPatronal = remuneration * totalPatronalPercent;

        // 2. Provisões (Férias + 1/3 e 13º)
        // Vacation Provision (1/12 avos + 1/3 constitucional) = ~11.11%
        // 13th Provision (1/12 avos) = 8.33%
        const vacationProv = remuneration * VACATION_PROVISION_RATE;
        const thirteenthProv = remuneration * THIRTEENTH_PROVISION_RATE;
        const totalProvisionsBase = vacationProv + thirteenthProv;

        // 3. Encargos sobre Provisões (Cascata)
        // Sobre o valor provisionado, também incide FGTS e INSS Patronal
        const chargesOnProv = totalProvisionsBase * (fgtsRate + totalPatronalPercent);

        // 4. Benefícios
        // VT: Cost = (Daily * Days) - (6% of Base Salary). Company pays difference.
        let vtCost = 0;
        if (emp.hasVt) {
            const fullVtCost = Number(emp.vtDailyCost) * Number(emp.vtDays);
            const employeeShare = Number(emp.baseSalary) * 0.06;
            vtCost = Math.max(0, fullVtCost - employeeShare);
        }

        // VR: Cost = MonthlyCost - Coparticipation
        let vrCost = 0;
        if (emp.hasVr) {
            vrCost = Math.max(0, Number(emp.vrMonthlyCost) - Number(emp.vrCoparticipation));
        }

        const totalCost = remuneration + fgts + inssPatronal + totalProvisionsBase + chargesOnProv + vtCost + vrCost;

        calcEmployees.push({
            id: emp.id,
            name: emp.name,
            remuneration,
            fgts,
            inssPatronal,
            provisions: totalProvisionsBase,
            chargesOnProvisions: chargesOnProv,
            vtCost,
            vrCost,
            totalCost
        });

        grandTotalPayroll += remuneration;
        grandTotalTaxes += (fgts + inssPatronal);
        grandTotalProvisions += (totalProvisionsBase + chargesOnProv);
        grandTotalBenefits += (vtCost + vrCost);
    }

    setEmployerResult({
        employees: calcEmployees,
        config: employerConfig,
        totalPayroll: grandTotalPayroll,
        totalTaxes: grandTotalTaxes,
        totalProvisions: grandTotalProvisions,
        totalBenefits: grandTotalBenefits,
        grandTotal: grandTotalPayroll + grandTotalTaxes + grandTotalProvisions + grandTotalBenefits
    });

  }, [employees, employerConfig]);

  // Effects
  useEffect(() => {
    if (activeTab === TabOption.EMPLOYEE) calculateEmployeeSide();
  }, [calculateEmployeeSide, activeTab]);

  useEffect(() => {
    if (activeTab === TabOption.EMPLOYER) calculateEmployerSide();
  }, [calculateEmployerSide, activeTab]);

  // AI Handler
  const handleAskAI = async () => {
    if ((activeTab === TabOption.EMPLOYEE && !employeeResult) || 
        (activeTab === TabOption.EMPLOYER && !employerResult)) return;

    setIsLoadingAi(true);
    setShowAiModal(true);
    setAiAdvice('');

    const advice = await getFinancialAdvice(
      employeeResult,
      employerResult,
      activeTab === TabOption.EMPLOYEE
    );
    
    setAiAdvice(advice);
    setIsLoadingAi(false);
  };

  // Chart
  const getChartData = () => {
    if (activeTab === TabOption.EMPLOYEE && employeeResult) {
      const discountSum = employeeResult.totalGross - employeeResult.totalNet;
      return [
        { name: 'Líquido', value: employeeResult.totalNet, color: '#10b981' }, 
        { name: 'Descontos', value: discountSum, color: '#ef4444' }, 
      ].filter(d => d.value > 0);
    }
    if (activeTab === TabOption.EMPLOYER && employerResult) {
      // Breakdown for employer chart
      return [
          { name: 'Salários', value: employerResult.totalPayroll, color: '#3b82f6' },
          { name: 'Impostos', value: employerResult.totalTaxes, color: '#ef4444' },
          { name: 'Provisões', value: employerResult.totalProvisions, color: '#f97316' },
          { name: 'Benefícios', value: employerResult.totalBenefits, color: '#a855f7' }
      ].filter(d => d.value > 0);
    }
    return [];
  };

  const chartData = getChartData();

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 font-sans pb-12">
      <header className="bg-white border-b border-slate-200 sticky top-0 z-20">
        <div className="container mx-auto px-4 py-4 flex justify-between items-center max-w-6xl">
          <div className="flex items-center gap-3">
            <div className="bg-emerald-600 p-2 rounded-lg text-white">
               <Calculator className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-slate-900 tracking-tight">Calculadora CLT</h1>
              <p className="text-xs text-slate-500 font-medium">Edição 2026</p>
            </div>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8 max-w-6xl">
        <div className="flex justify-center mb-10">
          <div className="bg-white p-1.5 rounded-2xl shadow-sm border border-slate-200 inline-flex">
            <button
              onClick={() => setActiveTab(TabOption.EMPLOYEE)}
              className={`flex items-center gap-2 px-8 py-3 rounded-xl text-sm font-bold transition-all ${
                activeTab === TabOption.EMPLOYEE ? 'bg-emerald-500 text-white shadow-md' : 'text-slate-500 hover:text-slate-700 hover:bg-slate-50'
              }`}
            >
              <User className="w-4 h-4" /> Sou Funcionário
            </button>
            <button
              onClick={() => setActiveTab(TabOption.EMPLOYER)}
              className={`flex items-center gap-2 px-8 py-3 rounded-xl text-sm font-bold transition-all ${
                activeTab === TabOption.EMPLOYER ? 'bg-blue-600 text-white shadow-md' : 'text-slate-500 hover:text-slate-700 hover:bg-slate-50'
              }`}
            >
              <Building2 className="w-4 h-4" /> Sou Empresa
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          
          {/* LEFT COLUMN: INPUTS */}
          <div className="lg:col-span-6 space-y-6">
            
            {/* --- EMPLOYEE INPUTS --- */}
            {activeTab === TabOption.EMPLOYEE && (
                <div className="space-y-6">
                    {jobs.map((job, index) => (
                        <div key={job.id} className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 relative group transition-all hover:border-emerald-200">
                             <div className="flex justify-between items-center mb-4 border-b border-slate-100 pb-2">
                                <h2 className="text-md font-bold text-slate-700 flex items-center gap-2">
                                    <div className="bg-emerald-100 text-emerald-700 w-6 h-6 rounded-full flex items-center justify-center text-xs">{index + 1}</div>
                                    <input type="text" value={job.name} onChange={(e) => updateJob(job.id, 'name', e.target.value)} className="bg-transparent border-none focus:ring-0 font-bold text-slate-700 p-0 w-40" />
                                </h2>
                                {jobs.length > 1 && (<button onClick={() => removeJob(job.id)} className="text-slate-400 hover:text-red-500"><Trash2 className="w-4 h-4" /></button>)}
                            </div>
                            <div className="space-y-4">
                                <div className="grid grid-cols-2 gap-4">
                                    <div><label className="block text-xs font-bold text-slate-500 uppercase mb-1">Salário Base</label><input type="number" value={job.grossSalary || ''} onChange={(e) => updateJob(job.id, 'grossSalary', e.target.value)} className="w-full px-3 py-2 bg-slate-50 border rounded-lg" placeholder="0.00"/></div>
                                    <div><label className="block text-xs font-bold text-slate-500 uppercase mb-1">Extras (R$)</label><input type="number" value={job.overtimeValue || ''} onChange={(e) => updateJob(job.id, 'overtimeValue', e.target.value)} className="w-full px-3 py-2 bg-slate-50 border rounded-lg" placeholder="0.00"/></div>
                                </div>
                                <div className="grid grid-cols-2 gap-4">
                                    <div><label className="block text-xs font-bold text-slate-500 uppercase mb-1">Desc. VT</label><input type="number" value={job.discountVt || ''} onChange={(e) => updateJob(job.id, 'discountVt', e.target.value)} className="w-full px-3 py-2 bg-slate-50 border rounded-lg text-red-600" placeholder="0.00"/></div>
                                    <div><label className="block text-xs font-bold text-slate-500 uppercase mb-1">Desc. VR</label><input type="number" value={job.discountVr || ''} onChange={(e) => updateJob(job.id, 'discountVr', e.target.value)} className="w-full px-3 py-2 bg-slate-50 border rounded-lg text-red-600" placeholder="0.00"/></div>
                                </div>
                                <div className="grid grid-cols-2 gap-4">
                                    <div><label className="block text-xs font-bold text-slate-500 uppercase mb-1">Dependentes</label><input type="number" value={job.dependents} onChange={(e) => updateJob(job.id, 'dependents', e.target.value)} className="w-full px-3 py-2 bg-slate-50 border rounded-lg" min="0"/></div>
                                    <div><label className="block text-xs font-bold text-slate-500 uppercase mb-1">Outros Desc.</label><input type="number" value={job.otherDiscounts || ''} onChange={(e) => updateJob(job.id, 'otherDiscounts', e.target.value)} className="w-full px-3 py-2 bg-slate-50 border rounded-lg text-red-600" placeholder="0.00"/></div>
                                </div>
                            </div>
                        </div>
                    ))}
                    <button onClick={addJob} className="w-full py-3 border-2 border-dashed border-emerald-300 text-emerald-600 rounded-xl hover:bg-emerald-50 font-bold flex items-center justify-center gap-2"><Plus className="w-5 h-5" /> Adicionar Outro Emprego</button>
                </div>
            )}

            {/* --- EMPLOYER INPUTS --- */}
            {activeTab === TabOption.EMPLOYER && (
                <div className="space-y-6">
                    {/* Settings Panel */}
                    <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
                        <div className="bg-slate-50 p-4 border-b border-slate-200 flex justify-between items-center cursor-pointer" onClick={() => setShowEmployerSettings(!showEmployerSettings)}>
                             <h2 className="text-sm font-bold text-slate-700 flex items-center gap-2">
                                <Settings className="w-4 h-4 text-blue-600" /> Configuração Tributária
                             </h2>
                             {showEmployerSettings ? <X className="w-4 h-4 text-slate-400"/> : <Settings className="w-4 h-4 text-slate-400"/>}
                        </div>
                        {showEmployerSettings && (
                            <div className="p-6 space-y-4 bg-slate-50/50">
                                <div>
                                    <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Regime Tributário</label>
                                    <select 
                                        value={employerConfig.regime}
                                        onChange={(e) => setEmployerConfig({...employerConfig, regime: e.target.value as TaxRegime})}
                                        className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500"
                                    >
                                        <option value="SIMPLES_ISENTO">Simples Nacional (Anexos I, II, III, V) - Isento Patronal</option>
                                        <option value="SIMPLES_ANEXO_IV">Simples Nacional (Anexo IV)</option>
                                        <option value="LUCRO_REAL_PRESUMIDO">Lucro Real / Presumido</option>
                                    </select>
                                </div>
                                {employerConfig.regime !== 'SIMPLES_ISENTO' && (
                                    <div className="grid grid-cols-3 gap-3">
                                        <div>
                                            <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">FAP (0.5 - 2.0)</label>
                                            <input type="number" step="0.01" value={employerConfig.fap} onChange={(e) => setEmployerConfig({...employerConfig, fap: parseFloat(e.target.value)})} className="w-full px-2 py-2 bg-white border border-slate-300 rounded-lg text-sm"/>
                                        </div>
                                        <div>
                                            <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">RAT (1, 2, 3%)</label>
                                            <input type="number" step="1" value={employerConfig.rat} onChange={(e) => setEmployerConfig({...employerConfig, rat: parseFloat(e.target.value)})} className="w-full px-2 py-2 bg-white border border-slate-300 rounded-lg text-sm"/>
                                        </div>
                                        <div>
                                            <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Terceiros (%)</label>
                                            <input type="number" step="0.1" value={employerConfig.terceiros} onChange={(e) => setEmployerConfig({...employerConfig, terceiros: parseFloat(e.target.value)})} className="w-full px-2 py-2 bg-white border border-slate-300 rounded-lg text-sm" disabled={employerConfig.regime === 'SIMPLES_ANEXO_IV'}/>
                                        </div>
                                    </div>
                                )}
                            </div>
                        )}
                    </div>

                    {/* Employee List */}
                    {employees.map((emp, index) => (
                        <div key={emp.id} className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 relative group transition-all hover:border-blue-200">
                             <div className="flex justify-between items-center mb-4 border-b border-slate-100 pb-2">
                                <h2 className="text-md font-bold text-slate-700 flex items-center gap-2">
                                    <div className="bg-blue-100 text-blue-700 w-6 h-6 rounded-full flex items-center justify-center text-xs">{index + 1}</div>
                                    <input type="text" value={emp.name} onChange={(e) => updateEmployee(emp.id, 'name', e.target.value)} className="bg-transparent border-none focus:ring-0 font-bold text-slate-700 p-0 w-40" />
                                </h2>
                                {employees.length > 1 && (<button onClick={() => removeEmployee(emp.id)} className="text-slate-400 hover:text-red-500"><Trash2 className="w-4 h-4" /></button>)}
                            </div>
                            <div className="space-y-4">
                                <div className="grid grid-cols-2 gap-4">
                                    <div><label className="block text-xs font-bold text-slate-500 uppercase mb-1">Salário Base</label><input type="number" value={emp.baseSalary || ''} onChange={(e) => updateEmployee(emp.id, 'baseSalary', e.target.value)} className="w-full px-3 py-2 bg-slate-50 border rounded-lg" placeholder="0.00"/></div>
                                    <div><label className="block text-xs font-bold text-slate-500 uppercase mb-1">Extras (R$)</label><input type="number" value={emp.overtimeValue || ''} onChange={(e) => updateEmployee(emp.id, 'overtimeValue', e.target.value)} className="w-full px-3 py-2 bg-slate-50 border rounded-lg" placeholder="0.00"/></div>
                                </div>
                                
                                {/* Benefits VT */}
                                <div className="bg-slate-50 p-3 rounded-lg border border-slate-100">
                                     <div className="flex items-center justify-between mb-2">
                                        <label className="text-xs font-bold text-slate-500 uppercase">Vale Transporte</label>
                                        <input type="checkbox" checked={emp.hasVt} onChange={(e) => updateEmployee(emp.id, 'hasVt', e.target.checked)} className="rounded text-blue-600"/>
                                     </div>
                                     {emp.hasVt && (
                                         <div className="grid grid-cols-2 gap-3">
                                             <div><label className="text-[10px] text-slate-400">Custo Diário</label><input type="number" value={emp.vtDailyCost || ''} onChange={(e) => updateEmployee(emp.id, 'vtDailyCost', e.target.value)} className="w-full p-1 text-sm border rounded"/></div>
                                             <div><label className="text-[10px] text-slate-400">Dias Úteis</label><input type="number" value={emp.vtDays || ''} onChange={(e) => updateEmployee(emp.id, 'vtDays', e.target.value)} className="w-full p-1 text-sm border rounded"/></div>
                                         </div>
                                     )}
                                </div>

                                {/* Benefits VR */}
                                <div className="bg-slate-50 p-3 rounded-lg border border-slate-100">
                                     <div className="flex items-center justify-between mb-2">
                                        <label className="text-xs font-bold text-slate-500 uppercase">Vale Refeição</label>
                                        <input type="checkbox" checked={emp.hasVr} onChange={(e) => updateEmployee(emp.id, 'hasVr', e.target.checked)} className="rounded text-blue-600"/>
                                     </div>
                                     {emp.hasVr && (
                                         <div className="grid grid-cols-2 gap-3">
                                             <div><label className="text-[10px] text-slate-400">Custo Mensal (Empresa)</label><input type="number" value={emp.vrMonthlyCost || ''} onChange={(e) => updateEmployee(emp.id, 'vrMonthlyCost', e.target.value)} className="w-full p-1 text-sm border rounded"/></div>
                                             <div><label className="text-[10px] text-slate-400">Coparticipação (Func.)</label><input type="number" value={emp.vrCoparticipation || ''} onChange={(e) => updateEmployee(emp.id, 'vrCoparticipation', e.target.value)} className="w-full p-1 text-sm border rounded"/></div>
                                         </div>
                                     )}
                                </div>
                            </div>
                        </div>
                    ))}
                    <button onClick={addEmployee} className="w-full py-3 border-2 border-dashed border-blue-300 text-blue-600 rounded-xl hover:bg-blue-50 font-bold flex items-center justify-center gap-2"><Plus className="w-5 h-5" /> Adicionar Funcionário</button>
                </div>
            )}
            
            {/* AI Call to Action */}
            {(employeeResult || employerResult) && (
                 <div className="bg-gradient-to-r from-violet-600 to-indigo-600 rounded-2xl p-6 text-white shadow-lg relative overflow-hidden group hover:shadow-xl transition-all">
                    <div className="absolute -top-10 -right-10 p-4 opacity-20 group-hover:opacity-30 transition-opacity duration-700">
                    <Sparkles className="w-40 h-40 rotate-12" />
                    </div>
                    <div className="relative z-10">
                        <h3 className="text-lg font-bold mb-2 flex items-center gap-2">
                        <Sparkles className="w-5 h-5 text-yellow-300" />
                        Análise de IA
                        </h3>
                        <p className="text-sm text-indigo-100 mb-6 leading-relaxed">
                        Receba dicas personalizadas sobre seu salário, deduções e como organizar suas finanças com base nesses números.
                        </p>
                        <button
                        onClick={handleAskAI}
                        disabled={isLoadingAi}
                        className="w-full bg-white text-indigo-700 font-bold py-3 px-4 rounded-xl hover:bg-indigo-50 transition-colors disabled:opacity-80 flex justify-center items-center gap-2 shadow-sm"
                        >
                        {isLoadingAi ? <Loader2 className="animate-spin w-5 h-5" /> : (
                            <>
                            Gerar Análise
                            <ArrowRight className="w-4 h-4" />
                            </>
                        )}
                        </button>
                    </div>
                </div>
            )}
          </div>

           {/* RIGHT COLUMN: RESULTS */}
           <div className="lg:col-span-6 space-y-6">
             {(!employeeResult && !employerResult) ? (
                 <div className="h-full min-h-[400px] flex flex-col items-center justify-center text-slate-400 p-8 border-2 border-dashed border-slate-200 rounded-3xl bg-slate-50/50">
                    <div className="bg-white p-6 rounded-full shadow-sm mb-4">
                       <Calculator className="w-12 h-12 text-slate-300" />
                    </div>
                    <h3 className="text-lg font-semibold text-slate-600 mb-1">Comece agora</h3>
                    <p className="text-slate-400 text-center max-w-xs">Preencha os dados ao lado para visualizar o cálculo detalhado.</p>
                 </div>
             ) : (
                <>
                    <ResultCard 
                        type={activeTab === TabOption.EMPLOYEE ? 'employee' : 'employer'}
                        employeeResult={employeeResult || undefined}
                        employerResult={employerResult || undefined}
                    />

                    {/* Chart Section */}
                    <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 flex flex-col md:flex-row items-center gap-8">
                        <div className="flex-1">
                            <h3 className="text-lg font-bold text-slate-800 mb-2">
                                {activeTab === TabOption.EMPLOYEE ? 'Distribuição do Salário' : 'Composição do Custo'}
                            </h3>
                            <p className="text-sm text-slate-500">
                                Visualização gráfica da distribuição entre {activeTab === TabOption.EMPLOYEE ? 'líquido e descontos' : 'salário e encargos'}.
                            </p>
                        </div>
                        <div className="w-full md:w-64 h-64">
                            <ResponsiveContainer width="100%" height="100%">
                            <PieChart>
                                <Pie
                                data={chartData}
                                cx="50%"
                                cy="50%"
                                innerRadius={55}
                                outerRadius={80}
                                paddingAngle={4}
                                dataKey="value"
                                stroke="none"
                                >
                                {chartData.map((entry, index) => (
                                    <Cell key={`cell-${index}`} fill={entry.color} />
                                ))}
                                </Pie>
                                <Tooltip 
                                    formatter={(value: number) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value)}
                                    contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }}
                                />
                                <Legend verticalAlign="bottom" height={36} iconType="circle" wrapperStyle={{ fontSize: '12px', fontWeight: 500 }} />
                            </PieChart>
                            </ResponsiveContainer>
                        </div>
                    </div>
                </>
             )}
          </div>
        </div>
      </main>

      {/* AI Modal */}
      {showAiModal && (
        <div className="fixed inset-0 bg-slate-900/60 z-50 flex items-center justify-center p-4 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl max-w-2xl w-full max-h-[85vh] overflow-hidden shadow-2xl flex flex-col animate-in zoom-in-95 duration-300">
            <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-gradient-to-r from-indigo-50 to-white">
              <h3 className="text-xl font-bold text-indigo-900 flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-indigo-500" />
                Análise Inteligente
              </h3>
              <button onClick={() => setShowAiModal(false)} className="text-slate-400 hover:text-slate-600 p-2 hover:bg-slate-100 rounded-full transition-colors">✕</button>
            </div>
            
            <div className="p-8 overflow-y-auto custom-scrollbar">
              {isLoadingAi ? (
                <div className="flex flex-col items-center justify-center py-12 space-y-6">
                   <div className="relative"><div className="absolute inset-0 bg-indigo-200 rounded-full animate-ping opacity-20"></div><Loader2 className="w-12 h-12 text-indigo-600 animate-spin relative z-10" /></div>
                   <p className="text-slate-500 font-medium animate-pulse">Consultando o assistente...</p>
                </div>
              ) : (
                <div className="prose prose-slate prose-headings:text-indigo-900 prose-p:text-slate-600 max-w-none">
                   {aiAdvice.split('\n').map((line, i) => {
                       if (line.trim().startsWith('-')) return <li key={i} className="ml-4 marker:text-indigo-500">{line.replace('-','')}</li>
                       return <p key={i} className="leading-relaxed mb-3">{line}</p>
                   })}
                   <div className="mt-8 bg-indigo-50 p-4 rounded-xl flex gap-3 text-sm text-indigo-800 border border-indigo-100"><Info className="w-5 h-5 flex-shrink-0" /><p>Esta análise é gerada por Inteligência Artificial (Gemini) e tem caráter educativo. Recomendamos validar decisões importantes com um contador.</p></div>
                </div>
              )}
            </div>
            <div className="p-4 border-t border-slate-100 bg-slate-50 flex justify-end">
              <button onClick={() => setShowAiModal(false)} className="px-8 py-3 bg-slate-900 text-white rounded-xl hover:bg-slate-800 transition-colors font-bold text-sm">Fechar</button>
            </div>
          </div>
        </div>
      )}

      {/* Footer */}
      <footer className="border-t border-slate-200 mt-auto bg-white">
        <div className="container mx-auto px-4 py-8 text-center">
          <p className="text-slate-400 text-sm mb-2">&copy; {new Date().getFullYear()} Calculadora CLT Brasil</p>
        </div>
      </footer>
    </div>
  );
};

export default App;