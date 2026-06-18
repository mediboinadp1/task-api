import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient } from '@aws-sdk/lib-dynamodb';

const baseClient = new DynamoDBClient({});

export const documentClient: DynamoDBDocumentClient = DynamoDBDocumentClient.from(baseClient, {
  marshallOptions: {
    removeUndefinedValues: true,
  },
});

export const TASKS_TABLE_NAME: string = process.env.TASKS_TABLE_NAME ?? 'Tasks';
