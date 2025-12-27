# Catalog 예시 스냅샷 (동기화 결과 기준)

이 문서는 Catalog 캐시 적재/동기화 이후에 저장되는 데이터 구조 예시를 기록합니다.
샘플은 동기화 파서 규칙(DZ/QS/CONTROL/AWS)에 따라 생성되는 형태를 기준으로 합니다.

## user (type=user)
```json
{
  "pk": "user#u-1024",
  "sk": "meta",
  "type": "user",
  "createdAt": "2024-09-12T10:30:00Z",
  "userId": "u-1024",
  "userName": "19958189",
  "displayName": "한솔로지스틱스-대전센터-정규호수석",
  "email": "jina.kim@hds.example",
  "status": "ENABLED",
  "affiliateCode": "lgs",
  "source": "identitystore"
}
```

## group (type=group, DZ)
```json
{
  "pk": "group#g-5001",
  "sk": "meta",
  "type": "group",
  "createdAt": "2024-09-12T10:30:00Z",
  "groupId": "g-5001",
  "groupName": "HDS-DZ-Public-C-Consumer",
  "groupType": "DZ",
  "affiliateCode": "hds",
  "projectId": "dz-hds-public",
  "projectKey": "public",
  "source": "identitystore"
}
```

## group (type=group, QS)
```json
{
  "pk": "group#g-6002",
  "sk": "meta",
  "type": "group",
  "createdAt": "2024-09-12T10:30:00Z",
  "groupId": "g-6002",
  "groupName": "PAP-QS-Reader",
  "groupType": "QS",
  "affiliateCode": "pap",
  "projectId": "",
  "projectKey": "",
  "source": "identitystore"
}
```

## group (type=group, CONTROL)
```json
{
  "pk": "group#g-7003",
  "sk": "meta",
  "type": "group",
  "createdAt": "2024-09-12T10:30:00Z",
  "groupId": "g-7003",
  "groupName": "Hansol-Trial-Group-HDS-DCoE-DL",
  "groupType": "CONTROL",
  "affiliateCode": "hds",
  "projectId": "",
  "projectKey": "",
  "source": "identitystore"
}
```

## group (type=group, AWS)
```json
{
  "pk": "group#g-8004",
  "sk": "meta",
  "type": "group",
  "createdAt": "2024-09-12T10:30:00Z",
  "groupId": "g-8004",
  "groupName": "AWSControlTowerAdmins",
  "groupType": "AWS",
  "affiliateCode": "",
  "projectId": "",
  "projectKey": "",
  "source": "identitystore"
}
```

## project (type=project, DZ 파생)
```json
{
  "pk": "project#dz-hds-public",
  "sk": "meta",
  "type": "project",
  "createdAt": "2024-09-12T10:30:00Z",
  "projectId": "dz-hds-public",
  "projectKey": "public",
  "projectName": "public",
  "affiliateCode": "hds",
  "groups": [
    "HDS-DZ-Public-C-Consumer",
    "HDS-DZ-Public-P-Contributor"
  ],
  "memberCount": 0,
  "source": "derived"
}
```

## project (type=project, 내부 ID 기반 DZ 파생)
```json
{
  "pk": "project#48mh73g4kn6jo8",
  "sk": "meta",
  "type": "project",
  "createdAt": "2024-09-12T10:30:00Z",
  "projectId": "48mh73g4kn6jo8",
  "projectKey": "",
  "projectName": "48mh73g4kn6jo8",
  "affiliateCode": "hds",
  "groups": [
    "HDS-DZ-48mh73g4kn6jo8-P-Owner",
    "HDS-DZ-48mh73g4kn6jo8-P-Contributor"
  ],
  "memberCount": 0,
  "source": "derived"
}
```

## 참고
- 프로젝트 항목은 DZ 그룹에서 파생 생성됩니다.
- QS/CONTROL/AWS 그룹은 프로젝트 매핑 대상이 아닙니다.
