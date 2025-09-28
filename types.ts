export enum TestCaseStatus {
  Pending = 'Pending Review',
  Approved = 'Approved',
  Rejected = 'Rejected',
}

export enum TestCaseType {
  Positive = 'Positive',
  Negative = 'Negative',
  Security = 'Security',
  Compliance = 'Compliance',
  Performance = 'Performance',
}

export interface TestCaseStep {
  testStep: string;
  expectedResult: string;
  testData?: string;
}

export interface TestCase {
  id: string;
  title: string;
  description: string;
  preconditions: string;
  priority: 'High' | 'Medium' | 'Low';
  type: TestCaseType;
  steps: TestCaseStep[];
  status: TestCaseStatus;
  requirementId: string;
}

export interface Requirement {
  id: string;
  text: string;
}

export interface ComplianceCheck {
  id: string;
  control: string;
  description: string;
  status: 'Covered' | 'Not Applicable' | 'Needs Review';
  evidence: string[];
}

export enum Role {
    Admin = 'Admin',
    Tester = 'Tester',
    ComplianceAuditor = 'Compliance Auditor'
}

export interface User {
    id: string;
    username: string; // Treat as email
    role: Role;
    mustChangePassword?: boolean;
}

export type ExportFormat = 'json' | 'gherkin' | 'excel' | 'postman';

export interface AuditLog {
  id: string;
  timestamp: Date;
  username: string;
  role: Role;
  action: string;
  details: string;
}

export enum AIModel {
  Gemini = 'gemini-2.5-flash',
  OpenAI = 'gpt-4-healthcare',
  Lambda = 'lambda-health-qa',
}

export enum QAPersona {
    SeniorQA = 'Senior QA Engineer (6-8 YOE)',
    JuniorQA = 'Junior Test Engineer (0-2 YOE)',
    FunctionalTester = 'Manual/Functional Tester (2-5 YOE)',
    SAPConsultant = 'SAP Consultant (Functional)',
    SalesforceQA = 'Salesforce Health Cloud QA',
    PerformanceTester = 'Performance Tester (OctoPerf)',
}

export enum AutomationFramework {
    SeleniumJava = 'Selenium (Java)',
    SeleniumPython = 'Selenium (Python) + PyTest',
    Cucumber = 'Cucumber (Gherkin/Java)',
}

// Types for Project Management Tool Integration
export type IntegrationSource = 'mock' | 'notion' | 'jira';

export interface Project {
  id: string;
  name: string;
}

export interface Release {
  id: string;
  name: string;
  projectId: string;
}

export interface UserStory {
  id: string;
  title: string;
  description: string;
  releaseId: string; // For Notion, this could be a property; for Jira, a sprint/fixVersion.
}

// Types for Agentic Workflow
export type TicketStatus = 'Backlog' | 'In Progress' | 'Test' | 'Done';

export interface MonitoredTicket {
  id: string;
  title: string;
  status: TicketStatus;
  requirement: string;
}

export interface PerformanceTestScenario {
  name: string;
  description: string;
  metrics: string[];
  steps: string[];
}

export interface PerformanceTestPlan {
  summary: string;
  scenarios: PerformanceTestScenario[];
  recommendedTools: string[];
}

// Types for AI Evaluation
export interface MetricResult {
  metric: string;
  score: number; // 0-100
  explanation: string;
}

export interface AIEvaluationResult {
  summary: string;
  results: MetricResult[];
  warning?: string;
}