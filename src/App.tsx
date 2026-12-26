import React, { useMemo, useState } from 'react';
import type { ActiveView, AppSettings, CompanyDataset } from './types/finsheet';
import {
  COMPLIANCE_NOTICE,
  mergeCompanyDatasets,
  parseFinancialFileContent,
} from './utils/financialEngine';
import { createSampleDatasets } from './utils/sampleData';
import {
  buildMarkdownReport,
  buildMetricsCsv,
  triggerTextDownload,
} from './utils/exporters';
import { Sidebar } from './components/Sidebar';
import { TopBar } from './components/TopBar';
import { EmptyStateUpload } from './components/EmptyStateUpload';
import { OverviewDashboard } from './components/OverviewDashboard';
import { ThreeStatementsView } from './components/ThreeStatementsView';
import { DupontView } from './components/DupontView';
import { CompareView } from './components/CompareView';
import { AlertsView } from './components/AlertsView';
import { SettingsModal } from './components/SettingsModal';

export const DEFAULT_SETTINGS: AppSettings = {
  bridgeBaseUrl: '',
  llmBaseUrl: '',
  llmApiKey: '',
  llmModel: '',
  unitLabel: '亿元',
};

export const App: React.FC = () => {
  const [activeView, setActiveView] = useState<ActiveView>('overview');
  const [companies, setCompanies] = useState<CompanyDataset[]>([]);
  const [selectedCompanyId, setSelectedCompanyId] = useState<string | null>(null);
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const selectedCompany = useMemo(() => {
    if (companies.length === 0) return null;
    return companies.find((c) => c.id === selectedCompanyId) ?? companies[0];
  }, [companies, selectedCompanyId]);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 3200);
  };

  const handleLoadSample = () => {
    setUploadError(null);
    const samples = createSampleDatasets();
    setCompanies((prev) => {
      const merged = mergeCompanyDatasets(prev, samples);
      if (!selectedCompanyId && merged.length > 0) {
        setSelectedCompanyId(merged[0].id);
      }
      return merged;
    });
    showToast('已载入 2 家示例企业 5 年期公开财报数据');
  };

  const handleUploadFiles = async (fileList: FileList | File[]) => {
    const files = Array.from(fileList);
    if (files.length === 0) return;
    setUploadError(null);

    try {
      let incomingAll: CompanyDataset[] = [];
      for (const file of files) {
        const text = await file.text();
        const parsed = parseFinancialFileContent(text, file.name, settings.unitLabel);
        incomingAll = mergeCompanyDatasets(incomingAll, parsed);
      }
      if (incomingAll.length === 0) {
        setUploadError('未能解析出有效的财报期间记录，请检查表头格式。');
        return;
      }

      setCompanies((prev) => {
        const merged = mergeCompanyDatasets(prev, incomingAll);
        const latestAdded =
          merged.find((c) => c.name === incomingAll[0].name) ?? merged[0];
        if (latestAdded) {
          setSelectedCompanyId(latestAdded.id);
        }
        return merged;
      });
      showToast(`成功导入 ${incomingAll.length} 家企业财报数据`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : '财报文件解析失败';
      setUploadError(msg);
    }
  };

  const handleRemoveCompany = (id: string) => {
    setCompanies((prev) => {
      const next = prev.filter((c) => c.id !== id);
      if (selectedCompanyId === id) {
        setSelectedCompanyId(next[0]?.id ?? null);
      }
      return next;
    });
  };

  const handleExportMarkdown = () => {
    if (!selectedCompany) return;
    const md = buildMarkdownReport(selectedCompany);
    triggerTextDownload(
      md,
      `${selectedCompany.name}_财报分析报告.md`,
      'text/markdown;charset=utf-8'
    );
    showToast(`已导出「${selectedCompany.name}_财报分析报告.md」`);
  };

  const handleExportCsv = () => {
    if (!selectedCompany) return;
    const csv = buildMetricsCsv(selectedCompany);
    triggerTextDownload(
      csv,
      `${selectedCompany.name}_核心财务指标汇总.csv`,
      'text/csv;charset=utf-8'
    );
    showToast(`已导出「${selectedCompany.name}_核心财务指标汇总.csv」`);
  };

  return (
    <div className="h-screen w-screen overflow-hidden bg-white text-[#0F172A] flex">
      <Sidebar
        activeView={activeView}
        onChangeView={setActiveView}
        companies={companies}
        selectedCompanyId={selectedCompany?.id ?? null}
        onSelectCompany={setSelectedCompanyId}
        onRemoveCompany={handleRemoveCompany}
        onUploadFiles={handleUploadFiles}
        onLoadSample={handleLoadSample}
        onOpenSettings={() => setSettingsOpen(true)}
      />

      <div className="flex-1 min-w-0 flex flex-col h-full bg-white">
        <TopBar
          selectedCompany={selectedCompany}
          onExportMarkdown={handleExportMarkdown}
          onExportCsv={handleExportCsv}
          onLoadSample={handleLoadSample}
          hasData={companies.length > 0}
        />

        <main className="flex-1 overflow-y-auto px-6 py-6 bg-white">
          {uploadError && companies.length > 0 && (
            <div className="mb-4 px-4 py-2.5 rounded-lg bg-red-50 border border-red-200 text-red-700 text-[13px] flex items-center justify-between">
              <span>{uploadError}</span>
              <button
                type="button"
                onClick={() => setUploadError(null)}
                className="text-[12px] underline"
              >
                关闭
              </button>
            </div>
          )}

          {!selectedCompany ? (
            <EmptyStateUpload
              onUploadFiles={handleUploadFiles}
              onLoadSample={handleLoadSample}
              errorMessage={uploadError}
            />
          ) : (
            <div className="max-w-7xl mx-auto">
              {activeView === 'overview' && (
                <OverviewDashboard
                  company={selectedCompany}
                  onNavigate={setActiveView}
                />
              )}
              {activeView === 'statements' && (
                <ThreeStatementsView company={selectedCompany} />
              )}
              {activeView === 'dupont' && (
                <DupontView company={selectedCompany} />
              )}
              {activeView === 'compare' && (
                <CompareView
                  companies={companies}
                  selectedCompany={selectedCompany}
                />
              )}
              {activeView === 'alerts' && (
                <AlertsView company={selectedCompany} />
              )}
            </div>
          )}
        </main>

        {/* 页脚合规与开源致谢 */}
        <footer className="shrink-0 px-6 py-2 bg-[#F9FAFB] border-t border-[#E5E7EB] flex items-center justify-between gap-4 text-[11px] text-[#94A3B8]">
          <span>{COMPLIANCE_NOTICE}</span>
          <span className="shrink-0">
            SuperAI 财报看板通 · 兼容公开三表标准数据结构（参考 AKShare MIT 规范）
          </span>
        </footer>
      </div>

      {toast && (
        <div
          role="status"
          className="fixed bottom-12 right-6 z-40 px-4 py-2.5 rounded-lg bg-[#0F172A] text-white text-[13px] shadow-lg"
        >
          {toast}
        </div>
      )}

      <SettingsModal
        open={settingsOpen}
        settings={settings}
        onChange={setSettings}
        onClose={() => setSettingsOpen(false)}
        onReset={() => setSettings(DEFAULT_SETTINGS)}
      />
    </div>
  );
};

export default App;
