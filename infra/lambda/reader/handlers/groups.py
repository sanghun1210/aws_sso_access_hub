import os

import boto3
from utils.dynamodb import list_catalog
from utils.pagination import parse_limit
from utils.response import base_payload, response

IDENTITY_STORE_ID = os.environ.get("IDENTITY_STORE_ID", "")
identitystore_client = boto3.client("identitystore")


def map_group(item):
    """DynamoDB 그룹 항목을 API 응답 형식으로 변환"""
    return {
        "id": item.get("groupId") or item.get("id", ""),
        "name": item.get("groupName") or item.get("name", ""),
        "affiliate": item.get("affiliateCode") or item.get("affiliate", ""),
        "projectId": item.get("projectId", ""),
        "type": item.get("groupType") or item.get("type", ""),
        "members": item.get("memberCount") or item.get("members") or 0,
        "description": item.get("description", ""),
    }


def count_group_members(group_id):
    """그룹 멤버 수 집계"""
    if not IDENTITY_STORE_ID or not group_id:
        return 0
    total = 0
    next_token = None
    while True:
        kwargs = {"IdentityStoreId": IDENTITY_STORE_ID, "GroupId": group_id, "MaxResults": 50}
        if next_token:
            kwargs["NextToken"] = next_token
        response_data = identitystore_client.list_group_memberships(**kwargs)
        total += len(response_data.get("GroupMemberships", []))
        next_token = response_data.get("NextToken")
        if not next_token:
            break
    return total


def list_identitystore_groups(params, request_id):
    """Identity Store에서 그룹 목록 조회"""
    if not IDENTITY_STORE_ID:
        return response({"message": "identity store not configured"}, status_code=500)
    limit = parse_limit(params)
    next_token = params.get("nextToken")
    kwargs = {"IdentityStoreId": IDENTITY_STORE_ID, "MaxResults": limit}
    if next_token:
        kwargs["NextToken"] = next_token
    response_data = identitystore_client.list_groups(**kwargs)
    items = []
    for group in response_data.get("Groups", []):
        group_id = group.get("GroupId", "")
        items.append(
            {
                "id": group_id,
                "name": group.get("DisplayName", ""),
                "affiliate": "",
                "projectId": "",
                "type": "",
                "members": count_group_members(group_id) if group_id else 0,
            }
        )
    payload = base_payload(items, response_data.get("NextToken"), request_id)
    return response(payload)


def handle_groups(catalog_table, params):
    """그룹 목록 조회 엔드포인트"""
    payload = list_catalog(catalog_table, "group", params, map_group)
    if payload.get("items"):
        return response(payload)
    if params.get("affiliateCode") or params.get("projectId") or params.get("q"):
        return response(payload)
    return list_identitystore_groups(params, params.get("_request_id", ""))
