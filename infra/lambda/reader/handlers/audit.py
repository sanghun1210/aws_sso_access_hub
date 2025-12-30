from datetime import datetime

from boto3.dynamodb.conditions import Attr, Key
from utils.dynamodb import add_filter
from utils.pagination import decode_next_token, encode_next_token, parse_limit
from utils.response import base_payload, response


def parse_date(value, fallback):
    """날짜 문자열 파싱"""
    if not value:
        return fallback
    try:
        return datetime.strptime(value, "%Y-%m-%d").date()
    except ValueError:
        return fallback


def handle_audit_logs(audit_table, params, request_id):
    """감사 로그 조회 엔드포인트"""
    if not audit_table:
        return response({"message": "audit table not configured"}, status_code=500)

    limit = parse_limit(params)
    next_key = decode_next_token(params.get("nextToken"))
    start_date = parse_date(params.get("startDate"), None)
    end_date = parse_date(params.get("endDate"), None)
    action = params.get("action")
    status = params.get("status")
    actor = params.get("actor")

    filter_expr = None
    index_name = None
    key_expr = None

    if action:
        index_name = "action-index"
        key_expr = Key("action").eq(action)
    elif status:
        index_name = "status-index"
        key_expr = Key("status").eq(status)
    elif actor:
        index_name = "actor-index"
        key_expr = Key("actor").eq(actor)

    if start_date and end_date and key_expr is not None:
        start_key = start_date.isoformat()
        end_key = end_date.isoformat()
        key_expr = key_expr & Key("timestamp").between(start_key, end_key)

    if action and status:
        filter_expr = add_filter(filter_expr, Attr("status").eq(status))
    if actor and key_expr is None:
        filter_expr = add_filter(filter_expr, Attr("actor").eq(actor))

    if key_expr is not None:
        query_kwargs = {
            "IndexName": index_name,
            "KeyConditionExpression": key_expr,
            "Limit": limit,
        }
        if next_key:
            query_kwargs["ExclusiveStartKey"] = next_key
        if filter_expr is not None:
            query_kwargs["FilterExpression"] = filter_expr
        response_data = audit_table.query(**query_kwargs)
    else:
        scan_kwargs = {"Limit": limit}
        if next_key:
            scan_kwargs["ExclusiveStartKey"] = next_key
        if filter_expr is not None:
            scan_kwargs["FilterExpression"] = filter_expr
        response_data = audit_table.scan(**scan_kwargs)

    items = []
    for item in response_data.get("Items", []):
        items.append(
            {
                "id": item.get("sk") or item.get("auditId") or item.get("id", ""),
                "action": item.get("action", ""),
                "actor": item.get("actor", ""),
                "resource": item.get("resource", ""),
                "status": item.get("status", ""),
                "timestamp": item.get("timestamp", ""),
            }
        )

    next_token = encode_next_token(response_data.get("LastEvaluatedKey"))
    return response(base_payload(items, next_token, request_id))
