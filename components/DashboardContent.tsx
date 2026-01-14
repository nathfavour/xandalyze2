'use client';

import React, { useState, useEffect } from 'react';
import dynamic from 'next/dynamic';
import {
    LayoutDashboard,
    Server,
    Map as MapIcon,
    Settings,
    Activity,
    Database,
    Globe,
    RefreshCw,
    Sparkles,
    Bot,
    AlertCircle,
    ChevronLeft,
    ChevronRight,
    GripVertical,
    X
} from 'lucide-react';
import { PNode, NetworkStats, AIReport } from '../types';
import { fetchPNodes } from '../services/pNodeService';
import { generateNetworkReport } from '../services/aiService';
import { StatCard } from '../components/StatCard';
import { NAV_ITEMS } from '../constants';
import Image from 'next/image';

// Dynamic imports for heavy components
const NodeTable = dynamic(() => import('../components/NodeTable').then(mod => mod.NodeTable), {
    loading: () => <div className="w-full h-80 bg-white/5 animate-pulse rounded-2xl border border-white/10" />,
    ssr: false
});

const GeographicalMap = dynamic(() => import('../components/GeographicalMap').then(mod => mod.GeographicalMap), {
    loading: () => <div className="w-full h-[500px] bg-white/5 animate-pulse rounded-3xl border border-white/10" />,
    ssr: false
});

const LatencyChart = dynamic(() => import('../components/DashboardCharts').then(mod => mod.LatencyChart), {
    loading: () => <div className="w-full h-[350px] bg-white/5 animate-pulse rounded-2xl border border-white/10" />,
    ssr: false
});

const StatusPieChart = dynamic(() => import('../components/DashboardCharts').then(mod => mod.StatusPieChart), {
    loading: () => <div className="w-full h-[350px] bg-white/5 animate-pulse rounded-2xl border border-white/10" />,
    ssr: false
});

const AICommandSidebar = dynamic(() => import('../components/ai/AICommandSidebar').then(mod => mod.AICommandSidebar), {
    ssr: false
});

interface DashboardContentProps {
    initialNodes: PNode[];
}

