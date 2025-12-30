from utils.dynamodb import list_catalog
from utils.response import response


def map_project(item):
    """DynamoDB 프로젝트 항목을 API 응답 형식으로 변환"""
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


def handle_projects(catalog_table, params):
    """프로젝트 목록 조회 엔드포인트"""
    payload = list_catalog(catalog_table, "project", params, map_project)
    return response(payload)
