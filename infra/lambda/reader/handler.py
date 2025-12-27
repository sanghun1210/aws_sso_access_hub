import base64
import json
import os
from datetime import datetime, timedelta

import boto3
from boto3.dynamodb.conditions import Attr, Key

from group_parser import derive_affiliate_code, parse_group_metadata

CATALOG_TABLE_NAME = os.environ.get("CATALOG_TABLE_NAME", "")
AUDIT_TABLE_NAME = os.environ.get("AUDIT_TABLE_NAME", "")

dynamodb = boto3.resource("dynamodb")
catalog_table = dynamodb.Table(CATALOG_TABLE_NAME) if CATALOG_TABLE_NAME else None
audit_table = dynamodb.Table(AUDIT_TABLE_NAME) if AUDIT_TABLE_NAME else None
orgs_client = boto3.client("organizations")
identitystore_client = boto3.client("identitystore")
IDENTITY_STORE_ID = os.environ.get("IDENTITY_STORE_ID", "")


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
        "body": json.dumps(payload, default=str),
    }


def _decode_next_token(token):
    if not token:
        return None
    try:
        raw = base64.urlsafe_b64decode(token.encode("utf-8")).decode("utf-8")
        return json.loads(raw)
    except (ValueError, json.JSONDecodeError):
        return None


def _encode_next_token(key):
    if not key:
        return None
    raw = json.dumps(key, default=str).encode("utf-8")
    return base64.urlsafe_b64encode(raw).decode("utf-8")


def _parse_limit(params, default=50, max_limit=200):
    raw = params.get("limit")
    if not raw:
        return default
    try:
        value = int(raw)
    except (TypeError, ValueError):
        return default
    return max(1, min(value, max_limit))


def _base_payload(items, next_token, request_id):
    payload = {
        "requestId": request_id,
        "timestamp": datetime.utcnow().isoformat(timespec="seconds") + "Z",
        "items": items,
    }
    if next_token:
        payload["nextToken"] = next_token
    return payload


def _build_search_filter(query, fields):
    if not query:
        return None
    expr = None
    for field in fields:
        candidate = Attr(field).contains(query)
        expr = candidate if expr is None else expr | candidate
    return expr


def _add_filter(current, new_expr):
    if new_expr is None:
        return current
    return new_expr if current is None else current & new_expr


def _list_catalog(type_value, params, mapper):
    if not catalog_table:
        return _response({"message": "catalog table not configured"}, status_code=500)

    affiliate = params.get("affiliateCode")
    if affiliate:
        affiliate = affiliate.lower()
        index_name = "affiliate-index"
        key_expr = Key("affiliateCode").eq(affiliate) & Key("type").eq(type_value)
    else:
        index_name = "type-index"
        key_expr = Key("type").eq(type_value)

    limit = _parse_limit(params)
    next_key = _decode_next_token(params.get("nextToken"))

    filter_expr = None
    q = params.get("q")
    if type_value == "user":
        search_expr = _build_search_filter(q, ["userName", "email", "userId"])
        filter_expr = _add_filter(filter_expr, search_expr)
        group_id = params.get("groupId")
        if group_id:
            group_expr = Attr("groups").contains(group_id) | Attr("groupIds").contains(group_id)
            filter_expr = _add_filter(filter_expr, group_expr)
        project_id = params.get("projectId")
        if project_id:
            project_expr = Attr("projects").contains(project_id) | Attr("projectIds").contains(project_id)
            filter_expr = _add_filter(filter_expr, project_expr)
    elif type_value == "group":
        search_expr = _build_search_filter(q, ["groupName", "groupId", "projectId"])
        filter_expr = _add_filter(filter_expr, search_expr)
        project_id = params.get("projectId")
        if project_id:
            filter_expr = _add_filter(filter_expr, Attr("projectId").eq(project_id))
    elif type_value == "project":
        search_expr = _build_search_filter(q, ["projectName", "projectId", "projectKey"])
        filter_expr = _add_filter(filter_expr, search_expr)

    query_kwargs = {
        "IndexName": index_name,
        "KeyConditionExpression": key_expr,
        "Limit": limit,
    }
    if next_key:
        query_kwargs["ExclusiveStartKey"] = next_key
    if filter_expr is not None:
        query_kwargs["FilterExpression"] = filter_expr

    response = catalog_table.query(**query_kwargs)
    items = [mapper(item) for item in response.get("Items", [])]
    next_token = _encode_next_token(response.get("LastEvaluatedKey"))
    return _base_payload(items, next_token, params.get("_request_id", ""))


