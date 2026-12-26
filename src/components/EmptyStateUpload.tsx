import React, { useRef, useState } from 'react';
import {
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Sparkles,
  Upload,
} from 'lucide-react';
import { triggerTextDownload } from '../utils/exporters';

interface EmptyStateUploadProps {
  onUploadFiles: (files: FileList | File[]) => void;
  onLoadSample: () => void;
  errorMessage: string | null;
}

const BLANK_TEMPLATE_CSV = `\uFEFF公司名称,证券代码,报告期,营业收入,营业成本,归母净利润,研发费用,资产总计,负债合计,所有者权益合计,流动资产合计,流动负债合计,货币资金,应收账款,存货,经营活动产生的现金流量净额,购建固定资产支付的现金
示例企业A,EX-000001,2023年报,100.00,62.00,12.50,6.00,160.00,64.00,96.00,82.00,45.00,32.00,18.00,16.50,14.20,7.50
示例企业A,EX-000001,2024年报,118.00,71.50,15.60,7.20,182.00,70.00,112.00,96.00,50.00,39.00,20.50,18.00,18.10,8.20
`;

export const EmptyStateUpload: React.FC<EmptyStateUploadProps> = ({
  onUploadFiles,
  onLoadSample,
  errorMessage,
}) => {
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      onUploadFiles(e.dataTransfer.files);
    }
  };

  return (
    <div className="max-w-3xl mx-auto py-12 px-6">
      <div className="text-center mb-8">
        <div className="inline-flex items-center justify-center w-12 h-12 rounded-xl bg-[#F9FAFB] border border-[#E5E7EB] mb-4">
          <FileSpreadsheet className="w-6 h-6 text-[#0F172A]" />
        </div>
        <h2 className="text-[22px] font-semibold text-[#0F172A] tracking-tight">
          尚未载入财报数据
        </h2>
        <p className="mt-2 text-[14px] text-[#475569] max-w-xl mx-auto leading-relaxed">
          拖入本地公开财务报表（利润表、资产负债表、现金流量表或合并三表），自动完成同比增速、毛利率、净利率、杜邦 ROE 拆解、现金流质量及健康度信号核查。
        </p>
      </div>

      {/* 拖拽上传区域 */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={handleDrop}
        className={`rounded-xl border-2 border-dashed p-10 text-center transition-colors ${
          dragging
            ? 'border-[#0F172A] bg-[#F9FAFB]'
            : 'border-[#E5E7EB] bg-white hover:border-[#94A3B8]'
        }`}
      >
        <Upload className="w-7 h-7 text-[#475569] mx-auto mb-3" />
        <p className="text-[15px] font-medium text-[#0F172A]">
          将本地财报 CSV / TSV / JSON 文件拖拽到此处
        </p>
        <p className="mt-1 text-[12px] text-[#94A3B8]">
          支持单份合并三表，或分次上传利润表 / 资产负债表 / 现金流量表按报告期自动对齐
        </p>

        <div className="mt-6 flex items-center justify-center gap-3 flex-wrap">
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#0F172A] text-white text-[13px] font-medium hover:bg-[#1E293B] transition-colors"
          >
            <Upload className="w-4 h-4" />
            选择本地财报文件
          </button>

          <button
            type="button"
            onClick={onLoadSample}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-white border border-[#0F172A] text-[#0F172A] text-[13px] font-medium hover:bg-[#F9FAFB] transition-colors"
          >
            <Sparkles className="w-4 h-4" />
            载入示例财报数据
          </button>

          <button
            type="button"
            onClick={() =>
              triggerTextDownload(
                BLANK_TEMPLATE_CSV,
                'SuperAI_财报导入标准模板.csv',
                'text/csv;charset=utf-8'
              )
            }
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white border border-[#E5E7EB] text-[#475569] text-[13px] hover:text-[#0F172A] hover:border-[#94A3B8] transition-colors"
          >
            <Download className="w-4 h-4" />
            下载空白模板 (.csv)
          </button>
        </div>

        <input
          ref={inputRef}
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

        {errorMessage && (
          <div className="mt-4 px-3 py-2 rounded-lg bg-red-50 border border-red-200 text-red-700 text-[12px]">
            {errorMessage}
          </div>
        )}
      </div>

      {/* 能力特性简述 */}
      <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-4">
        {[
          {
            title: '三表科目自动识别',
            desc: '兼容常见公开财报中英文表头，支持多公司、多报告期一次性载入与增量合并。',
          },
          {
            title: '杜邦 ROE 精确拆解',
            desc: '自动计算销售净利率、总资产周转率与权益乘数三因子，实时验算恒等关系。',
          },
          {
            title: '健康度异常核查',
            desc: '客观提示应收增速背离、存货攀升、净现比偏低与高负债等风险信号，一键导出报告。',
          },
        ].map((card) => (
          <div
            key={card.title}
            className="p-4 rounded-xl bg-[#F9FAFB] border border-[#E5E7EB]"
          >
            <div className="flex items-center gap-2 text-[13px] font-semibold text-[#0F172A]">
              <CheckCircle2 className="w-4 h-4 text-[#16A34A] shrink-0" />
              <span>{card.title}</span>
            </div>
            <p className="mt-1.5 text-[12px] text-[#475569] leading-relaxed">
              {card.desc}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
};
