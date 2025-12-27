import base64
import json
import os
import uuid
from datetime import datetime, timedelta

import boto3


def _cors_headers():
    origin = os.environ.get("CORS_ORIGIN", "*")
    return {
        "Access-Control-Allow-Origin": origin,
        "Access-Control-Allow-Headers": "Authorization,Content-Type",
        "Access-Control-Allow-Methods": "GET,POST,PATCH,DELETE,OPTIONS",
    }


def _response(payload, status_code=200):
    return {
        "statusCode": status_code,
        "headers": {"Content-Type": "application/json", **_cors_headers()},
        "body": json.dumps(payload),
    }

AUDIT_TABLE_NAME = os.environ.get("AUDIT_TABLE_NAME", "")
CATALOG_TABLE_NAME = os.environ.get("CATALOG_TABLE_NAME", "")
IDENTITY_STORE_ID = os.environ.get("IDENTITY_STORE_ID", "")
ADMIN_GROUPS = os.environ.get("ADMIN_GROUPS", "ct-admin,coe-admin,admin")
AUDIT_TTL_DAYS = int(os.environ.get("AUDIT_TTL_DAYS", "0") or "0")

dynamodb = boto3.resource("dynamodb")
audit_table = dynamodb.Table(AUDIT_TABLE_NAME) if AUDIT_TABLE_NAME else None
catalog_table = dynamodb.Table(CATALOG_TABLE_NAME) if CATALOG_TABLE_NAME else None
identitystore_client = boto3.client("identitystore")


def _decode_body(event):
    raw = event.get("body") or ""
    if event.get("isBase64Encoded"):
        raw = base64.b64decode(raw).decode("utf-8")
    if not raw:
        return {}
    return json.loads(raw)


def _get_claims(event):
    context = event.get("requestContext", {})
    authorizer = context.get("authorizer", {})
    claims = authorizer.get("claims", {})
    if isinstance(claims, str):
        try:
            claims = json.loads(claims)
        except json.JSONDecodeError:
            claims = {}
    return claims or {}


def _normalize_group(value):
    return value.strip().lower()


def _get_groups(claims):
    raw = claims.get("cognito:groups", [])
    if isinstance(raw, list):
        groups = raw
    elif isinstance(raw, str):
        groups = [item for item in raw.split(",") if item.strip()]
    else:
        groups = []
    return [_normalize_group(group) for group in groups]


def _is_admin(groups):
    allowed = [_normalize_group(group) for group in ADMIN_GROUPS.split(",") if group.strip()]
    return any(group in allowed for group in groups)


def _get_actor(claims):
    return claims.get("email") or claims.get("cognito:username") or "unknown"


def _audit_write(action, status, actor, resource, detail=None, request_id=""):
    if not audit_table:
        return
    now = datetime.utcnow()
    timestamp = now.isoformat(timespec="seconds") + "Z"
    day_key = now.date().isoformat()
    audit_id = f"req#{uuid.uuid4()}"
    item = {
        "pk": f"audit#{day_key}",
        "sk": audit_id,
        "actor": actor,
        "action": action,
        "resource": resource,
        "status": status,
        "timestamp": timestamp,
    }
    if request_id:
        item["requestId"] = request_id
    if detail:
        item["detail"] = detail
    if AUDIT_TTL_DAYS > 0:
        ttl = int((now + timedelta(days=AUDIT_TTL_DAYS)).timestamp())
        item["ttl"] = ttl
    audit_table.put_item(Item=item)


def _require_admin(event, request_id, action, resource):
    claims = _get_claims(event)
    groups = _get_groups(claims)
    actor = _get_actor(claims)
    if not _is_admin(groups):
        _audit_write(action, "FAILED", actor, resource, detail="admin group required", request_id=request_id)
        return False, _response({"message": "admin group required"}, status_code=403)
    return True, claims


def _ensure_identity_store():
    if not IDENTITY_STORE_ID:
        return False, _response({"message": "identity store not configured"}, status_code=500)
    return True, None


def _find_membership_id(group_id, user_id):
    next_token = None
    while True:
        kwargs = {"IdentityStoreId": IDENTITY_STORE_ID, "GroupId": group_id}
        if next_token:
            kwargs["NextToken"] = next_token
        response = identitystore_client.list_group_memberships(**kwargs)
        for membership in response.get("GroupMemberships", []):
            member = membership.get("MemberId") or {}
            if member.get("UserId") == user_id:
                return membership.get("MembershipId")
        next_token = response.get("NextToken")
        if not next_token:
            break
    return None


