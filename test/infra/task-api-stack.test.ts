import * as cdk from 'aws-cdk-lib';
import { Template } from 'aws-cdk-lib/assertions';
import { TaskApiStack } from '../../infra/lib/task-api-stack';

describe('TaskApiStack', () => {
  it('creates the Tasks table with expected keys and GSIs', () => {
    const app = new cdk.App();
    const stack = new TaskApiStack(app, 'TestStack');
    const template = Template.fromStack(stack);

    template.hasResourceProperties('AWS::DynamoDB::Table', {
      TableName: 'Tasks',
      BillingMode: 'PAY_PER_REQUEST',
      KeySchema: [
        { AttributeName: 'pk', KeyType: 'HASH' },
        { AttributeName: 'sk', KeyType: 'RANGE' },
      ],
      PointInTimeRecoverySpecification: {
        PointInTimeRecoveryEnabled: true,
      },
    });

    template.resourceCountIs('AWS::DynamoDB::Table', 1);

    template.hasResourceProperties('AWS::DynamoDB::Table', {
      GlobalSecondaryIndexes: [
        {
          IndexName: 'GSI_CreatedAt',
          KeySchema: [
            { AttributeName: 'filterKey', KeyType: 'HASH' },
            { AttributeName: 'skCreated', KeyType: 'RANGE' },
          ],
        },
        {
          IndexName: 'GSI_Priority',
          KeySchema: [
            { AttributeName: 'filterKey', KeyType: 'HASH' },
            { AttributeName: 'skPriority', KeyType: 'RANGE' },
          ],
        },
      ],
    });
  });
});