def _map_user(item):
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


def _map_group(item):
    return {
        "id": item.get("groupId") or item.get("id", ""),
        "name": item.get("groupName") or item.get("name", ""),
        "affiliate": item.get("affiliateCode") or item.get("affiliate", ""),
        "projectId": item.get("projectId", ""),
        "type": item.get("groupType") or item.get("type", ""),
        "members": item.get("memberCount") or item.get("members") or 0,
        "description": item.get("description", ""),
    }


def _map_project(item):
    project_id = item.get("projectId") or item.get("id", "")
    return {
        "id": project_id,
        "projectId": project_id,
        "projectKey": item.get("projectKey", ""),
        "name": item.get("projectName") or item.get("name", ""),
        "affiliate": item.get("affiliateCode") or item.get("affiliate", ""),
        "groups": item.get("groups") or [],
        "members": item.get("memberCount") or item.get("members") or 0,
    }


def _parse_date(value, fallback):
    if not value:
        return fallback
    try:
        return datetime.strptime(value, "%Y-%m-%d").date()
    except ValueError:
        return fallback




def _count_audit_by_day(action=None, status=None, days=7):
    if not audit_table:
        return 0
    today = datetime.utcnow().date()
    total = 0
    for offset in range(days):
        day = today - timedelta(days=offset)
        pk_value = f"audit#{day.isoformat()}"
        last_key = None
        while True:
            query_kwargs = {
                "KeyConditionExpression": Key("pk").eq(pk_value),
                "Select": "COUNT",
            }
            filter_expr = None
            if action:
                filter_expr = _add_filter(filter_expr, Attr("action").eq(action))
            if status:
                filter_expr = _add_filter(filter_expr, Attr("status").eq(status))
            if filter_expr is not None:
                query_kwargs["FilterExpression"] = filter_expr
            if last_key:
                query_kwargs["ExclusiveStartKey"] = last_key
            response = audit_table.query(**query_kwargs)
            total += response.get("Count", 0)
            last_key = response.get("LastEvaluatedKey")
            if not last_key:
                break
    return total


def _collect_affiliate_counts(type_value):
    if not catalog_table:
        return {}
    counts = {}
    last_key = None
    while True:
        query_kwargs = {
            "IndexName": "type-index",
            "KeyConditionExpression": Key("type").eq(type_value),
            "ProjectionExpression": "affiliateCode",
        }
        if last_key:
            query_kwargs["ExclusiveStartKey"] = last_key
        response = catalog_table.query(**query_kwargs)
        for item in response.get("Items", []):
            affiliate = item.get("affiliateCode")
            if not affiliate:
                continue
            counts[affiliate] = counts.get(affiliate, 0) + 1
        last_key = response.get("LastEvaluatedKey")
        if not last_key:
            break
    return counts


def _count_catalog_type(type_value):
    if not catalog_table:
        return 0
    total = 0
    last_key = None
    while True:
        query_kwargs = {
            "IndexName": "type-index",
            "KeyConditionExpression": Key("type").eq(type_value),
            "Select": "COUNT",
        }
        if last_key:
            query_kwargs["ExclusiveStartKey"] = last_key
        response = catalog_table.query(**query_kwargs)
        total += response.get("Count", 0)
        last_key = response.get("LastEvaluatedKey")
        if not last_key:
            break
    return total


