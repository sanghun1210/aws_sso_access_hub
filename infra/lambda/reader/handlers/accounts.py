import boto3
from utils.pagination import parse_limit
from utils.response import base_payload, response

orgs_client = boto3.client("organizations")


def handle_accounts(params, request_id):
    """AWS Organizations 계정 목록 조회"""
    limit = parse_limit(params)
    next_token = params.get("nextToken")
    kwargs = {"MaxResults": limit}
    if next_token:
        kwargs["NextToken"] = next_token
    response_data = orgs_client.list_accounts(**kwargs)
    items = []
    for account in response_data.get("Accounts", []):
        items.append(
            {
                "id": account.get("Id", ""),
                "accountId": account.get("Id", ""),
                "accountName": account.get("Name", ""),
                "accountEmail": account.get("Email", ""),
                "status": account.get("Status", ""),
            }
        )
    payload = base_payload(items, response_data.get("NextToken"), request_id)
    return response(payload)
