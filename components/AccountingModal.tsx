import React from 'react';
import { JobResult } from '../types';
import { BookOpen, X, ArrowRight, Calculator } from 'lucide-react';

interface AccountingModalProps {
  job: JobResult;
  onClose: () => void;
}

export const AccountingModal: React.FC<AccountingModalProps> = ({ job, onClose }) => {
  const currentDate = new Date();
  const dateStr = currentDate.toLocaleDateString('pt-BR');

  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(val);
  };

  // 1. Cálculos de Folha (Despesas e Passivos)
  const totalSalaries = job.baseSalary + job.overtimeValue; // Despesa Bruta
  const inssRetained = job.discounts.inss;
  const irrfRetained = job.discounts.irrf;
  const benefitsDeduction = job.discounts.vt + job.discounts.vr + job.discounts.others; // Redução do Passivo ou Recuperação de Despesa
  const netPayable = job.netSalary;

  // 2. FGTS (Encargo da Empresa - Informativo aqui para completar a contabilização)
  const fgtsValue = totalSalaries * 0.08;

  const totalDebits = totalSalaries + fgtsValue;
  const totalCredits = netPayable + inssRetained + irrfRetained + benefitsDeduction + fgtsValue;

  return (
    <div className="fixed inset-0 bg-slate-900/60 z-50 flex items-center justify-center p-4 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white w-full max-w-3xl shadow-2xl flex flex-col animate-in zoom-in-95 duration-300 rounded-2xl overflow-hidden border border-slate-200">
        
        {/* Header */}
        <div className="bg-slate-800 p-6 flex justify-between items-center text-white">
            <div className="flex items-center gap-3">
                <div className="bg-white/10 p-2 rounded-lg">
                    <BookOpen className="w-6 h-6 text-emerald-400" />
                </div>
                <div>
                    <h2 className="text-xl font-bold">Contabilização da Folha</h2>
                    <p className="text-slate-300 text-xs">Lançamentos Contábeis (Partidas Dobradas)</p>
                </div>
            </div>
            <button onClick={onClose} className="text-slate-400 hover:text-white transition-colors">
                <X className="w-6 h-6" />
            </button>
        </div>

        {/* Content */}
        <div className="p-0 overflow-y-auto max-h-[70vh]">
            {/* Contexto Educativo */}
            <div className="bg-amber-50 p-4 border-b border-amber-100 flex gap-3">
                <Calculator className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                <p className="text-sm text-amber-800">
                    <strong>Entenda o conceito:</strong> Na contabilidade, o Salário Bruto é uma <em>Despesa</em> (Débito) para a empresa. 
                    Os descontos (INSS, IRRF) não ficam com a empresa, tornam-se <em>Passivos</em> (Crédito) a pagar ao governo. 
                    O Líquido é o <em>Passivo</em> (Crédito) a pagar ao funcionário.
                </p>
            </div>

            <table className="w-full text-sm">
                <thead className="bg-slate-100 border-b border-slate-200 text-slate-600 font-semibold uppercase text-xs">
                    <tr>
                        <th className="px-6 py-3 text-left">Data</th>
                        <th className="px-6 py-3 text-left">Histórico / Conta</th>
                        <th className="px-6 py-3 text-right text-emerald-700">Débito (D)</th>
                        <th className="px-6 py-3 text-right text-red-700">Crédito (C)</th>
                    </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                    
                    {/* 1. Provisão de Salários */}
                    <tr className="bg-slate-50/50">
                        <td className="px-6 py-3 font-mono text-xs text-slate-400">{dateStr}</td>
                        <td className="px-6 py-3">
                            <span className="font-bold text-slate-800 block">Despesas com Salários e Ordenados</span>
                            <span className="text-xs text-slate-500 italic">Reconhecimento da despesa bruta (Salário + Extras)</span>
                        </td>
                        <td className="px-6 py-3 text-right font-mono font-medium">{formatCurrency(totalSalaries)}</td>
                        <td className="px-6 py-3 text-right font-mono text-slate-300">-</td>
                    </tr>

                    {/* 2. INSS a Recolher */}
                    <tr>
                        <td className="px-6 py-3 font-mono text-xs text-slate-400"></td>
                        <td className="px-6 py-3 pl-12 relative">
                            <ArrowRight className="w-3 h-3 absolute left-6 top-4 text-slate-400" />
                            <span className="font-bold text-slate-800 block">a INSS a Recolher</span>
                            <span className="text-xs text-slate-500 italic">Retenção da parte do empregado</span>
                        </td>
                        <td className="px-6 py-3 text-right font-mono text-slate-300">-</td>
                        <td className="px-6 py-3 text-right font-mono font-medium">{formatCurrency(inssRetained)}</td>
                    </tr>

                    {/* 3. IRRF a Recolher */}
                    <tr>
                        <td className="px-6 py-3 font-mono text-xs text-slate-400"></td>
                        <td className="px-6 py-3 pl-12 relative">
                            <ArrowRight className="w-3 h-3 absolute left-6 top-4 text-slate-400" />
                            <span className="font-bold text-slate-800 block">a IRRF a Recolher</span>
                            <span className="text-xs text-slate-500 italic">Retenção do imposto de renda</span>
                        </td>
                        <td className="px-6 py-3 text-right font-mono text-slate-300">-</td>
                        <td className="px-6 py-3 text-right font-mono font-medium">{formatCurrency(irrfRetained)}</td>
                    </tr>

                    {/* 4. Benefícios (VT/VR) */}
                    {(benefitsDeduction > 0) && (
                        <tr>
                            <td className="px-6 py-3 font-mono text-xs text-slate-400"></td>
                            <td className="px-6 py-3 pl-12 relative">
                                <ArrowRight className="w-3 h-3 absolute left-6 top-4 text-slate-400" />
                                <span className="font-bold text-slate-800 block">a Adiantamentos/Recup. Despesas</span>
                                <span className="text-xs text-slate-500 italic">Descontos de VT, VR e outros</span>
                            </td>
                            <td className="px-6 py-3 text-right font-mono text-slate-300">-</td>
                            <td className="px-6 py-3 text-right font-mono font-medium">{formatCurrency(benefitsDeduction)}</td>
                        </tr>
                    )}

                    {/* 5. Salários a Pagar (Líquido) */}
                    <tr className="bg-emerald-50/30">
                        <td className="px-6 py-3 font-mono text-xs text-slate-400"></td>
                        <td className="px-6 py-3 pl-12 relative">
                            <ArrowRight className="w-3 h-3 absolute left-6 top-4 text-slate-400" />
                            <span className="font-bold text-slate-800 block">a Salários a Pagar</span>
                            <span className="text-xs text-emerald-600 italic font-semibold">Valor Líquido (Obrigação com funcionário)</span>
                        </td>
                        <td className="px-6 py-3 text-right font-mono text-slate-300">-</td>
                        <td className="px-6 py-3 text-right font-mono font-bold text-emerald-700">{formatCurrency(netPayable)}</td>
                    </tr>

                    {/* Divider for FGTS */}
                    <tr className="bg-slate-100">
                        <td colSpan={4} className="py-2 px-6 text-xs font-bold text-slate-500 uppercase tracking-widest text-center">
                            Provisão de Encargos Sociais (Custo Empresa)
                        </td>
                    </tr>

                    {/* 6. FGTS Despesa */}
                    <tr>
                        <td className="px-6 py-3 font-mono text-xs text-slate-400">{dateStr}</td>
                        <td className="px-6 py-3">
                            <span className="font-bold text-slate-800 block">Despesas com FGTS</span>
                            <span className="text-xs text-slate-500 italic">Encargo de 8% sobre a remuneração</span>
                        </td>
                        <td className="px-6 py-3 text-right font-mono font-medium">{formatCurrency(fgtsValue)}</td>
                        <td className="px-6 py-3 text-right font-mono text-slate-300">-</td>
                    </tr>

                    {/* 7. FGTS Passivo */}
                    <tr>
                        <td className="px-6 py-3 font-mono text-xs text-slate-400"></td>
                        <td className="px-6 py-3 pl-12 relative">
                            <ArrowRight className="w-3 h-3 absolute left-6 top-4 text-slate-400" />
                            <span className="font-bold text-slate-800 block">a FGTS a Recolher</span>
                            <span className="text-xs text-slate-500 italic">Obrigação com a CEF</span>
                        </td>
                        <td className="px-6 py-3 text-right font-mono text-slate-300">-</td>
                        <td className="px-6 py-3 text-right font-mono font-medium">{formatCurrency(fgtsValue)}</td>
                    </tr>

                </tbody>
                <tfoot className="bg-slate-800 text-white">
                    <tr>
                        <td colSpan={2} className="px-6 py-3 text-right font-bold uppercase text-xs tracking-wider">Totais do Lançamento</td>
                        <td className="px-6 py-3 text-right font-mono font-bold text-emerald-400 border-t border-slate-600">{formatCurrency(totalDebits)}</td>
                        <td className="px-6 py-3 text-right font-mono font-bold text-emerald-400 border-t border-slate-600">{formatCurrency(totalCredits)}</td>
                    </tr>
                </tfoot>
            </table>
        </div>
        
        {/* Footer Actions */}
        <div className="bg-slate-50 p-4 border-t border-slate-200 flex justify-end gap-3">
            <button 
                onClick={onClose}
                className="px-6 py-2 bg-slate-200 text-slate-700 font-bold rounded-lg hover:bg-slate-300 transition-colors text-sm"
            >
                Fechar
            </button>
        </div>
      </div>
    </div>
  );
};