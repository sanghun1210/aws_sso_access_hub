from boto3.dynamodb.conditions import Attr, Key


def build_search_filter(query, fields):
    """검색 쿼리를 DynamoDB FilterExpression으로 변환"""
    if not query:
        return None
    expr = None
    for field in fields:
        candidate = Attr(field).contains(query)
        expr = candidate if expr is None else expr | candidate
    return expr


def add_filter(current, new_expr):
    """필터 표현식 추가"""
    if new_expr is None:
        return current
    return new_expr if current is None else current & new_expr


def list_catalog(catalog_table, type_value, params, mapper):
    """Catalog 테이블 조회 공통 로직"""
    from .pagination import decode_next_token, encode_next_token, parse_limit
    from .response import base_payload, response

    if not catalog_table:
        return response({"message": "catalog table not configured"}, status_code=500)

    affiliate = params.get("affiliateCode")
    if affiliate:
        affiliate = affiliate.lower()
        index_name = "affiliate-index"
        key_expr = Key("affiliateCode").eq(affiliate) & Key("type").eq(type_value)
    else:
        index_name = "type-index"
        key_expr = Key("type").eq(type_value)

    limit = parse_limit(params)
    next_key = decode_next_token(params.get("nextToken"))

    filter_expr = None
    q = params.get("q")
    if type_value == "user":
        search_expr = build_search_filter(q, ["userName", "email", "userId"])
        filter_expr = add_filter(filter_expr, search_expr)
        group_id = params.get("groupId")
        if group_id:
            group_expr = Attr("groups").contains(group_id) | Attr("groupIds").contains(group_id)
            filter_expr = add_filter(filter_expr, group_expr)
        project_id = params.get("projectId")
        if project_id:
            project_expr = Attr("projects").contains(project_id) | Attr("projectIds").contains(project_id)
            filter_expr = add_filter(filter_expr, project_expr)
    elif type_value == "group":
        search_expr = build_search_filter(q, ["groupName", "groupId", "projectId"])
        filter_expr = add_filter(filter_expr, search_expr)
        project_id = params.get("projectId")
        if project_id:
            filter_expr = add_filter(filter_expr, Attr("projectId").eq(project_id))
    elif type_value == "project":
        search_expr = build_search_filter(q, ["projectName", "projectId", "projectKey"])
        filter_expr = add_filter(filter_expr, search_expr)

    query_kwargs = {
        "IndexName": index_name,
        "KeyConditionExpression": key_expr,
        "Limit": limit,
    }
    if next_key:
        query_kwargs["ExclusiveStartKey"] = next_key
    if filter_expr is not None:
        query_kwargs["FilterExpression"] = filter_expr

    response_data = catalog_table.query(**query_kwargs)
    items = [mapper(item) for item in response_data.get("Items", [])]
    next_token = encode_next_token(response_data.get("LastEvaluatedKey"))
    return base_payload(items, next_token, params.get("_request_id", ""))


def count_catalog_type(catalog_table, type_value):
    """특정 타입의 카탈로그 항목 개수 집계"""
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


def collect_affiliate_counts(catalog_table, type_value):
    """계열사별 항목 개수 집계"""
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
