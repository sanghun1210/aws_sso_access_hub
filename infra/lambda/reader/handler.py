import json
import os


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
    method = event.get("httpMethod", "GET")

    if method == "OPTIONS":
        return {"statusCode": 200, "headers": _cors_headers(), "body": ""}

    if path.endswith("/health"):
        return _response({"ok": True})

    if method != "GET":
        return _response({"message": "method not allowed"}, status_code=405)

    if path.endswith("/viewer/dashboard"):
        return _response(
            {
                "userCount": 1482,
                "groupCount": 214,
                "projectCount": 37,
                "weeklyChanges": 96,
                "weeklyNewGroups": 14,
                "failedAudits": 3,
                "affiliateBreakdown": [
                    {"affiliateCode": "hds", "users": 620, "groups": 88},
                    {"affiliateCode": "pap", "users": 510, "groups": 74},
                    {"affiliateCode": "tec", "users": 352, "groups": 52},
                ],
            }
        )

    if path.endswith("/viewer/users"):
        return _response(
            {
                "items": [
                    {
                        "id": "u-1024",
                        "name": "Kim Jina",
                        "email": "jina.kim@hds.example",
                        "status": "ACTIVE",
                        "affiliate": "hds",
                        "groups": ["dz-hds-finance-reader", "dz-hds-risk-consumer"],
                        "projects": ["dz-hds-finance", "dz-hds-risk"],
                    },
                    {
                        "id": "u-2048",
                        "name": "Park Hyun",
                        "email": "hyun.park@pap.example",
                        "status": "ACTIVE",
                        "affiliate": "pap",
                        "groups": ["dz-pap-market-publisher"],
                        "projects": ["dz-pap-market"],
                    },
                ]
            }
        )

    if path.endswith("/viewer/groups"):
        return _response(
            {
                "items": [
                    {
                        "id": "g-5001",
                        "name": "dz-hds-finance-reader",
                        "affiliate": "hds",
                        "projectId": "dz-hds-finance",
                        "type": "DZ",
                        "members": 32,
                        "description": "Finance project read-only group",
                    },
                    {
                        "id": "g-5002",
                        "name": "dz-pap-market-publisher",
                        "affiliate": "pap",
                        "projectId": "dz-pap-market",
                        "type": "DZ",
                        "members": 18,
                        "description": "Market data publisher group",
                    },
                ]
            }
        )

    if path.endswith("/viewer/projects"):
        return _response(
            {
                "items": [
                    {
                        "id": "p-1001",
                        "projectId": "dz-hds-finance",
                        "projectKey": "finance",
                        "name": "HDS Finance",
                        "affiliate": "hds",
                        "groups": ["dz-hds-finance-reader", "dz-hds-finance-publisher"],
                        "members": 48,
                    },
                    {
                        "id": "p-1002",
                        "projectId": "dz-pap-market",
                        "projectKey": "market",
                        "name": "PAP Market",
                        "affiliate": "pap",
                        "groups": ["dz-pap-market-publisher"],
                        "members": 24,
                    },
                ]
            }
        )

    if path.endswith("/viewer/audit-logs"):
        return _response(
            {
                "items": [
                    {
                        "id": "a-9001",
                        "action": "create-group",
                        "actor": "ct-admin@corp",
                        "resource": "dz-hds-finance-reader",
                        "status": "SUCCESS",
                        "timestamp": "2024-09-12 09:12",
                    },
                    {
                        "id": "a-9002",
                        "action": "add-member",
                        "actor": "coe-hds@corp",
                        "resource": "u-1024 -> dz-hds-finance-reader",
                        "status": "SUCCESS",
                        "timestamp": "2024-09-12 10:02",
                    },
                ]
            }
        )

    if path.endswith("/viewer/accounts"):
        return _response(
            {
                "items": [
                    {
                        "id": "a-1001",
                        "accountId": "111111111111",
                        "accountName": "Shared Services",
                        "status": "ACTIVE",
                    }
                ]
            }
        )

    return _response({"message": "not found"}, status_code=404)
