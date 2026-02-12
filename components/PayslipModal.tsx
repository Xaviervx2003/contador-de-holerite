import React from 'react';
import { JobResult } from '../types';
import { INSS_CEILING } from '../constants';

interface PayslipModalProps {
  job: JobResult;
  onClose: () => void;
}

export const PayslipModal: React.FC<PayslipModalProps> = ({ job, onClose }) => {
  const currentDate = new Date();
  const monthYear = currentDate.toLocaleDateString('pt-BR', { month: '2-digit', year: 'numeric' });
  const referenceMonth = currentDate.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });

  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(val);
  };

  const totalEarnings = job.baseSalary + job.overtimeValue;
  const totalDiscounts = job.discounts.inss + job.discounts.irrf + job.discounts.vt + job.discounts.vr + job.discounts.others;
  
  // Base Calculations
  const baseInss = Math.min(totalEarnings, INSS_CEILING);
  const baseFgts = totalEarnings;
  const fgtsValue = baseFgts * 0.08;
  const baseIrrf = job.irrfData.baseSalary; 

  return (
    <div className="fixed inset-0 bg-slate-900/60 z-50 flex items-center justify-center p-4 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white w-full max-w-4xl shadow-2xl flex flex-col animate-in zoom-in-95 duration-300 max-h-[90vh] overflow-hidden font-mono border border-slate-300">
        
        {/* Header - Paper like styling */}
        <div className="bg-white p-6 pb-2 border-b-2 border-slate-800">
            <div className="flex justify-between items-start mb-4">
                <div>
                    <h2 className="text-lg font-bold text-slate-900 uppercase">{job.jobName}</h2>
                    <p className="text-xs text-slate-500">Recibo de Pagamento de Salário</p>
                </div>
                <div className="text-right">
                    <p className="text-sm font-bold border border-slate-800 px-2 py-1 inline-block">Mês: {monthYear}</p>
                </div>
            </div>
            <div className="grid grid-cols-12 gap-2 text-xs border border-slate-300 p-2 bg-slate-50">
                <div className="col-span-2 text-slate-500">Cód. Func.</div>
                <div className="col-span-6 text-slate-500">Nome do Funcionário</div>
                <div className="col-span-2 text-slate-500">CBO</div>
                <div className="col-span-2 text-slate-500">Depto</div>
                
                <div className="col-span-2 font-bold">0001</div>
                <div className="col-span-6 font-bold uppercase">Colaborador Exemplo</div>
                <div className="col-span-2 font-bold">0000-00</div>
                <div className="col-span-2 font-bold">Geral</div>
            </div>
        </div>

        {/* Body - The Table */}
        <div className="flex-1 overflow-y-auto p-6 pt-2">
            <table className="w-full text-xs md:text-sm border-collapse">
                <thead>
                    <tr className="border-b-2 border-slate-800">
                        <th className="text-left py-2 w-16">Cód.</th>
                        <th className="text-left py-2">Descrição</th>
                        <th className="text-center py-2 w-16">Ref.</th>
                        <th className="text-right py-2 w-28">Vencimentos</th>
                        <th className="text-right py-2 w-28">Descontos</th>
                    </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                    {/* Earnings */}
                    {job.baseSalary > 0 && (
                        <tr>
                            <td className="py-2 text-slate-500">001</td>
                            <td className="py-2 font-bold text-slate-700">SALÁRIO BASE</td>
                            <td className="py-2 text-center text-slate-500">30d</td>
                            <td className="py-2 text-right text-slate-800">{formatCurrency(job.baseSalary)}</td>
                            <td className="py-2 text-right text-slate-800"></td>
                        </tr>
                    )}
                    {job.overtimeValue > 0 && (
                        <tr>
                            <td className="py-2 text-slate-500">002</td>
                            <td className="py-2 font-bold text-slate-700">HORAS EXTRAS / ADICIONAIS</td>
                            <td className="py-2 text-center text-slate-500">-</td>
                            <td className="py-2 text-right text-slate-800">{formatCurrency(job.overtimeValue)}</td>
                            <td className="py-2 text-right text-slate-800"></td>
                        </tr>
                    )}

                    {/* Discounts */}
                    {job.discounts.inss > 0 && (
                        <tr>
                            <td className="py-2 text-slate-500">501</td>
                            <td className="py-2 text-slate-700">INSS</td>
                            <td className="py-2 text-center text-slate-500">-</td>
                            <td className="py-2 text-right text-slate-800"></td>
                            <td className="py-2 text-right text-red-600">{formatCurrency(job.discounts.inss)}</td>
                        </tr>
                    )}
                    {job.discounts.irrf > 0 && (
                        <tr>
                            <td className="py-2 text-slate-500">502</td>
                            <td className="py-2 text-slate-700">IRRF</td>
                            <td className="py-2 text-center text-slate-500">{formatCurrency(job.irrfData.rate * 100).replace('R$', '')}%</td>
                            <td className="py-2 text-right text-slate-800"></td>
                            <td className="py-2 text-right text-red-600">{formatCurrency(job.discounts.irrf)}</td>
                        </tr>
                    )}
                    {job.discounts.vt > 0 && (
                        <tr>
                            <td className="py-2 text-slate-500">503</td>
                            <td className="py-2 text-slate-700">VALE TRANSPORTE</td>
                            <td className="py-2 text-center text-slate-500">6%</td>
                            <td className="py-2 text-right text-slate-800"></td>
                            <td className="py-2 text-right text-red-600">{formatCurrency(job.discounts.vt)}</td>
                        </tr>
                    )}
                     {job.discounts.vr > 0 && (
                        <tr>
                            <td className="py-2 text-slate-500">504</td>
                            <td className="py-2 text-slate-700">VALE REFEIÇÃO</td>
                            <td className="py-2 text-center text-slate-500">-</td>
                            <td className="py-2 text-right text-slate-800"></td>
                            <td className="py-2 text-right text-red-600">{formatCurrency(job.discounts.vr)}</td>
                        </tr>
                    )}
                    {job.discounts.others > 0 && (
                        <tr>
                            <td className="py-2 text-slate-500">505</td>
                            <td className="py-2 text-slate-700">OUTROS DESCONTOS</td>
                            <td className="py-2 text-center text-slate-500">-</td>
                            <td className="py-2 text-right text-slate-800"></td>
                            <td className="py-2 text-right text-red-600">{formatCurrency(job.discounts.others)}</td>
                        </tr>
                    )}
                    
                    {/* Fill empty rows for visual height */}
                    {Array.from({ length: Math.max(0, 8 - 4) }).map((_, i) => (
                        <tr key={`empty-${i}`} className="h-8">
                            <td></td><td></td><td></td><td></td><td></td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>

        {/* Footer */}
        <div className="bg-slate-50 p-6 border-t-2 border-slate-800">
             <div className="flex justify-between items-end border-b border-slate-300 pb-4 mb-4">
                <div className="text-xs space-y-1">
                    <p className="font-bold text-slate-400 uppercase">Mensagem:</p>
                    <p className="text-slate-600 italic">Pagamento referente a {referenceMonth}.</p>
                </div>
                <div className="grid grid-cols-2 gap-x-8 gap-y-1 text-right">
                    <div className="text-sm font-bold text-slate-500 uppercase">Total Vencimentos</div>
                    <div className="text-sm font-bold text-slate-800">{formatCurrency(totalEarnings)}</div>
                    
                    <div className="text-sm font-bold text-slate-500 uppercase">Total Descontos</div>
                    <div className="text-sm font-bold text-red-600">{formatCurrency(totalDiscounts)}</div>

                    <div className="col-span-2 border-t border-slate-300 mt-2 pt-2 flex justify-between items-center bg-slate-200 p-2 rounded">
                         <span className="text-sm font-bold text-slate-800 uppercase mr-4">Valor Líquido</span>
                         <span className="text-lg font-bold text-slate-900">{formatCurrency(job.netSalary)}</span>
                    </div>
                </div>
             </div>

             {/* Bases Line */}
             <div className="grid grid-cols-4 md:grid-cols-6 gap-2 text-[10px] text-slate-500 uppercase border-t border-slate-300 pt-2">
                 <div>
                     <span className="block font-bold">Sal. Base</span>
                     <span>{formatCurrency(job.baseSalary)}</span>
                 </div>
                 <div>
                     <span className="block font-bold">Base INSS</span>
                     <span>{formatCurrency(baseInss)}</span>
                 </div>
                 <div>
                     <span className="block font-bold">Base FGTS</span>
                     <span>{formatCurrency(baseFgts)}</span>
                 </div>
                  <div>
                     <span className="block font-bold">FGTS do Mês</span>
                     <span>{formatCurrency(fgtsValue)}</span>
                 </div>
                 <div>
                     <span className="block font-bold">Base IRRF</span>
                     <span>{formatCurrency(baseIrrf)}</span>
                 </div>
                 <div>
                     <span className="block font-bold">Faixa IRRF</span>
                     <span>{job.irrfData.method === 'SIMPLIFIED' ? 'Simplificado' : 'Legal'}</span>
                 </div>
             </div>
        </div>

        <div className="bg-slate-100 p-4 border-t border-slate-200 flex justify-end">
            <button 
                onClick={onClose}
                className="px-6 py-2 bg-slate-800 text-white font-bold rounded hover:bg-slate-700 transition-colors uppercase text-sm"
            >
                Fechar Visualização
            </button>
        </div>
      </div>
    </div>
  );
};