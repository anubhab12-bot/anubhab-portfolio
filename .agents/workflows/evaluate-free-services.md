\# Free Services Evaluation Workflow



\## Objective

Identify the best free or low-cost infrastructure, hosting, database, API and domain options for the current project.



The goal is to minimize infrastructure costs without compromising security, reliability, maintainability or future scalability.



\## 1. Primary Reference Repository



Use this GitHub repository as the primary discovery catalogue:



https://github.com/ripienaar/free-for-dev



Local repository location:



`%USERPROFILE%\\.gemini\\standards\\free-for-dev`



Read its latest available README.md before evaluating services.



IMPORTANT:

\- Treat this repository as a discovery catalogue, not proof that a service is currently free.

\- Verify all important pricing and limitations against official provider documentation.

\- Do not assume that a free tier will remain free indefinitely.



\## 2. Understand Project Requirements



Before recommending infrastructure, inspect the project and identify:



\- Frontend framework.

\- Backend framework.

\- Database technology.

\- Expected number of users.

\- Expected monthly traffic.

\- Storage requirements.

\- API request volume.

\- Background job requirements.

\- Authentication requirements.

\- Geographic deployment requirements.

\- Security and availability requirements.

\- Expected future scalability.



Do not recommend infrastructure without understanding the application's requirements.



\## 3. Evaluate Infrastructure Categories



Evaluate relevant providers in the following categories.



\### A. Frontend Hosting

Consider:

\- Static website hosting.

\- SPA hosting.

\- SSR hosting.

\- Custom domain support.

\- CDN availability.

\- Build and deployment limits.



\### B. Backend Hosting

Consider:

\- Node.js hosting.

\- NestJS hosting.

\- Python hosting.

\- Django hosting.

\- FastAPI hosting.

\- Docker support.

\- CPU and RAM limits.

\- Application sleep and cold starts.

\- Bandwidth restrictions.



\### C. Database Hosting

Consider:

\- PostgreSQL.

\- MongoDB.

\- MySQL.

\- Managed database services.

\- Storage limits.

\- Connection limits.

\- Backup availability.

\- Data retention.

\- Network access restrictions.



\### D. Cache and Messaging

Evaluate when required:

\- Redis.

\- RabbitMQ.

\- Kafka.

\- Managed queues.

\- Background job processing.



Do not introduce these services if the project does not need them.



\### E. Storage

Evaluate:

\- Object storage.

\- Image storage.

\- File uploads.

\- Backup storage.

\- Bandwidth and retrieval costs.



\### F. AI and API Services

Evaluate:

\- Free AI API tiers.

\- Embedding APIs.

\- LLM inference services.

\- Vector databases.

\- Speech-to-text.

\- Text-to-speech.

\- OCR.

\- External APIs.



Clearly identify rate limits, model restrictions and usage quotas.



\### G. CI/CD and Developer Tools

Evaluate:

\- GitHub Actions.

\- Build pipelines.

\- Automated testing.

\- Container registries.

\- Monitoring.

\- Error tracking.

\- Logging.



\### H. Domain and DNS

Evaluate:

\- Custom domain registration.

\- Renewal pricing.

\- DNS hosting.

\- SSL certificates.

\- Provider-issued subdomains.

\- Domain transfer costs.



IMPORTANT:

Free hosting does not mean free custom domain registration.



Never purchase a domain or modify DNS records without explicit user approval.



\## 4. Verify Free Tier Conditions



For every shortlisted service, verify:



1\. Is it permanently free or a limited trial?

2\. What are the monthly usage limits?

3\. What are the CPU and RAM limits?

4\. What are the storage limits?

5\. What are the bandwidth limits?

6\. Does the service require a credit card?

7\. Are there inactivity or sleep restrictions?

8\. What happens after the free quota is exceeded?

9\. Are automatic charges possible?

10\. Is commercial usage permitted?

11\. Are backups included?

12\. Are there geographic restrictions?



Use official provider pricing pages and documentation.



Never invent prices, quotas or free-tier availability.



\## 5. Cost Comparison



Create a comparison table:



| Provider | Category | Free Allowance | Limitations | Paid Cost | Official Pricing URL |

|---|---|---|---|---|---|



For every shortlisted option:

\- Identify free allowances.

\- Identify usage restrictions.

\- Estimate expected monthly cost.

\- Highlight possible overage charges.

\- Identify hidden costs.

\- Include official pricing documentation.



If pricing is unclear, explicitly mark it as unverified.



\## 6. Architecture Compatibility



Check whether the proposed infrastructure supports the project's architecture.



For example:

\- Can the backend run using Docker?

\- Does the provider support the required Node.js or Python version?

\- Can the frontend communicate securely with the backend?

\- Can the backend connect to the managed database?

\- Are private networking and environment variables supported?

\- Does the service support background workers?

\- Can the application scale when traffic increases?



Avoid recommending incompatible combinations.



\## 7. Security and Reliability



Evaluate:

\- HTTPS support.

\- Secret management.

\- Database access restrictions.

\- Authentication integrations.

\- Backup policies.

\- Data retention.

\- Monitoring.

\- Provider reliability.

\- Vendor lock-in.

\- Migration possibilities.



Never expose API keys, passwords or credentials.



\## 8. Final Recommendation



Provide three possible infrastructure plans when practical:



\### Option A: Zero-Cost Development

Best for prototypes, learning and development.



\### Option B: Low-Cost Production

Best for launching a real application with controlled spending.



\### Option C: Scalable Architecture

Best for future traffic growth and production reliability.



For each option explain:

\- Provider selection.

\- Architecture compatibility.

\- Estimated monthly cost.

\- Free-tier limitations.

\- Security considerations.

\- Migration strategy.



Do not describe a plan as zero-cost unless every required component has been verified as free for the intended usage.



\## 9. Approval and Implementation



Before creating accounts, configuring external services or deploying:



1\. Present the comparison report.

2\. Explain expected costs.

3\. Highlight billing risks.

4\. Explain technical trade-offs.

5\. Obtain user approval.



Do not purchase subscriptions, register domains, enter payment information or change DNS records without explicit approval.



\## 10. Documentation



Save the final evaluation in:



`docs/FREE\_TIER\_EVALUATION.md`



Include:

\- Evaluation date.

\- Project requirements.

\- Shortlisted providers.

\- Official pricing links.

\- Free-tier limits.

\- Cost estimates.

\- Recommended infrastructure.

\- Known risks.

\- Approval status.



\## Mandatory Rules



1\. Always inspect project requirements first.

2\. Use free-for-dev as a discovery catalogue.

3\. Verify pricing using official provider sources.

4\. Never invent free services or pricing.

5\. Distinguish free tiers, trials and promotional credits.

6\. Consider production reliability, not just price.

7\. Never expose secrets.

8\. Never purchase or configure paid services without approval.

9\. Prefer simple infrastructure over unnecessary distributed systems.

10\. Document the final recommendation.

