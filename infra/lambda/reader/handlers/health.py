from datetime import datetime
from utils.response import response


def handle_health(params):
    """헬스체크 엔드포인트"""
    return response(
        {
            "ok": True,
            "requestId": params.get("_request_id", ""),
            "timestamp": datetime.utcnow().isoformat(timespec="seconds") + "Z",
        }
    )
