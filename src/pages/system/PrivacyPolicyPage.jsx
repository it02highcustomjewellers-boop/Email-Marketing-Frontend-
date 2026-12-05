import { ShieldCheck } from "lucide-react";

const sections = [
  {
    "title": "1. Scope of This Privacy Policy",
    "blocks": [
      "This Privacy Policy applies to information processed through:",
      "The HighCustomAI website.",
      "The HighCustomAI CRM platform.",
      "HighCustomAI user accounts.",
      "Google OAuth authentication.",
      "Gmail integration.",
      "Email-sending functionality.",
      "CRM contact and communication functionality.",
      "Other features and services made available through HighCustomAI.",
      "This Privacy Policy applies to information relating to HighCustomAI users and, where applicable, information relating to recipients of emails sent through the HighCustomAI platform."
    ]
  },
  {
    "title": "2. Information We Collect",
    "blocks": [
      "HighCustomAI collects and processes only the information reasonably necessary to provide the services and functionality requested by users.",
      "Depending on the features you use, we may collect or process the following categories of information.",
      "Account Information",
      "This may include:",
      "Name.",
      "Email address.",
      "Company or organization information.",
      "Account information.",
      "Authentication information.",
      "Account preferences.",
      "Subscription or billing information, where applicable.",
      "CRM Information",
      "When users use HighCustomAI's CRM functionality, the platform may process information entered by the user, including:",
      "Customer names.",
      "Prospect names.",
      "Business contact information.",
      "Email addresses.",
      "Company information.",
      "Communication records.",
      "CRM notes.",
      "Sales-related information.",
      "Other information voluntarily entered by the user.",
      "Users are responsible for ensuring that information entered into the CRM is collected, used, and processed lawfully."
    ]
  },
  {
    "title": "3. How We Use Google Data",
    "blocks": [
      "HighCustomAI uses information obtained through Google APIs only to provide the Google-related functionality that you explicitly authorize.",
      "For the Gmail integration, Google-authorized access is used to:",
      "Send emails through your connected Gmail account.",
      "Identify replies to campaign emails and update the related campaign activity.",
      "Create or apply labels to campaign-related messages where the feature requires it.",
      "Support email communication and automation workflows initiated or configured by you.",
      "Perform the specific Gmail functionality for which you have granted permission.",
      "HighCustomAI does not use Google user data for purposes unrelated to the functionality you have authorized.",
      "HighCustomAI's access to and use of information received from Google APIs is subject to the Google API Services User Data Policy, including its Limited Use requirements.",
      "HighCustomAI requests only the minimum permissions necessary to provide the relevant functionality and does not intentionally access or collect Google data beyond the scope of the permissions required for that functionality."
    ]
  },
  {
    "title": "4. Why Gmail Access Is Required",
    "blocks": [
      "The Gmail permission requested by HighCustomAI is necessary because the platform allows an authenticated user to send business emails, identify replies to those campaign emails, and organize campaign-related messages through the user's connected Gmail account.",
      "The requested Gmail permission enables HighCustomAI to perform the authorized email-sending, campaign reply-tracking, and campaign-message labeling operations on behalf of the user.",
      "Without the required Gmail permission, HighCustomAI cannot provide these Gmail-connected campaign features.",
      "HighCustomAI requests Gmail mailbox access only where it is needed for these specific campaign features.",
      "🔐 HighCustomAI follows the principle of least privilege and requests only the permissions necessary to provide the functionality offered by the application."
    ]
  },
  {
    "title": "5. Gmail Data We Access",
    "blocks": [
      "For Gmail campaign functionality, HighCustomAI may process information necessary to send authorized emails, identify campaign replies, and organize campaign-related messages.",
      "This may include:",
      "The user's authorized Gmail account identifier.",
      "Recipient email addresses.",
      "Email subjects.",
      "Email body content.",
      "Email attachments or files explicitly selected by the user for sending, where applicable.",
      "Sending information necessary to complete the email transmission.",
      "Message and thread information needed to identify replies to campaign emails.",
      "Label information needed to organize campaign-related messages.",
      "HighCustomAI does not request Gmail permissions for functionality unrelated to the services provided by the application.",
      "HighCustomAI does not use the Gmail integration to obtain unrelated access to the user's mailbox."
    ]
  },
  {
    "title": "6. Limits on Gmail Data Access",
    "blocks": [
      "HighCustomAI uses Gmail access only for the campaign features described in this policy.",
      "Delete Gmail messages.",
      "Read unrelated Gmail messages.",
      "Access unrelated mailbox information.",
      "Use Gmail data for advertising, sale, or generalized AI or machine-learning training.",
      "HighCustomAI requests only the permissions required for the features actually provided by the application."
    ]
  },
  {
    "title": "7. How We Use Google User Data",
    "blocks": [
      "Information received through Google APIs is used only to provide functionality requested and authorized by the user.",
      "For the Gmail integration, Google user data may be used to:",
      "Connect the user's authorized Gmail account to HighCustomAI.",
      "Send emails through the user's connected Gmail account.",
      "Identify replies to campaign emails and update the related campaign activity.",
      "Create or apply labels to campaign-related messages where needed for the user-requested campaign workflow.",
      "Support authorized CRM business communication workflows.",
      "Complete the email-sending functionality requested by the user.",
      "HighCustomAI does not use Google user data for advertising.",
      "HighCustomAI does not sell Google user data.",
      "HighCustomAI does not use Google user data for purposes unrelated to the functionality authorized by the user."
    ]
  },
  {
    "title": "8. Google API Services User Data Policy",
    "blocks": [
      "HighCustomAI's access to and use of information received through Google APIs complies with the Google API Services User Data Policy, including applicable Limited Use requirements.",
      "HighCustomAI follows the principle of least privilege when requesting Google API permissions.",
      "HighCustomAI requests only the permissions necessary to provide the functionality described in this Privacy Policy.",
      "HighCustomAI does not request access to Google user data that is unrelated to the functionality provided by the application.",
      "Google user data is used only to provide the functionality requested and authorized by the user."
    ]
  },
  {
    "title": "9. No Advertising or Sale of Google Data",
    "blocks": [
      "HighCustomAI does not:",
      "Sell Google user data.",
      "Rent Google user data.",
      "Use Google user data for advertising.",
      "Use Google user data for targeted advertising.",
      "Use Google user data for unrelated commercial purposes.",
      "HighCustomAI's revenue model does not depend on selling Google user data."
    ]
  },
  {
    "title": "10. AI and Machine Learning",
    "blocks": [
      "HighCustomAI does not use Google Workspace or Gmail user data to:",
      "Train generalized artificial intelligence models.",
      "Train generalized machine-learning models.",
      "Develop generalized AI models.",
      "Improve generalized AI models.",
      "Improve generalized machine-learning models.",
      "HighCustomAI does not transfer Google Workspace or Gmail user data to third-party AI or machine-learning providers for the purpose of training or improving generalized AI or machine-learning models.",
      "HighCustomAI does not use Gmail data to create generalized AI or machine-learning products."
    ]
  },
  {
    "title": "11. Third-Party AI Services",
    "blocks": [
      "HighCustomAI does not use OpenAI, Google Gemini, Anthropic Claude, or other third-party AI or machine-learning providers to process Google Workspace or Gmail user data for generalized model training.",
      "Google user data obtained through Google APIs is not transferred to third-party AI or machine-learning services for generalized model training or improvement."
    ]
  },
  {
    "title": "12. Email Communication",
    "blocks": [
      "When a user sends an email through HighCustomAI, the platform may process information necessary to complete the requested communication.",
      "This may include:",
      "Sender email address.",
      "Recipient email address.",
      "Email subject.",
      "Email body.",
      "Attachments explicitly selected by the user for sending.",
      "Date and time of transmission.",
      "Email delivery or transmission status.",
      "This information is processed only for providing the email communication functionality requested by the user and for associated operational purposes."
    ]
  },
  {
    "title": "13. Email Content",
    "blocks": [
      "HighCustomAI may temporarily process email content when technically necessary to prepare, transmit, or otherwise complete an authorized email.",
      "Email content is not used for advertising or unrelated purposes.",
      "HighCustomAI does not use email content received through the Gmail integration to train generalized AI or machine-learning models.",
      "Where email information is stored as part of an explicitly provided CRM feature, that information may be retained for the period reasonably necessary to provide the applicable feature."
    ]
  },
  {
    "title": "14. CRM Communication Records",
    "blocks": [
      "Where the CRM provides communication history or activity records, HighCustomAI may store information necessary to display, maintain, or manage those records.",
      "Such information may include:",
      "Recipient email address.",
      "Sender email address.",
      "Email subject.",
      "Date and time.",
      "Communication status.",
      "CRM contact information.",
      "Other information generated through the user's use of the CRM.",
      "HighCustomAI stores such information only for legitimate operational purposes associated with providing the CRM service."
    ]
  },
  {
    "title": "15. Data Controller and Data Processor Roles",
    "blocks": [
      "Depending on the nature of the service and the relationship with the customer, HighCustomAI may act as either a Data Controller or Data Processor.",
      "HighCustomAI as Data Controller",
      "HighCustomAI may act as a Data Controller for information relating to:",
      "User accounts.",
      "Account administration.",
      "Authentication.",
      "Billing.",
      "Customer support.",
      "Website operation.",
      "Security and fraud prevention.",
      "HighCustomAI as Data Processor",
      "When a business uses HighCustomAI to manage its customers, leads, contacts, or business communications, HighCustomAI may process such information on behalf of that business.",
      "In those circumstances, the business customer may determine:",
      "What information is entered into the CRM.",
      "Why the information is processed.",
      "Which customers or prospects are contacted.",
      "What communications are sent.",
      "How the information is used.",
      "HighCustomAI processes such information according to the customer's instructions and applicable data protection requirements."
    ]
  },
  {
    "title": "16. Business Customer Responsibilities",
    "blocks": [
      "Businesses using HighCustomAI are responsible for ensuring that their use of the platform complies with applicable privacy and data protection laws.",
      "This includes, where applicable:",
      "Having a lawful basis for processing personal information.",
      "Providing appropriate privacy notices.",
      "Obtaining consent where required.",
      "Respecting marketing and communication preferences.",
      "Responding to applicable data-subject requests.",
      "Ensuring that contact information is collected and processed lawfully.",
      "HighCustomAI provides technical functionality but does not determine the legal basis for a customer's individual business communications."
    ]
  },
  {
    "title": "17. Recipient Privacy",
    "blocks": [
      "If you receive an email sent through HighCustomAI, the business or individual who sent the email may be responsible for determining the purpose and legal basis for the communication.",
      "The sender may determine:",
      "Why your email address was collected.",
      "Why the email was sent.",
      "What information is included in the communication.",
      "How the communication is used.",
      "How long the sender retains your information.",
      "Where HighCustomAI acts only as a processor for the sender, the sender or business customer remains responsible for applicable data-controller obligations.",
      "Recipients may contact the sender or organization responsible for the communication regarding their applicable privacy rights.",
      "HighCustomAI may assist its business customers with applicable privacy requests where required by law or contractual arrangements."
    ]
  },
  {
    "title": "18. Data Security",
    "blocks": [
      "HighCustomAI implements reasonable technical and organizational measures designed to protect personal information and Google user data.",
      "These measures may include:",
      "Encryption of data in transit using TLS.",
      "Secure authentication.",
      "Access controls.",
      "Restricted access to application data.",
      "Secure handling of OAuth credentials and tokens.",
      "Protection of application infrastructure.",
      "Security monitoring.",
      "Regular maintenance and security reviews.",
      "Access to personal information is limited to authorized personnel or service providers who require access for legitimate business or technical purposes.",
      "Although no online system can guarantee absolute security, HighCustomAI continuously works to maintain and improve its security practices."
    ]
  },
  {
    "title": "19. OAuth Token Security",
    "blocks": [
      "Where OAuth tokens are required to maintain an authorized Google connection, HighCustomAI stores and handles those tokens using appropriate security controls.",
      "OAuth tokens are used only to maintain the authorized integration and provide functionality approved by the user.",
      "HighCustomAI does not sell or disclose OAuth tokens for advertising or unrelated purposes."
    ]
  },
  {
    "title": "20. Third-Party Service Providers",
    "blocks": [
      "HighCustomAI may use third-party infrastructure and service providers that are necessary to operate and maintain the application.",
      "Depending on the actual infrastructure used, these providers may include services for:",
      "Cloud hosting.",
      "Database infrastructure.",
      "Authentication.",
      "Security.",
      "Application infrastructure.",
      "Email delivery.",
      "Customer support.",
      "Payment processing.",
      "Third-party providers may process information only as necessary to provide their services to HighCustomAI or as otherwise permitted by applicable law.",
      "HighCustomAI does not authorize third-party service providers to use Google user data for advertising or generalized AI/ML model training."
    ]
  },
  {
    "title": "21. International Data Transfers",
    "blocks": [
      "HighCustomAI may use service providers located in countries outside the country where a user is located.",
      "Where personal information is transferred internationally, HighCustomAI will use appropriate safeguards required by applicable data protection laws.",
      "Depending on the circumstances, these safeguards may include:",
      "Adequacy decisions.",
      "Standard Contractual Clauses.",
      "Appropriate contractual protections.",
      "Other legally recognized transfer mechanisms."
    ]
  },
  {
    "title": "22. Data Retention",
    "blocks": [
      "HighCustomAI retains information only for as long as reasonably necessary to:",
      "Provide the requested services.",
      "Maintain the CRM.",
      "Complete authorized email communications.",
      "Maintain account functionality.",
      "Provide customer support.",
      "Maintain security.",
      "Prevent fraud and abuse.",
      "Comply with legal obligations.",
      "Resolve disputes.",
      "Enforce applicable agreements.",
      "Retention periods may vary depending on the type of information and the functionality being used.",
      "When information is no longer required, HighCustomAI will delete or anonymize it where reasonably appropriate, subject to legal or legitimate operational requirements."
    ]
  },
  {
    "title": "23. Google Data Retention",
    "blocks": [
      "HighCustomAI does not retain Gmail data longer than reasonably necessary to provide the authorized functionality.",
      "Where information is required to complete an email transmission, it may be processed for the period necessary to perform that operation.",
      "Where a user explicitly uses a CRM feature that stores communication history, information required for that feature may be retained for the applicable operational period.",
      "HighCustomAI does not retain Google user data for advertising or unrelated purposes."
    ]
  },
  {
    "title": "24. User Control and Google Access Revocation",
    "blocks": [
      "Users remain in control of their Google account permissions.",
      "Users may revoke HighCustomAI's access to their Google account at any time through their Google Account security settings.",
      "After Google access is revoked, HighCustomAI will no longer be able to access Google data through the revoked authorization.",
      "Revoking Google access does not automatically delete information previously stored in the HighCustomAI account.",
      "Users may separately request deletion of applicable HighCustomAI account information."
    ]
  },
  {
    "title": "25. Data Deletion",
    "blocks": [
      "Users may request deletion of their HighCustomAI account and applicable personal information.",
      "A deletion request may be submitted using the contact details provided in this Privacy Policy.",
      "Upon receiving a valid deletion request, HighCustomAI will delete applicable information within a reasonable period, subject to:",
      "Applicable legal obligations.",
      "Security requirements.",
      "Fraud prevention.",
      "Dispute resolution.",
      "Contractual requirements.",
      "Information that must legally be retained.",
      "Users who no longer want HighCustomAI to access their Gmail account should also revoke the Google authorization through their Google Account settings."
    ]
  },
  {
    "title": "26. GDPR Rights",
    "blocks": [
      "Where GDPR applies, individuals may have the following rights:",
      "Right of Access",
      "You may request a copy of personal information held about you.",
      "Right to Rectification",
      "You may request correction of inaccurate or incomplete information.",
      "Right to Erasure",
      "You may request deletion of your personal information where applicable.",
      "Right to Restriction",
      "You may request restriction of processing in certain circumstances.",
      "Right to Data Portability",
      "Where applicable, you may request your information in a structured, commonly used, and machine-readable format.",
      "Right to Object",
      "You may object to certain processing activities where permitted by applicable law.",
      "Right to Withdraw Consent",
      "Where processing is based on consent, you may withdraw your consent at any time. Withdrawal of consent does not affect processing that occurred lawfully before withdrawal."
    ]
  },
  {
    "title": "27. Exercising Your Privacy Rights",
    "blocks": [
      "To exercise applicable privacy rights, request deletion, request access to information, or raise a privacy concern, please contact HighCustomAI using the contact details provided below.",
      "We may request information necessary to verify your identity before fulfilling certain requests.",
      "HighCustomAI will process valid requests in accordance with applicable data protection laws.",
      "Where HighCustomAI acts as a Data Processor on behalf of a business customer, the relevant business customer may be the appropriate Data Controller responsible for responding to the request.",
      "In such circumstances, HighCustomAI may assist the business customer as required by applicable law and contractual arrangements."
    ]
  },
  {
    "title": "28. Cookies",
    "blocks": [
      "HighCustomAI may use cookies and similar technologies for purposes such as:",
      "Authentication.",
      "Security.",
      "Website functionality.",
      "User preferences.",
      "Performance.",
      "Service improvement.",
      "Where required by applicable law, non-essential cookies will be used only after obtaining appropriate consent."
    ]
  },
  {
    "title": "29. Children's Privacy",
    "blocks": [
      "HighCustomAI is intended primarily for business and professional use.",
      "HighCustomAI does not knowingly collect personal information from children in violation of applicable law.",
      "If you believe that a child has provided personal information to HighCustomAI in circumstances where such collection was not permitted, please contact us."
    ]
  },
  {
    "title": "30. Security Incidents",
    "blocks": [
      "HighCustomAI maintains procedures designed to identify, investigate, and respond to security incidents.",
      "Where required by applicable law, HighCustomAI will notify relevant customers, authorities, or affected individuals regarding a personal data breach within the legally required timeframe.",
      "Where HighCustomAI acts as a Data Processor, it will notify the relevant business customer in accordance with applicable legal and contractual requirements."
    ]
  },
  {
    "title": "31. Legal Basis for Processing",
    "blocks": [
      "Where GDPR or another applicable data protection law applies, HighCustomAI may process personal information based on:",
      "Performance of a contract.",
      "Steps taken at the request of the user before entering into a contract.",
      "Compliance with a legal obligation.",
      "Legitimate interests, where permitted by law.",
      "Consent, where required.",
      "The applicable legal basis depends on the nature and purpose of the processing."
    ]
  },
  {
    "title": "32. Changes to This Privacy Policy",
    "blocks": [
      "HighCustomAI may update this Privacy Policy from time to time to reflect:",
      "Changes to the service.",
      "New features.",
      "Changes in technology.",
      "Changes in data-processing practices.",
      "Changes in applicable laws.",
      "Security improvements.",
      "When material changes are made, the updated Privacy Policy will be published on this page and the \"Last Updated\" date will be revised."
    ]
  },
  {
    "title": "33. Contact Information",
    "blocks": [
      "For questions regarding this Privacy Policy, Google account access, Gmail data, data deletion, GDPR rights, or other privacy concerns, please contact HighCustomAI.",
      "Website",
      "https://highcustomai.com/",
      "Privacy Email",
      "INSERT YOUR PRIVACY EMAIL",
      "Security Email",
      "INSERT YOUR SECURITY EMAIL",
      "Data Protection Officer",
      "INSERT DPO DETAILS IF APPLICABLE",
      "HighCustomAI will respond to applicable privacy requests within the timeframe required by applicable law."
    ]
  },
  {
    "title": "34. Google API Limited Use Disclosure",
    "blocks": [
      "HighCustomAI's use and transfer of information received from Google APIs adheres to the Google API Services User Data Policy, including applicable Limited Use requirements.",
      "HighCustomAI requests only the minimum Google API permissions necessary to provide the application's authorized functionality.",
      "For Gmail functionality, the requested permission is used to allow the authenticated user to send emails through their connected Gmail account.",
      "HighCustomAI does not:",
      "Use Google user data for advertising.",
      "Sell Google user data.",
      "Use Google Workspace or Gmail user data to train generalized AI or machine-learning models.",
      "Use Google Workspace or Gmail user data to develop generalized AI or machine-learning models.",
      "Use Google Workspace or Gmail user data to improve generalized AI or machine-learning models.",
      "Transfer Google Workspace or Gmail user data to third-party AI or machine-learning providers for generalized model training or improvement.",
      "Users can revoke HighCustomAI's access to their Google account at any time through their Google Account settings."
    ]
  },
  {
    "title": "35. Our Privacy Principles",
    "blocks": [
      "HighCustomAI follows these principles when processing personal information:",
      "Data Minimization",
      "We request and process only the information necessary for the functionality provided.",
      "Purpose Limitation",
      "Information is used only for legitimate and disclosed purposes.",
      "Least Privilege",
      "Google API permissions are limited to the functionality that requires them.",
      "Security",
      "We use reasonable technical and organizational safeguards to protect information.",
      "Transparency",
      "We explain how information is collected and processed.",
      "User Control",
      "Users can revoke Google authorization and request applicable data deletion.",
      "Responsible Processing",
      "We process personal information in accordance with applicable privacy and data protection requirements."
    ]
  }
];

