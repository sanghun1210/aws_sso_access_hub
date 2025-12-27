AFFILIATE_MAP = {
    "한솔제지": "pap",
    "한솔PNS": "pns",
    "한솔아이원스": "ion",
    "한솔테크닉스": "tec",
    "한솔홈데코": "hco",
    "한솔홀딩스": "hds",
    "한솔로지스틱스": "lgs",
}

AFFILIATE_CODE_ALIASES = {code.upper(): code for code in AFFILIATE_MAP.values()}


def normalize_org_name(value):
    if not value:
        return ""
    name = value.strip()
    for suffix in ["(주)", "(주 )"]:
        name = name.replace(suffix, "")
    if "(" in name:
        name = name.split("(", 1)[0].strip()
    return name


def derive_affiliate_code(display_name):
    if not display_name:
        return ""
    for split_token in [" - ", "-"]:
        if split_token in display_name:
            display_name = display_name.split(split_token, 1)[0]
            break
    org_name = normalize_org_name(display_name)
    return AFFILIATE_MAP.get(org_name, "")


def normalize_affiliate_code(value):
    if not value:
        return ""
    normalized = derive_affiliate_code(value)
    if normalized:
        return normalized
    key = value.strip().upper()
    return AFFILIATE_CODE_ALIASES.get(key, "")


def looks_like_internal_id(token):
    return token.isalnum() and token == token.lower() and "-" not in token and len(token) >= 10


def parse_group_metadata(group_name):
    if not group_name:
        return {"groupType": "SSO"}
    cleaned = group_name.strip()
    upper = cleaned.upper()

    if upper.startswith("AWS"):
        return {"groupType": "AWS"}

    if upper.startswith("DZ-"):
        parts = cleaned.split("-")
        affiliate = normalize_affiliate_code(parts[1]) if len(parts) > 1 else ""
        project_token = parts[2] if len(parts) > 2 else ""
        project_key = project_token.lower() if project_token else ""
        project_id = ""
        if project_token and looks_like_internal_id(project_token.lower()):
            project_id = project_token.lower()
            project_key = ""
        elif affiliate and project_key:
            project_id = f"dz-{affiliate}-{project_key}"
        return {
            "groupType": "DZ",
            "affiliateCode": affiliate,
            "projectKey": project_key,
            "projectId": project_id,
        }

    marker = "-DZ-"
    if marker not in upper:
        parts = [part for part in cleaned.replace("_", "-").split("-") if part]
        affiliate = ""
        for part in parts:
            candidate = normalize_affiliate_code(part)
            if candidate:
                affiliate = candidate
                break
        if any(part.upper() == "DCOE" for part in parts):
            return {"groupType": "CONTROL", "affiliateCode": affiliate}
        if upper.startswith("HANSOL-"):
            return {"groupType": "CONTROL", "affiliateCode": affiliate}
        if parts and normalize_affiliate_code(parts[0]):
            group_type = "SSO"
            if len(parts) > 1 and parts[1].upper() == "QS":
                group_type = "QS"
            return {"groupType": group_type, "affiliateCode": affiliate}
        return {"groupType": "SSO", "affiliateCode": affiliate}

    idx = upper.index(marker)
    prefix = cleaned[:idx]
    suffix = cleaned[idx + len(marker) :]
    affiliate = normalize_affiliate_code(prefix)
    if not affiliate and prefix.strip().upper().startswith("HANSOL"):
        return {"groupType": "CONTROL", "affiliateCode": ""}
    project_token = suffix.split("-", 1)[0].strip()
    project_key = project_token.lower() if project_token else ""
    project_id = ""
    if project_token and looks_like_internal_id(project_token.lower()):
        project_id = project_token.lower()
        project_key = ""
    elif affiliate and project_key:
        project_id = f"dz-{affiliate}-{project_key}"
    return {
        "groupType": "DZ",
        "affiliateCode": affiliate,
        "projectKey": project_key,
        "projectId": project_id,
    }
