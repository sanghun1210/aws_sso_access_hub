import os
from datetime import datetime

import boto3
from group_parser import derive_affiliate_code, parse_group_metadata
from utils.response import response

IDENTITY_STORE_ID = os.environ.get("IDENTITY_STORE_ID", "")
identitystore_client = boto3.client("identitystore")


def count_group_members(group_id):
    """그룹 멤버 수 집계"""
    if not IDENTITY_STORE_ID or not group_id:
        return 0
    total = 0
    next_token = None
    while True:
        kwargs = {"IdentityStoreId": IDENTITY_STORE_ID, "GroupId": group_id, "MaxResults": 50}
        if next_token:
            kwargs["NextToken"] = next_token
        response_data = identitystore_client.list_group_memberships(**kwargs)
        total += len(response_data.get("GroupMemberships", []))
        next_token = response_data.get("NextToken")
        if not next_token:
            break
    return total


def sync_catalog(catalog_table):
    """Identity Store → Catalog 동기화"""
    if not catalog_table:
        return response({"message": "catalog table not configured"}, status_code=500)
    if not IDENTITY_STORE_ID:
        return response({"message": "identity store not configured"}, status_code=500)

    now = datetime.utcnow().isoformat(timespec="seconds") + "Z"
    user_count = 0
    group_count = 0
    derived_projects = {}
    next_token = None

    # 사용자 동기화
    with catalog_table.batch_writer() as batch:
        while True:
            kwargs = {"IdentityStoreId": IDENTITY_STORE_ID, "MaxResults": 50}
            if next_token:
                kwargs["NextToken"] = next_token
            response_data = identitystore_client.list_users(**kwargs)
            for user in response_data.get("Users", []):
                emails = user.get("Emails") or []
                email = emails[0].get("Value", "") if emails else ""
                display_name = user.get("DisplayName") or ""
                user_name = user.get("UserName") or display_name
                affiliate_code = derive_affiliate_code(display_name)
                user_id = user.get("UserId", "")
                if not user_id:
                    continue
                item = {
                    "pk": f"user#{user_id}",
                    "sk": "meta",
                    "type": "user",
                    "createdAt": now,
                    "userId": user_id,
                    "userName": user_name,
                    "displayName": display_name,
                    "email": email,
                    "status": user.get("Status", ""),
                    "source": "identitystore",
                }
                if affiliate_code:
                    item["affiliateCode"] = affiliate_code
                batch.put_item(Item=item)
                user_count += 1
            next_token = response_data.get("NextToken")
            if not next_token:
                break

    # 그룹 동기화
    next_token = None
    with catalog_table.batch_writer() as batch:
        while True:
            kwargs = {"IdentityStoreId": IDENTITY_STORE_ID, "MaxResults": 50}
            if next_token:
                kwargs["NextToken"] = next_token
            response_data = identitystore_client.list_groups(**kwargs)
            for group in response_data.get("Groups", []):
                group_id = group.get("GroupId", "")
                if not group_id:
                    continue
                group_name = group.get("DisplayName", "") or ""
                group_meta = parse_group_metadata(group_name)
                affiliate_code = group_meta.get("affiliateCode", "")
                project_id = group_meta.get("projectId", "")
                project_key = group_meta.get("projectKey", "")
                group_type = group_meta.get("groupType", "SSO")
                member_count = count_group_members(group_id)
                item = {
                    "pk": f"group#{group_id}",
                    "sk": "meta",
                    "type": "group",
                    "createdAt": now,
                    "groupId": group_id,
                    "groupName": group_name,
                    "groupType": group_type,
                    "projectId": project_id,
                    "projectKey": project_key,
                    "memberCount": member_count,
                    "source": "identitystore",
                }
                if affiliate_code:
                    item["affiliateCode"] = affiliate_code
                batch.put_item(Item=item)
                if project_id:
                    project_entry = derived_projects.setdefault(
                        project_id,
                        {
                            "projectId": project_id,
                            "projectKey": project_key,
                            "affiliateCode": affiliate_code,
                            "groups": set(),
                        },
                    )
                    if project_key and not project_entry.get("projectKey"):
                        project_entry["projectKey"] = project_key
                    if affiliate_code and not project_entry.get("affiliateCode"):
                        project_entry["affiliateCode"] = affiliate_code
                    project_entry["groups"].add(group_name)
                group_count += 1
            next_token = response_data.get("NextToken")
            if not next_token:
                break

    # 프로젝트 동기화
    project_count = 0
    for project_id, entry in derived_projects.items():
        groups = sorted(entry.get("groups", set()))
        project_key = entry.get("projectKey", "")
        affiliate_code = entry.get("affiliateCode", "")
        project_name = project_key or project_id
        update_parts = [
            "#type = if_not_exists(#type, :type)",
            "createdAt = if_not_exists(createdAt, :createdAt)",
            "projectId = if_not_exists(projectId, :projectId)",
            "projectKey = if_not_exists(projectKey, :projectKey)",
            "projectName = if_not_exists(projectName, :projectName)",
            "#source = if_not_exists(#source, :source)",
            "#groups = if_not_exists(#groups, :groups)",
            "memberCount = if_not_exists(memberCount, :memberCount)",
        ]
        expr_values = {
            ":type": "project",
            ":createdAt": now,
            ":projectId": project_id,
            ":projectKey": project_key,
            ":projectName": project_name,
            ":source": "derived",
            ":groups": groups,
            ":memberCount": 0,
        }
        if affiliate_code:
            update_parts.insert(5, "affiliateCode = if_not_exists(affiliateCode, :affiliateCode)")
            expr_values[":affiliateCode"] = affiliate_code
        catalog_table.update_item(
            Key={"pk": f"project#{project_id}", "sk": "meta"},
            UpdateExpression="SET " + ", ".join(update_parts),
            ExpressionAttributeNames={"#type": "type", "#source": "source", "#groups": "groups"},
            ExpressionAttributeValues=expr_values,
        )
        project_count += 1

    return response(
        {
            "requestId": "",
            "timestamp": now,
            "syncedUsers": user_count,
            "syncedGroups": group_count,
            "syncedProjects": project_count,
        }
    )
