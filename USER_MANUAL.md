# Agentic Test Automation Application - User Manual

## 1. Introduction

Welcome to the Agentic Test Automation Application. This document provides a comprehensive guide to using the system to automate the generation of test assets, including manual test cases, automation scripts, and performance test plans.

The application functions as a self-aware "agent," capable of integrating with project management tools, understanding project context through manuals, and automatically generating a full suite of testing materials when a feature is ready for testing.

---

## 2. Getting Started

### 2.1. Logging In

To begin, navigate to the application's login page. Use the credentials provided by your administrator.

**Demo Credentials:**
- **Admin:** `admin` / `admin123`
- **Tester:** `tester` / `tester123`
- **Compliance Auditor:** `auditor` / `auditor123`

### 2.2. First-Time Login

If this is your first time logging in, you will be required to change your temporary password to a new, permanent one. The new password must be at least **8 characters long**.

### 2.3. User Roles

The application has three roles with distinct permissions:

-   **Admin:** Full access to all features, including the Agentic Monitor, all reports, and user management.
-   **Tester:** Full access to the Agentic Monitor and all test-related reports and actions. Cannot manage users.
-   **Compliance Auditor:** Read-only access to Compliance and Audit Log reports for oversight purposes.

---

## 3. The Agentic Workflow

The primary workflow revolves around the **Agentic Monitor**, which is the default view for Admins and Testers. This dashboard allows you to configure the agent and trigger the automated generation process.

### 3.1. Step 1: Connect Project Management Tool (Optional)

For the agent to fetch requirements directly from tools like Notion, you must provide an API key.

1.  Click the **Settings** (cog) icon in the top-right header.
2.  In the "Integration Settings" modal, enter your API key for the desired service (e.g., Notion).
3.  Click **"Save and Close"**. The key is stored securely in your browser's local storage.

### 3.2. Step 2: Provide Project Context

The agent's effectiveness is significantly enhanced by understanding the context of your project.

1.  On the **Agentic Monitor** dashboard, locate the "Step 1: Provide Context" section.
2.  Click the **"Upload Project Manual"** button.
3.  Select a relevant project document, such as a product manual, a technical specification, or a detailed requirements document (`.txt`, `.md`, or `.pdf`).

The content of this document will be provided to the AI during generation to create more accurate and context-aware test assets.

### 3.3. Step 3: Trigger the Agent

The agent monitors (simulated) tickets from your project management tool. When a ticket's status changes to "Test," it triggers the generation process.

1.  In the "Step 2: Monitor Tickets" section, you will see a list of tickets with their current status.
2.  Find the ticket that is ready for quality assurance.
3.  Click the **"Move to 'Test' & Generate"** button for that ticket.

A progress indicator will appear, showing that the agent is actively generating assets. The system will create manual test cases, an automation script, and a performance test plan in parallel.

---

## 4. Reviewing Generated Assets & Notifications

### 4.1. Generation Complete Modal

Once the agent finishes, a "Generation Complete" modal will appear, summarizing what was created for the ticket. From this modal, you can:

-   **View Assets:** Click the buttons to navigate directly to the "Manual Test Cases," "Automation Script," or "Performance Plan" views.
-   **Notify Team:** Click the **"Notify Team"** button. This will open your default email client with a pre-formatted message detailing the generated assets, ready to be sent to your stakeholders.
-   **Post to Jira (Simulated):** Click this button to create an audit log entry that simulates posting a comment back to the original Jira ticket indicating that the test scripts are ready.

### 4.2. Accessing Assets via Navigation

You can also access the generated assets at any time using the main navigation panel on the left:

-   **Manual Test Cases:** View, expand, approve, or reject individual test cases. From here, you can also export them to JSON, Gherkin, Excel, or Postman formats.
-   **Automation Script:** View the complete, generated automation script (Selenium + PyTest). You can use the "Copy Code" button to transfer it to your IDE.
-   **Performance Plan:** Review the detailed performance test plan, including the strategy summary, test scenarios (Load, Stress, etc.), key metrics, and recommended tools.

---

## 5. Reporting and Administration

### 5.1. Reports

The application provides several reports, accessible from the navigation panel, which are automatically updated based on the generated test data:

-   **Compliance Report:** Maps generated test cases to healthcare compliance controls like HIPAA and FHIR.
-   **Audit Log:** A chronological record of all significant actions performed within the application.
-   **App Health:** A dashboard of simulated system health metrics.

### 5.2. User Management (Admin Only)

Admins can navigate to the "User Management" view to create new user accounts and view existing ones. When creating a user, a secure, temporary password is generated, which must be shared with the new user for their first login.
