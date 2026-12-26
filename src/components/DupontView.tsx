import React, { useEffect, useState } from 'react';
import { CheckCircle2, Equal, X } from 'lucide-react';
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { CompanyDataset } from '../types/finsheet';
import {
  formatCompactNumber,
  formatPercent,
  formatRatio,
} from '../utils/financialEngine';

interface DupontViewProps {
  company: CompanyDataset;
}

export const DupontView: React.FC<DupontViewProps> = ({ company }) => {
  const [selectedPeriod, setSelectedPeriod] = useState<string>(
    company.periods[company.periods.length - 1]?.period ?? ''
  );

  useEffect(() => {
    const exists = company.periods.some((p) => p.period === selectedPeriod);
    if (!exists) {
      setSelectedPeriod(company.periods[company.periods.length - 1]?.period ?? '');
    }
  }, [company, selectedPeriod]);

  const active =
    company.periods.find((p) => p.period === selectedPeriod) ??
    company.periods[company.periods.length - 1];

  if (!active) return null;

  const activeIdx = company.periods.findIndex((p) => p.period === active.period);
  const prev = activeIdx > 0 ? company.periods[activeIdx - 1] : null;

  const diffCheck =
    active.roe !== null && active.dupontCheckRoe !== null
      ? Math.abs(active.roe - active.dupontCheckRoe)
      : null;

  const factorTrendData = company.periods.map((p) => ({
    period: p.period,
    'ROE(%)': p.roe !== null ? Number((p.roe * 100).toFixed(2)) : null,
    '销售净利率(%)': p.netMargin !== null ? Number((p.netMargin * 100).toFixed(2)) : null,
    总资产周转率: p.assetTurnover !== null ? Number(p.assetTurnover.toFixed(3)) : null,
    权益乘数: p.equityMultiplier !== null ? Number(p.equityMultiplier.toFixed(3)) : null,
  }));

  const formatDelta = (curr: number | null, last: number | null, isPct = false) => {
    if (curr === null || last === null) return '基期';
    const d = curr - last;
    if (isPct) {
      return `${d >= 0 ? '+' : ''}${(d * 100).toFixed(2)} pp`;
    }
    return `${d >= 0 ? '+' : ''}${d.toFixed(3)}`;
  };

  return (
    <div className="space-y-6">
      {/* 报告期选择器 */}
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h2 className="text-[16px] font-semibold text-[#0F172A]">
            杜邦分析（ROE 三因子拆解）
          </h2>
          <p className="text-[12px] text-[#94A3B8] mt-0.5">
            ROE = 销售净利率 × 总资产周转率 × 权益乘数
          </p>
        </div>

        <div className="flex items-center gap-1.5 flex-wrap">
          {company.periods.map((p) => {
            const isSelected = p.period === active.period;
            return (
              <button
                key={p.period}
                type="button"
                onClick={() => setSelectedPeriod(p.period)}
                className={`px-3 py-1.5 rounded-lg text-[12px] font-medium border transition-colors ${
                  isSelected
                    ? 'bg-[#0F172A] text-white border-[#0F172A]'
                    : 'bg-white text-[#475569] border-[#E5E7EB] hover:border-[#94A3B8]'
                }`}
              >
                {p.period}
              </button>
            );
          })}
        </div>
      </div>

      {/* 杜邦分解树卡片 */}
      <div className="p-6 rounded-xl bg-white border border-[#E5E7EB]">
        {/* 顶层 ROE 节点 */}
        <div className="max-w-md mx-auto p-5 rounded-xl bg-[#0F172A] text-white text-center">
          <div className="text-[12px] text-slate-300">
            净资产收益率 (ROE) · {active.period}
          </div>
          <div className="mt-1 text-[32px] font-semibold tabular-nums tracking-tight">
            {formatPercent(active.roe)}
          </div>
          <div className="mt-2 flex items-center justify-center gap-3 text-[12px] text-slate-300 tabular-nums">
            <span>较上期：{formatDelta(active.roe, prev?.roe ?? null, true)}</span>
            {diffCheck !== null && diffCheck < 1e-6 && (
              <span className="inline-flex items-center gap-1 text-emerald-400">
                <CheckCircle2 className="w-3.5 h-3.5" />
                恒等验算精确一致
              </span>
            )}
          </div>
        </div>

        {/* 连接指示 */}
        <div className="my-4 flex items-center justify-center text-[#94A3B8]">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#F9FAFB] border border-[#E5E7EB] text-[12px] text-[#475569]">
            <Equal className="w-3.5 h-3.5" />
            <span>三项核心驱动因子连乘分解</span>
          </div>
        </div>

        {/* 三因子卡片 */}
        <div className="grid grid-cols-1 lg:grid-cols-11 gap-3 items-stretch">
          {/* 1. 销售净利率 */}
          <div className="lg:col-span-3 p-4 rounded-xl bg-[#F9FAFB] border border-[#E5E7EB] flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between">
                <span className="text-[12px] font-medium text-[#475569]">
                  盈利能力 · 销售净利率
                </span>
                <span className="text-[11px] text-[#94A3B8] tabular-nums">
                  {formatDelta(active.netMargin, prev?.netMargin ?? null, true)}
                </span>
              </div>
              <div className="mt-2 text-[24px] font-semibold text-[#0F172A] tabular-nums">
                {formatPercent(active.netMargin)}
              </div>
            </div>
            <div className="mt-4 pt-3 border-t border-[#E5E7EB] space-y-1 text-[12px] text-[#475569] tabular-nums">
              <div className="flex justify-between">
                <span>归母净利润</span>
                <span className="font-medium text-[#0F172A]">
                  {formatCompactNumber(active.raw.netProfit)} {company.unitLabel}
                </span>
              </div>
              <div className="flex justify-between">
                <span>÷ 营业收入</span>
                <span className="font-medium text-[#0F172A]">
                  {formatCompactNumber(active.raw.revenue)} {company.unitLabel}
                </span>
              </div>
            </div>
          </div>

          <div className="lg:col-span-1 flex items-center justify-center text-[#94A3B8]">
            <X className="w-4 h-4" />
          </div>

          {/* 2. 总资产周转率 */}
          <div className="lg:col-span-3 p-4 rounded-xl bg-[#F9FAFB] border border-[#E5E7EB] flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between">
                <span className="text-[12px] font-medium text-[#475569]">
                  营运效率 · 总资产周转率
                </span>
                <span className="text-[11px] text-[#94A3B8] tabular-nums">
                  {formatDelta(active.assetTurnover, prev?.assetTurnover ?? null)}
                </span>
              </div>
              <div className="mt-2 text-[24px] font-semibold text-[#0F172A] tabular-nums">
                {formatRatio(active.assetTurnover, 3, ' 次')}
              </div>
            </div>
            <div className="mt-4 pt-3 border-t border-[#E5E7EB] space-y-1 text-[12px] text-[#475569] tabular-nums">
              <div className="flex justify-between">
                <span>营业收入</span>
                <span className="font-medium text-[#0F172A]">
                  {formatCompactNumber(active.raw.revenue)} {company.unitLabel}
                </span>
              </div>
              <div className="flex justify-between">
                <span>÷ 资产总计</span>
                <span className="font-medium text-[#0F172A]">
                  {formatCompactNumber(active.raw.totalAssets)} {company.unitLabel}
                </span>
              </div>
            </div>
          </div>

          <div className="lg:col-span-1 flex items-center justify-center text-[#94A3B8]">
            <X className="w-4 h-4" />
          </div>

          {/* 3. 权益乘数 */}
          <div className="lg:col-span-3 p-4 rounded-xl bg-[#F9FAFB] border border-[#E5E7EB] flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between">
                <span className="text-[12px] font-medium text-[#475569]">
                  财务杠杆 · 权益乘数
                </span>
                <span className="text-[11px] text-[#94A3B8] tabular-nums">
                  {formatDelta(active.equityMultiplier, prev?.equityMultiplier ?? null)}
                </span>
              </div>
              <div className="mt-2 text-[24px] font-semibold text-[#0F172A] tabular-nums">
                {formatRatio(active.equityMultiplier, 3, ' 倍')}
              </div>
            </div>
            <div className="mt-4 pt-3 border-t border-[#E5E7EB] space-y-1 text-[12px] text-[#475569] tabular-nums">
              <div className="flex justify-between">
                <span>资产总计</span>
                <span className="font-medium text-[#0F172A]">
                  {formatCompactNumber(active.raw.totalAssets)} {company.unitLabel}
                </span>
              </div>
              <div className="flex justify-between">
                <span>÷ 所有者权益</span>
                <span className="font-medium text-[#0F172A]">
                  {formatCompactNumber(active.raw.totalEquity)} {company.unitLabel}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 历史因子走势图 */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
        <div className="p-5 rounded-xl bg-white border border-[#E5E7EB]">
          <h3 className="text-[14px] font-semibold text-[#0F172A] mb-1">
            ROE 与销售净利率多期走势
          </h3>
          <p className="text-[12px] text-[#94A3B8] mb-4">单位：%</p>
          <div className="h-[240px]">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={factorTrendData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" vertical={false} />
                <XAxis dataKey="period" tick={{ fontSize: 12, fill: '#475569' }} />
                <YAxis tick={{ fontSize: 11, fill: '#475569' }} unit="%" width={44} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#FFFFFF',
                    borderColor: '#E5E7EB',
                    borderRadius: 8,
                    fontSize: 12,
                  }}
                />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Line
                  type="monotone"
                  dataKey="ROE(%)"
                  stroke="#0F172A"
                  strokeWidth={2.2}
                  dot={{ r: 3.5 }}
                />
                <Line
                  type="monotone"
                  dataKey="销售净利率(%)"
                  stroke="#16A34A"
                  strokeWidth={2}
                  dot={{ r: 3 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="p-5 rounded-xl bg-white border border-[#E5E7EB]">
          <h3 className="text-[14px] font-semibold text-[#0F172A] mb-1">
            总资产周转率与权益乘数走势
          </h3>
          <p className="text-[12px] text-[#94A3B8] mb-4">周转效率（次）与财务杠杆（倍）</p>
          <div className="h-[240px]">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={factorTrendData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" vertical={false} />
                <XAxis dataKey="period" tick={{ fontSize: 12, fill: '#475569' }} />
                <YAxis tick={{ fontSize: 11, fill: '#475569' }} width={44} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#FFFFFF',
                    borderColor: '#E5E7EB',
                    borderRadius: 8,
                    fontSize: 12,
                  }}
                />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Line
                  type="monotone"
                  dataKey="总资产周转率"
                  stroke="#0F172A"
                  strokeWidth={2.2}
                  dot={{ r: 3.5 }}
                />
                <Line
                  type="monotone"
                  dataKey="权益乘数"
                  stroke="#64748B"
                  strokeWidth={2}
                  dot={{ r: 3 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
};
