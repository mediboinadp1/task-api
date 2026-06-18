import * as cdk from 'aws-cdk-lib';
import * as dynamodb from 'aws-cdk-lib/aws-dynamodb';
import { Construct } from 'constructs';

/** Attributes projected into list-query GSIs (see data-model.md). */
const GSI_LIST_PROJECTION_ATTRIBUTES = [
  'entityType',
  'taskId',
  'title',
  'description',
  'status',
  'priority',
  'priorityRank',
  'dueDate',
  'createdAt',
  'updatedAt',
] as const;

export class TaskApiStack extends cdk.Stack {
  public readonly tasksTable: dynamodb.Table;

  constructor(scope: Construct, id: string, props?: cdk.StackProps) {
    super(scope, id, props);

    this.tasksTable = new dynamodb.Table(this, 'TasksTable', {
      tableName: 'Tasks',
      partitionKey: { name: 'pk', type: dynamodb.AttributeType.STRING },
      sortKey: { name: 'sk', type: dynamodb.AttributeType.STRING },
      billingMode: dynamodb.BillingMode.PAY_PER_REQUEST,
      pointInTimeRecoverySpecification: {
        pointInTimeRecoveryEnabled: true,
      },
      removalPolicy: cdk.RemovalPolicy.RETAIN,
    });

    this.tasksTable.addGlobalSecondaryIndex({
      indexName: 'GSI_CreatedAt',
      partitionKey: { name: 'filterKey', type: dynamodb.AttributeType.STRING },
      sortKey: { name: 'skCreated', type: dynamodb.AttributeType.STRING },
      projectionType: dynamodb.ProjectionType.INCLUDE,
      nonKeyAttributes: [...GSI_LIST_PROJECTION_ATTRIBUTES],
    });

    this.tasksTable.addGlobalSecondaryIndex({
      indexName: 'GSI_Priority',
      partitionKey: { name: 'filterKey', type: dynamodb.AttributeType.STRING },
      sortKey: { name: 'skPriority', type: dynamodb.AttributeType.STRING },
      projectionType: dynamodb.ProjectionType.INCLUDE,
      nonKeyAttributes: [...GSI_LIST_PROJECTION_ATTRIBUTES],
    });

    new cdk.CfnOutput(this, 'TasksTableName', {
      value: this.tasksTable.tableName,
      description: 'DynamoDB table for task records and list index items',
    });

    new cdk.CfnOutput(this, 'TasksTableArn', {
      value: this.tasksTable.tableArn,
      description: 'ARN of the Tasks DynamoDB table',
    });
  }
}
