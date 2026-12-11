import json
import re

import pytest


URL = "https://www.adobe.com/trust/accessibility/conformance/adobe-developer-distribution-2026-acr.html"
CRITERIA = ("1.3.4", "1.4.3")
ORIENTATION = "Users can rotate the screen without losing access to controls."
CONTRAST_SUPPORT = "Essential controls meet minimum contrast in the purchasing workflow."
CONTRAST_EXCEPTION = "The primary listing controls fall below minimum text contrast."
HEADER = "Adobe Developer Distribution Accessibility Conformance Report\nReport Date: May 2026\n"


@pytest.fixture
def deployed(direct_vm, direct_deploy, direct_owner):
    direct_vm.sender = direct_owner
    return direct_deploy("contracts/access_covenant.py")


def mock_report(vm, text):
    vm.mock_web(re.escape(URL), {"status": 200, "body": text})


def report(contrast):
    return f"{HEADER}{'other WCAG rows ' * 1400}\n1.3.4 Orientation\n{ORIENTATION}\n1.4.3 Contrast (Minimum)\n{contrast}"


def model_output(status, excerpt, scope=True):
    return {"scope_matches": scope, "findings": [
        {"criterion": CRITERIA[0], "status": "supported", "excerpt": ORIENTATION},
        {"criterion": CRITERIA[1], "status": status, "excerpt": excerpt},
    ]}


def mock_model(vm, value, *, invalid_json=False):
    # The harness decodes its wrapper. The SDK then decodes the model's JSON text.
    response_text = value if invalid_json else json.dumps(value)
    vm.mock_llm(r"Treat the quoted report", json.dumps(response_text))


@pytest.mark.parametrize(
    "status,excerpt,report_remark,scope,expected",
    [
        ("supported", CONTRAST_SUPPORT, CONTRAST_SUPPORT, True, "SATISFIED"),
        ("material_exception", CONTRAST_EXCEPTION, CONTRAST_EXCEPTION, True, "NOT MET"),
        ("unclear", "", "This workflow was not evaluated.", True, "REVIEW REQUIRED"),
        ("supported", CONTRAST_SUPPORT, CONTRAST_SUPPORT, False, "REVIEW REQUIRED"),
    ],
)
def test_verdict_mapping(deployed, direct_vm, status, excerpt, report_remark, scope, expected):
    mock_report(direct_vm, report(report_remark))
    candidate = model_output(status, excerpt, scope)
    mock_model(direct_vm, candidate)

    deployed.assess("case-1", URL)
    case = deployed.get_case("case-1")
    assert case["verdict"] == expected
    assert case["evidence_url"] == URL
    assert len(case["evidence_digest"]) == 64
    assert json.loads(case["findings"]) == candidate["findings"]
    assert direct_vm.run_validator() is True


def test_authorization_and_replay(deployed, direct_vm, direct_owner, direct_bob):
    bob = str(direct_bob)
    direct_vm.sender = direct_bob
    with direct_vm.expect_revert("not authorized"):
        deployed.assess("case-x", URL)
    with direct_vm.expect_revert("Only owner"):
        deployed.authorize_reviewer(bob, True)
    assert deployed.get_case("case-x") == {"found": False}

    direct_vm.sender = direct_owner
    with direct_vm.expect_revert("Invalid reviewer address"):
        deployed.authorize_reviewer("invalid-address", True)
    deployed.authorize_reviewer(bob, True)
    mock_report(direct_vm, report(CONTRAST_SUPPORT))
    mock_model(direct_vm, model_output("supported", CONTRAST_SUPPORT))
    direct_vm.sender = direct_bob
    deployed.assess("case-x", URL)
    original = deployed.get_case("case-x")
    assert original["verdict"] == "SATISFIED"
    with direct_vm.expect_revert("already used"):
        deployed.assess("case-x", URL)
    assert deployed.get_case("case-x") == original

    direct_vm.sender = direct_owner
    deployed.authorize_reviewer(bob, False)
    direct_vm.sender = direct_bob
    with direct_vm.expect_revert("not authorized"):
        deployed.assess("case-y", URL)


