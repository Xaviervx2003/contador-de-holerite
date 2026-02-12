import { GoogleGenAI } from "@google/genai";
import { CalculationResult, EmployerCostResult } from '../types';

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export const getFinancialAdvice = async (
  employeeData: CalculationResult | null,
  employerData: EmployerCostResult | null,
  isEmployee: boolean
): Promise<string> => {
  try {
    const modelId = "gemini-3-flash-preview";
    let prompt = "";

    if (isEmployee && employeeData) {
      prompt = `
        Atue como um consultor financeiro especialista em legislação trabalhista brasileira (CLT).
        Analise os seguintes dados de um funcionário (que pode ter múltiplos vínculos):
        - Renda Bruta Total: R$ ${employeeData.totalGross.toFixed(2)}
        - Desconto Total INSS: R$ ${employeeData.totalInss.toFixed(2)}
        - Desconto Total IRRF: R$ ${employeeData.totalIrrf.toFixed(2)}
        - Renda Líquida Final: R$ ${employeeData.totalNet.toFixed(2)}
        - Alíquota Efetiva Total: ${employeeData.effectiveRate.toFixed(2)}%

        Forneça:
        1. Uma explicação breve sobre o impacto dos impostos na renda total.
        2. Dicas financeiras (ex: reserva de emergência, investimentos).
        3. Sugestões de deduções legais se a alíquota for alta.
        Mantenha a resposta concisa.
      `;
    } else if (!isEmployee && employerData) {
      prompt = `
        Atue como um contador consultor para empresas no Brasil.
        Analise a folha de pagamento desta empresa:
        - Número de Funcionários: ${employerData.employees.length}
        - Regime Tributário: ${employerData.config.regime}
        - Total Salários: R$ ${employerData.totalPayroll.toFixed(2)}
        - Total Impostos (FGTS/INSS Patronal): R$ ${employerData.totalTaxes.toFixed(2)}
        - Total Provisões (com encargos): R$ ${employerData.totalProvisions.toFixed(2)}
        - Custo Total da Folha: R$ ${employerData.grandTotal.toFixed(2)}
        
        Forneça:
        1. Uma análise sobre o "Peso" da folha (Custo Total vs Salários).
        2. Se o regime for Simples Nacional vs Lucro Real, comente brevemente sobre a eficiência tributária baseada nos números (se visível).
        3. Dicas de gestão de benefícios para retenção de talentos.
        Mantenha a resposta concisa e profissional.
      `;
    } else {
      return "Por favor, realize um cálculo primeiro.";
    }

    const response = await ai.models.generateContent({
      model: modelId,
      contents: prompt,
    });

    return response.text || "Não foi possível gerar a análise no momento.";
  } catch (error) {
    console.error("Error fetching Gemini advice:", error);
    return "Desculpe, ocorreu um erro ao conectar com o assistente financeiro. Verifique sua conexão ou tente novamente mais tarde.";
  }
};