#!/usr/bin/env node
import * as cdk from 'aws-cdk-lib';
import { TaskApiStack } from '../infra/lib/task-api-stack';

const app = new cdk.App();

new TaskApiStack(app, 'TaskApiStack', {
  env: {
    account: process.env.CDK_DEFAULT_ACCOUNT,
    region: process.env.CDK_DEFAULT_REGION ?? 'us-east-1',
  },
  description: 'Task Management API — serverless stack (v1)',
});
