from datetime import datetime, timedelta

from boto3.dynamodb.conditions import Attr, Key
from utils.dynamodb import add_filter, collect_affiliate_counts, count_catalog_type
from utils.response import response


def count_audit_by_day(audit_table, action=None, status=None, days=7):
    """일별 감사 로그 집계"""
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
                filter_expr = add_filter(filter_expr, Attr("action").eq(action))
            if status:
                filter_expr = add_filter(filter_expr, Attr("status").eq(status))
            if filter_expr is not None:
                query_kwargs["FilterExpression"] = filter_expr
            if last_key:
                query_kwargs["ExclusiveStartKey"] = last_key
            response_data = audit_table.query(**query_kwargs)
            total += response_data.get("Count", 0)
            last_key = response_data.get("LastEvaluatedKey")
            if not last_key:
                break
    return total


def handle_dashboard(catalog_table, audit_table, params):
    """대시보드 통계 데이터 반환"""
    if not catalog_table:
        return response({"message": "catalog table not configured"}, status_code=500)

    user_total = collect_affiliate_counts(catalog_table, "user")
    group_total = collect_affiliate_counts(catalog_table, "group")
    user_count = count_catalog_type(catalog_table, "user")
    group_count = count_catalog_type(catalog_table, "group")
    project_count = count_catalog_type(catalog_table, "project")
    affiliate_codes = sorted(set(user_total) | set(group_total))
    affiliate_breakdown = [
        {
            "affiliateCode": affiliate,
            "users": user_total.get(affiliate, 0),
            "groups": group_total.get(affiliate, 0),
        }
        for affiliate in affiliate_codes
    ]

    weekly_changes = count_audit_by_day(audit_table, days=7)
    weekly_new_groups = count_audit_by_day(audit_table, action="create-group", days=7)
    failed_audits = count_audit_by_day(audit_table, status="FAILED", days=7) + count_audit_by_day(
        audit_table, status="failed", days=7
    )

    return response(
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