def _list_audit_logs(params, request_id):
    if not audit_table:
        return _response({"message": "audit table not configured"}, status_code=500)

    limit = _parse_limit(params)
    next_key = _decode_next_token(params.get("nextToken"))
    start_date = _parse_date(params.get("startDate"), None)
    end_date = _parse_date(params.get("endDate"), None)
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
        filter_expr = _add_filter(filter_expr, Attr("status").eq(status))
    if actor and key_expr is None:
        filter_expr = _add_filter(filter_expr, Attr("actor").eq(actor))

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
        response = audit_table.query(**query_kwargs)
    else:
        scan_kwargs = {"Limit": limit}
        if next_key:
            scan_kwargs["ExclusiveStartKey"] = next_key
        if filter_expr is not None:
            scan_kwargs["FilterExpression"] = filter_expr
        response = audit_table.scan(**scan_kwargs)

    items = []
    for item in response.get("Items", []):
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

    next_token = _encode_next_token(response.get("LastEvaluatedKey"))
    return _response(_base_payload(items, next_token, request_id))


def _list_accounts(params, request_id):
    limit = _parse_limit(params)
    next_token = params.get("nextToken")
    kwargs = {"MaxResults": limit}
    if next_token:
        kwargs["NextToken"] = next_token
    response = orgs_client.list_accounts(**kwargs)
    items = []
    for account in response.get("Accounts", []):
        items.append(
            {
                "id": account.get("Id", ""),
                "accountId": account.get("Id", ""),
                "accountName": account.get("Name", ""),
                "accountEmail": account.get("Email", ""),
                "status": account.get("Status", ""),
            }
        )
    payload = _base_payload(items, response.get("NextToken"), request_id)
    return _response(payload)


def _list_identitystore_groups(params, request_id):
    if not IDENTITY_STORE_ID:
        return _response({"message": "identity store not configured"}, status_code=500)
    limit = _parse_limit(params)
    next_token = params.get("nextToken")
    kwargs = {"IdentityStoreId": IDENTITY_STORE_ID, "MaxResults": limit}
    if next_token:
        kwargs["NextToken"] = next_token
    response = identitystore_client.list_groups(**kwargs)
    items = []
    for group in response.get("Groups", []):
        group_id = group.get("GroupId", "")
        items.append(
            {
                "id": group_id,
                "name": group.get("DisplayName", ""),
                "affiliate": "",
                "projectId": "",
                "type": "",
                "members": _count_group_members(group_id) if group_id else 0,
            }
        )
    payload = _base_payload(items, response.get("NextToken"), request_id)
    return _response(payload)


def _list_identitystore_users(params, request_id):
    if not IDENTITY_STORE_ID:
        return _response({"message": "identity store not configured"}, status_code=500)
    limit = _parse_limit(params)
    next_token = params.get("nextToken")
    kwargs = {"IdentityStoreId": IDENTITY_STORE_ID, "MaxResults": limit}
    if next_token:
        kwargs["NextToken"] = next_token
    response = identitystore_client.list_users(**kwargs)
    items = []
    for user in response.get("Users", []):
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
    payload = _base_payload(items, response.get("NextToken"), request_id)
    return _response(payload)


def _count_group_members(group_id):
    if not IDENTITY_STORE_ID or not group_id:
        return 0
    total = 0
    next_token = None
    while True:
        kwargs = {"IdentityStoreId": IDENTITY_STORE_ID, "GroupId": group_id, "MaxResults": 50}
        if next_token:
            kwargs["NextToken"] = next_token
        response = identitystore_client.list_group_memberships(**kwargs)
        total += len(response.get("GroupMemberships", []))
        next_token = response.get("NextToken")
        if not next_token:
            break
    return total


