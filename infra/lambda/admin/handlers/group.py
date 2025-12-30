import os

import boto3
from utils.audit import audit_write
from utils.auth import get_actor
from utils.response import response

IDENTITY_STORE_ID = os.environ.get("IDENTITY_STORE_ID", "")
identitystore_client = boto3.client("identitystore")


def handle_create_group(audit_table, body, actor, request_id):
    """그룹 생성"""
    action = "create-group"
    group_name = body.get("groupName", "").strip()
    description = body.get("description", "")

    if not group_name:
        audit_write(audit_table, action, "FAILED", actor, "group", detail="groupName required", request_id=request_id)
        return response({"message": "groupName required"}, status_code=400)

    try:
        response_data = identitystore_client.create_group(
            IdentityStoreId=IDENTITY_STORE_ID, DisplayName=group_name, Description=description
        )
        group_id = response_data.get("GroupId", "")
        audit_write(audit_table, action, "SUCCESS", actor, f"group#{group_id}", request_id=request_id)
        return response({"groupId": group_id})
    except Exception as exc:
        audit_write(audit_table, action, "FAILED", actor, f"group#{group_name}", detail=str(exc), request_id=request_id)
        return response({"message": "create group failed"}, status_code=500)


def handle_update_group(audit_table, body, actor, request_id):
    """그룹 수정"""
    action = "update-group"
    group_id = body.get("groupId")
    group_name = body.get("groupName")
    description = body.get("description")

    if not group_id:
        audit_write(audit_table, action, "FAILED", actor, "group", detail="groupId required", request_id=request_id)
        return response({"message": "groupId required"}, status_code=400)

    operations = []
    if group_name is not None:
        operations.append({"AttributePath": "DisplayName", "AttributeValue": group_name})
    if description is not None:
        operations.append({"AttributePath": "Description", "AttributeValue": description})

    if not operations:
        audit_write(audit_table, action, "FAILED", actor, f"group#{group_id}", detail="no updates", request_id=request_id)
        return response({"message": "no updates"}, status_code=400)

    try:
        identitystore_client.update_group(IdentityStoreId=IDENTITY_STORE_ID, GroupId=group_id, Operations=operations)
        audit_write(audit_table, action, "SUCCESS", actor, f"group#{group_id}", request_id=request_id)
        return response({"groupId": group_id})
    except Exception as exc:
        audit_write(audit_table, action, "FAILED", actor, f"group#{group_id}", detail=str(exc), request_id=request_id)
        return response({"message": "update group failed"}, status_code=500)


def handle_delete_group(audit_table, body, query_params, actor, request_id):
    """그룹 삭제"""
    action = "delete-group"
    group_id = body.get("groupId") or query_params.get("groupId")

    if not group_id:
        audit_write(audit_table, action, "FAILED", actor, "group", detail="groupId required", request_id=request_id)
        return response({"message": "groupId required"}, status_code=400)

    try:
        identitystore_client.delete_group(IdentityStoreId=IDENTITY_STORE_ID, GroupId=group_id)
        audit_write(audit_table, action, "SUCCESS", actor, f"group#{group_id}", request_id=request_id)
        return response({"groupId": group_id})
    except Exception as exc:
        audit_write(audit_table, action, "FAILED", actor, f"group#{group_id}", detail=str(exc), request_id=request_id)
        return response({"message": "delete group failed"}, status_code=500)
