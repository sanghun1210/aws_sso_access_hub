"""라우팅 테이블 패턴으로 엔드포인트 매핑"""

from handlers.accounts import handle_accounts
from handlers.audit import handle_audit_logs
from handlers.dashboard import handle_dashboard
from handlers.datazone import handle_datazone_projects
from handlers.groups import handle_groups
from handlers.health import handle_health
from handlers.projects import handle_projects
from handlers.users import handle_users
from utils.response import response


def route_request(event, catalog_table, audit_table):
    """요청 경로에 따라 적절한 핸들러로 라우팅"""
    path = event.get("path", "")
    params = event.get("queryStringParameters") or {}
    request_id = params.get("_request_id", "")

    # 라우팅 테이블
    if path.endswith("/health"):
        return handle_health(params)

    if path.endswith("/viewer/dashboard"):
        return handle_dashboard(catalog_table, audit_table, params)

    if path.endswith("/viewer/users"):
        return handle_users(catalog_table, params)

    if path.endswith("/viewer/groups"):
        return handle_groups(catalog_table, params)

    if path.endswith("/viewer/projects"):
        return handle_projects(catalog_table, params)

    if path.endswith("/viewer/audit-logs"):
        return handle_audit_logs(audit_table, params, request_id)

    if path.endswith("/viewer/accounts"):
        return handle_accounts(params, request_id)

    if path.endswith("/viewer/datazone/projects"):
        return handle_datazone_projects(params)

    # 404 Not Found
    return response({"message": "not found"}, status_code=404)