def handler(event, context):
    path = event.get("path", "")
    method = event.get("httpMethod", "")
    request_id = getattr(context, "aws_request_id", "")
    try:
        body = _decode_body(event)
    except json.JSONDecodeError:
        _audit_write("invalid-request", "FAILED", "unknown", path, detail="invalid json", request_id=request_id)
        return _response({"message": "invalid json"}, status_code=400)

    if method == "OPTIONS":
        return {"statusCode": 200, "headers": _cors_headers(), "body": ""}

    if path.endswith("/admin/group"):
        action = "create-group" if method == "POST" else "update-group" if method == "PATCH" else "delete-group"
        is_admin, claims_or_response = _require_admin(event, request_id, action, "group")
        if not is_admin:
            return claims_or_response
        ok, error_response = _ensure_identity_store()
        if not ok:
            _audit_write(action, "FAILED", _get_actor(claims_or_response), "group", detail="identity store not configured", request_id=request_id)
            return error_response
        actor = _get_actor(claims_or_response)
        if method == "POST":
            group_name = body.get("groupName", "").strip()
            description = body.get("description", "")
            if not group_name:
                _audit_write(action, "FAILED", actor, "group", detail="groupName required", request_id=request_id)
                return _response({"message": "groupName required"}, status_code=400)
            try:
                response = identitystore_client.create_group(
                    IdentityStoreId=IDENTITY_STORE_ID, DisplayName=group_name, Description=description
                )
                group_id = response.get("GroupId", "")
                _audit_write(action, "SUCCESS", actor, f"group#{group_id}", request_id=request_id)
                return _response({"groupId": group_id})
            except Exception as exc:
                _audit_write(action, "FAILED", actor, f"group#{group_name}", detail=str(exc), request_id=request_id)
                return _response({"message": "create group failed"}, status_code=500)
        if method == "PATCH":
            group_id = body.get("groupId")
            group_name = body.get("groupName")
            description = body.get("description")
            if not group_id:
                _audit_write(action, "FAILED", actor, "group", detail="groupId required", request_id=request_id)
                return _response({"message": "groupId required"}, status_code=400)
            operations = []
            if group_name is not None:
                operations.append({"AttributePath": "DisplayName", "AttributeValue": group_name})
            if description is not None:
                operations.append({"AttributePath": "Description", "AttributeValue": description})
            if not operations:
                _audit_write(action, "FAILED", actor, f"group#{group_id}", detail="no updates", request_id=request_id)
                return _response({"message": "no updates"}, status_code=400)
            try:
                identitystore_client.update_group(
                    IdentityStoreId=IDENTITY_STORE_ID, GroupId=group_id, Operations=operations
                )
                _audit_write(action, "SUCCESS", actor, f"group#{group_id}", request_id=request_id)
                return _response({"groupId": group_id})
            except Exception as exc:
                _audit_write(action, "FAILED", actor, f"group#{group_id}", detail=str(exc), request_id=request_id)
                return _response({"message": "update group failed"}, status_code=500)
        if method == "DELETE":
            group_id = body.get("groupId") or event.get("queryStringParameters", {}).get("groupId")
            if not group_id:
                _audit_write(action, "FAILED", actor, "group", detail="groupId required", request_id=request_id)
                return _response({"message": "groupId required"}, status_code=400)
            try:
                identitystore_client.delete_group(IdentityStoreId=IDENTITY_STORE_ID, GroupId=group_id)
                _audit_write(action, "SUCCESS", actor, f"group#{group_id}", request_id=request_id)
                return _response({"groupId": group_id})
            except Exception as exc:
                _audit_write(action, "FAILED", actor, f"group#{group_id}", detail=str(exc), request_id=request_id)
                return _response({"message": "delete group failed"}, status_code=500)

    if path.endswith("/admin/membership"):
        action = "add-member" if method == "POST" else "remove-member"
        is_admin, claims_or_response = _require_admin(event, request_id, action, "membership")
        if not is_admin:
            return claims_or_response
        ok, error_response = _ensure_identity_store()
        if not ok:
            _audit_write(action, "FAILED", _get_actor(claims_or_response), "membership", detail="identity store not configured", request_id=request_id)
            return error_response
        actor = _get_actor(claims_or_response)
        group_id = body.get("groupId")
        user_id = body.get("userId")
        if not group_id or not user_id:
            _audit_write(action, "FAILED", actor, "membership", detail="groupId and userId required", request_id=request_id)
            return _response({"message": "groupId and userId required"}, status_code=400)
        if method == "POST":
            try:
                response = identitystore_client.create_group_membership(
                    IdentityStoreId=IDENTITY_STORE_ID, GroupId=group_id, MemberId={"UserId": user_id}
                )
                membership_id = response.get("MembershipId", "")
                _audit_write(action, "SUCCESS", actor, f"group#{group_id}/user#{user_id}", request_id=request_id)
                return _response({"groupId": group_id, "userId": user_id, "membershipId": membership_id})
            except Exception as exc:
                _audit_write(action, "FAILED", actor, f"group#{group_id}/user#{user_id}", detail=str(exc), request_id=request_id)
                return _response({"message": "add member failed"}, status_code=500)
        if method == "DELETE":
            try:
                membership_id = _find_membership_id(group_id, user_id)
                if not membership_id:
                    _audit_write(action, "FAILED", actor, f"group#{group_id}/user#{user_id}", detail="membership not found", request_id=request_id)
                    return _response({"message": "membership not found"}, status_code=404)
                identitystore_client.delete_group_membership(
                    IdentityStoreId=IDENTITY_STORE_ID, MembershipId=membership_id
                )
                _audit_write(action, "SUCCESS", actor, f"group#{group_id}/user#{user_id}", request_id=request_id)
                return _response({"groupId": group_id, "userId": user_id})
            except Exception as exc:
                _audit_write(action, "FAILED", actor, f"group#{group_id}/user#{user_id}", detail=str(exc), request_id=request_id)
                return _response({"message": "remove member failed"}, status_code=500)

    return _response({"message": "not found"}, status_code=404)
