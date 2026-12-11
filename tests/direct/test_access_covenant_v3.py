import json
import re

import pytest


URL = "https://docs.oracle.com/en/corporate/accessibility/templates/fa-1431.html"
TITLE = "Oracle Fusion Cloud Field Service 26B"
ORIENTATION = "The report mentions a fixed orientation without specifying where."
CONTRAST = "Normal text meets the minimum contrast ratio in the web application."
ORIENTATION_ROW = (
    "<tr><td>1.3.4 Orientation (Level AA)</td>"
    f"<td>Supports</td><td>{ORIENTATION}</td></tr>"
)
CONTRAST_ROW = (
    "<tr><td>1.4.3 Contrast (Minimum) (Level AA)</td>"
    f"<td>Supports</td><td>{CONTRAST}</td></tr>"
)


def report(rows=ORIENTATION_ROW + CONTRAST_ROW, product=TITLE):
    return (
        "<h1>Oracle Accessibility Conformance Report</h1>"
        f"<h2>Name of Product:</h2><span>&nbsp;{product}</span>"
        "<h2>Product Description:</h2><p>Browser-based app.</p>"
        "<h2>Report Date:</h2><span>1-May-2026</span>"
        "<h2>Contact Information:</h2>"
        f"<summary><h3>Table 1: WCAG Conformance Criteria</h3></summary><table>{rows}</table>"
    )


@pytest.fixture
def contract(direct_vm, direct_deploy, direct_owner):
    direct_vm.sender = direct_owner
    return direct_deploy("contracts/access_covenant_v3.py")


def mock_report(vm, body, status=200):
    vm.mock_web(re.escape(URL), {"status": status, "body": body})


def mock_verdict(vm, orientation="unclear", excerpt=ORIENTATION):
    model = {"scope_matches": True, "findings": [
        {"criterion": "1.3.4", "status": orientation, "excerpt": excerpt},
        {"criterion": "1.4.3", "status": "supported", "excerpt": CONTRAST},
    ]}
    vm.mock_llm("Treat the quoted report", json.dumps(json.dumps(model)))


def test_oracle_extraction_digest_and_validator(contract, direct_vm):
    mock_report(direct_vm, report(ORIENTATION_ROW + CONTRAST_ROW + ORIENTATION_ROW))
    mock_verdict(direct_vm)
    contract.assess("oracle-case", URL)
    record = contract.get_case("oracle-case")
    assert record["verdict"] == "REVIEW REQUIRED"
    assert re.fullmatch(r"[0-9a-f]{64}", record["evidence_digest"])
    assert [item["excerpt"] for item in json.loads(record["findings"])] == [ORIENTATION, CONTRAST]
    assert direct_vm.run_validator()

    direct_vm.clear_mocks()
    mock_report(direct_vm, report())
    mock_verdict(direct_vm, "supported")
    assert not direct_vm.run_validator()

    direct_vm.clear_mocks()
    mock_report(direct_vm, report(ORIENTATION_ROW + CONTRAST_ROW.replace("</td></tr>", " Updated.</td></tr>")))
    mock_verdict(direct_vm)
    assert not direct_vm.run_validator()


@pytest.mark.parametrize(("body", "status", "reason"), [
    (report(), 403, "retrieval unavailable"),
    (report() + " " * 300001, 200, "HTML failed"),
    (report(product="Different product"), 200, "HTML failed"),
    (report(CONTRAST_ROW), 200, "HTML failed"),
    (report(ORIENTATION_ROW + CONTRAST_ROW + ORIENTATION_ROW.replace("Supports", "Does Not Support")), 200, "HTML failed"),
])
def test_unusable_report_fails_closed(contract, direct_vm, body, status, reason):
    mock_report(direct_vm, body, status)
    contract.assess("oracle-case", URL)
    record = contract.get_case("oracle-case")
    assert record["verdict"] == "REVIEW REQUIRED"
    assert reason in record["evidence_excerpt"]
    assert record["evidence_digest"] == ""
    assert json.loads(record["findings"]) == []


def test_other_evidence_url_rejected(contract, direct_vm):
    with direct_vm.expect_revert("not approved"):
        contract.assess("oracle-case", URL + "?other=1")
