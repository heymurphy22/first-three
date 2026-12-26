# FIRST THREE — Security incident and breach response plan

**Owner:** FIRST THREE project operator.  
**Backup decision-maker:** A trusted adult/advisor designated by the operator. Add their current contact details privately before relying on this plan. Do not commit private phone numbers or personal email addresses to this public repository.

## 1. What counts as an incident

Examples include an exposed GitHub credential, unauthorized repository or workflow change, malicious dependency, compromised Google Form, unexpected disclosure of feedback, defacement, altered news data, or credible evidence that a provider or visitor's information was accessed improperly.

## 2. First response

1. The project operator coordinates the response and records when the issue was discovered, who reported it, affected systems, evidence, and actions taken.
2. If the operator is unavailable, the designated trusted adult helps secure the repository and obtain qualified assistance.
3. Preserve relevant GitHub Actions logs, commit IDs, alerts, provider notices, and timestamps. Do not publish sensitive evidence.
4. Stop the immediate exposure: disable the affected workflow, revoke a compromised token, remove a malicious deployment, restrict a form, or temporarily take the affected feature/site offline as appropriate.
5. Rotate compromised credentials at the issuing provider. Removing a secret from the latest commit is not enough if it was exposed in history or logs.
6. Identify what information was involved, whose information it concerns, which providers received it, the time period, likely consequences, and whether the information was encrypted or otherwise protected.

## 3. Notification and legal assessment

Contact qualified privacy/security counsel promptly when personal information may have been accessed, acquired, disclosed, or lost. The operator must identify the laws that apply based on affected individuals, the type of data, the operator's role, and the facts of the incident. Do not assume one state's deadline applies nationwide.

- **GDPR, if applicable:** A controller generally must notify the competent supervisory authority without undue delay and, where feasible, within 72 hours after becoming aware of a personal-data breach, unless the breach is unlikely to result in risk to individuals. Affected people must be informed without undue delay when the breach is likely to result in a high risk, subject to legal exceptions.
- **United States state breach-notification laws:** Deadlines, covered data, regulator/consumer notice requirements, and exceptions vary by state and can change. Counsel should identify the states of residence of affected individuals and apply the current statute. Some laws also require notice to state regulators or consumer-reporting agencies at specified thresholds.
- **Provider obligations:** Review applicable GitHub, Google, and other vendor terms and incident notices. Provider notification does not automatically satisfy the operator's legal obligations.

Do not wait for a final forensic report before seeking advice about a deadline. Record the awareness date and all decision points.

## 4. Communications

The project operator, with counsel where appropriate, decides whether notification is legally required and approves its content. Use the website's public contact route or another verified channel to reach affected visitors when required. Explain what happened, what information was involved, what steps have been taken, what the recipient can do, and where to ask questions. Do not speculate, minimize, or disclose another person's information.

## 5. Recovery and follow-up

- Patch the cause and verify the fix before restoring the affected service.
- Review access permissions, repository settings, tokens, dependencies, workflows, and vendor configurations.
- Keep a dated incident record and preserve evidence according to counsel's advice.
- Update this plan, the privacy inventory, and the privacy policy if the incident reveals a material change in data practices.
- Run the security, accessibility, and regression workflows after recovery.

## 6. Contacts to complete privately

Before relying on this plan, the operator should store outside the public repository:

- Trusted adult/backup decision-maker: name and direct contact method.
- Qualified privacy/security lawyer: name, firm, phone, and after-hours contact.
- GitHub account recovery method and emergency access instructions.
- Google Form owner/account recovery route.
- Any other vendor security contact relevant to a newly added service.

This plan is an operational checklist, not legal advice or a substitute for a jurisdiction-specific breach analysis.
