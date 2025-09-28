import React, { useState, useCallback, useRef, useEffect, useMemo } from 'react';
import { TestCase, TestCaseStatus, Requirement, Role, ExportFormat, AuditLog, AIModel, AutomationFramework, User, MonitoredTicket, PerformanceTestPlan, QAPersona } from './types';
import { generateTestCases, generateAutomationScript, generatePerformanceTestPlan, rephraseTestCase } from './services/aiService';
import { exportTestCases } from './services/exportService';
import * as storage from './services/storageService';
import { TestCaseCard } from './components/TestCaseCard';
import { TraceabilityMatrix } from './components/TraceabilityMatrix';
import { ComplianceReport } from './components/ComplianceReport';
import { AuditLogReport } from './components/AuditLogReport';
import { AppHealthReport } from './components/AppHealthReport';
import { SystemArchitecture } from './components/SystemArchitecture';
import { DocumentTextIcon, ChartBarIcon, ShieldCheckIcon, BeakerIcon, SparklesIcon, ArrowDownTrayIcon, UserCircleIcon, ArrowRightOnRectangleIcon, ClipboardDocumentListIcon, CpuChipIcon, ServerStackIcon, CodeBracketIcon, Cog6ToothIcon, UserGroupIcon, EnvelopeIcon, LightningBoltIcon, CheckCircleIcon, XCircleIcon, TicketIcon, BellIcon, ArrowsRightLeftIcon } from './components/icons';
import { useAuth } from './auth/AuthContext';
import { Login } from './components/Login';
import { AutomationScriptViewer } from './components/AutomationScriptViewer';
import { IntegrationSettingsModal } from './components/IntegrationSettingsModal';
import { UserManagement } from './components/UserManagement';
import { ChangePassword } from './components/ChangePassword';
import { PerformanceTestReport } from './components/PerformanceTestReport';
import { GenerationView } from './components/GenerationView';
import { EditTestCaseModal } from './components/EditTestCaseModal';
import { AIEvaluationView } from './components/AIEvaluationView';


type View = 'generation' | 'dashboard' | 'automation' | 'performance' | 'traceability' | 'compliance' | 'ai-evaluation' | 'audit' | 'health' | 'architecture' | 'users';

interface AgentResults {
    ticket: MonitoredTicket;
    testCases: TestCase[];
    automationScript: string;
    performancePlan: PerformanceTestPlan;
}

const roleColors: Record<Role, { bg: string; text: string; accent: string }> = {
    [Role.Admin]: { bg: 'bg-blue-600', text: 'text-blue-700', accent: 'bg-blue-100' },
    [Role.Tester]: { bg: 'bg-green-600', text: 'text-green-700', accent: 'bg-green-100' },
    [Role.ComplianceAuditor]: { bg: 'bg-purple-600', text: 'text-purple-700', accent: 'bg-purple-100' },
};

