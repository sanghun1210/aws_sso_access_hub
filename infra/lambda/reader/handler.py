"""Reader Lambda 진입점 - 라우팅 및 동기화 처리"""

import os

import boto3
from handlers.sync import sync_catalog
from router import route_request
from utils.response import cors_headers

# 환경 변수 및 AWS 클라이언트 초기화
CATALOG_TABLE_NAME = os.environ.get("CATALOG_TABLE_NAME", "")
AUDIT_TABLE_NAME = os.environ.get("AUDIT_TABLE_NAME", "")

dynamodb = boto3.resource("dynamodb")
catalog_table = dynamodb.Table(CATALOG_TABLE_NAME) if CATALOG_TABLE_NAME else None
audit_table = dynamodb.Table(AUDIT_TABLE_NAME) if AUDIT_TABLE_NAME else None


def handler(event, context):
    """Lambda 핸들러 진입점"""
    # EventBridge 스케줄러에서 호출된 경우 (동기화 작업)
    if event.get("source") == "aws.events":
        return sync_catalog(catalog_table)

    # HTTP 요청 처리
    method = event.get("httpMethod", "GET")
    params = event.get("queryStringParameters") or {}
    params["_request_id"] = getattr(context, "aws_request_id", "")

    # CORS Preflight 처리
    if method == "OPTIONS":
        return {"statusCode": 200, "headers": cors_headers(), "body": ""}

    # GET 요청만 허용
    if method != "GET":
        from utils.response import response

        return response({"message": "method not allowed"}, status_code=405)

    # 라우터에 요청 전달
    return route_request(event, catalog_table, audit_table)
