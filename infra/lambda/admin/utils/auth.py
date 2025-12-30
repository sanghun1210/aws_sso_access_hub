import json
import os

ADMIN_GROUPS = os.environ.get("ADMIN_GROUPS", "ct-admin,coe-admin,admin")


def get_claims(event):
    """API Gateway 이벤트에서 JWT 클레임 추출"""
    context = event.get("requestContext", {})
    authorizer = context.get("authorizer", {})
    claims = authorizer.get("claims", {})
    if isinstance(claims, str):
        try:
            claims = json.loads(claims)
        except json.JSONDecodeError:
            claims = {}
    return claims or {}


def normalize_group(value):
    """그룹명 정규화 (소문자, 공백 제거)"""
    return value.strip().lower()


def get_groups(claims):
    """클레임에서 그룹 목록 추출"""
    raw = claims.get("cognito:groups", [])
    if isinstance(raw, list):
        groups = raw
    elif isinstance(raw, str):
        groups = [item for item in raw.split(",") if item.strip()]
    else:
        groups = []
    return [normalize_group(group) for group in groups]


def is_admin(groups):
    """관리자 그룹 여부 확인"""
    allowed = [normalize_group(group) for group in ADMIN_GROUPS.split(",") if group.strip()]
    return any(group in allowed for group in groups)


def get_actor(claims):
    """클레임에서 작업자 식별자 추출"""
    return claims.get("email") or claims.get("cognito:username") or "unknown"