def _sync_catalog():
    if not catalog_table:
        return _response({"message": "catalog table not configured"}, status_code=500)
    if not IDENTITY_STORE_ID:
        return _response({"message": "identity store not configured"}, status_code=500)

    now = datetime.utcnow().isoformat(timespec="seconds") + "Z"
    user_count = 0
    group_count = 0
    derived_projects = {}
    next_token = None

    with catalog_table.batch_writer() as batch:
        while True:
            kwargs = {"IdentityStoreId": IDENTITY_STORE_ID, "MaxResults": 50}
            if next_token:
                kwargs["NextToken"] = next_token
            response = identitystore_client.list_users(**kwargs)
            for user in response.get("Users", []):
                emails = user.get("Emails") or []
                email = emails[0].get("Value", "") if emails else ""
                display_name = user.get("DisplayName") or ""
                user_name = user.get("UserName") or display_name
                affiliate_code = derive_affiliate_code(display_name)
                user_id = user.get("UserId", "")
                if not user_id:
                    continue
                item = {
                    "pk": f"user#{user_id}",
                    "sk": "meta",
                    "type": "user",
                    "createdAt": now,
                    "userId": user_id,
                    "userName": user_name,
                    "displayName": display_name,
                    "email": email,
                    "status": user.get("Status", ""),
                    "source": "identitystore",
                }
                if affiliate_code:
                    item["affiliateCode"] = affiliate_code
                batch.put_item(Item=item)
                user_count += 1
            next_token = response.get("NextToken")
            if not next_token:
                break

    next_token = None
    with catalog_table.batch_writer() as batch:
        while True:
            kwargs = {"IdentityStoreId": IDENTITY_STORE_ID, "MaxResults": 50}
            if next_token:
                kwargs["NextToken"] = next_token
            response = identitystore_client.list_groups(**kwargs)
            for group in response.get("Groups", []):
                group_id = group.get("GroupId", "")
                if not group_id:
                    continue
                group_name = group.get("DisplayName", "") or ""
                group_meta = parse_group_metadata(group_name)
                affiliate_code = group_meta.get("affiliateCode", "")
                project_id = group_meta.get("projectId", "")
                project_key = group_meta.get("projectKey", "")
                group_type = group_meta.get("groupType", "SSO")
                member_count = _count_group_members(group_id)
                item = {
                    "pk": f"group#{group_id}",
                    "sk": "meta",
                    "type": "group",
                    "createdAt": now,
                    "groupId": group_id,
                    "groupName": group_name,
                    "groupType": group_type,
                    "projectId": project_id,
                    "projectKey": project_key,
                    "memberCount": member_count,
                    "source": "identitystore",
                }
                if affiliate_code:
                    item["affiliateCode"] = affiliate_code
                batch.put_item(Item=item)
                if project_id:
                    project_entry = derived_projects.setdefault(
                        project_id,
                        {
                            "projectId": project_id,
                            "projectKey": project_key,
                            "affiliateCode": affiliate_code,
                            "groups": set(),
                        },
                    )
                    if project_key and not project_entry.get("projectKey"):
                        project_entry["projectKey"] = project_key
                    if affiliate_code and not project_entry.get("affiliateCode"):
                        project_entry["affiliateCode"] = affiliate_code
                    project_entry["groups"].add(group_name)
                group_count += 1
            next_token = response.get("NextToken")
            if not next_token:
                break

    project_count = 0
    for project_id, entry in derived_projects.items():
        groups = sorted(entry.get("groups", set()))
        project_key = entry.get("projectKey", "")
        affiliate_code = entry.get("affiliateCode", "")
        project_name = project_key or project_id
        update_parts = [
            "#type = if_not_exists(#type, :type)",
            "createdAt = if_not_exists(createdAt, :createdAt)",
            "projectId = if_not_exists(projectId, :projectId)",
            "projectKey = if_not_exists(projectKey, :projectKey)",
            "projectName = if_not_exists(projectName, :projectName)",
            "#source = if_not_exists(#source, :source)",
            "#groups = if_not_exists(#groups, :groups)",
            "memberCount = if_not_exists(memberCount, :memberCount)",
        ]
        expr_values = {
            ":type": "project",
            ":createdAt": now,
            ":projectId": project_id,
            ":projectKey": project_key,
            ":projectName": project_name,
            ":source": "derived",
            ":groups": groups,
            ":memberCount": 0,
        }
        if affiliate_code:
            update_parts.insert(5, "affiliateCode = if_not_exists(affiliateCode, :affiliateCode)")
            expr_values[":affiliateCode"] = affiliate_code
        catalog_table.update_item(
            Key={"pk": f"project#{project_id}", "sk": "meta"},
            UpdateExpression="SET " + ", ".join(update_parts),
            ExpressionAttributeNames={"#type": "type", "#source": "source", "#groups": "groups"},
            ExpressionAttributeValues=expr_values,
        )
        project_count += 1

    return _response(
        {
            "requestId": "",
            "timestamp": now,
            "syncedUsers": user_count,
            "syncedGroups": group_count,
            "syncedProjects": project_count,
        }
    )


