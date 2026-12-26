import React from 'react';
import { Download, FileText, ShieldCheck, Sparkles } from 'lucide-react';
import type { CompanyDataset } from '../types/finsheet';
import { COMPLIANCE_NOTICE } from '../utils/financialEngine';

interface TopBarProps {
  selectedCompany: CompanyDataset | null;
  onExportMarkdown: () => void;
  onExportCsv: () => void;
  onLoadSample: () => void;
  hasData: boolean;
}

export const TopBar: React.FC<TopBarProps> = ({
  selectedCompany,
  onExportMarkdown,
  onExportCsv,
  onLoadSample,
  hasData,
}) => {
  return (
    <header className="shrink-0 bg-white border-b border-[#E5E7EB]">
      {/* 合规声明置顶横幅 */}
      <div
        role="note"
        aria-label="合规声明"
        className="px-6 py-1.5 bg-[#F9FAFB] border-b border-[#E5E7EB] flex items-center justify-between gap-4 text-[12px] text-[#475569]"
      >
        <div className="flex items-center gap-2 min-w-0">
          <ShieldCheck className="w-3.5 h-3.5 text-[#16A34A] shrink-0" />
          <span className="truncate font-medium text-[#0F172A]">
            {COMPLIANCE_NOTICE}
          </span>
        </div>
        <span className="text-[11px] text-[#94A3B8] shrink-0">
          纯本地离线计算 · 数据不上传
        </span>
      </div>

      {/* 主操作栏 */}
      <div className="px-6 py-3 flex items-center justify-between gap-4">
        <div className="min-w-0">
          {selectedCompany ? (
            <div className="flex items-center gap-3 flex-wrap">
              <h1 className="text-[17px] font-semibold text-[#0F172A] tracking-tight truncate">
                {selectedCompany.name}
              </h1>
              <span className="px-2 py-0.5 text-[11px] font-mono bg-[#F9FAFB] border border-[#E5E7EB] rounded text-[#475569]">
                {selectedCompany.code}
              </span>
              <span className="text-[12px] text-[#94A3B8] tabular-nums">
                {selectedCompany.periods[0]?.period ?? '--'} —{' '}
                {selectedCompany.periods[selectedCompany.periods.length - 1]?.period ?? '--'}
                （单位：{selectedCompany.unitLabel}）
              </span>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <h1 className="text-[17px] font-semibold text-[#0F172A] tracking-tight">
                公开财报数据整理与指标看板
              </h1>
              <span className="text-[12px] text-[#94A3B8]">
                支持导入 CSV / TSV / JSON 财务三表
              </span>
            </div>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {!hasData && (
            <button
              type="button"
              onClick={onLoadSample}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0F172A] text-white text-[13px] font-medium hover:bg-[#1E293B] transition-colors"
            >
              <Sparkles className="w-3.5 h-3.5" />
              载入示例财报数据
            </button>
          )}
          {selectedCompany && (
            <>
              <button
                type="button"
                onClick={onExportCsv}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-[#E5E7EB] text-[#0F172A] text-[12px] font-medium hover:bg-[#F9FAFB] transition-colors"
              >
                <Download className="w-3.5 h-3.5 text-[#475569]" />
                导出指标汇总 (.csv)
              </button>
              <button
                type="button"
                onClick={onExportMarkdown}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0F172A] text-white text-[12px] font-medium hover:bg-[#1E293B] transition-colors"
              >
                <FileText className="w-3.5 h-3.5" />
                导出分析报告 (.md)
              </button>
            </>
          )}
        </div>
      </div>
    </header>
  );
};
