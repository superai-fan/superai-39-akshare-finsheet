import React, { useState } from 'react';
import { AlertTriangle, CheckCircle2, ShieldAlert } from 'lucide-react';
import type { AlertSeverity, CompanyDataset } from '../types/finsheet';

interface AlertsViewProps {
  company: CompanyDataset;
}

export const AlertsView: React.FC<AlertsViewProps> = ({ company }) => {
  const [filter, setFilter] = useState<'all' | AlertSeverity>('all');

  const highCount = company.alerts.filter((a) => a.severity === 'high').length;
  const mediumCount = company.alerts.filter((a) => a.severity === 'medium').length;

  const visibleAlerts = company.alerts.filter((a) =>
    filter === 'all' ? true : a.severity === filter
  );

  return (
    <div className="space-y-6">
      {/* 顶部概览 */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="p-4 rounded-xl bg-white border border-[#E5E7EB]">
          <div className="text-[12px] text-[#475569]">核查报告期数量</div>
          <div className="mt-1.5 text-[24px] font-semibold text-[#0F172A] tabular-nums">
            {company.periods.length} 期
          </div>
          <div className="mt-1 text-[12px] text-[#94A3B8]">
            覆盖应收、存货、现金流、负债与毛利率六项规则
          </div>
        </div>
        <div className="p-4 rounded-xl bg-white border border-[#E5E7EB]">
          <div className="text-[12px] text-[#475569]">重点关注信号</div>
          <div className="mt-1.5 text-[24px] font-semibold text-red-600 tabular-nums">
            {highCount} 项
          </div>
          <div className="mt-1 text-[12px] text-[#94A3B8]">
            需优先结合附注说明核实变动原因
          </div>
        </div>
        <div className="p-4 rounded-xl bg-white border border-[#E5E7EB]">
          <div className="text-[12px] text-[#475569]">中度提醒信号</div>
          <div className="mt-1.5 text-[24px] font-semibold text-amber-600 tabular-nums">
            {mediumCount} 项
          </div>
          <div className="mt-1 text-[12px] text-[#94A3B8]">
            建议持续跟踪下一报告期趋势变化
          </div>
        </div>
      </div>

      {/* 筛选栏 */}
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <h2 className="text-[15px] font-semibold text-[#0F172A]">
          {company.name} · 异常信号清单
        </h2>
        <div className="inline-flex p-1 rounded-lg bg-[#F9FAFB] border border-[#E5E7EB]">
          {[
            { id: 'all' as const, label: `全部 (${company.alerts.length})` },
            { id: 'high' as const, label: `重点关注 (${highCount})` },
            { id: 'medium' as const, label: `中度提醒 (${mediumCount})` },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`px-3 py-1 rounded-md text-[12px] font-medium transition-colors ${
                filter === tab.id
                  ? 'bg-[#0F172A] text-white'
                  : 'text-[#475569] hover:text-[#0F172A]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* 列表 */}
      {visibleAlerts.length === 0 ? (
        <div className="p-10 rounded-xl bg-[#F9FAFB] border border-[#E5E7EB] text-center">
          <CheckCircle2 className="w-8 h-8 text-[#16A34A] mx-auto mb-2.5" />
          <div className="text-[15px] font-semibold text-[#0F172A]">
            当前筛选条件下无异常信号
          </div>
          <p className="mt-1 text-[13px] text-[#475569]">
            各项财务质量与偿债指标均处于预设常规参考范围内。
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {visibleAlerts.map((alert) => {
            const isHigh = alert.severity === 'high';
            return (
              <div
                key={alert.id}
                className="p-4 rounded-xl bg-white border border-[#E5E7EB] flex items-start justify-between gap-4"
              >
                <div className="flex items-start gap-3 min-w-0">
                  <div
                    className={`mt-0.5 p-2 rounded-lg shrink-0 ${
                      isHigh
                        ? 'bg-red-50 text-red-600'
                        : 'bg-amber-50 text-amber-600'
                    }`}
                  >
                    {isHigh ? (
                      <ShieldAlert className="w-4 h-4" />
                    ) : (
                      <AlertTriangle className="w-4 h-4" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-[14px] font-semibold text-[#0F172A]">
                        {alert.title}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded text-[11px] font-medium ${
                          isHigh
                            ? 'bg-red-50 text-red-700'
                            : 'bg-amber-50 text-amber-700'
                        }`}
                      >
                        {isHigh ? '重点关注' : '中度提醒'}
                      </span>
                      <span className="px-2 py-0.5 rounded bg-[#F9FAFB] border border-[#E5E7EB] text-[11px] text-[#475569]">
                        {alert.category}
                      </span>
                      <span className="text-[12px] font-mono text-[#94A3B8]">
                        {alert.period}
                      </span>
                    </div>
                    <p className="mt-1.5 text-[13px] text-[#475569] leading-relaxed">
                      {alert.detail}
                    </p>
                  </div>
                </div>
                <div className="text-right shrink-0 pl-4 border-l border-[#F1F5F9]">
                  <div className="text-[11px] text-[#94A3B8]">{alert.metricLabel}</div>
                  <div className="mt-0.5 text-[15px] font-semibold text-[#0F172A] tabular-nums">
                    {alert.metricValue}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
