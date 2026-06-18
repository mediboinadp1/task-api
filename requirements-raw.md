# Task Management API - Initial Ideas

- Need a REST API for managing tasks/todos
- Users should be able to create, read, update, delete tasks
- Tasks have a title, description, status (pending/in-progress/done), priority
- Need to filter tasks by status and priority
- Should be serverless on AWS (Lambda + DynamoDB)
- Need authentication eventually but not in v1
- Should handle at least 1000 concurrent users
- API response time should be under 200ms
