import { Duration, RemovalPolicy, Stack, StackProps } from "aws-cdk-lib";
import { AttributeType, BillingMode, Table } from "aws-cdk-lib/aws-dynamodb";
import { Construct } from "constructs";

export class DataStack extends Stack {
  public readonly auditTable: Table;
  public readonly catalogTable: Table;

  constructor(scope: Construct, id: string, props?: StackProps) {
    super(scope, id, props);

    this.auditTable = new Table(this, "AuditTable", {
      tableName: "datagov-dap-accesshub-audit-table",
      partitionKey: { name: "pk", type: AttributeType.STRING },
      sortKey: { name: "sk", type: AttributeType.STRING },
      billingMode: BillingMode.PAY_PER_REQUEST,
      timeToLiveAttribute: "ttl",
      removalPolicy: RemovalPolicy.RETAIN,
    });

    this.auditTable.addGlobalSecondaryIndex({
      indexName: "actor-index",
      partitionKey: { name: "actor", type: AttributeType.STRING },
      sortKey: { name: "timestamp", type: AttributeType.STRING },
    });

    this.auditTable.addGlobalSecondaryIndex({
      indexName: "resource-index",
      partitionKey: { name: "resource", type: AttributeType.STRING },
      sortKey: { name: "timestamp", type: AttributeType.STRING },
    });

    this.auditTable.addGlobalSecondaryIndex({
      indexName: "action-index",
      partitionKey: { name: "action", type: AttributeType.STRING },
      sortKey: { name: "timestamp", type: AttributeType.STRING },
    });

    this.auditTable.addGlobalSecondaryIndex({
      indexName: "status-index",
      partitionKey: { name: "status", type: AttributeType.STRING },
      sortKey: { name: "timestamp", type: AttributeType.STRING },
    });

    this.catalogTable = new Table(this, "CatalogTable", {
      tableName: "datagov-dap-accesshub-catalog-table",
      partitionKey: { name: "pk", type: AttributeType.STRING },
      sortKey: { name: "sk", type: AttributeType.STRING },
      billingMode: BillingMode.PAY_PER_REQUEST,
      removalPolicy: RemovalPolicy.RETAIN,
    });

    this.catalogTable.addGlobalSecondaryIndex({
      indexName: "type-index",
      partitionKey: { name: "type", type: AttributeType.STRING },
      sortKey: { name: "createdAt", type: AttributeType.STRING },
    });

    this.catalogTable.addGlobalSecondaryIndex({
      indexName: "affiliate-index",
      partitionKey: { name: "affiliateCode", type: AttributeType.STRING },
      sortKey: { name: "type", type: AttributeType.STRING },
    });
  }
}
