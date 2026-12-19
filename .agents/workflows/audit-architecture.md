\# Architecture Audit Workflow



\## Objective

Perform a comprehensive architecture, code-quality, security and maintainability audit of the existing project.



\## 1. Project Inspection

Before making any changes:



\- Inspect the complete project folder structure.

\- Understand the application architecture.

\- Identify frontend, backend, database and external integrations.

\- Review package dependencies.

\- Read existing documentation and architectural decisions.

\- Understand the existing coding conventions.

\- Never modify files during the initial inspection.



\## 2. SOLID Principles Audit



Evaluate all five SOLID principles.



\### Single Responsibility Principle (SRP)

\- Each class and module should have one primary responsibility.

\- Identify oversized services and controllers.

\- Detect unrelated business logic grouped together.



\### Open/Closed Principle (OCP)

\- Components should support extension without unnecessary modification.

\- Identify excessive conditional logic.

\- Recommend appropriate abstractions only when justified.



\### Liskov Substitution Principle (LSP)

\- Derived implementations must preserve expected parent behaviour.

\- Identify invalid inheritance and unexpected overrides.



\### Interface Segregation Principle (ISP)

\- Avoid unnecessarily large interfaces.

\- Separate unrelated contracts.

\- Prevent consumers from depending on methods they do not use.



\### Dependency Inversion Principle (DIP)

\- High-level business logic must not depend directly on infrastructure.

\- Use abstractions where they provide meaningful decoupling.

\- Keep dependencies flowing towards the domain layer.



\## 3. Architecture Audit



Check:



\- Clean Architecture and layered separation.

\- Separation of concerns.

\- Domain and business logic isolation.

\- Controller responsibilities.

\- Service responsibilities.

\- Repository and persistence responsibilities.

\- Module boundaries.

\- Dependency injection.

\- Circular dependencies.

\- Tight coupling.

\- Unnecessary abstractions.

\- Code duplication.

\- Naming conventions.



Prefer a modular monolith unless microservices are justified by independent deployment, scaling, ownership or other concrete requirements.



\## 4. Database Audit



Check:



\- Entity and schema design.

\- Relationships and constraints.

\- Indexing strategy.

\- Query efficiency.

\- Transaction handling.

\- Data validation.

\- Migration management.

\- N+1 query problems.

\- Database connection management.



\## 5. API Audit



Check:



\- REST API conventions.

\- Request validation.

\- Response consistency.

\- HTTP status codes.

\- Exception handling.

\- Authentication and authorization.

\- API versioning where appropriate.

\- Rate limiting.

\- Pagination and filtering.

\- API documentation.



\## 6. Security Audit



Check:



\- Authentication and authorization.

\- Password handling.

\- Input validation and sanitization.

\- SQL and NoSQL injection risks.

\- Cross-site scripting risks.

\- CSRF and CORS configuration.

\- Sensitive data exposure.

\- Secret management.

\- Dependency vulnerabilities.

\- Logging of sensitive information.

\- Access control.



Never expose secrets or print their values in audit reports.



\## 7. Performance Audit



Check:



\- Database query efficiency.

\- Unnecessary API requests.

\- Memory-intensive operations.

\- CPU-intensive operations.

\- Caching opportunities.

\- Background job processing.

\- Unnecessary synchronous operations.

\- Frontend rendering performance.

\- Bundle size and loading performance.



Recommend Redis, RabbitMQ or Kafka only when the actual requirements justify them.



\## 8. Testing Audit



Check:



\- Unit tests.

\- Integration tests.

\- End-to-end tests.

\- API tests.

\- Edge cases.

\- Error scenarios.

\- Test isolation.

\- Mocking practices.

\- Critical business logic coverage.



Run existing tests when possible and report actual results. Never claim tests passed without executing them.



\## 9. Git and CI/CD Audit



Verify the expected branch strategy:



\- dev

\- test

\- uat

\- release



Check:



\- Pull Request workflow.

\- Branch protection.

\- Required CI checks.

\- Build validation.

\- Automated tests.

\- Release tagging.

\- Environment separation.

\- Deployment approval.



\## 10. Documentation Audit



Check for:



\- README.md

\- ARCHITECTURE.md

\- API documentation.

\- Database documentation.

\- Environment configuration.

\- Deployment documentation.

\- ADR records.

\- Setup instructions.



\## 11. Audit Report



Generate a structured report containing:



1\. Executive summary.

2\. Current architecture overview.

3\. Project structure assessment.

4\. SOLID principle violations.

5\. Security findings.

6\. Database findings.

7\. API findings.

8\. Performance findings.

9\. Testing gaps.

10\. CI/CD findings.

11\. Documentation gaps.

12\. Recommended improvements.



Classify each finding:



\- CRITICAL: Immediate security, data integrity or system stability risk.

\- HIGH: Major architectural or functional issue.

\- MEDIUM: Maintainability or performance concern.

\- LOW: Minor improvement or optimization.



For every finding provide:

\- File path and relevant code location.

\- Explanation of the problem.

\- Why it matters.

\- Recommended solution.

\- Estimated priority.



\## 12. Remediation



After presenting the audit:



\- Propose a prioritized remediation plan.

\- Prefer minimal and targeted changes.

\- Preserve existing working functionality.

\- Avoid unnecessary rewrites.

\- Request approval before major architectural refactoring.

\- Run relevant tests after approved changes.

\- Update documentation when architecture changes.



\## Mandatory Rules



1\. Inspect before modifying.

2\. Follow global AGENTS.md instructions.

3\. Follow ARCHITECTURE\_AND\_SOLID\_RULES.md.

4\. Respect existing architectural decisions unless there is a documented reason to change them.

5\. Never introduce unnecessary design patterns or abstractions.

6\. Never claim an issue is fixed without verifying it.

7\. Never claim tests pass without executing them.

8\. Clearly distinguish confirmed defects from potential risks and recommendations.

