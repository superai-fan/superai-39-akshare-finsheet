import React, { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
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
  formatSignedPercent,
} from '../utils/financialEngine';

interface CompareViewProps {
  companies: CompanyDataset[];
  selectedCompany: CompanyDataset;
}

const BAR_COLORS = ['#0F172A', '#16A34A', '#64748B', '#D97706', '#2563EB'];

export const CompareView: React.FC<CompareViewProps> = ({
  companies,
  selectedCompany,
}) => {
  const [mode, setMode] = useState<'companies' | 'periods'>(
    companies.length > 1 ? 'companies' : 'periods'
  );

  // 多公司对比：默认取各公司最新报告期
  const companyCompareData = useMemo(() => {
    const metrics = [
      { key: '毛利率', pick: (c: CompanyDataset) => c.periods[c.periods.length - 1]?.grossMargin },
      { key: '净利率', pick: (c: CompanyDataset) => c.periods[c.periods.length - 1]?.netMargin },
      { key: 'ROE', pick: (c: CompanyDataset) => c.periods[c.periods.length - 1]?.roe },
      {
        key: '资产负债率',
        pick: (c: CompanyDataset) => c.periods[c.periods.length - 1]?.debtToAssetRatio,
      },
    ];

    return metrics.map((m) => {
      const row: Record<string, string | number> = { 指标: m.key };
      companies.forEach((c) => {
        const val = m.pick(c);
        row[c.name] = val !== null && val !== undefined ? Number((val * 100).toFixed(2)) : 0;
      });
      return row;
    });
  }, [companies]);

  // 单公司多期对比
  const periodCompareData = useMemo(
    () =>
      selectedCompany.periods.map((p) => ({
        报告期: p.period,
        '毛利率(%)': p.grossMargin !== null ? Number((p.grossMargin * 100).toFixed(2)) : 0,
        '净利率(%)': p.netMargin !== null ? Number((p.netMargin * 100).toFixed(2)) : 0,
        'ROE(%)': p.roe !== null ? Number((p.roe * 100).toFixed(2)) : 0,
      })),
    [selectedCompany]
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h2 className="text-[16px] font-semibold text-[#0F172A]">
            多公司与多期横向对比
          </h2>
          <p className="text-[12px] text-[#94A3B8] mt-0.5">
            支持同一公司跨年度对比，或同时导入多家企业横向对标盈利与资本结构
          </p>
        </div>

        <div className="inline-flex p-1 rounded-lg bg-[#F9FAFB] border border-[#E5E7EB]">
          <button
            type="button"
            onClick={() => setMode('companies')}
            className={`px-3.5 py-1.5 rounded-md text-[13px] font-medium transition-colors ${
              mode === 'companies'
                ? 'bg-[#0F172A] text-white'
                : 'text-[#475569] hover:text-[#0F172A]'
            }`}
          >
            多公司横向对比（{companies.length}）
          </button>
          <button
            type="button"
            onClick={() => setMode('periods')}
            className={`px-3.5 py-1.5 rounded-md text-[13px] font-medium transition-colors ${
              mode === 'periods'
                ? 'bg-[#0F172A] text-white'
                : 'text-[#475569] hover:text-[#0F172A]'
            }`}
          >
            当前公司多期对比（{selectedCompany.periods.length}）
          </button>
        </div>
      </div>

      {mode === 'companies' ? (
        <>
          <div className="p-5 rounded-xl bg-white border border-[#E5E7EB]">
            <h3 className="text-[14px] font-semibold text-[#0F172A] mb-1">
              最新报告期核心比率对比（%）
            </h3>
            <p className="text-[12px] text-[#94A3B8] mb-4">
              {companies.length < 2
                ? '当前已载入 1 家公司，可从左侧继续导入其他公司财报以进行多企对比'
                : `对比 ${companies.map((c) => c.name).join('、')} 最新一期盈利与杠杆水平`}
            </p>
            <div className="h-[280px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={companyCompareData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" vertical={false} />
                  <XAxis dataKey="指标" tick={{ fontSize: 12, fill: '#475569' }} />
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
                  {companies.map((c, idx) => (
                    <Bar
                      key={c.id}
                      dataKey={c.name}
                      fill={BAR_COLORS[idx % BAR_COLORS.length]}
                      radius={[4, 4, 0, 0]}
                      barSize={32}
                    />
                  ))}
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="rounded-xl bg-white border border-[#E5E7EB] overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-[13px]">
                <thead>
                  <tr className="bg-[#F9FAFB] border-b border-[#E5E7EB] text-[12px] text-[#475569]">
                    <th className="py-3 px-4 font-semibold">公司名称</th>
                    <th className="py-3 px-4 font-semibold">最新报告期</th>
                    <th className="py-3 px-4 font-semibold text-right">营业收入</th>
                    <th className="py-3 px-4 font-semibold text-right">营收同比</th>
                    <th className="py-3 px-4 font-semibold text-right">归母净利</th>
                    <th className="py-3 px-4 font-semibold text-right">毛利率</th>
                    <th className="py-3 px-4 font-semibold text-right">净利率</th>
                    <th className="py-3 px-4 font-semibold text-right">ROE</th>
                    <th className="py-3 px-4 font-semibold text-right">资产负债率</th>
                    <th className="py-3 px-4 font-semibold text-right">净现比</th>
                    <th className="py-3 px-4 font-semibold text-right">异常信号</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F1F5F9] tabular-nums">
                  {companies.map((c) => {
                    const latest = c.periods[c.periods.length - 1];
                    if (!latest) return null;
                    return (
                      <tr key={c.id} className="hover:bg-[#F9FAFB]">
                        <td className="py-3 px-4 font-semibold text-[#0F172A]">
                          {c.name}
                        </td>
                        <td className="py-3 px-4 text-[#475569]">{latest.period}</td>
                        <td className="py-3 px-4 text-right text-[#0F172A]">
                          {formatCompactNumber(latest.raw.revenue)} {c.unitLabel}
                        </td>
                        <td className="py-3 px-4 text-right text-[#475569]">
                          {formatSignedPercent(latest.revenueYoY)}
                        </td>
                        <td className="py-3 px-4 text-right text-[#0F172A]">
                          {formatCompactNumber(latest.raw.netProfit)} {c.unitLabel}
                        </td>
                        <td className="py-3 px-4 text-right text-[#0F172A]">
                          {formatPercent(latest.grossMargin)}
                        </td>
                        <td className="py-3 px-4 text-right text-[#0F172A]">
                          {formatPercent(latest.netMargin)}
                        </td>
                        <td className="py-3 px-4 text-right font-semibold text-[#0F172A]">
                          {formatPercent(latest.roe)}
                        </td>
                        <td className="py-3 px-4 text-right text-[#475569]">
                          {formatPercent(latest.debtToAssetRatio)}
                        </td>
                        <td className="py-3 px-4 text-right text-[#475569]">
                          {formatRatio(latest.ocfToNetProfit, 2, 'x')}
                        </td>
                        <td className="py-3 px-4 text-right">
                          <span
                            className={`inline-block px-2 py-0.5 rounded-full text-[11px] font-medium ${
                              c.alerts.length === 0
                                ? 'bg-emerald-50 text-[#16A34A]'
                                : 'bg-amber-50 text-amber-700'
                            }`}
                          >
                            {c.alerts.length} 项
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </>
      ) : (
        <>
          <div className="p-5 rounded-xl bg-white border border-[#E5E7EB]">
            <h3 className="text-[14px] font-semibold text-[#0F172A] mb-1">
              {selectedCompany.name} · 多期盈利指标对比（%）
            </h3>
            <p className="text-[12px] text-[#94A3B8] mb-4">
              按报告期分组展示毛利率、净利率与 ROE 变化
            </p>
            <div className="h-[280px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={periodCompareData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" vertical={false} />
                  <XAxis dataKey="报告期" tick={{ fontSize: 12, fill: '#475569' }} />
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
                  <Bar dataKey="毛利率(%)" fill="#0F172A" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="净利率(%)" fill="#64748B" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="ROE(%)" fill="#16A34A" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="rounded-xl bg-white border border-[#E5E7EB] overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-[13px]">
                <thead>
                  <tr className="bg-[#F9FAFB] border-b border-[#E5E7EB] text-[12px] text-[#475569]">
                    <th className="py-3 px-4 font-semibold">报告期</th>
                    <th className="py-3 px-4 font-semibold text-right">营业收入</th>
                    <th className="py-3 px-4 font-semibold text-right">营收同比</th>
                    <th className="py-3 px-4 font-semibold text-right">归母净利</th>
                    <th className="py-3 px-4 font-semibold text-right">净利同比</th>
                    <th className="py-3 px-4 font-semibold text-right">毛利率</th>
                    <th className="py-3 px-4 font-semibold text-right">ROE</th>
                    <th className="py-3 px-4 font-semibold text-right">流动比率</th>
                    <th className="py-3 px-4 font-semibold text-right">自由现金流</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F1F5F9] tabular-nums">
                  {selectedCompany.periods.map((p) => (
                    <tr key={p.period} className="hover:bg-[#F9FAFB]">
                      <td className="py-3 px-4 font-semibold text-[#0F172A]">
                        {p.period}
                      </td>
                      <td className="py-3 px-4 text-right text-[#0F172A]">
                        {formatCompactNumber(p.raw.revenue)}
                      </td>
                      <td className="py-3 px-4 text-right text-[#475569]">
                        {formatSignedPercent(p.revenueYoY)}
                      </td>
                      <td className="py-3 px-4 text-right text-[#0F172A]">
                        {formatCompactNumber(p.raw.netProfit)}
                      </td>
                      <td className="py-3 px-4 text-right text-[#475569]">
                        {formatSignedPercent(p.netProfitYoY)}
                      </td>
                      <td className="py-3 px-4 text-right text-[#0F172A]">
                        {formatPercent(p.grossMargin)}
                      </td>
                      <td className="py-3 px-4 text-right font-semibold text-[#0F172A]">
                        {formatPercent(p.roe)}
                      </td>
                      <td className="py-3 px-4 text-right text-[#475569]">
                        {formatRatio(p.currentRatio, 2, 'x')}
                      </td>
                      <td className="py-3 px-4 text-right text-[#0F172A]">
                        {formatCompactNumber(p.freeCashFlow)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
};
