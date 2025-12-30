"""라우팅 테이블 패턴으로 엔드포인트 매핑"""

import os

from handlers.group import handle_create_group, handle_delete_group, handle_update_group
from handlers.membership import handle_add_member, handle_remove_member
from utils.audit import audit_write
from utils.auth import get_actor, get_claims, get_groups, is_admin
from utils.response import response

IDENTITY_STORE_ID = os.environ.get("IDENTITY_STORE_ID", "")


def require_admin(audit_table, event, request_id, action, resource):
    """관리자 권한 확인"""
    claims = get_claims(event)
    groups = get_groups(claims)
    actor = get_actor(claims)
    if not is_admin(groups):
        audit_write(audit_table, action, "FAILED", actor, resource, detail="admin group required", request_id=request_id)
        return False, response({"message": "admin group required"}, status_code=403)
    return True, {"claims": claims, "actor": actor}


def ensure_identity_store(audit_table, actor, action, resource, request_id):
    """Identity Store 설정 확인"""
    if not IDENTITY_STORE_ID:
        audit_write(
            audit_table, action, "FAILED", actor, resource, detail="identity store not configured", request_id=request_id
        )
        return False, response({"message": "identity store not configured"}, status_code=500)
    return True, None


def route_request(event, audit_table, body, request_id):
    """요청 경로 및 메서드에 따라 적절한 핸들러로 라우팅"""
    path = event.get("path", "")
    method = event.get("httpMethod", "")
    query_params = event.get("queryStringParameters") or {}

    # /admin/group 엔드포인트
    if path.endswith("/admin/group"):
        action = "create-group" if method == "POST" else "update-group" if method == "PATCH" else "delete-group"
        is_authorized, auth_result = require_admin(audit_table, event, request_id, action, "group")
        if not is_authorized:
            return auth_result

        actor = auth_result["actor"]
        ok, error_response = ensure_identity_store(audit_table, actor, action, "group", request_id)
        if not ok:
            return error_response

        if method == "POST":
            return handle_create_group(audit_table, body, actor, request_id)
        if method == "PATCH":
            return handle_update_group(audit_table, body, actor, request_id)
        if method == "DELETE":
            return handle_delete_group(audit_table, body, query_params, actor, request_id)

    # /admin/membership 엔드포인트
    if path.endswith("/admin/membership"):
        action = "add-member" if method == "POST" else "remove-member"
        is_authorized, auth_result = require_admin(audit_table, event, request_id, action, "membership")
        if not is_authorized:
            return auth_result

        actor = auth_result["actor"]
        ok, error_response = ensure_identity_store(audit_table, actor, action, "membership", request_id)
        if not ok:
            return error_response

        if method == "POST":
            return handle_add_member(audit_table, body, actor, request_id)
        if method == "DELETE":
            return handle_remove_member(audit_table, body, actor, request_id)

    # 404 Not Found
    return response({"message": "not found"}, status_code=404)
