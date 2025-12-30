"""Admin Lambda 진입점 - 관리자 작업 및 감사 로그 처리"""

import base64
import json
import os

import boto3
from router import route_request
from utils.audit import audit_write
from utils.response import cors_headers

# 환경 변수 및 AWS 클라이언트 초기화
AUDIT_TABLE_NAME = os.environ.get("AUDIT_TABLE_NAME", "")

dynamodb = boto3.resource("dynamodb")
audit_table = dynamodb.Table(AUDIT_TABLE_NAME) if AUDIT_TABLE_NAME else None


def decode_body(event):
    """요청 본문 디코딩"""
    raw = event.get("body") or ""
    if event.get("isBase64Encoded"):
        raw = base64.b64decode(raw).decode("utf-8")
    if not raw:
        return {}
    return json.loads(raw)


def handler(event, context):
    """Lambda 핸들러 진입점"""
    path = event.get("path", "")
    method = event.get("httpMethod", "")
    request_id = getattr(context, "aws_request_id", "")

    # 요청 본문 디코딩
    try:
        body = decode_body(event)
    except json.JSONDecodeError:
        audit_write(audit_table, "invalid-request", "FAILED", "unknown", path, detail="invalid json", request_id=request_id)
        from utils.response import response

        return response({"message": "invalid json"}, status_code=400)

    # CORS Preflight 처리
    if method == "OPTIONS":
        return {"statusCode": 200, "headers": cors_headers(), "body": ""}

    # 라우터에 요청 전달
    return route_request(event, audit_table, body, request_id)
