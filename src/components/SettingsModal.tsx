import React, { useEffect } from 'react';
import { X } from 'lucide-react';
import type { AppSettings } from '../types/finsheet';

interface SettingsModalProps {
  open: boolean;
  settings: AppSettings;
  onChange: (next: AppSettings) => void;
  onClose: () => void;
  onReset: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  open,
  settings,
  onChange,
  onClose,
  onReset,
}) => {
  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-[#0F172A]/40 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-lg rounded-xl bg-white border border-[#E5E7EB] shadow-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-[#E5E7EB] flex items-center justify-between">
          <div>
            <h2
              id="settings-modal-title"
              className="text-[15px] font-semibold text-[#0F172A]"
            >
              参数与服务设置
            </h2>
            <p className="text-[12px] text-[#94A3B8] mt-0.5">
              所有配置仅保存在本地浏览器，默认留空不预置任何密钥（按 Esc 关闭）
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="关闭设置"
            className="p-1.5 rounded-lg text-[#475569] hover:bg-[#F9FAFB] hover:text-[#0F172A]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <div>
            <label
              htmlFor="setting-unit-label"
              className="block text-[12px] font-medium text-[#0F172A] mb-1.5"
            >
              默认报表金额显示单位
            </label>
            <select
              id="setting-unit-label"
              value={settings.unitLabel}
              onChange={(e) =>
                onChange({ ...settings, unitLabel: e.target.value })
              }
              className="w-full px-3 py-2 rounded-lg bg-white border border-[#E5E7EB] text-[13px] text-[#0F172A] focus:outline-none focus:border-[#0F172A]"
            >
              <option value="亿元">亿元</option>
              <option value="万元">万元</option>
              <option value="元">元</option>
              <option value="百万">百万</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="setting-bridge-url"
              className="block text-[12px] font-medium text-[#0F172A] mb-1.5"
            >
              本地计算服务地址（可选）
            </label>
            <input
              id="setting-bridge-url"
              type="text"
              value={settings.bridgeBaseUrl}
              onChange={(e) =>
                onChange({ ...settings, bridgeBaseUrl: e.target.value })
              }
              placeholder="http://127.0.0.1:11434/v1"
              className="w-full px-3 py-2 rounded-lg bg-white border border-[#E5E7EB] text-[13px] text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none focus:border-[#0F172A]"
            />
          </div>

          <div>
            <label
              htmlFor="setting-llm-url"
              className="block text-[12px] font-medium text-[#0F172A] mb-1.5"
            >
              自定义摘要服务地址（可选）
            </label>
            <input
              id="setting-llm-url"
              type="text"
              value={settings.llmBaseUrl}
              onChange={(e) =>
                onChange({ ...settings, llmBaseUrl: e.target.value })
              }
              placeholder="https://api.example.com/v1"
              className="w-full px-3 py-2 rounded-lg bg-white border border-[#E5E7EB] text-[13px] text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none focus:border-[#0F172A]"
            />
          </div>

          <div>
            <label
              htmlFor="setting-llm-key"
              className="block text-[12px] font-medium text-[#0F172A] mb-1.5"
            >
              服务访问密钥（可选）
            </label>
            <input
              id="setting-llm-key"
              type="password"
              autoComplete="off"
              value={settings.llmApiKey}
              onChange={(e) =>
                onChange({ ...settings, llmApiKey: e.target.value })
              }
              placeholder="留空即可纯离线使用"
              className="w-full px-3 py-2 rounded-lg bg-white border border-[#E5E7EB] text-[13px] text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none focus:border-[#0F172A]"
            />
          </div>

          <div>
            <label
              htmlFor="setting-llm-model"
              className="block text-[12px] font-medium text-[#0F172A] mb-1.5"
            >
              模型名称（可选）
            </label>
            <input
              id="setting-llm-model"
              type="password"
              autoComplete="off"
              value={settings.llmModel}
              onChange={(e) =>
                onChange({ ...settings, llmModel: e.target.value })
              }
              placeholder="按需填写本地或自托管模型标识"
              className="w-full px-3 py-2 rounded-lg bg-white border border-[#E5E7EB] text-[13px] text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none focus:border-[#0F172A]"
            />
          </div>
        </div>

        <div className="px-5 py-3.5 bg-[#F9FAFB] border-t border-[#E5E7EB] flex items-center justify-between">
          <button
            type="button"
            onClick={onReset}
            className="text-[12px] text-[#475569] hover:text-[#0F172A] underline underline-offset-2"
          >
            恢复默认空值
          </button>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 rounded-lg bg-[#0F172A] text-white text-[13px] font-medium hover:bg-[#1E293B]"
          >
            完成
          </button>
        </div>
      </div>
    </div>
  );
};
