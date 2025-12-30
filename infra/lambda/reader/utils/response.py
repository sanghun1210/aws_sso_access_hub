import json
import os
from datetime import datetime


def cors_headers():
    """CORS 헤더 반환"""
    origin = os.environ.get("CORS_ORIGIN", "*")
    return {
        "Access-Control-Allow-Origin": origin,
        "Access-Control-Allow-Headers": "Authorization,Content-Type",
        "Access-Control-Allow-Methods": "GET,POST,PATCH,DELETE,OPTIONS",
    }


def response(payload, status_code=200):
    """표준 API 응답 생성"""
    return {
        "statusCode": status_code,
        "headers": {"Content-Type": "application/json", **cors_headers()},
        "body": json.dumps(payload, default=str),
    }


def base_payload(items, next_token, request_id):
    """기본 페이로드 구조 생성"""
    payload = {
        "requestId": request_id,
        "timestamp": datetime.utcnow().isoformat(timespec="seconds") + "Z",
        "items": items,
    }
    if next_token:
        payload["nextToken"] = next_token
    return payload