def handler(event, context):
    if event.get("source") == "aws.events":
        return _sync_catalog()

    path = event.get("path", "")
    method = event.get("httpMethod", "GET")
    params = event.get("queryStringParameters") or {}
    params["_request_id"] = getattr(context, "aws_request_id", "")

    if method == "OPTIONS":
        return {"statusCode": 200, "headers": _cors_headers(), "body": ""}

    if path.endswith("/health"):
        return _response(
            {
                "ok": True,
                "requestId": params.get("_request_id", ""),
                "timestamp": datetime.utcnow().isoformat(timespec="seconds") + "Z",
            }
        )

    if method != "GET":
        return _response({"message": "method not allowed"}, status_code=405)

    if path.endswith("/viewer/dashboard"):
        if not catalog_table:
            return _response({"message": "catalog table not configured"}, status_code=500)

        user_total = _collect_affiliate_counts("user")
        group_total = _collect_affiliate_counts("group")
        user_count = _count_catalog_type("user")
        group_count = _count_catalog_type("group")
        project_count = _count_catalog_type("project")
        affiliate_codes = sorted(set(user_total) | set(group_total))
        affiliate_breakdown = [
            {
                "affiliateCode": affiliate,
                "users": user_total.get(affiliate, 0),
                "groups": group_total.get(affiliate, 0),
            }
            for affiliate in affiliate_codes
        ]

        weekly_changes = _count_audit_by_day(days=7)
        weekly_new_groups = _count_audit_by_day(action="create-group", days=7)
        failed_audits = _count_audit_by_day(status="FAILED", days=7) + _count_audit_by_day(status="failed", days=7)

        return _response(
            {
                "requestId": params.get("_request_id", ""),
                "timestamp": datetime.utcnow().isoformat(timespec="seconds") + "Z",
                "userCount": user_count,
                "groupCount": group_count,
                "projectCount": project_count,
                "weeklyChanges": weekly_changes,
                "weeklyNewGroups": weekly_new_groups,
                "failedAudits": failed_audits,
                "affiliateBreakdown": affiliate_breakdown,
            }
        )

    if path.endswith("/viewer/users"):
        payload = _list_catalog("user", params, _map_user)
        if payload.get("items"):
            return _response(payload)
        if params.get("affiliateCode") or params.get("groupId") or params.get("projectId") or params.get("q"):
            return _response(payload)
        return _list_identitystore_users(params, params.get("_request_id", ""))

    if path.endswith("/viewer/groups"):
        payload = _list_catalog("group", params, _map_group)
        if payload.get("items"):
            return _response(payload)
        if params.get("affiliateCode") or params.get("projectId") or params.get("q"):
            return _response(payload)
        return _list_identitystore_groups(params, params.get("_request_id", ""))

    if path.endswith("/viewer/projects"):
        payload = _list_catalog("project", params, _map_project)
        return _response(payload)

    if path.endswith("/viewer/audit-logs"):
        return _list_audit_logs(params, params.get("_request_id", ""))

    if path.endswith("/viewer/accounts"):
        return _list_accounts(params, params.get("_request_id", ""))

    return _response({"message": "not found"}, status_code=404)
