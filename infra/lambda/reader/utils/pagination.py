import base64
import json


def decode_next_token(token):
    """Base64 인코딩된 페이지네이션 토큰 디코딩"""
    if not token:
        return None
    try:
        raw = base64.urlsafe_b64decode(token.encode("utf-8")).decode("utf-8")
        return json.loads(raw)
    except (ValueError, json.JSONDecodeError):
        return None


def encode_next_token(key):
    """페이지네이션 키를 Base64로 인코딩"""
    if not key:
        return None
    raw = json.dumps(key, default=str).encode("utf-8")
    return base64.urlsafe_b64encode(raw).decode("utf-8")


def parse_limit(params, default=50, max_limit=200):
    """쿼리 파라미터에서 limit 값 파싱"""
    raw = params.get("limit")
    if not raw:
        return default
    try:
        value = int(raw)
    except (TypeError, ValueError):
        return default
    return max(1, min(value, max_limit))
