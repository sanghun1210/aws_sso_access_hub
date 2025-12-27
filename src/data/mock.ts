export const dashboardStats = {
  userCount: 1482,
  groupCount: 214,
  projectCount: 37,
  weeklyChanges: 96,
  weeklyNewGroups: 14,
  failedAudits: 3,
  affiliateBreakdown: [
    { affiliateCode: "hds", users: 620, groups: 88 },
    { affiliateCode: "pap", users: 510, groups: 74 },
    { affiliateCode: "tec", users: 352, groups: 52 },
  ],
};

export const users = [
  {
    id: "u-1024",
    userName: "19958189",
    displayName: "한솔로지스틱스-대전센터-정규호수석",
    email: "jina.kim@hds.example",
    status: "ENABLED",
    groups: ["dz-hds-finance-reader", "dz-hds-risk-consumer"],
    projects: ["dz-hds-finance", "dz-hds-risk"],
  },
  {
    id: "u-2048",
    userName: "001007",
    displayName: "한솔제지(주)-SCM팀-SCP파트-김종구수석",
    email: "hyun.park@pap.example",
    status: "ENABLED",
    groups: ["dz-pap-market-publisher"],
    projects: ["dz-pap-market"],
  },
  {
    id: "u-3099",
    userName: "240536",
    displayName: "한솔제지(주)-SCM팀-김재영사원",
    email: "ara.lee@tec.example",
    status: "DISABLED",
    groups: ["dz-tec-ops-reader"],
    projects: ["dz-tec-ops"],
  },
];

export const groups = [
  {
    id: "g-5001",
    name: "dz-hds-finance-reader",
    affiliate: "hds",
    projectId: "dz-hds-finance",
    type: "DZ",
    members: 32,
    description: "Finance project read-only group",
  },
  {
    id: "g-5002",
    name: "dz-pap-market-publisher",
    affiliate: "pap",
    projectId: "dz-pap-market",
    type: "DZ",
    members: 18,
    description: "Market data publisher group",
  },
  {
    id: "g-5003",
    name: "dz-tec-ops-reader",
    affiliate: "tec",
    projectId: "dz-tec-ops",
    type: "DZ",
    members: 12,
    description: "Operations read-only access",
  },
];

export const projects = [
  {
    id: "p-1001",
    projectId: "dz-hds-finance",
    projectKey: "finance",
    name: "HDS Finance",
    affiliate: "hds",
    groups: ["dz-hds-finance-reader", "dz-hds-finance-publisher"],
    members: 48,
  },
  {
    id: "p-1002",
    projectId: "dz-pap-market",
    projectKey: "market",
    name: "PAP Market",
    affiliate: "pap",
    groups: ["dz-pap-market-publisher"],
    members: 24,
  },
  {
    id: "p-1003",
    projectId: "dz-tec-ops",
    projectKey: "ops",
    name: "TEC Ops",
    affiliate: "tec",
    groups: ["dz-tec-ops-reader"],
    members: 18,
  },
];

export const auditLogs = [
  {
    id: "a-9001",
    action: "create-group",
    actor: "ct-admin@corp",
    resource: "dz-hds-finance-reader",
    status: "SUCCESS",
    timestamp: "2024-09-12 09:12",
  },
  {
    id: "a-9002",
    action: "add-member",
    actor: "coe-hds@corp",
    resource: "u-1024 -> dz-hds-finance-reader",
    status: "SUCCESS",
    timestamp: "2024-09-12 10:02",
  },
  {
    id: "a-9003",
    action: "remove-member",
    actor: "coe-pap@corp",
    resource: "u-2048 -> dz-pap-market-publisher",
    status: "FAILED",
    timestamp: "2024-09-12 10:44",
  },
];
