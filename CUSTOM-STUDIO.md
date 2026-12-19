# Manglam custom furniture studio

Open customise.html. With ANTHROPIC_API_KEY configured, the conversation uses Claude to discuss furniture, understand image references and update the structured brief. See CLAUDE-SETUP.md. Without a key, guided prompts collect the brief. Written drafts are saved in this browser. Images stay in memory until submitted and must be reattached after refresh.

Submission saves the requirements, contact details and up to 3 JPG, PNG or WebP references to private-data/custom-briefs/<submission-id> on this server. It returns an MF-CUSTOM reference. This directory is not served publicly. No email, WhatsApp notification or remote CRM is configured. The store operator must review saved briefs locally.

Before production use connect the store notification workflow and authenticated review interface, deploy over HTTPS, and add rate limits and retention rules. Customisation, feasibility, pricing and timeline are confirmed by the store.
