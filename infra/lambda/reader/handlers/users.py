import os

import boto3
from group_parser import derive_affiliate_code
from utils.dynamodb import list_catalog
from utils.pagination import parse_limit
from utils.response import base_payload, response

IDENTITY_STORE_ID = os.environ.get("IDENTITY_STORE_ID", "")
identitystore_client = boto3.client("identitystore")


def map_user(item):
    """DynamoDB 사용자 항목을 API 응답 형식으로 변환"""
    user_name = item.get("userName") or item.get("username") or item.get("name", "")
    display_name = item.get("displayName") or item.get("name", "")
    return {
        "id": item.get("userId") or item.get("id", ""),
        "userName": user_name,
        "displayName": display_name,
        "email": item.get("email") or item.get("userEmail", ""),
        "status": item.get("status", ""),
        "affiliate": item.get("affiliateCode") or item.get("affiliate", ""),
        "groups": item.get("groups") or item.get("groupIds") or [],
        "projects": item.get("projects") or item.get("projectIds") or [],
    }


def list_identitystore_users(params, request_id):
    """Identity Store에서 사용자 목록 조회"""
    if not IDENTITY_STORE_ID:
        return response({"message": "identity store not configured"}, status_code=500)
    limit = parse_limit(params)
    next_token = params.get("nextToken")
    kwargs = {"IdentityStoreId": IDENTITY_STORE_ID, "MaxResults": limit}
    if next_token:
        kwargs["NextToken"] = next_token
    response_data = identitystore_client.list_users(**kwargs)
    items = []
    for user in response_data.get("Users", []):
        emails = user.get("Emails") or []
        email = ""
        if emails:
            email = emails[0].get("Value", "") or ""
        display_name = user.get("DisplayName") or ""
        user_name = user.get("UserName") or display_name
        affiliate_code = derive_affiliate_code(display_name)
        items.append(
            {
                "id": user.get("UserId", ""),
                "userName": user_name,
                "displayName": display_name,
                "email": email,
                "status": "",
                "affiliate": affiliate_code,
                "groups": [],
                "projects": [],
            }
        )
    payload = base_payload(items, response_data.get("NextToken"), request_id)
    return response(payload)


def handle_users(catalog_table, params):
    """사용자 목록 조회 엔드포인트"""
    payload = list_catalog(catalog_table, "user", params, map_user)
    if payload.get("items"):
        return response(payload)
    if params.get("affiliateCode") or params.get("groupId") or params.get("projectId") or params.get("q"):
        return response(payload)
    return list_identitystore_users(params, params.get("_request_id", ""))