export function DashboardContent({ initialNodes }: DashboardContentProps) {
    const [activeTab, setActiveTab] = useState('dashboard');
    const [nodes, setNodes] = useState<PNode[]>(initialNodes);
    const [loading, setLoading] = useState(false);
    const [lastRefreshed, setLastRefreshed] = useState<Date | null>(new Date());
    const [isCommandSidebarOpen, setIsCommandSidebarOpen] = useState(false);
    const [aiCommandPrompt, setAiCommandPrompt] = useState('');

    // Sidebar States
    const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(true);
    const [rightSidebarWidth, setRightSidebarWidth] = useState(400);
    const [isResizing, setIsResizing] = useState(false);

    // AI State
    const [aiReport, setAiReport] = useState<AIReport | null>(null);
    const [aiLoading, setAiLoading] = useState(false);
    const [aiError, setAiError] = useState<string | null>(null);
    const [isAiModalOpen, setIsAiModalOpen] = useState(false);

    const loadData = async () => {
        setLoading(true);
        const data = await fetchPNodes();
        setNodes(data);
        setLastRefreshed(new Date());
        setLoading(false);
    };

    const handleExportData = () => {
        if (!nodes.length) return;
        const dataStr = JSON.stringify(nodes, null, 2);
        const dataUri = 'data:application/json;charset=utf-8,' + encodeURIComponent(dataStr);
        const exportFileDefaultName = `xandalyze-nodes-${new Date().toISOString()}.json`;
        const linkElement = document.createElement('a');
        linkElement.setAttribute('href', dataUri);
        linkElement.setAttribute('download', exportFileDefaultName);
        linkElement.click();
    };

    useEffect(() => {
        // Refresh every 30s
        const interval = setInterval(loadData, 30000);

        // Auto-open AI sidebar only on desktop
        if (window.innerWidth >= 1024) {
            setIsCommandSidebarOpen(true);
        }

        return () => clearInterval(interval);
    }, []);

    // Resizing Logic
    const startResizing = (e: React.MouseEvent) => {
        e.preventDefault();
        setIsResizing(true);
    };

    const stopResizing = () => {
        setIsResizing(false);
    };

    const resize = (e: MouseEvent) => {
        if (isResizing) {
            const newWidth = window.innerWidth - e.clientX;
            if (newWidth >= 300 && newWidth <= 800) {
                setRightSidebarWidth(newWidth);
            }
        }
    };

    useEffect(() => {
        if (isResizing) {
            window.addEventListener('mousemove', resize);
            window.addEventListener('mouseup', stopResizing);
        } else {
            window.removeEventListener('mousemove', resize);
            window.removeEventListener('mouseup', stopResizing);
        }
        return () => {
            window.removeEventListener('mousemove', resize);
            window.removeEventListener('mouseup', stopResizing);
        };
    }, [isResizing]);

    const handleGenerateReport = async () => {
        setAiLoading(true);
        setAiError(null);
        setIsAiModalOpen(true);

        try {
            const report = await generateNetworkReport(nodes);
            setAiReport(report);
        } catch (err: unknown) {
            const message = err instanceof Error ? err.message : "Failed to generate AI report. The service might be unavailable.";
            setAiError(message);
        } finally {
            setAiLoading(false);
        }
    };

    const calculateStats = (): NetworkStats => {
        const active = nodes.filter(n => n.status === 'Active').length;
        const storage = nodes.reduce((acc, n) => acc + (n.diskSpace || 0), 0);
        const lat = nodes.reduce((acc, n) => acc + n.latency, 0) / (nodes.length || 1);

        return {
            totalNodes: nodes.length,
            activeNodes: active,
            totalStorage: storage,
            avgLatency: lat
        };
    };

    const stats = calculateStats();

    return (
        <div className="flex h-screen bg-slate-950 text-slate-50 overflow-hidden">
            {/* Sidebar (Desktop Only) */}
            <aside className={`
        hidden lg:flex flex-col bg-[#0A0A0B] border-r border-white/5 transition-all duration-300 ease-in-out
        ${isSidebarCollapsed ? 'w-20' : 'w-64'}
      `}>
                <div className={`h-16 flex items-center px-6 border-b border-white/5 ${isSidebarCollapsed ? 'justify-center' : 'justify-between'}`}>
                    <button
                        onClick={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
                        className="flex items-center hover:opacity-80 transition-opacity"
                    >
                        <div className="w-8 h-8 relative shrink-0">
                            <Image src="/xandeum-logo.png" alt="Xandeum" fill className="object-contain" />
                        </div>
                        {!isSidebarCollapsed && (
                            <span className="ml-3 font-bold text-xl tracking-tight text-white whitespace-nowrap">
                                Xandalyze
                            </span>
                        )}
                    </button>
                </div>

                <nav className="flex-1 py-6 px-3 space-y-2">
                    {NAV_ITEMS.map((item) => {
                        const Icon = item.icon === 'Server' ? Server : item.icon === 'Map' ? MapIcon : item.icon === 'Sparkles' ? Sparkles : LayoutDashboard;
                        const active = activeTab === item.id;
                        return (
                            <button
                                key={item.id}
                                onClick={() => {
                                    if (item.id === 'ai') {
                                        handleGenerateReport();
                                    } else {
                                        setActiveTab(item.id);
                                    }
                                }}
                                className={`w-full flex items-center p-3 rounded-xl transition-all duration-200 group ${active
                                        ? 'bg-xandeum-blue/10 text-xandeum-blue shadow-sm border border-xandeum-blue/20'
                                        : 'text-slate-400 hover:bg-white/5 hover:text-slate-200'
                                    } ${isSidebarCollapsed ? 'justify-center' : ''}`}
                                title={isSidebarCollapsed ? item.name : ''}
                            >
                                <Icon size={20} className={active ? 'text-xandeum-blue' : 'text-slate-400 group-hover:text-slate-200'} />
                                {!isSidebarCollapsed && <span className="ml-3 font-medium">{item.name}</span>}
                                {!isSidebarCollapsed && item.id === 'ai' && <span className="ml-auto px-1.5 py-0.5 text-[10px] bg-xandeum-blue text-white rounded font-bold">BETA</span>}
                            </button>
                        );
                    })}
                </nav>

                <div className="p-4 border-t border-slate-800 space-y-2">
                    <button className={`flex items-center w-full text-slate-500 hover:text-slate-300 transition-colors p-2 rounded-lg hover:bg-slate-800/50 ${isSidebarCollapsed ? 'justify-center' : ''}`}>
                        <Settings size={20} />
                        {!isSidebarCollapsed && <span className="ml-3 text-sm font-medium">Settings</span>}
                    </button>
                    <button
                        onClick={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
                        className={`flex items-center w-full text-slate-500 hover:text-slate-300 transition-colors p-2 rounded-lg hover:bg-slate-800/50 ${isSidebarCollapsed ? 'justify-center' : ''}`}
                    >
                        {isSidebarCollapsed ? <ChevronRight size={20} /> : <ChevronLeft size={20} />}
                        {!isSidebarCollapsed && <span className="ml-3 text-sm font-medium">Collapse</span>}
                    </button>
                </div>
            </aside>

            {/* Main Content */}
            <main className="flex-1 min-w-0 flex flex-col overflow-hidden relative">
                {/* Header */}
                <header className="h-16 bg-[#0A0A0B]/80 backdrop-blur-md border-b border-white/5 flex items-center justify-between px-4 lg:px-8 z-10">
                    <div className="flex items-center">
                        <div className="lg:hidden w-8 h-8 relative mr-3">
                            <Image src="/xandeum-logo.png" alt="Xandeum" fill className="object-contain" />
                        </div>
                        <h2 className="text-lg font-semibold text-white capitalize">
                            {activeTab === 'map' ? 'Network Map' : activeTab === 'nodes' ? 'pNode Explorer' : 'Overview'}
                        </h2>
                    </div>
                    <div className="flex items-center space-x-4">
                        <span className="text-xs text-slate-500 font-mono hidden sm:block">
                            Last update: {lastRefreshed ? lastRefreshed.toLocaleTimeString() : '...'}
                        </span>
                        <button
                            onClick={handleExportData}
                            className="flex items-center gap-2 px-3 py-2 rounded-lg bg-white/5 border border-white/10 text-slate-400 hover:text-white hover:border-white/20 transition-all text-sm font-bold"
                        >
                            <Database size={18} />
                            <span className="hidden md:inline">Export</span>
                        </button>
                        <button
                            onClick={() => setIsCommandSidebarOpen(!isCommandSidebarOpen)}
                            title="Xandalyze AI"
                            className={`flex items-center justify-center p-2 rounded-lg transition-all ${isCommandSidebarOpen
                                    ? 'bg-xandeum-blue text-white shadow-lg shadow-xandeum-blue/20'
                                    : 'bg-xandeum-blue/10 border border-xandeum-blue/20 text-xandeum-blue hover:bg-xandeum-blue/20'
                                }`}
                        >
                            <Sparkles size={18} />
                        </button>
                        <button
                            onClick={loadData}
                            disabled={loading}
                            className={`p-2 rounded-lg bg-white/5 border border-white/10 text-slate-400 hover:text-white hover:border-white/20 transition-all ${loading ? 'animate-spin' : ''}`}
                        >
                            <RefreshCw size={18} />
                        </button>
                        <div className="h-8 w-8 rounded-full bg-gradient-to-r from-xandeum-blue to-xandeum-purple border-2 border-[#0A0A0B] shadow-lg"></div>
                    </div>
                </header>

                {/* Scrollable Content */}
                <div className="flex-1 overflow-y-auto p-4 lg:p-8 pb-24 lg:pb-8 scroll-smooth custom-scrollbar">

                    {activeTab === 'dashboard' && (
                        <div className="animate-in fade-in slide-in-from-bottom-4 duration-500 max-w-[1600px] mx-auto w-full">
                            {/* Top Stats Row */}
                            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 lg:gap-6 mb-8">
                                <StatCard
                                    title="Total pNodes"
                                    value={stats.totalNodes}
                                    subValue="+12"
                                    trend="up"
                                    icon={<Server size={20} />}
                                    color="blue"
                                />
                                <StatCard
                                    title="Active Nodes"
                                    value={stats.activeNodes}
                                    subValue={`${Math.round((stats.activeNodes / stats.totalNodes) * 100)}% uptime`}
                                    trend="up"
                                    icon={<Activity size={20} />}
                                    color="green"
                                />
                                <StatCard
                                    title="Storage Capacity"
                                    value={`${stats.totalStorage.toLocaleString()} TB`}
                                    subValue="+1.2 PB"
                                    trend="up"
                                    icon={<Database size={20} />}
                                    color="purple"
                                />
                                <StatCard
                                    title="Avg Latency"
                                    value={`${Math.round(stats.avgLatency)} ms`}
                                    subValue="-5 ms"
                                    trend="down"
                                    icon={<Globe size={20} />}
                                    color="orange"
                                />
                            </div>

                            {/* Charts Row */}
                            <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 mb-8">
                                <div className="xl:col-span-2 min-h-[400px]">
                                    <LatencyChart nodes={nodes} />
                                </div>
                                <div className="min-h-[400px]">
                                    <StatusPieChart nodes={nodes} />
                                </div>
                            </div>

                            {/* Global Topology Row */}
                            <div className="mb-8 h-[500px]">
                                <GeographicalMap nodes={nodes} />
                            </div>

                            {/* Node Table */}
                            <div className="min-h-[500px] mb-8 overflow-hidden">
                                <NodeTable
                                    nodes={nodes}
                                    onAnalyzeNode={(node) => {
                                        setAiCommandPrompt(`Analyze this specific pNode: ${node.identityPubkey}. It has a latency of ${node.latency}ms and status ${node.status}. What can you tell me about its health?`);
                                        setIsCommandSidebarOpen(true);
                                    }}
                                />
                            </div>
                        </div>
                    )}

                    {activeTab === 'nodes' && (
                        <div className="h-full animate-in fade-in slide-in-from-bottom-4 duration-500">
                            <div className="mb-6">
                                <h3 className="text-2xl font-black text-white">Node Explorer</h3>
                                <p className="text-slate-500">Detailed view of all discovered pNodes in the Xandeum network.</p>
                            </div>
                            <div className="h-[calc(100vh-250px)]">
                                <NodeTable
                                    nodes={nodes}
                                    onAnalyzeNode={(node) => {
                                        setAiCommandPrompt(`Analyze this specific pNode: ${node.identityPubkey}. It has a latency of ${node.latency}ms and status ${node.status}. What can you tell me about its health?`);
                                        setIsCommandSidebarOpen(true);
                                    }}
                                />
                            </div>
                        </div>
                    )}

                    {activeTab === 'map' && (
                        <div className="h-full animate-in fade-in slide-in-from-bottom-4 duration-500">
                            <div className="mb-6">
                                <h3 className="text-2xl font-black text-white">Network Topology</h3>
                                <p className="text-slate-500">Real-time geographical distribution of Xandeum pNodes across the globe.</p>
                            </div>
                            <div className="h-[calc(100vh-250px)] min-h-[600px]">
                                <GeographicalMap nodes={nodes} />
                            </div>
                        </div>
                    )}
                </div>

                {/* Floating Bottom Bar (Mobile Only) */}
                <div className="lg:hidden fixed bottom-6 left-6 right-6 z-50">
                    <div className="bg-[#0A0A0B]/80 backdrop-blur-xl border border-white/10 rounded-2xl p-2 flex items-center justify-around shadow-2xl shadow-black/50">
                        {NAV_ITEMS.map((item) => {
                            const Icon = item.icon === 'Server' ? Server : item.icon === 'Map' ? MapIcon : item.icon === 'Sparkles' ? Sparkles : LayoutDashboard;
                            const active = activeTab === item.id;
                            return (
                                <button
                                    key={item.id}
                                    onClick={() => {
                                        if (item.id === 'ai') {
                                            handleGenerateReport();
                                        } else {
                                            setActiveTab(item.id);
                                        }
                                    }}
                                    className={`flex flex-col items-center justify-center p-2 rounded-xl transition-all duration-200 ${active
                                            ? 'text-xandeum-blue'
                                            : 'text-slate-400 hover:text-slate-200'
                                        }`}
                                >
                                    <Icon size={20} className={active ? 'text-xandeum-blue' : 'text-slate-400'} />
                                    <span className="text-[10px] font-bold mt-1 uppercase tracking-tighter">{item.name.split(' ')[0]}</span>
                                </button>
                            );
                        })}
                    </div>
                </div>
            </main>

            {/* Right Sidebar Resizer (Desktop Only) */}
            {isCommandSidebarOpen && (
                <div
                    className={`hidden lg:flex w-1 bg-slate-800 hover:bg-indigo-500 cursor-col-resize transition-colors z-30 ${isResizing ? 'bg-indigo-500' : ''}`}
                    onMouseDown={startResizing}
                >
                    <div className="h-full flex items-center justify-center">
                        <GripVertical size={12} className="text-slate-600" />
                    </div>
                </div>
            )}

            {/* Gemini AI Modal */}
            {isAiModalOpen && (
                <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-md z-50 flex items-center justify-center p-0 sm:p-4">
                    <div className="bg-slate-900 border border-indigo-500/30 w-full max-w-3xl h-full sm:h-auto sm:max-h-[90vh] sm:rounded-3xl shadow-2xl shadow-indigo-500/20 overflow-hidden flex flex-col">
                        <div className="p-6 border-b border-slate-800 bg-slate-900/80 backdrop-blur-md flex justify-between items-center sticky top-0 z-10">
                            <div className="flex items-center gap-4">
                                <div className="p-3 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-2xl text-white shadow-lg shadow-indigo-500/20">
                                    <Bot size={28} />
                                </div>
                                <div>
                                    <h3 className="text-2xl font-black text-white tracking-tight">Xandalyze AI Architect</h3>
                                    <div className="flex items-center gap-2">
                                        <span className="flex h-2 w-2 rounded-full bg-emerald-500 animate-pulse"></span>
                                        <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">Network Intelligence Engine</p>
                                    </div>
                                </div>
                            </div>
                            <button
                                onClick={() => setIsAiModalOpen(false)}
                                className="p-2 hover:bg-slate-800 rounded-full text-slate-500 hover:text-white transition-colors"
                            >
                                <X size={24} />
                            </button>
                        </div>

                        <div className="p-8 overflow-y-auto flex-1 custom-scrollbar">
                            {aiLoading ? (
                                <div className="flex flex-col items-center justify-center h-80 space-y-6">
                                    <div className="relative">
                                        <div className="w-20 h-20 border-4 border-indigo-500/20 rounded-full"></div>
                                        <div className="w-20 h-20 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin absolute top-0 left-0"></div>
                                        <Bot className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-indigo-400 animate-pulse" size={32} />
                                    </div>
                                    <div className="text-center">
                                        <p className="text-xl font-bold text-white">Synthesizing Network Data</p>
                                        <p className="text-slate-500 text-sm mt-1">Analyzing pNode gossip protocols and latency vectors...</p>
                                    </div>
                                </div>
                            ) : aiError ? (
                                <div className="p-8 bg-rose-500/5 border border-rose-500/20 rounded-3xl text-center">
                                    <div className="w-16 h-16 bg-rose-500/10 rounded-full flex items-center justify-center mx-auto mb-4">
                                        <AlertCircle className="text-rose-500" size={32} />
                                    </div>
                                    <h4 className="text-xl font-bold text-white mb-2">Analysis Interrupted</h4>
                                    <p className="text-slate-400 max-w-md mx-auto">{aiError}</p>
                                    <button
                                        onClick={() => setIsAiModalOpen(false)}
                                        className="mt-6 px-8 py-3 bg-slate-800 hover:bg-slate-700 text-white rounded-xl font-bold transition-all"
                                    >
                                        Return to Dashboard
                                    </button>
                                </div>
                            ) : aiReport ? (
                                <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
                                    {/* Health Score */}
                                    <div className="bg-gradient-to-br from-slate-800/50 to-slate-900/50 p-6 rounded-3xl border border-slate-700/50 shadow-inner">
                                        <div className="flex items-center justify-between mb-4">
                                            <span className="text-slate-400 font-bold text-xs uppercase tracking-widest">Network Health Index</span>
                                            <span className={`text-2xl font-black ${aiReport.healthScore > 80 ? 'text-emerald-400' :
                                                    aiReport.healthScore > 60 ? 'text-yellow-400' : 'text-rose-400'
                                                }`}>
                                                {aiReport.healthScore}%
                                            </span>
                                        </div>
                                        <div className="w-full h-4 bg-slate-950 rounded-full overflow-hidden p-1 border border-slate-800">
                                            <div
                                                className={`h-full rounded-full transition-all duration-1000 ease-out ${aiReport.healthScore > 80 ? 'bg-gradient-to-r from-emerald-600 to-emerald-400' :
                                                        aiReport.healthScore > 60 ? 'bg-gradient-to-r from-yellow-600 to-yellow-400' :
                                                            'bg-gradient-to-r from-rose-600 to-rose-400'
                                                    }`}
                                                style={{ width: `${aiReport.healthScore}%` }}
                                            />
                                        </div>
                                    </div>

                                    {/* Summary */}
                                    <div className="space-y-3">
                                        <div className="flex items-center gap-2 text-indigo-400">
                                            <Sparkles size={18} />
                                            <h4 className="font-black text-xs uppercase tracking-[0.2em]">Executive Summary</h4>
                                        </div>
                                        <div className="text-slate-300 leading-relaxed bg-indigo-500/[0.03] p-6 rounded-3xl border border-indigo-500/10 text-lg font-medium italic">
                                            &quot;{aiReport.summary}&quot;
                                        </div>
                                    </div>

                                    {/* Recommendations */}
                                    <div className="space-y-4">
                                        <div className="flex items-center gap-2 text-emerald-400">
                                            <Activity size={18} />
                                            <h4 className="font-black text-xs uppercase tracking-[0.2em]">Optimization Vectors</h4>
                                        </div>
                                        <div className="grid grid-cols-1 gap-3">
                                            {aiReport.recommendations.map((rec, idx) => (
                                                <div key={idx} className="flex items-start gap-4 text-slate-300 bg-slate-800/30 p-4 rounded-2xl border border-slate-800/50 hover:border-emerald-500/30 transition-colors group">
                                                    <div className="w-8 h-8 rounded-lg bg-emerald-500/10 flex items-center justify-center text-emerald-500 font-bold text-sm shrink-0 group-hover:bg-emerald-500 group-hover:text-white transition-all">
                                                        {idx + 1}
                                                    </div>
                                                    <p className="text-sm font-medium leading-relaxed">{rec}</p>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                </div>
                            ) : null}
                        </div>

                        {!aiLoading && !aiError && (
                            <div className="p-6 border-t border-slate-800 bg-slate-900/80 backdrop-blur-md flex justify-end">
                                <button
                                    onClick={() => setIsAiModalOpen(false)}
                                    className="px-10 py-3 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl transition-all font-bold shadow-lg shadow-indigo-600/20 active:scale-95"
                                >
                                    Dismiss Report
                                </button>
                            </div>
                        )}
                    </div>
                </div>
            )}

            <AICommandSidebar
                isOpen={isCommandSidebarOpen}
                onClose={() => {
                    setIsCommandSidebarOpen(false);
                    setAiCommandPrompt('');
                }}
                initialPrompt={aiCommandPrompt}
                width={rightSidebarWidth}
                nodes={nodes}
            />
        </div>
    );
}
