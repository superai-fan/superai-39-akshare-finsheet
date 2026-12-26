import React, { useRef } from 'react';
import {
  AlertTriangle,
  BarChart3,
  Building2,
  FileSpreadsheet,
  GitCompareArrows,
  Network,
  Plus,
  Settings,
  Trash2,
  Upload,
} from 'lucide-react';
import type { ActiveView, CompanyDataset } from '../types/finsheet';

interface SidebarProps {
  activeView: ActiveView;
  onChangeView: (view: ActiveView) => void;
  companies: CompanyDataset[];
  selectedCompanyId: string | null;
  onSelectCompany: (id: string) => void;
  onRemoveCompany: (id: string) => void;
  onUploadFiles: (files: FileList | File[]) => void;
  onLoadSample: () => void;
  onOpenSettings: () => void;
}

const NAV_ITEMS: Array<{
  id: ActiveView;
  label: string;
  desc: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'overview', label: '核心指标总览', desc: '营收盈利与现金流趋势', icon: BarChart3 },
  { id: 'statements', label: '财务三表拆解', desc: '利润 / 资产负债 / 现金流', icon: FileSpreadsheet },
  { id: 'dupont', label: '杜邦 ROE 拆解', desc: '三因子驱动与恒等验算', icon: Network },
  { id: 'compare', label: '多期与多公司对比', desc: '横向对标核心财务效率', icon: GitCompareArrows },
  { id: 'alerts', label: '健康度异常信号', desc: '应收存货与现金流核查', icon: AlertTriangle },
];

export const Sidebar: React.FC<SidebarProps> = ({
  activeView,
  onChangeView,
  companies,
  selectedCompanyId,
  onSelectCompany,
  onRemoveCompany,
  onUploadFiles,
  onLoadSample,
  onOpenSettings,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const totalAlerts = companies.reduce((sum, c) => sum + c.alerts.length, 0);

  return (
    <aside className="w-[260px] shrink-0 bg-[#F9FAFB] border-r border-[#E5E7EB] flex flex-col h-full select-none">
      {/* 品牌标识区 */}
      <div className="px-4 py-4 border-b border-[#E5E7EB] flex items-center gap-3">
        <img
          src="./superai-icon.svg"
          alt="SuperAI 财报看板通"
          className="w-8 h-8 rounded-lg shrink-0"
        />
        <div className="min-w-0">
          <div className="text-[15px] font-semibold text-[#0F172A] tracking-tight truncate">
            SuperAI 财报看板通
          </div>
          <div className="text-[11px] text-[#94A3B8] truncate">
            公开财报三表分析工作台
          </div>
        </div>
      </div>

      {/* 主导航 */}
      <div className="px-3 pt-4 pb-2">
        <div className="px-2 mb-2 text-[11px] font-medium text-[#94A3B8] tracking-wider">
          分析视图
        </div>
        <nav className="space-y-1" aria-label="主要分析视图">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onChangeView(item.id)}
                className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-left transition-colors ${
                  isActive
                    ? 'bg-[#0F172A] text-white'
                    : 'text-[#475569] hover:bg-white hover:text-[#0F172A]'
                }`}
              >
                <Icon
                  className={`w-4 h-4 shrink-0 ${
                    isActive ? 'text-white' : 'text-[#475569]'
                  }`}
                />
                <div className="min-w-0 flex-1">
                  <div className="text-[13px] font-medium leading-tight flex items-center justify-between gap-2">
                    <span className="truncate">{item.label}</span>
                    {item.id === 'alerts' && totalAlerts > 0 && (
                      <span
                        className={`text-[10px] px-1.5 py-0.5 rounded-full tabular-nums ${
                          isActive
                            ? 'bg-white/20 text-white'
                            : 'bg-amber-50 text-amber-700 border border-amber-200'
                        }`}
                      >
                        {totalAlerts}
                      </span>
                    )}
                  </div>
                </div>
              </button>
            );
          })}
        </nav>
      </div>

      {/* 已载入公司列表 */}
      <div className="px-3 py-3 border-t border-[#E5E7EB] flex-1 min-h-0 flex flex-col">
        <div className="px-2 mb-2 flex items-center justify-between">
          <span className="text-[11px] font-medium text-[#94A3B8] tracking-wider">
            已载入财报（{companies.length}）
          </span>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="text-[11px] text-[#0F172A] hover:underline inline-flex items-center gap-0.5 font-medium"
            title="追加导入本地财报文件"
          >
            <Plus className="w-3 h-3" />
            导入
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".csv,.tsv,.json,.txt"
            multiple
            className="hidden"
            onChange={(e) => {
              if (e.target.files && e.target.files.length > 0) {
                onUploadFiles(e.target.files);
                e.target.value = '';
              }
            }}
          />
        </div>

        <div className="flex-1 overflow-y-auto space-y-1.5 pr-0.5">
          {companies.length === 0 ? (
            <div className="px-2.5 py-4 rounded-lg border border-dashed border-[#E5E7EB] bg-white text-center">
              <p className="text-[12px] text-[#94A3B8] mb-2">暂未导入任何财报</p>
              <button
                type="button"
                onClick={onLoadSample}
                className="text-[12px] font-medium text-[#0F172A] underline underline-offset-2 hover:text-[#475569]"
              >
                载入示例财报数据
              </button>
            </div>
          ) : (
            companies.map((company) => {
              const selected = company.id === selectedCompanyId;
              const latest = company.periods[company.periods.length - 1];
              return (
                <div
                  key={company.id}
                  className={`group rounded-lg border transition-colors ${
                    selected
                      ? 'bg-white border-[#0F172A] shadow-xs'
                      : 'bg-white/70 border-[#E5E7EB] hover:border-[#94A3B8]'
                  }`}
                >
                  <div className="flex items-start gap-2 px-2.5 py-2">
                    <button
                      type="button"
                      onClick={() => onSelectCompany(company.id)}
                      className="flex-1 min-w-0 text-left"
                    >
                      <div className="flex items-center gap-1.5">
                        <Building2 className="w-3.5 h-3.5 text-[#475569] shrink-0" />
                        <span className="text-[13px] font-medium text-[#0F172A] truncate">
                          {company.name}
                        </span>
                      </div>
                      <div className="mt-1 flex items-center justify-between text-[11px] text-[#94A3B8] tabular-nums">
                        <span>{company.periods.length} 个报告期</span>
                        <span>{latest?.period ?? '--'}</span>
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => onRemoveCompany(company.id)}
                      aria-label={`移除 ${company.name}`}
                      className="p-1 text-[#94A3B8] hover:text-red-600 opacity-0 group-hover:opacity-100 focus:opacity-100 transition-opacity"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* 底部快捷操作 */}
      <div className="p-3 border-t border-[#E5E7EB] space-y-2 bg-[#F9FAFB]">
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="w-full flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-[#0F172A] text-white text-[13px] font-medium hover:bg-[#1E293B] transition-colors"
        >
          <Upload className="w-3.5 h-3.5" />
          导入本地财报
        </button>
        <button
          type="button"
          onClick={onOpenSettings}
          className="w-full flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-[#E5E7EB] text-[#475569] text-[12px] font-medium hover:text-[#0F172A] hover:border-[#94A3B8] transition-colors"
        >
          <Settings className="w-3.5 h-3.5" />
          参数与服务设置
        </button>
      </div>
    </aside>
  );
};