const MainApp: React.FC = () => {
  const { user, logout } = useAuth();
  const [requirements, setRequirements] = useState<Requirement[]>(storage.getInitialRequirements);
  const [testCases, setTestCases] = useState<TestCase[]>(storage.getInitialTestCases);
  const [automationScript, setAutomationScript] = useState<string>('');
  const [performanceTestPlan, setPerformanceTestPlan] = useState<PerformanceTestPlan | null>(null);
  
  const [error, setError] = useState<string | null>(null);
  const [activeView, setActiveView] = useState<View>('generation');
  
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>(storage.getInitialAuditLogs);
  
  const [newUserCredential, setNewUserCredential] = useState<{username: string, password: string} | null>(null);
  const [isSettingsModalOpen, setIsSettingsModalOpen] = useState<boolean>(false);

  // State for Agentic Workflow
  const [isAgentRunning, setIsAgentRunning] = useState<boolean>(false);
  const [agentTargetTicket, setAgentTargetTicket] = useState<MonitoredTicket | null>(null);
  const [agentResults, setAgentResults] = useState<AgentResults | null>(null);
  
  // State for editing and rephrasing
  const [editingTestCase, setEditingTestCase] = useState<TestCase | null>(null);
  const [rephrasingTestCaseId, setRephrasingTestCaseId] = useState<string | null>(null);

  // State for searching
  const [agentSearchQuery, setAgentSearchQuery] = useState('');

  const colors = roleColors[user!.role];
  const canGenerate = user?.role === Role.Admin || user?.role === Role.Tester;
  const canReview = user?.role === Role.Admin || user?.role === Role.Tester;
  const canExport = user?.role === Role.Admin || user?.role === Role.Tester;

  const logAction = useCallback((action: string, details: string) => {
      if (!user) return;
      const newLog: AuditLog = {
          id: crypto.randomUUID(),
          timestamp: new Date(),
          username: user.username,
          role: user.role,
          action,
          details,
      };
      setAuditLogs(prev => [newLog, ...prev]);
  }, [user]);
  
  useEffect(() => { storage.saveRequirements(requirements); }, [requirements]);
  useEffect(() => { storage.saveTestCases(testCases); }, [testCases]);
  useEffect(() => { storage.saveAuditLogs(auditLogs); }, [auditLogs]);

  useEffect(() => {
    if (user) {
        const lastLog = auditLogs[0];
        if (!lastLog || lastLog.action !== 'User Login' || lastLog.username !== user.username) {
          logAction('User Login', `User '${user.username}' logged in successfully.`);
        }
        
        if (user.role === Role.ComplianceAuditor) {
            setActiveView('compliance');
        } else {
            setActiveView('generation');
        }
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]); 

  const handleTriggerAgent = useCallback(async (ticket: MonitoredTicket, projectManual: string, persona: QAPersona) => {
    if (!canGenerate) return;
    setIsAgentRunning(true);
    setAgentTargetTicket(ticket);
    setError(null);
    logAction('Agent Triggered', `Agent started generation for ticket '${ticket.id}: ${ticket.title}' as persona '${persona}'.`);

    try {
        const [generatedTestCases, generatedScript, generatedPlan] = await Promise.all([
            generateTestCases(ticket.requirement, AIModel.Gemini, persona, projectManual, ticket.id, undefined),
            generateAutomationScript(ticket.requirement, '', '', AutomationFramework.SeleniumPython, AIModel.Gemini, persona),
            generatePerformanceTestPlan(ticket.requirement, projectManual, AIModel.Gemini, persona)
        ]);

        const newRequirement: Requirement = { id: ticket.id, text: ticket.requirement };
        setRequirements([newRequirement]);
        setTestCases(generatedTestCases);
        setAutomationScript(generatedScript);
        setPerformanceTestPlan(generatedPlan);

        setAgentResults({
            ticket,
            testCases: generatedTestCases,
            automationScript: generatedScript,
            performancePlan: generatedPlan,
        });

        logAction('Agent Success', `Agent generated ${generatedTestCases.length} test cases, 1 automation script, and 1 performance plan.`);

    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'An unknown error occurred during agent execution.';
      setError(errorMessage);
      logAction('Agent Failed', `Error during generation for ticket '${ticket.id}': ${errorMessage}`);
    } finally {
      setIsAgentRunning(false);
      setAgentTargetTicket(null);
    }
  }, [canGenerate, logAction]);

  const handleStatusChange = (id: string, status: TestCaseStatus) => {
    if (!canReview) return;
    setTestCases(prev => prev.map(tc => tc.id === id ? { ...tc, status } : tc));
    logAction('Review Test Case', `Set test case '${id}' status to '${status}'.`);
  };

  const handleRephrase = async (testCaseId: string) => {
    if (!canReview) return;
    const originalTestCase = testCases.find(tc => tc.id === testCaseId);
    if (!originalTestCase) return;

    setRephrasingTestCaseId(testCaseId);
    setError(null);
    logAction('Rephrase Started', `AI rephrasing started for test case '${testCaseId}'.`);

    try {
        const rephrased = await rephraseTestCase(originalTestCase, AIModel.Gemini, QAPersona.SeniorQA);
        setTestCases(prev => prev.map(tc => tc.id === testCaseId ? rephrased : tc));
        logAction('Rephrase Success', `Successfully rephrased test case '${testCaseId}'.`);
    } catch (err) {
        const errorMessage = err instanceof Error ? err.message : 'An unknown error occurred.';
        setError(errorMessage);
        logAction('Rephrase Failed', `Error rephrasing test case '${testCaseId}': ${errorMessage}`);
    } finally {
        setRephrasingTestCaseId(null);
    }
  };

  const handleStartEdit = (testCase: TestCase) => {
    if (!canReview) return;
    setEditingTestCase(testCase);
  };

  const handleSaveEdit = (updatedTestCase: TestCase) => {
    setTestCases(prev => prev.map(tc => tc.id === updatedTestCase.id ? updatedTestCase : tc));
    logAction('Manual Edit', `Manually edited test case '${updatedTestCase.id}'.`);
    setEditingTestCase(null);
  };
  
  const handleCancelEdit = () => {
    setEditingTestCase(null);
  };


  const handleExport = useCallback((format: ExportFormat) => {
    if (!canExport || requirements.length === 0 || testCases.length === 0) {
      setError("Cannot export without generated test cases and a requirement.");
      return;
    }
    exportTestCases(testCases, requirements[0], format);
    logAction('Export Data', `Exported ${testCases.length} test cases as ${format.toUpperCase()}.`);
  }, [requirements, testCases, logAction, canExport]);

  const handleLogout = () => {
    logAction('User Logout', `User '${user?.username}' logged out.`);
    logout();
  }

  const handleUserCreated = (user: User, defaultPassword: string) => {
    logAction('Create User', `Admin created new user: '${user.username}' with role '${user.role}'.`);
    setNewUserCredential({ username: user.username, password: defaultPassword });
  };
  
  const mailtoLink = newUserCredential ? `mailto:${newUserCredential.username}?subject=${encodeURIComponent(
      "Your New Account for the AI Test Case Generator"
  )}&body=${encodeURIComponent(
      `Hello,\n\nAn account has been created for you on the AI Test Case Generator for Healthcare.\n\nHere are your login credentials:\nUsername: ${newUserCredential.username}\nTemporary Password: ${newUserCredential.password}\n\nYou will be required to change your password upon your first login.\nPlease log in here: ${window.location.href}\n\nThank you,\nThe Admin Team`
  )}` : '';
  
  const agentMailtoLink = agentResults ? `mailto:?subject=${encodeURIComponent(
      `Test Assets Ready for: ${agentResults.ticket.id}`
  )}&body=${encodeURIComponent(
      `Hello Team,\n\nThe following test assets have been automatically generated and are ready for review:\n\n- Ticket: ${agentResults.ticket.id}: ${agentResults.ticket.title}\n- Manual Test Cases: ${agentResults.testCases.length} generated\n- Automation Script: Generated for Selenium (Python) + PyTest\n- Performance Test Plan: Available for review\n\nPlease find the assets in the AI Test Automation Application.\n\nThank you,\nThe Test Automation Agent`
  )}` : '';

  const filteredAgentTestCases = useMemo(() => {
    if (!agentSearchQuery) return testCases;
    const lowercasedQuery = agentSearchQuery.toLowerCase();
    return testCases.filter(tc =>
        tc.id.toLowerCase().includes(lowercasedQuery) ||
        tc.title.toLowerCase().includes(lowercasedQuery)
    );
  }, [testCases, agentSearchQuery]);

  const renderView = () => {
    switch (activeView) {
      case 'generation':
          return <GenerationView 
                    onTriggerAgent={handleTriggerAgent} 
                    isAgentRunning={isAgentRunning} 
                    targetTicket={agentTargetTicket}
                 />;
      case 'dashboard':
        return (
           <div className="space-y-4">
            {testCases.length > 0 ? (
                <>
                <div className="mb-4">
                  <input
                    type="text"
                    value={agentSearchQuery}
                    onChange={(e) => setAgentSearchQuery(e.target.value)}
                    placeholder="Search by ID or title..."
                    className="block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm"
                  />
                </div>
                {filteredAgentTestCases.length > 0 ? (
                  filteredAgentTestCases.map(tc => (
                      <TestCaseCard 
                          key={tc.id} 
                          testCase={tc} 
                          onStatusChange={handleStatusChange}
                          onStartEdit={handleStartEdit}
                          onRephrase={handleRephrase}
                          isRephrasing={rephrasingTestCaseId === tc.id}
                          canReview={canReview} 
                      />
                  ))
                ) : (
                    <div className="text-center py-10 px-6 bg-white rounded-lg shadow-sm">
                        <h3 className="text-lg font-medium text-gray-900">No Matching Test Cases</h3>
                        <p className="mt-1 text-sm text-gray-500">
                          Your search for "{agentSearchQuery}" did not return any results.
                        </p>
                    </div>
                )}
                </>
            ) : (
                <div className="text-center py-16 px-6 bg-white rounded-lg shadow-sm">
                    <BeakerIcon className="mx-auto h-12 w-12 text-gray-400" />
                    <h3 className="mt-2 text-lg font-medium text-gray-900">No test cases generated yet</h3>
                    <p className="mt-1 text-sm text-gray-500">
                      Use the "Generate Tests" view to create test assets with the Agent.
                    </p>
                </div>
            )}
           </div>
        );
      case 'automation':
          return <AutomationScriptViewer script={automationScript} framework={AutomationFramework.SeleniumPython} isLoading={isAgentRunning} />;
      case 'performance':
          return <PerformanceTestReport plan={performanceTestPlan} />;
      case 'traceability':
        return <TraceabilityMatrix requirements={requirements} testCases={testCases} />;
      case 'compliance':
        return <ComplianceReport testCases={testCases} />;
      case 'ai-evaluation':
        return <AIEvaluationView />;
      case 'audit':
        return <AuditLogReport logs={auditLogs} />;
      case 'health':
        return <AppHealthReport testCases={testCases}/>;
      case 'architecture':
        return <SystemArchitecture />;
      case 'users':
        return <UserManagement onUserCreated={handleUserCreated} />;
      default:
        return <GenerationView onTriggerAgent={handleTriggerAgent} isAgentRunning={isAgentRunning} targetTicket={agentTargetTicket} />;
    }
  };
  
  const renderNav = () => {
    const navButtons = [
        { view: 'generation', label: 'Generate Tests', icon: SparklesIcon, roles: [Role.Admin, Role.Tester] },
        { view: 'dashboard', label: 'Agent Test Cases', icon: BeakerIcon, roles: [Role.Admin, Role.Tester] },
        { view: 'automation', label: 'Automation Script', icon: CodeBracketIcon, roles: [Role.Admin, Role.Tester] },
        { view: 'performance', label: 'Performance Plan', icon: ChartBarIcon, roles: [Role.Admin, Role.Tester] },
        { view: 'compliance', label: 'Compliance Report', icon: ShieldCheckIcon, roles: [Role.Admin, Role.Tester, Role.ComplianceAuditor] },
        { view: 'ai-evaluation', label: 'AI Quality Check', icon: ArrowsRightLeftIcon, roles: [Role.Admin] },
        { view: 'audit', label: 'Audit Log', icon: ClipboardDocumentListIcon, roles: [Role.Admin, Role.ComplianceAuditor] },
        { view: 'health', label: 'App Health', icon: CpuChipIcon, roles: [Role.ComplianceAuditor] },
        { view: 'architecture', label: 'System Architecture', icon: ServerStackIcon, roles: [Role.Admin] },
        { view: 'users', label: 'User Management', icon: UserGroupIcon, roles: [Role.Admin] },
    ];
    
    const visibleButtons = navButtons.filter(btn => btn.roles.includes(user!.role));

    return (
        <div className="bg-white p-6 rounded-lg shadow-sm space-y-2">
            <h2 className="text-lg font-semibold text-gray-800 mb-4">Navigation</h2>
            {visibleButtons.map(btn => (
                <button 
                  key={btn.view} 
                  onClick={() => setActiveView(btn.view as View)} 
                  className={`w-full flex items-center text-left p-3 rounded-md transition-colors font-medium ${
                    activeView === btn.view 
                    ? `${colors.accent} ${colors.text}` 
                    : 'text-gray-700 hover:bg-gray-100'
                  }`}
                >
                    <btn.icon className="w-5 h-5 mr-3" /> {btn.label}
                </button>
            ))}
        </div>
    );
  }

  return (
    <>
    {/* Edit Test Case Modal */}
    {editingTestCase && (
        <EditTestCaseModal
            testCase={editingTestCase}
            onSave={handleSaveEdit}
            onCancel={handleCancelEdit}
        />
    )}

    {/* New User Credential Modal */}
    {newUserCredential && (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex justify-center items-center" aria-modal="true" role="dialog">
            <div className="bg-white rounded-lg shadow-xl w-full max-w-md p-6 m-4">
                <h2 className="text-xl font-bold text-gray-800">User Account Created</h2>
                <p className="text-sm text-gray-600 mt-2 mb-4">You can securely share the following credentials with the new user or use the button below to open a pre-filled email in your default mail client.</p>
                <div className="space-y-3 bg-slate-50 p-4 rounded-md border">
                    <div>
                        <label className="text-xs font-semibold text-gray-500">Username / Email</label>
                        <p className="font-mono bg-white p-2 rounded text-gray-800 text-sm">{newUserCredential.username}</p>
                    </div>
                    <div>
                        <label className="text-xs font-semibold text-gray-500">Temporary Password</label>
                        <p className="font-mono bg-white p-2 rounded text-gray-800 text-sm">{newUserCredential.password}</p>
                    </div>
                </div>
                <div className="mt-6 flex justify-end space-x-3">
                    <a href={mailtoLink} target="_blank" rel="noopener noreferrer" className="inline-flex items-center rounded-md border border-gray-300 bg-white py-2 px-4 text-sm font-medium text-gray-700 shadow-sm hover:bg-gray-50">
                        <EnvelopeIcon className="w-5 h-5 mr-2" /> Send via Email
                    </a>
                    <button type="button" onClick={() => setNewUserCredential(null)} className="rounded-md border border-transparent bg-blue-600 py-2 px-4 text-sm font-medium text-white shadow-sm hover:bg-blue-700">
                        Close
                    </button>
                </div>
            </div>
        </div>
    )}

    {/* Agent Results Modal */}
    {agentResults && (
      <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex justify-center items-center">
        <div className="bg-white rounded-lg shadow-xl w-full max-w-2xl p-6 m-4">
          <div className="flex items-start">
            <div className="mx-auto flex-shrink-0 flex items-center justify-center h-12 w-12 rounded-full bg-green-100 sm:mx-0 sm:h-10 sm:w-10">
              <CheckCircleIcon className="h-6 w-6 text-green-600" />
            </div>
            <div className="mt-3 text-center sm:mt-0 sm:ml-4 sm:text-left">
              <h3 className="text-lg leading-6 font-bold text-gray-900">Generation Complete</h3>
              <p className="text-sm text-gray-500 mt-2">
                The agent has successfully generated all test assets for ticket{' '}
                <span className="font-semibold text-gray-800">{agentResults.ticket.id}</span>.
              </p>
            </div>
          </div>
          
          <div className="mt-5 space-y-3">
            <button onClick={() => { setActiveView('dashboard'); setAgentResults(null); }} className="w-full flex justify-between items-center text-left p-3 rounded-md transition-colors bg-slate-50 hover:bg-slate-100 border">
              <span className="font-medium text-slate-800 flex items-center"><BeakerIcon className="w-5 h-5 mr-3 text-blue-500"/>View Agent Test Cases</span>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">{agentResults.testCases.length} generated</span>
            </button>
            <button onClick={() => { setActiveView('automation'); setAgentResults(null); }} className="w-full flex justify-between items-center text-left p-3 rounded-md transition-colors bg-slate-50 hover:bg-slate-100 border">
              <span className="font-medium text-slate-800 flex items-center"><CodeBracketIcon className="w-5 h-5 mr-3 text-green-500"/>View Automation Script</span>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">1 generated</span>
            </button>
            <button onClick={() => { setActiveView('performance'); setAgentResults(null); }} className="w-full flex justify-between items-center text-left p-3 rounded-md transition-colors bg-slate-50 hover:bg-slate-100 border">
              <span className="font-medium text-slate-800 flex items-center"><ChartBarIcon className="w-5 h-5 mr-3 text-purple-500"/>View Performance Plan</span>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-purple-100 text-purple-800">1 generated</span>
            </button>
          </div>
          
          <div className="mt-6 border-t pt-4 flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3">
            <div className="flex items-center space-x-3">
              <a href={agentMailtoLink} target="_blank" rel="noopener noreferrer" className="inline-flex items-center rounded-md border border-gray-300 bg-white py-2 px-4 text-sm font-medium text-gray-700 shadow-sm hover:bg-gray-50">
                <BellIcon className="w-5 h-5 mr-2" /> Notify Team
              </a>
              <button onClick={() => logAction('Jira Update (Simulated)', `Posted readiness comment to Jira for ${agentResults.ticket.id}.`)} className="inline-flex items-center rounded-md border border-gray-300 bg-white py-2 px-4 text-sm font-medium text-gray-700 shadow-sm hover:bg-gray-50">
                <TicketIcon className="w-5 h-5 mr-2" /> Post to Jira (Simulated)
              </button>
            </div>
            <button type="button" onClick={() => setAgentResults(null)} className="sm:ml-3 rounded-md border border-transparent bg-blue-600 py-2 px-4 text-sm font-medium text-white shadow-sm hover:bg-blue-700">
              Close
            </button>
          </div>
        </div>
      </div>
    )}

    <IntegrationSettingsModal isOpen={isSettingsModalOpen} onClose={() => setIsSettingsModalOpen(false)} />

    <div className="min-h-screen bg-slate-100 text-slate-800">
      <header className="bg-white shadow-sm">
        <div className={`h-1.5 ${colors.bg}`}></div>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex items-center justify-between">
          <div className="flex items-center">
            <DocumentTextIcon className={`w-8 h-8 ${colors.text}`} />
            <h1 className="ml-3 text-2xl font-bold text-gray-900">Agentic Test Automation</h1>
          </div>
           {user && (
             <div className="flex items-center space-x-4">
                <div className="flex items-center">
                    <UserCircleIcon className="w-6 h-6 text-gray-500" />
                    <div className="ml-2 text-right">
                        <p className="text-sm font-medium text-gray-800">{user.username}</p>
                        <p className="text-xs text-gray-500">{user.role}</p>
                    </div>
                </div>
                 <button onClick={() => setIsSettingsModalOpen(true)} className="p-2 text-gray-500 hover:text-blue-600 hover:bg-blue-50 rounded-full" title="Integrations Settings">
                    <Cog6ToothIcon className="w-6 h-6" />
                </button>
                <button onClick={handleLogout} className="p-2 text-gray-500 hover:text-red-600 hover:bg-red-50 rounded-full" title="Logout">
                    <ArrowRightOnRectangleIcon className="w-6 h-6" />
                </button>
            </div>
           )}
        </div>
      </header>
      
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          
          <aside className="lg:col-span-1 space-y-6">
            {renderNav()}
            {activeView === 'dashboard' && testCases.length > 0 && canExport && (
                <div className="bg-white p-6 rounded-lg shadow-sm">
                    <h2 className="text-lg font-semibold text-gray-800 mb-4">Export Test Cases</h2>
                    <div className="space-y-2">
                        <button onClick={() => handleExport('json')} className="w-full flex items-center text-left p-3 rounded-md transition-colors hover:bg-gray-100 text-gray-700 font-medium">
                            <ArrowDownTrayIcon className="w-5 h-5 mr-3 text-gray-500" /> Export as JSON
                        </button>
                        <button onClick={() => handleExport('gherkin')} className="w-full flex items-center text-left p-3 rounded-md transition-colors hover:bg-gray-100 text-gray-700 font-medium">
                            <ArrowDownTrayIcon className="w-5 h-5 mr-3 text-gray-500" /> Export as Gherkin
                        </button>
                        <button onClick={() => handleExport('excel')} className="w-full flex items-center text-left p-3 rounded-md transition-colors hover:bg-gray-100 text-gray-700 font-medium">
                            <ArrowDownTrayIcon className="w-5 h-5 mr-3 text-gray-500" /> Export as Excel
                        </button>
                        <button onClick={() => handleExport('postman')} className="w-full flex items-center text-left p-3 rounded-md transition-colors hover:bg-gray-100 text-gray-700 font-medium">
                            <ArrowDownTrayIcon className="w-5 h-5 mr-3 text-gray-500" /> Export for Postman
                        </button>
                    </div>
                </div>
            )}
          </aside>
          
          <div className="lg:col-span-2">
            {error && (
                <div className="bg-red-100 border-l-4 border-red-500 text-red-700 p-4 mb-4 rounded-md" role="alert">
                    <div className="flex">
                        <div className="py-1"><XCircleIcon className="h-6 w-6 text-red-500 mr-3" /></div>
                        <div>
                            <p className="font-bold">An Error Occurred</p>
                            <p className="text-sm">{error}</p>
                        </div>
                    </div>
                </div>
            )}
            {renderView()}
          </div>
        </div>
      </main>
    </div>
    </>
  );
};

const App: React.FC = () => {
    const { user } = useAuth();
    if (!user) {
        return <Login />;
    }
    if (user.mustChangePassword) {
        return <ChangePassword />;
    }
    return <MainApp />;
}

export default App;