export function PrivacyPolicyPage() {
  return (
    <main className="h-full min-h-full py-8 px-6 max-[680px]:p-3 overflow-y-auto bg-[#f2f5f8] dark:bg-[#071320]">
      <article className="max-w-[1120px] mx-auto p-10 max-[680px]:p-5 rounded-[32px] max-[680px]:rounded-[20px] bg-white dark:bg-[#0f2030] border border-transparent dark:border-[#1e354b] shadow-[0_15px_35px_rgba(0,0,0,0.08)] dark:shadow-[0_18px_40px_rgba(0,0,0,0.45)] text-[#2c4258] dark:text-slate-300">
        <header className="flex gap-2.5 items-center text-[25px] font-bold text-[#1e3c5c] dark:text-slate-100">
          <ShieldCheck aria-hidden="true" className="text-[#2b6a9f] dark:text-[#60a5fa]" />
          <span>HighCustomAI</span>
        </header>
        <div className="h-[2px] mt-3.5 mb-6 bg-[#eef2f6] dark:bg-[#1e354b]" />
        <h1 className="m-0 mb-4 text-[clamp(29px,4vw,36px)] font-bold leading-[1.2] text-[#0f2b3d] dark:text-slate-100">
          HighCustomAI Privacy Policy
        </h1>
        <section className="p-5 border-l-[5px] border-[#2b6a9f] dark:border-[#3b82f6] rounded-r-[18px] bg-[#fbfefe] dark:bg-[#12263a] text-[15.5px] leading-[1.6] text-[#1c3f5c] dark:text-slate-200">
          <strong>Last Updated: August 19, 2026</strong>
          <p className="mt-3 mb-0">HighCustomAI ("HighCustomAI," "we," "us," or "our") respects your privacy and is committed to protecting your personal information and the information processed through our CRM and email communication services.</p>
          <p className="mt-3 mb-0">This Privacy Policy explains how HighCustomAI collects, uses, stores, protects, and processes information when you use our website, CRM platform, applications, and integrations, including our integration with Google Gmail through Google OAuth and Google APIs.</p>
          <p className="mt-3 mb-0">By accessing or using HighCustomAI, you acknowledge that you have read, understood, and agreed to this Privacy Policy.</p>
        </section>
        <div className="mt-[30px]">
          {sections.map(({ title, blocks }) => (
            <section
              key={title}
              className="pb-6 mb-[26px] border-b border-[#e2edf2] dark:border-[#1e354b]"
            >
              <h2 className="m-0 mb-[13px] text-[#0f3b4f] dark:text-slate-100 text-[22px] max-[680px]:text-[19px] font-bold leading-[1.3]">
                {title}
              </h2>
              {blocks.map((block, index) => (
                <p
                  key={`${title}-${index}`}
                  className="m-0 [&+p]:mt-3 text-[#2c4e6e] dark:text-slate-300 text-[15px] leading-[1.6]"
                >
                  {block}
                </p>
              ))}
            </section>
          ))}
        </div>
        <footer className="grid justify-items-center gap-1.5 pt-1 text-[#5a6e7c] dark:text-slate-400 text-center">
          <strong className="text-[#4a627a] dark:text-slate-200">HighCustomAI</strong>
          <span className="text-[13px]">Website:</span>
          <a
            className="text-[#2b6a9f] dark:text-[#60a5fa] text-[13px] font-semibold no-underline hover:underline"
            href="https://highcustomai.com/"
            target="_blank"
            rel="noreferrer"
          >
            https://highcustomai.com/
          </a>
          <small className="text-[13px]">Last Updated: August 19, 2026</small>
        </footer>
      </article>
    </main>
  );
}

