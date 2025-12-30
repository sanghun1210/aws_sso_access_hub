"""DataZone API 직접 호출 핸들러"""

import os
import boto3
from utils.response import response

datazone_client = boto3.client("datazone")
DEFAULT_DOMAIN_ID = os.environ.get("DATAZONE_DOMAIN_ID", "")


def handle_datazone_projects(params):
    """DataZone 도메인의 프로젝트 목록 조회

    쿼리 파라미터:
    - domainIdentifier: DataZone 도메인 ID (선택, 없으면 환경변수 사용)
    """
    domain_id = params.get("domainIdentifier") or params.get("domainId") or DEFAULT_DOMAIN_ID

    if not domain_id:
        return response(
            {"message": "domainIdentifier 파라미터 또는 DATAZONE_DOMAIN_ID 환경변수가 필요합니다"},
            status_code=400
        )

    try:
        projects = []
        next_token = None

        while True:
            kwargs = {
                "domainIdentifier": domain_id,
                "maxResults": 50
            }
            if next_token:
                kwargs["nextToken"] = next_token

            resp = datazone_client.list_projects(**kwargs)

            for item in resp.get("items", []):
                projects.append({
                    "id": item.get("id", ""),
                    "name": item.get("name", ""),
                    "description": item.get("description", ""),
                    "domainId": item.get("domainId", ""),
                    "createdBy": item.get("createdBy", ""),
                    "createdAt": item.get("createdAt", ""),
                })

            next_token = resp.get("nextToken")
            if not next_token:
                break

        return response({
            "items": projects,
            "total": len(projects)
        })

    except Exception as e:
        return response(
            {"message": f"DataZone API 호출 실패: {str(e)}"},
            status_code=500
        )
