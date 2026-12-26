"""
SuperAI 财报看板通 - 纯本地离线财报解析与指标计算服务 (Bridge)
严格离线运行：不导入任何出网请求库，仅对用户提供的本地公开财务报表进行结构化整理与指标计算。
"""

from __future__ import annotations

import csv
import io
import math
import uuid
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

COMPLIANCE_NOTICE = (
    "本工具仅提供公开财务报表数据整理与指标计算，仅供参考，不构成任何投资建议"
)

app = FastAPI(
    title="SuperAI 财报看板通本地计算服务",
    version="1.0.0",
    description=COMPLIANCE_NOTICE,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


# ---------------------------------------------------------------------------
# 字段别名映射（兼容常见中文三表表头与 AKShare 导出字段名）
# ---------------------------------------------------------------------------

FIELD_ALIASES: Dict[str, List[str]] = {
    "period": [
        "报告期",
        "报告日期",
        "日期",
        "年份",
        "会计期间",
        "期间",
        "report_date",
        "period",
        "year",
        "date",
    ],
    "revenue": [
        "营业总收入",
        "营业收入",
        "主营业务收入",
        "营收",
        "total_operate_income",
        "operate_income",
        "revenue",
    ],
    "operating_cost": [
        "营业成本",
        "主营业务成本",
        "operate_cost",
        "operating_cost",
        "cost",
    ],
    "gross_profit": ["毛利润", "毛利", "gross_profit"],
    "net_profit": [
        "归属于母公司所有者的净利润",
        "归母净利润",
        "净利润",
        "parent_netprofit",
        "netprofit",
        "net_profit",
    ],
    "total_assets": ["资产总计", "总资产", "total_assets", "assets"],
    "total_liabilities": ["负债合计", "总负债", "total_liabilities", "liabilities"],
    "total_equity": [
        "所有者权益合计",
        "股东权益合计",
        "净资产",
        "total_equity",
        "total_parent_equity",
        "equity",
    ],
    "current_assets": ["流动资产合计", "流动资产", "total_current_assets", "current_assets"],
    "current_liabilities": [
        "流动负债合计",
        "流动负债",
        "total_current_liab",
        "current_liabilities",
    ],
    "accounts_receivable": [
        "应收账款",
        "应收票据及应收账款",
        "accounts_rece",
        "accounts_receivable",
        "receivables",
    ],
    "inventory": ["存货", "inventory"],
    "operating_cash_flow": [
        "经营活动产生的现金流量净额",
        "经营性现金流净额",
        "经营性现金流",
        "经营现金流",
        "netcash_operate",
        "operating_cash_flow",
        "ocf",
    ],
    "capex": [
        "购建固定资产、无形资产和其他长期资产支付的现金",
        "购建固定资产支付的现金",
        "资本开支",
        "construct_long_asset",
        "capex",
    ],
}


def _norm_key(raw_key: str) -> str:
    cleaned = raw_key.lstrip("\ufeff").strip().lower()
    for ch in (" ", "\t", "(", ")", "（", "）", "[", "]", "【", "】", ":", "："):
        cleaned = cleaned.replace(ch, "")
    return cleaned


ALIAS_LOOKUP: Dict[str, str] = {}
for _canonical, _aliases in FIELD_ALIASES.items():
    ALIAS_LOOKUP[_norm_key(_canonical)] = _canonical
    for _alias in _aliases:
        ALIAS_LOOKUP[_norm_key(_alias)] = _canonical


NUMERIC_FIELDS = [k for k in FIELD_ALIASES.keys() if k != "period"]


def _parse_float(value: Any) -> float:
    if isinstance(value, (int, float)):
        return float(value) if math.isfinite(float(value)) else 0.0
    if not isinstance(value, str):
        return 0.0
    text = value.strip()
    for token in (",", "，", " ", "¥", "￥", "$", "亿元", "万元", "元"):
        text = text.replace(token, "")
    if not text or text.lower() in ("--", "-", "n/a", "null", "nan"):
        return 0.0
    try:
        parsed = float(text)
        return parsed if math.isfinite(parsed) else 0.0
    except ValueError:
        return 0.0


def _safe_div(numerator: float, denominator: float) -> Optional[float]:
    if denominator == 0 or not math.isfinite(numerator) or not math.isfinite(denominator):
        return None
    return numerator / denominator


def _calc_yoy(current: float, previous: Optional[float]) -> Optional[float]:
    if previous is None or previous == 0:
        return None
    return (current - previous) / abs(previous)


# ---------------------------------------------------------------------------
# 数据模型
# ---------------------------------------------------------------------------


class AlertThresholds(BaseModel):
    debt_warn_threshold: float = Field(default=0.70, ge=0.0, le=1.0)
    ocf_warn_ratio: float = Field(default=0.80, ge=0.0)
    receivable_gap_threshold: float = Field(default=0.15, ge=0.0)


class AnalyzeRequest(BaseModel):
    company_name: str = Field(default="未命名企业", min_length=1)
    unit_label: str = Field(default="亿元")
    csv_text: Optional[str] = None
    records: Optional[List[Dict[str, Any]]] = None
    income_rows: Optional[List[Dict[str, Any]]] = None
    balance_rows: Optional[List[Dict[str, Any]]] = None
    cashflow_rows: Optional[List[Dict[str, Any]]] = None
    thresholds: AlertThresholds = Field(default_factory=AlertThresholds)


class PresetCreate(BaseModel):
    name: str = Field(..., min_length=1, max_length=80)
    description: str = Field(default="", max_length=240)
    debt_warn_threshold: float = Field(default=0.70, ge=0.0, le=1.0)
    ocf_warn_ratio: float = Field(default=0.80, ge=0.0)
    receivable_gap_threshold: float = Field(default=0.15, ge=0.0)


class JobCreateRequest(BaseModel):
    entity_label: str = Field(..., min_length=1)
    export_format: str = Field(default="json")
    analyze_payload: Optional[AnalyzeRequest] = None


class BatchRequest(BaseModel):
    items: List[AnalyzeRequest] = Field(..., min_length=1)


# ---------------------------------------------------------------------------
# 内存状态存储（无外网依赖，仅本地进程生命周期内有效）
# ---------------------------------------------------------------------------

PRESETS_STORE: Dict[str, Dict[str, Any]] = {
    "preset-standard": {
        "id": "preset-standard",
        "name": "通用三表健康核查模板",
        "description": "负债率 > 70%、净现比 < 0.80、应收增速超营收 15 个百分点触发提醒",
        "debt_warn_threshold": 0.70,
        "ocf_warn_ratio": 0.80,
        "receivable_gap_threshold": 0.15,
        "created_at": "2026-01-01T00:00:00Z",
    },
    "preset-strict": {
        "id": "preset-strict",
        "name": "稳健现金流从严核查模板",
        "description": "负债率 > 60%、净现比 < 1.00、应收增速超营收 10 个百分点触发提醒",
        "debt_warn_threshold": 0.60,
        "ocf_warn_ratio": 1.00,
        "receivable_gap_threshold": 0.10,
        "created_at": "2026-01-01T00:00:00Z",
    },
}

JOBS_STORE: Dict[str, Dict[str, Any]] = {}


def _now_iso() -> str:
    return datetime.now(timezone.utc).isoformat().replace("+00:00", "Z")


def _extract_rows_from_request(payload: AnalyzeRequest) -> List[Dict[str, Any]]:
    combined: List[Dict[str, Any]] = []
    if payload.csv_text:
        text = payload.csv_text.strip()
        if text:
            delimiter = "\t" if "\t" in text.splitlines()[0] and "," not in text.splitlines()[0] else ","
            reader = csv.DictReader(io.StringIO(text), delimiter=delimiter)
            for row in reader:
                if row:
                    combined.append(dict(row))
    if payload.records:
        combined.extend(payload.records)
    for part in (payload.income_rows, payload.balance_rows, payload.cashflow_rows):
        if part:
            combined.extend(part)
    return combined


def analyze_financial_statements(payload: AnalyzeRequest) -> Dict[str, Any]:
    raw_rows = _extract_rows_from_request(payload)
    if not raw_rows:
        raise HTTPException(
            status_code=400,
            detail="未提供有效的财报记录（请传入 csv_text、records 或三表行数组）",
        )

    by_period: Dict[str, Dict[str, Any]] = {}
    for row in raw_rows:
        period_val = ""
        parsed_nums: Dict[str, float] = {}
        for k, v in row.items():
            if k is None:
                continue
            canonical = ALIAS_LOOKUP.get(_norm_key(str(k)))
            if not canonical:
                continue
            if canonical == "period":
                candidate = str(v or "").strip()
                if candidate:
                    period_val = candidate
            else:
                num = _parse_float(v)
                if num != 0.0 or str(v or "").strip() == "0":
                    parsed_nums[canonical] = num

        if not period_val:
            continue

        if period_val not in by_period:
            by_period[period_val] = {"period": period_val}
            for f_name in NUMERIC_FIELDS:
                by_period[period_val][f_name] = 0.0

        for f_name, f_val in parsed_nums.items():
            by_period[period_val][f_name] = f_val

    if not by_period:
        raise HTTPException(
            status_code=400,
            detail="未能识别包含“报告期 / period / REPORT_DATE”列的财报数据",
        )

    ordered_periods = [by_period[p] for p in sorted(by_period.keys())]
    metrics_list: List[Dict[str, Any]] = []
    alerts: List[Dict[str, Any]] = []
    th = payload.thresholds

    prev_row: Optional[Dict[str, Any]] = None
    prev_gm: Optional[float] = None

    for row in ordered_periods:
        revenue = row["revenue"]
        operating_cost = row["operating_cost"]
        gross_profit = (
            row["gross_profit"]
            if row["gross_profit"] != 0.0
            else (revenue - operating_cost)
        )
        net_profit = row["net_profit"]
        total_assets = row["total_assets"]
        total_liabilities = row["total_liabilities"]
        total_equity = (
            row["total_equity"]
            if row["total_equity"] != 0.0
            else (total_assets - total_liabilities)
        )
        if total_liabilities == 0.0 and total_assets > 0.0 and total_equity != 0.0:
            total_liabilities = total_assets - total_equity

        current_assets = row["current_assets"]
        current_liabilities = row["current_liabilities"]
        ar = row["accounts_receivable"]
        inventory = row["inventory"]
        ocf = row["operating_cash_flow"]
        capex = abs(row["capex"])

        gross_margin = _safe_div(gross_profit, revenue)
        net_margin = _safe_div(net_profit, revenue)
        asset_turnover = _safe_div(revenue, total_assets)
        equity_multiplier = _safe_div(total_assets, total_equity)
        roe = _safe_div(net_profit, total_equity)
        dupont_product = (
            net_margin * asset_turnover * equity_multiplier
            if (
                net_margin is not None
                and asset_turnover is not None
                and equity_multiplier is not None
            )
            else None
        )
        dupont_error = (
            abs(roe - dupont_product)
            if (roe is not None and dupont_product is not None)
            else None
        )

        debt_to_asset_ratio = _safe_div(total_liabilities, total_assets)
        current_ratio = _safe_div(current_assets, current_liabilities)
        ocf_to_net_profit = _safe_div(ocf, net_profit) if net_profit > 0 else None
        free_cash_flow = ocf - capex

        revenue_yoy = _calc_yoy(revenue, prev_row["revenue"] if prev_row else None)
        net_profit_yoy = _calc_yoy(net_profit, prev_row["net_profit"] if prev_row else None)
        receivables_yoy = _calc_yoy(
            ar, prev_row["accounts_receivable"] if prev_row else None
        )
        inventory_yoy = _calc_yoy(inventory, prev_row["inventory"] if prev_row else None)

        if ocf < 0:
            cf_quality = "negative"
        elif ocf_to_net_profit is not None and ocf_to_net_profit >= 1.0:
            cf_quality = "strong"
        elif ocf_to_net_profit is not None and ocf_to_net_profit >= th.ocf_warn_ratio:
            cf_quality = "adequate"
        else:
            cf_quality = "weak"

        period_label = row["period"]

        # 客观风险信号检测
        if (
            receivables_yoy is not None
            and revenue_yoy is not None
            and (receivables_yoy - revenue_yoy) > th.receivable_gap_threshold
        ):
            alerts.append(
                {
                    "period": period_label,
                    "severity": "high"
                    if (receivables_yoy - revenue_yoy) > 0.30
                    else "medium",
                    "code": "RECEIVABLES_OUTPACE_REVENUE",
                    "title": "应收账款增速明显快于营业收入",
                    "detail": f"应收同比 {receivables_yoy * 100:.1f}%，高于营收同比 {revenue_yoy * 100:.1f}%",
                }
            )

        if (
            inventory_yoy is not None
            and inventory_yoy > 0.25
            and (revenue_yoy is None or (inventory_yoy - revenue_yoy) > 0.15)
        ):
            alerts.append(
                {
                    "period": period_label,
                    "severity": "high" if inventory_yoy > 0.45 else "medium",
                    "code": "INVENTORY_SURGE",
                    "title": "存货规模同比增幅较大",
                    "detail": f"存货同比增速 {inventory_yoy * 100:.1f}%",
                }
            )

        if net_profit > 0 and ocf < 0:
            alerts.append(
                {
                    "period": period_label,
                    "severity": "high",
                    "code": "NEGATIVE_OCF_WITH_PROFIT",
                    "title": "盈利状态下经营性现金流为负",
                    "detail": f"归母净利 {net_profit:.2f}，经营现金流 {ocf:.2f}",
                }
            )
        elif ocf_to_net_profit is not None and ocf_to_net_profit < th.ocf_warn_ratio:
            alerts.append(
                {
                    "period": period_label,
                    "severity": "medium",
                    "code": "LOW_OCF_TO_NET_PROFIT",
                    "title": "经营性现金流低于归母净利润",
                    "detail": f"净现比 {ocf_to_net_profit:.2f}x 低于阈值 {th.ocf_warn_ratio:.2f}x",
                }
            )

        if debt_to_asset_ratio is not None and debt_to_asset_ratio > th.debt_warn_threshold:
            alerts.append(
                {
                    "period": period_label,
                    "severity": "high" if debt_to_asset_ratio > 0.80 else "medium",
                    "code": "HIGH_DEBT_RATIO",
                    "title": "资产负债率高于警戒阈值",
                    "detail": f"资产负债率 {debt_to_asset_ratio * 100:.1f}%",
                }
            )

        if current_ratio is not None and current_ratio < 1.0:
            alerts.append(
                {
                    "period": period_label,
                    "severity": "high",
                    "code": "LOW_CURRENT_RATIO",
                    "title": "流动比率低于 1.0 倍",
                    "detail": f"流动比率 {current_ratio:.2f}x",
                }
            )

        if (
            prev_gm is not None
            and gross_margin is not None
            and (gross_margin - prev_gm) < -0.05
        ):
            alerts.append(
                {
                    "period": period_label,
                    "severity": "medium",
                    "code": "GROSS_MARGIN_DROP",
                    "title": "毛利率同比明显收窄",
                    "detail": f"毛利率由 {prev_gm * 100:.1f}% 降至 {gross_margin * 100:.1f}%",
                }
            )

        metrics_list.append(
            {
                "period": period_label,
                "revenue": revenue,
                "operating_cost": operating_cost,
                "gross_profit": gross_profit,
                "net_profit": net_profit,
                "total_assets": total_assets,
                "total_liabilities": total_liabilities,
                "total_equity": total_equity,
                "current_assets": current_assets,
                "current_liabilities": current_liabilities,
                "accounts_receivable": ar,
                "inventory": inventory,
                "operating_cash_flow": ocf,
                "capex": capex,
                "revenue_yoy": revenue_yoy,
                "net_profit_yoy": net_profit_yoy,
                "receivables_yoy": receivables_yoy,
                "inventory_yoy": inventory_yoy,
                "gross_margin": gross_margin,
                "net_margin": net_margin,
                "roe": roe,
                "dupont": {
                    "roe": roe,
                    "net_margin": net_margin,
                    "asset_turnover": asset_turnover,
                    "equity_multiplier": equity_multiplier,
                    "dupont_product": dupont_product,
                    "identity_error": dupont_error,
                },
                "debt_to_asset_ratio": debt_to_asset_ratio,
                "current_ratio": current_ratio,
                "ocf_to_net_profit": ocf_to_net_profit,
                "free_cash_flow": free_cash_flow,
                "cashflow_quality": cf_quality,
            }
        )

        prev_row = row
        prev_gm = gross_margin

    return {
        "company_name": payload.company_name,
        "unit_label": payload.unit_label,
        "period_count": len(metrics_list),
        "periods": metrics_list,
        "latest": metrics_list[-1],
        "alerts": alerts,
        "alert_count": len(alerts),
        "compliance_notice": COMPLIANCE_NOTICE,
    }


# ---------------------------------------------------------------------------
# API 路由
# ---------------------------------------------------------------------------


@app.get("/api/health")
def get_health() -> Dict[str, Any]:
    active_jobs = sum(
        1 for j in JOBS_STORE.values() if j.get("status") in ("queued", "running")
    )
    return {
        "status": "ok",
        "service": "superai-39-akshare-finsheet-bridge",
        "mode": "offline",
        "offline_only": True,
        "preset_count": len(PRESETS_STORE),
        "total_jobs": len(JOBS_STORE),
        "active_jobs": active_jobs,
        "compliance_notice": COMPLIANCE_NOTICE,
    }


@app.get("/api/presets")
def list_presets() -> Dict[str, Any]:
    return {"items": list(PRESETS_STORE.values()), "total": len(PRESETS_STORE)}


@app.post("/api/presets", status_code=201)
def create_preset(body: PresetCreate) -> Dict[str, Any]:
    preset_id = f"preset-{uuid.uuid4().hex[:8]}"
    record = {
        "id": preset_id,
        "name": body.name,
        "description": body.description,
        "debt_warn_threshold": body.debt_warn_threshold,
        "ocf_warn_ratio": body.ocf_warn_ratio,
        "receivable_gap_threshold": body.receivable_gap_threshold,
        "created_at": _now_iso(),
    }
    PRESETS_STORE[preset_id] = record
    return record


@app.delete("/api/presets/{preset_id}")
def delete_preset(preset_id: str) -> Dict[str, Any]:
    if preset_id not in PRESETS_STORE:
        raise HTTPException(status_code=404, detail="未找到指定分析模板")
    removed = PRESETS_STORE.pop(preset_id)
    return {"deleted": True, "id": removed["id"]}


@app.post("/api/finsheet/analyze")
def analyze_finsheet(payload: AnalyzeRequest) -> Dict[str, Any]:
    return analyze_financial_statements(payload)


@app.get("/api/jobs")
def list_jobs() -> Dict[str, Any]:
    return {"items": list(JOBS_STORE.values()), "total": len(JOBS_STORE)}


@app.post("/api/jobs", status_code=201)
def create_job(body: JobCreateRequest) -> Dict[str, Any]:
    job_id = f"job-{uuid.uuid4().hex[:10]}"
    result = None
    status = "completed"
    if body.analyze_payload is not None:
        result = analyze_financial_statements(body.analyze_payload)

    job = {
        "id": job_id,
        "entity_label": body.entity_label,
        "export_format": body.export_format,
        "status": status,
        "progress": 100,
        "created_at": _now_iso(),
        "result": result,
        "compliance_notice": COMPLIANCE_NOTICE,
    }
    JOBS_STORE[job_id] = job
    return job


@app.get("/api/jobs/{job_id}")
def get_job(job_id: str) -> Dict[str, Any]:
    job = JOBS_STORE.get(job_id)
    if not job:
        raise HTTPException(status_code=404, detail="未找到指定任务")
    return job


@app.post("/api/jobs/{job_id}/cancel")
def cancel_job(job_id: str) -> Dict[str, Any]:
    job = JOBS_STORE.get(job_id)
    if not job:
        raise HTTPException(status_code=404, detail="未找到指定任务")
    job["status"] = "cancelled"
    return job


@app.post("/api/batch", status_code=201)
def create_batch(body: BatchRequest) -> Dict[str, Any]:
    batch_id = f"batch-{uuid.uuid4().hex[:8]}"
    results: List[Dict[str, Any]] = []
    job_ids: List[str] = []

    for item in body.items:
        analysis = analyze_financial_statements(item)
        job_id = f"job-{uuid.uuid4().hex[:10]}"
        JOBS_STORE[job_id] = {
            "id": job_id,
            "batch_id": batch_id,
            "entity_label": item.company_name,
            "export_format": "json",
            "status": "completed",
            "progress": 100,
            "created_at": _now_iso(),
            "result": analysis,
            "compliance_notice": COMPLIANCE_NOTICE,
        }
        job_ids.append(job_id)
        results.append(
            {
                "job_id": job_id,
                "company_name": item.company_name,
                "period_count": analysis["period_count"],
                "alert_count": analysis["alert_count"],
                "latest_roe": analysis["latest"]["roe"],
            }
        )

    return {
        "batch_id": batch_id,
        "total": len(results),
        "job_ids": job_ids,
        "results": results,
        "compliance_notice": COMPLIANCE_NOTICE,
    }
