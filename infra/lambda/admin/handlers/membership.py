import os

import boto3
from utils.audit import audit_write
from utils.auth import get_actor
from utils.response import response

IDENTITY_STORE_ID = os.environ.get("IDENTITY_STORE_ID", "")
identitystore_client = boto3.client("identitystore")


def find_membership_id(group_id, user_id):
    """그룹 멤버십 ID 조회"""
    next_token = None
    while True:
        kwargs = {"IdentityStoreId": IDENTITY_STORE_ID, "GroupId": group_id}
        if next_token:
            kwargs["NextToken"] = next_token
        response_data = identitystore_client.list_group_memberships(**kwargs)
        for membership in response_data.get("GroupMemberships", []):
            member = membership.get("MemberId") or {}
            if member.get("UserId") == user_id:
                return membership.get("MembershipId")
        next_token = response_data.get("NextToken")
        if not next_token:
            break
    return None


def handle_add_member(audit_table, body, actor, request_id):
    """그룹에 멤버 추가"""
    action = "add-member"
    group_id = body.get("groupId")
    user_id = body.get("userId")

    if not group_id or not user_id:
        audit_write(
            audit_table, action, "FAILED", actor, "membership", detail="groupId and userId required", request_id=request_id
        )
        return response({"message": "groupId and userId required"}, status_code=400)

    try:
        response_data = identitystore_client.create_group_membership(
            IdentityStoreId=IDENTITY_STORE_ID, GroupId=group_id, MemberId={"UserId": user_id}
        )
        membership_id = response_data.get("MembershipId", "")
        audit_write(audit_table, action, "SUCCESS", actor, f"group#{group_id}/user#{user_id}", request_id=request_id)
        return response({"groupId": group_id, "userId": user_id, "membershipId": membership_id})
    except Exception as exc:
        audit_write(
            audit_table, action, "FAILED", actor, f"group#{group_id}/user#{user_id}", detail=str(exc), request_id=request_id
        )
        return response({"message": "add member failed"}, status_code=500)


def handle_remove_member(audit_table, body, actor, request_id):
    """그룹에서 멤버 제거"""
    action = "remove-member"
    group_id = body.get("groupId")
    user_id = body.get("userId")

    if not group_id or not user_id:
        audit_write(
            audit_table, action, "FAILED", actor, "membership", detail="groupId and userId required", request_id=request_id
        )
        return response({"message": "groupId and userId required"}, status_code=400)

    try:
        membership_id = find_membership_id(group_id, user_id)
        if not membership_id:
            audit_write(
                audit_table,
                action,
                "FAILED",
                actor,
                f"group#{group_id}/user#{user_id}",
                detail="membership not found",
                request_id=request_id,
            )
            return response({"message": "membership not found"}, status_code=404)

        identitystore_client.delete_group_membership(IdentityStoreId=IDENTITY_STORE_ID, MembershipId=membership_id)
        audit_write(audit_table, action, "SUCCESS", actor, f"group#{group_id}/user#{user_id}", request_id=request_id)
        return response({"groupId": group_id, "userId": user_id})
    except Exception as exc:
        audit_write(
            audit_table, action, "FAILED", actor, f"group#{group_id}/user#{user_id}", detail=str(exc), request_id=request_id
        )
        return response({"message": "remove member failed"}, status_code=500)
