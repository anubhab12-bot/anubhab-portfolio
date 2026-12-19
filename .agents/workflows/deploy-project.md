\# Deployment Workflow



\## Objective

Prepare, configure, validate and deploy the application using a secure, reliable and cost-effective CI/CD process.



Follow the global AGENTS.md instructions and all architecture standards defined in the antigravity-commands repository.



\## 1. Pre-Deployment Inspection



Before deployment:



\- Inspect the complete project structure.

\- Read README.md and ARCHITECTURE.md.

\- Review package dependencies.

\- Identify frontend and backend applications.

\- Identify database and external integrations.

\- Inspect Docker configuration, if available.

\- Review environment variables.

\- Inspect existing CI/CD workflows.

\- Identify deployment dependencies.



Do not assume the project is ready for deployment.



\## 2. Environment Strategy



Maintain four separate environments:



\### DEV

\- Used for active development.

\- Integrates changes from feature branches.

\- Allows frequent deployments.

\- Uses development database and credentials.



\### TEST

\- Used for automated and integration testing.

\- Deploy only validated changes from DEV.

\- Run unit, integration and API tests.



\### UAT

\- Used for user acceptance testing.

\- Deploy approved changes from TEST.

\- Validate business workflows.

\- Obtain stakeholder acceptance.



\### RELEASE

\- Production environment.

\- Deploy only approved and tested releases.

\- Use production-grade configuration.

\- Protect production credentials.

\- Maintain rollback capability.



Never reuse production secrets in development or testing environments.



\## 3. Git Branch Strategy



Follow the repository branching strategy:



\- dev

\- test

\- uat

\- release



Promotion flow:



feature branch → dev → test → uat → release



Rules:

\- Create feature branches from dev.

\- Use Pull Requests for branch promotion.

\- Require relevant CI checks to pass.

\- Protect release from direct pushes.

\- Require approval before production releases.

\- Use meaningful release tags.

\- Do not bypass branch protection.



\## 4. CI/CD Pipeline



Use GitHub Actions where appropriate.



Prepare pipelines for:



\### Continuous Integration

\- Install dependencies.

\- Run linting.

\- Run type checking.

\- Execute unit tests.

\- Execute integration tests.

\- Build frontend.

\- Build backend.

\- Perform security checks.



\### Continuous Deployment

\- Deploy DEV after approved integration.

\- Deploy TEST after required validation.

\- Deploy UAT after successful TEST promotion.

\- Deploy RELEASE only after explicit production approval.



Ensure failed CI checks prevent deployment.



Use separate GitHub environments and credentials for each deployment environment.



\## 5. Infrastructure Selection



Read:



https://github.com/ripienaar/free-for-dev



Evaluate suitable providers for:



\- Frontend hosting.

\- Backend hosting.

\- Database hosting.

\- Object storage.

\- CDN.

\- Authentication.

\- Monitoring.

\- Logging.

\- Background workers.



Verify current pricing, limits and provider documentation.



Prefer free or low-cost options where practical, but never compromise essential security or reliability.



\## 6. Docker and Containerization



Where appropriate:



\- Create production-ready Dockerfiles.

\- Use multi-stage builds.

\- Use lightweight base images.

\- Avoid running containers as root.

\- Configure health checks.

\- Avoid embedding secrets in images.

\- Pin important dependency versions.

\- Optimize image size.



Use Docker Compose for local development when it improves consistency.



Do not introduce Docker unnecessarily if the deployment platform handles the application directly.



\## 7. Environment Variables and Secrets



Maintain:



\- .env.example

\- Environment-specific configuration documentation.

\- Secure deployment secrets.

\- Separate credentials for each environment.



Rules:

\- Never commit .env files containing secrets.

\- Never hardcode passwords, tokens or API keys.

\- Never print secret values in logs.

\- Validate required environment variables at startup.

\- Use GitHub Secrets or the deployment provider's secret manager.



\## 8. Database Deployment



Before deploying database changes:



\- Review schema changes.

\- Validate migrations.

\- Check backward compatibility.

\- Plan database backups.

\- Verify connection security.

\- Confirm database access restrictions.

\- Test migrations in a non-production environment.



Never execute destructive production migrations without explicit approval and a recovery plan.



\## 9. Domain and DNS Configuration



Evaluate:



\- Custom domain availability.

\- Domain registration cost.

\- Renewal cost.

\- DNS provider.

\- SSL certificate support.

\- HTTPS redirection.

\- Provider-issued subdomain alternatives.



For development, prefer provider-issued subdomains when appropriate.



For production, present custom domain options and their total costs.



IMPORTANT:

\- Do not purchase domains without explicit approval.

\- Do not modify DNS records without explicit approval.

\- Do not change existing production domains without explicit approval.

\- Never assume a custom domain is free.



\## 10. Security Checklist



Before deployment verify:



\- HTTPS enabled.

\- Secure environment variables.

\- Authentication and authorization.

\- CORS configuration.

\- Input validation.

\- Database access restrictions.

\- Rate limiting where required.

\- Dependency vulnerability checks.

\- No exposed secrets.

\- Appropriate logging.

\- Production debug mode disabled.



\## 11. Monitoring and Reliability



Configure appropriate:



\- Application logs.

\- Error tracking.

\- Health endpoints.

\- Uptime monitoring.

\- Database monitoring.

\- Resource monitoring.

\- Alerting.



Define a rollback procedure for failed deployments.



\## 12. Deployment Approval



Before deployment, present:



1\. Deployment architecture.

2\. Hosting provider.

3\. Environment configuration.

4\. Estimated infrastructure costs.

5\. Domain and DNS plan.

6\. Security considerations.

7\. Deployment risks.

8\. Rollback strategy.



Obtain explicit approval before production deployment or any action that incurs charges or changes external infrastructure.



\## 13. Post-Deployment Verification



After an approved deployment, verify:



\- Frontend loads successfully.

\- Backend health endpoint responds.

\- API endpoints work.

\- Database connectivity works.

\- Authentication works.

\- HTTPS certificate is valid.

\- Domain resolves correctly.

\- Environment variables are configured.

\- Logs contain no unexpected errors.

\- Critical user workflows function correctly.



Report actual verification results. Never claim successful deployment without evidence.



\## 14. Documentation



Maintain:



\- docs/ARCHITECTURE.md

\- docs/DEPLOYMENT.md

\- docs/FREE\_TIER\_EVALUATION.md

\- docs/ENVIRONMENT\_SETUP.md

\- docs/ROLLBACK.md

\- README.md



Document deployment commands, environment requirements and recovery steps.



\## 15. Final Deployment Report



Provide:



\- Deployment status.

\- Hosting provider.

\- Frontend URL.

\- Backend URL.

\- API health status.

\- Database status.

\- Domain configuration.

\- SSL status.

\- CI/CD pipeline status.

\- Infrastructure cost estimate.

\- Known limitations.

\- Rollback instructions.



Never include passwords, tokens or other secrets in the report.



\## Mandatory Rules



1\. Inspect before deployment.

2\. Follow global AGENTS.md instructions.

3\. Follow architecture and SOLID standards.

4\. Maintain DEV → TEST → UAT → RELEASE.

5\. Never bypass required CI checks.

6\. Never commit secrets.

7\. Never deploy unapproved production changes.

8\. Never purchase services or domains without approval.

9\. Never modify DNS without approval.

10\. Always verify deployment results.

11\. Always maintain a rollback strategy.

12\. Document important infrastructure and deployment decisions.

