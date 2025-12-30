import os
import uuid
from datetime import datetime, timedelta


def audit_write(audit_table, action, status, actor, resource, detail=None, request_id=""):
    """감사 로그 기록"""
    if not audit_table:
        return
    now = datetime.utcnow()
    timestamp = now.isoformat(timespec="seconds") + "Z"
    day_key = now.date().isoformat()
    audit_id = f"req#{uuid.uuid4()}"
    item = {
        "pk": f"audit#{day_key}",
        "sk": audit_id,
        "actor": actor,
        "action": action,
        "resource": resource,
        "status": status,
        "timestamp": timestamp,
    }
    if request_id:
        item["requestId"] = request_id
    if detail:
        item["detail"] = detail

    audit_ttl_days = int(os.environ.get("AUDIT_TTL_DAYS", "0") or "0")
    if audit_ttl_days > 0:
        ttl = int((now + timedelta(days=audit_ttl_days)).timestamp())
        item["ttl"] = ttl

    audit_table.put_item(Item=item)
