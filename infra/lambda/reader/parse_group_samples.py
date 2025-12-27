import json

from group_parser import parse_group_metadata


GROUP_NAMES = [
    "PNS-HCC-Admin",
    "HDS-DZ-Public-P-Contributor",
    "AWSSecurityAuditPowerUsers",
    "AWSServiceCatalogAdmins",
    "HDS-QS-Reader-temp",
    "LGS-DZ-OperationPlan-C-Viewer",
    "Hansol-Trial-Group-HDS-DCoE-DL",
    "Hansol-Group-AdminOffice",
    "PAP-DZ-SCM-C-Consumer",
    "HDS-DZ-Public-C-Consumer",
    "Hansol-Trial-Group-AdminOffice",
    "LGS-QS-Author",
    "Hansol-Trial-Group-ION-DCoE-DL",
    "Hansol-SecurityAdmin",
    "Hansol-Trial-Group-PAP-DCoE-DL",
    "Hansol-Trial-Group-TEC-DCoE-DL",
    "Hansol-Trial-Group-HCO-DCoE-DL",
    "HDS-DZ-c65zp4tzsggyzc-C-Owner",
    "PNS-EKSTUDY",
    "PAP-QS-Reader",
    "HDS-DZ-48mh73g4kn6jo8-P-Owner",
    "LGS_Consumer_Group",
    "AWSLogArchiveViewers",
    "HDS-DCoE-Group",
    "AWSLogArchiveAdmins",
    "PNS-DAP-Assist-Group2",
    "PAP_Digital_Leader_Group",
    "Hansol-AI-Develop-Admin",
    "PNS-Network-Admin",
    "Hansol-Trial-Group-PKG-DCoE-DL",
    "AWSAuditAccountAdmins",
    "PAP-DZ-BizInno-C-Consumer",
    "Hansol-DeveloperAdmin",
    "Hansol-Group-PNS-DigitalLeader",
    "Hansol-ServerAdmin",
    "HDS-AXTF-ADMIN",
    "PNS-TEMP-TEXTRACT-ADMIN",
    "HDS-DZ-48mh73g4kn6jo8-P-Contributor",
    "PNS-Cloud-Admin",
    "PNS-Devops-Admin",
    "PAP-DZ-ExecMngt-C-Viewer",
    "LGS-DCoE-Group",
    "AWSSecurityAuditors",
    "LGS-QS-Reader",
    "Hansol-Trial-Group-ITQ-DCoE-DL",
    "Hansol-Trial-Group-LGS-DCoE-DL",
    "Hansol-MgmtAdmin",
    "Hansol-Trial-Group-PNS-Temp",
    "HDS-QS-Author-temp",
    "Hansol-Trial-Group-ONT-DCoE-DL",
    "PAP_Contributor_Group",
    "Hansol-NetworkAdmin",
    "PNS-DB-Admin",
    "PNS-DAP-Assist-Group1",
    "LGS_Digital_Leader_Group",
    "AWSControlTowerAdmins",
    "Hansol-DBAdmin",
    "Hansol-DevOps",
    "AWS-Proserv",
    "Hansol-DCoE-TEST",
    "Hansol-Trial-Group-PPT-DCoE-DL",
    "HDS-DZ-c65zp4tzsggyzc-C-Consumer",
    "PNS-Service Monitoring",
    "Hansol-Trial-Group-PNS-DCoE-DL",
    "LGS-DZ-KAM-C-Consumer",
    "Hansol-Group-PAP-DigitalLeader-Reader",
    "AWSOrganizationsAdmin",
    "AWSAccountFactory",
    "Hansol-DZ-HDSDU-Owner",
    "PNS-Cloud-TF-MP-ADMIN",
]


def main():
    for name in GROUP_NAMES:
        meta = parse_group_metadata(name)
        output = {
            "groupName": name,
            "groupType": meta.get("groupType", ""),
            "affiliateCode": meta.get("affiliateCode", ""),
            "projectId": meta.get("projectId", ""),
            "projectKey": meta.get("projectKey", ""),
        }
        print(json.dumps(output, ensure_ascii=False))


if __name__ == "__main__":
    main()
