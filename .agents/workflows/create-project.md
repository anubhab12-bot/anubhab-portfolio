\# Architecture Audit Workflow



\## Objective

Perform a detailed architectural and code-quality audit.



\## 1. Inspect

\- Understand the existing project structure.

\- Identify architectural layers and modules.

\- Inspect dependencies and data flow.

\- Review existing documentation.

\- Do not modify files during the initial audit.



\## 2. SOLID Principles

Evaluate:



\- Single Responsibility Principle.

\- Open/Closed Principle.

\- Liskov Substitution Principle.

\- Interface Segregation Principle.

\- Dependency Inversion Principle.



Identify violations with file and code references.



\## 3. Architecture Review

Check:

\- Separation of concerns.

\- Dependency direction.

\- Domain/business logic isolation.

\- Controller and service responsibilities.

\- Repository and database responsibilities.

\- Module boundaries.

\- Circular dependencies.

\- Unnecessary abstractions.



\## 4. Security Review

Check:

\- Authentication and authorization.

\- Input validation.

\- SQL/NoSQL injection risks.

\- Secret management.

\- API security.

\- Sensitive information exposure.

\- Logging practices.



\## 5. Performance Review

Check:

\- Database query efficiency.

\- N+1 queries.

\- Caching opportunities.

\- Unnecessary API calls.

\- Memory-intensive operations.

\- Background processing opportunities.



\## 6. Testing Review

Check:

\- Unit test coverage.

\- Integration tests.

\- API tests.

\- Error handling.

\- Edge cases.



\## 7. Audit Report

Provide:

1\. Executive summary.

2\. Architecture diagram or description.

3\. SOLID violations.

4\. Security issues.

5\. Performance issues.

6\. Maintainability concerns.

7\. Recommended improvements.

8\. Prioritized remediation plan.



Classify findings as Critical, High, Medium or Low.



\## Mandatory Rule

Do not rewrite the entire application unnecessarily. Recommend minimal, targeted improvements and obtain approval before major refactoring.

