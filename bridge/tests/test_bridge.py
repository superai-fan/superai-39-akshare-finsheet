import math
import sys
from pathlib import Path

from fastapi.testclient import TestClient

BRIDGE_DIR = Path(__file__).resolve().parents[1]
if str(BRIDGE_DIR) not in sys.path:
    sys.path.insert(0, str(BRIDGE_DIR))

from server import COMPLIANCE_NOTICE, app  # noqa: E402

client = TestClient(app)


def test_health_endpoint():
    resp = client.get("/api/health")
    assert resp.status_code == 200
    data = resp.json()
    assert data["status"] == "ok"
    assert data["offline_only"] is True
    assert data["compliance_notice"] == COMPLIANCE_NOTICE


def test_presets_crud():
    list_resp = client.get("/api/presets")
    assert list_resp.status_code == 200
    initial_total = list_resp.json()["total"]
    assert initial_total >= 1

    create_resp = client.post(
        "/api/presets",
        json={
            "name": "制造业高周转核查",
            "description": "关注存货与负债率",
            "debt_warn_threshold": 0.65,
            "ocf_warn_ratio": 0.9,
            "receivable_gap_threshold": 0.12,
        },
    )
    assert create_resp.status_code == 201
    created = create_resp.json()
    preset_id = created["id"]
    assert created["name"] == "制造业高周转核查"

    del_resp = client.delete(f"/api/presets/{preset_id}")
    assert del_resp.status_code == 200
    assert del_resp.json()["deleted"] is True

    not_found = client.delete(f"/api/presets/{preset_id}")
    assert not_found.status_code == 404


def test_analyze_exact_ratios_and_dupont_identity():
    payload = {
        "company_name": "华芯精工（示例）",
        "unit_label": "亿元",
        "records": [
            {
                "报告期": "2023年报",
                "营业收入": 100.0,
                "营业成本": 60.0,
                "归母净利润": 15.0,
                "资产总计": 200.0,
                "负债合计": 80.0,
                "所有者权益合计": 120.0,
                "流动资产合计": 110.0,
                "流动负债合计": 55.0,
                "应收账款": 20.0,
                "存货": 22.0,
                "经营活动产生的现金流量净额": 18.0,
                "资本开支": 6.0,
            },
            {
                "报告期": "2024年报",
                "营业收入": 125.0,
                "营业成本": 72.5,
                "归母净利润": 20.0,
                "资产总计": 250.0,
                "负债合计": 90.0,
                "所有者权益合计": 160.0,
                "流动资产合计": 140.0,
                "流动负债合计": 60.0,
                "应收账款": 24.0,
                "存货": 25.0,
                "经营活动产生的现金流量净额": 24.0,
                "资本开支": 8.0,
            },
        ],
    }

    resp = client.post("/api/finsheet/analyze", json=payload)
    assert resp.status_code == 200
    data = resp.json()
    assert data["period_count"] == 2
    assert data["compliance_notice"] == COMPLIANCE_NOTICE

    latest = data["latest"]
    assert latest["period"] == "2024年报"
    assert math.isclose(latest["revenue_yoy"], 0.25, rel_tol=1e-9)
    assert math.isclose(latest["net_profit_yoy"], 1.0 / 3.0, rel_tol=1e-9)
    assert math.isclose(latest["gross_margin"], 52.5 / 125.0, rel_tol=1e-9)
    assert math.isclose(latest["net_margin"], 20.0 / 125.0, rel_tol=1e-9)
    assert math.isclose(latest["debt_to_asset_ratio"], 90.0 / 250.0, rel_tol=1e-9)
    assert math.isclose(latest["current_ratio"], 140.0 / 60.0, rel_tol=1e-9)
    assert math.isclose(latest["ocf_to_net_profit"], 1.2, rel_tol=1e-9)
    assert math.isclose(latest["free_cash_flow"], 16.0, rel_tol=1e-9)
    assert latest["cashflow_quality"] == "strong"

    # 杜邦恒等式精确断言: ROE == net_margin * asset_turnover * equity_multiplier
    dupont = latest["dupont"]
    expected_roe = 20.0 / 160.0
    assert math.isclose(dupont["roe"], expected_roe, rel_tol=1e-12)
    assert math.isclose(dupont["net_margin"], 20.0 / 125.0, rel_tol=1e-12)
    assert math.isclose(dupont["asset_turnover"], 125.0 / 250.0, rel_tol=1e-12)
    assert math.isclose(dupont["equity_multiplier"], 250.0 / 160.0, rel_tol=1e-12)
    assert math.isclose(
        dupont["net_margin"] * dupont["asset_turnover"] * dupont["equity_multiplier"],
        dupont["roe"],
        abs_tol=1e-12,
    )
    assert dupont["identity_error"] < 1e-12
    assert data["alert_count"] == 0


def test_analyze_csv_and_risk_alerts():
    csv_text = "\n".join(
        [
            "报告期,营业收入,营业成本,归母净利润,资产总计,负债合计,所有者权益合计,流动资产合计,流动负债合计,应收账款,存货,经营性现金流,资本开支",
            "2023年报,100,65,10,200,130,70,80,75,20,20,10,5",
            "2024年报,105,78,8,230,175,55,70,85,35,34,4,6",
        ]
    )
    resp = client.post(
        "/api/finsheet/analyze",
        json={"company_name": "风险样例企业", "csv_text": csv_text},
    )
    assert resp.status_code == 200
    data = resp.json()
    codes = {a["code"] for a in data["alerts"]}
    assert "RECEIVABLES_OUTPACE_REVENUE" in codes
    assert "INVENTORY_SURGE" in codes
    assert "LOW_OCF_TO_NET_PROFIT" in codes
    assert "HIGH_DEBT_RATIO" in codes
    assert "LOW_CURRENT_RATIO" in codes
    assert "GROSS_MARGIN_DROP" in codes
    assert data["latest"]["cashflow_quality"] == "weak"


def test_analyze_empty_payload_returns_400():
    resp = client.post("/api/finsheet/analyze", json={"company_name": "空请求"})
    assert resp.status_code == 400


def test_jobs_and_batch_endpoints():
    sample_records = [
        {
            "period": "2024年报",
            "revenue": 80,
            "operating_cost": 48,
            "net_profit": 12,
            "total_assets": 160,
            "total_liabilities": 60,
            "total_equity": 100,
            "current_assets": 90,
            "current_liabilities": 40,
            "operating_cash_flow": 14,
            "capex": 4,
        }
    ]
    job_resp = client.post(
        "/api/jobs",
        json={
            "entity_label": "单企任务测试",
            "export_format": "markdown",
            "analyze_payload": {
                "company_name": "单企任务测试",
                "records": sample_records,
            },
        },
    )
    assert job_resp.status_code == 201
    job = job_resp.json()
    assert job["status"] == "completed"
    assert math.isclose(job["result"]["latest"]["roe"], 0.12, rel_tol=1e-9)

    get_resp = client.get(f"/api/jobs/{job['id']}")
    assert get_resp.status_code == 200

    cancel_resp = client.post(f"/api/jobs/{job['id']}/cancel")
    assert cancel_resp.status_code == 200
    assert cancel_resp.json()["status"] == "cancelled"

    batch_resp = client.post(
        "/api/batch",
        json={
            "items": [
                {"company_name": "批量企业A", "records": sample_records},
                {"company_name": "批量企业B", "records": sample_records},
            ]
        },
    )
    assert batch_resp.status_code == 201
    batch = batch_resp.json()
    assert batch["total"] == 2
    assert len(batch["job_ids"]) == 2