def test_invalid_evidence_url_rejected(deployed, direct_vm):
    with direct_vm.expect_revert("not approved"):
        deployed.assess("case-x", URL + "?redirect=elsewhere")


@pytest.mark.parametrize("date,accepted", [("May 6, 2026", True), ("May 6, 2025", False)])
def test_rendered_adobe_product_date(deployed, direct_vm, date, accepted):
    header = (
        "Adobe Accessibility Conformance Report International Edition\n\n"
        "Product Information\n\nName of Product/Version: Adobe Developer Distribution\n"
        f"Date: {date}\n"
    )
    mock_report(direct_vm, report(CONTRAST_SUPPORT).replace(HEADER, header, 1))
    mock_model(direct_vm, model_output("supported", CONTRAST_SUPPORT))

    deployed.assess("adobe-format", URL)
    case = deployed.get_case("adobe-format")
    assert case["verdict"] == ("SATISFIED" if accepted else "REVIEW REQUIRED")
    assert len(case["evidence_digest"]) == (64 if accepted else 0)
    if not accepted:
        assert "header or criterion" in case["evidence_excerpt"]
    assert direct_vm.run_validator() is True


@pytest.mark.parametrize("invalid", ["json", "scope", "excerpt", "duplicate"])
def test_malformed_model_output(deployed, direct_vm, invalid):
    mock_report(direct_vm, report(CONTRAST_SUPPORT))
    candidate = model_output("supported", CONTRAST_SUPPORT)
    if invalid == "scope":
        candidate["scope_matches"] = "false"
    elif invalid == "excerpt":
        candidate["findings"][1]["excerpt"] = ORIENTATION
    elif invalid == "duplicate":
        candidate["findings"][1]["criterion"] = CRITERIA[0]
    mock_model(direct_vm, "not valid JSON" if invalid == "json" else candidate, invalid_json=invalid == "json")

    deployed.assess("case-x", URL)
    case = deployed.get_case("case-x")
    assert case["verdict"] == "REVIEW REQUIRED"
    assert "Malformed" in case["evidence_excerpt"]
    assert json.loads(case["findings"]) == []
    assert direct_vm.run_validator() is True


@pytest.mark.parametrize(
    "unavailable_text,reason",
    [("", "retrieval unavailable"), (HEADER + "Report temporarily inaccessible", "header or criterion")],
)
def test_unavailable_evidence(deployed, direct_vm, unavailable_text, reason):
    mock_report(direct_vm, unavailable_text)
    deployed.assess("case-x", URL)
    case = deployed.get_case("case-x")
    assert case["verdict"] == "REVIEW REQUIRED"
    assert reason in case["evidence_excerpt"]
    assert case["evidence_digest"] == ""
    assert json.loads(case["findings"]) == []
    assert direct_vm.run_validator() is True

    direct_vm.clear_mocks()
    mock_report(direct_vm, report(CONTRAST_SUPPORT))
    mock_model(direct_vm, model_output("supported", CONTRAST_SUPPORT))
    assert direct_vm.run_validator() is False


def test_validator_rejects_unsupported_leader_claim(deployed, direct_vm):
    contrast = f"{CONTRAST_EXCEPTION} {CONTRAST_SUPPORT}"
    mock_report(direct_vm, report(contrast))
    mock_model(direct_vm, model_output("material_exception", CONTRAST_EXCEPTION))
    deployed.assess("case-x", URL)
    assert direct_vm.run_validator() is True

    direct_vm.clear_mocks()
    mock_report(direct_vm, report(contrast))
    mock_model(direct_vm, model_output("supported", CONTRAST_SUPPORT))
    assert direct_vm.run_validator() is False

    direct_vm.clear_mocks()
    mock_report(direct_vm, report(contrast + " Adobe updated the scope of this result."))
    mock_model(direct_vm, model_output("material_exception", CONTRAST_EXCEPTION))
    assert direct_vm.run_validator() is False
