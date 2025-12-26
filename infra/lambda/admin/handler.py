import json
import os
import uuid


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
        "body": json.dumps(payload),
    }


def handler(event, context):
    path = event.get("path", "")
    method = event.get("httpMethod", "")
    body = json.loads(event.get("body") or "{}")

    if method == "OPTIONS":
        return {"statusCode": 200, "headers": _cors_headers(), "body": ""}

    if path.endswith("/admin/group"):
        if method == "POST":
            return _response({"groupId": f"g-{uuid.uuid4().hex[:8]}"})
        if method == "PATCH":
            group_id = body.get("groupId")
            if not group_id:
                return _response({"message": "groupId required"}, status_code=400)
            return _response({"groupId": group_id})
        if method == "DELETE":
            group_id = body.get("groupId") or event.get("queryStringParameters", {}).get("groupId")
            if not group_id:
                return _response({"message": "groupId required"}, status_code=400)
            return _response({"groupId": group_id})

    if path.endswith("/admin/membership"):
        group_id = body.get("groupId")
        user_id = body.get("userId")
        if not group_id or not user_id:
            return _response({"message": "groupId and userId required"}, status_code=400)
        if method in ("POST", "DELETE"):
            return _response({"groupId": group_id, "userId": user_id})

    return _response({"message": "not found"}, status_code=404)
