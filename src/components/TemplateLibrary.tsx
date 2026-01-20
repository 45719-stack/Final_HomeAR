import { useState } from 'react';
import { Lock, Zap, Crown } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import PaywallModal from './PaywallModal';
import { TEMPLATES, type Plan, type Template } from '../data/templates';

interface TemplateLibraryProps {
    userPlan: Plan;
    onSelect: (template: Template) => void;
}

export default function TemplateLibrary({ userPlan: propPlan, onSelect }: TemplateLibraryProps) {
    const { user } = useAuth();
    const navigate = useNavigate();
    const [activeTab, setActiveTab] = useState<Plan>('free');
    const [showPaywall, setShowPaywall] = useState(false);
    const [modalConfig, setModalConfig] = useState<{
        title: string;
        description: string;
        ctaLabel: string;
        onCtaClick?: () => void;
    }>({ title: '', description: '', ctaLabel: '' });

    // Prefer auth context user over prop, but fallback to prop or free
    const userPlan = user?.plan || propPlan || 'free';
    const isLoggedIn = !!user;

    const filteredTemplates = TEMPLATES.filter(t => t.tier === activeTab);

    const isLocked = (templateTier: Plan) => {
        // 1. Not Logged In OR Free Plan
        if (!isLoggedIn || userPlan === 'free') {
            // Lock Premium and Ultra
            if (templateTier === 'premium' || templateTier === 'ultra') return true;
            return false;
        }

        // 2. Premium Plan
        if (userPlan === 'premium') {
            // Lock Ultra only
            if (templateTier === 'ultra') return true;
            return false;
        }

        // 3. Ultra Plan -> All Unlocked
        return false;
    };

    const handleTemplateClick = (template: Template) => {
        if (isLocked(template.tier)) {
            // Determine Action
            if (!isLoggedIn) {
                setModalConfig({
                    title: "Locked Template",
                    description: "This template requires Premium access.",
                    ctaLabel: "Login to Upgrade",
                    onCtaClick: () => navigate('/login')
                });
            } else if (userPlan === 'free') {
                setModalConfig({
                    title: "Locked Template",
                    description: "This template requires Premium access.",
                    ctaLabel: "Upgrade to Premium",
                    onCtaClick: () => navigate('/upgrade')
                });
            } else if (userPlan === 'premium' && template.tier === 'ultra') {
                setModalConfig({
                    title: "Locked Template",
                    description: "This template requires Ultra access.",
                    ctaLabel: "Upgrade to Ultra",
                    onCtaClick: () => navigate('/upgrade')
                });
            } else {
                // Fallback
                setModalConfig({
                    title: "Locked Template",
                    description: "Please upgrade to access this template.",
                    ctaLabel: "Upgrade",
                    onCtaClick: () => navigate('/upgrade')
                });
            }
            setShowPaywall(true);
        } else {
            onSelect(template);
        }
    };

    return (
        <div className="space-y-6">
            <div className="flex items-center gap-2 p-1 bg-gray-100 dark:bg-gray-800 rounded-xl">
                {(['free', 'premium', 'ultra'] as Plan[]).map((tab) => (
                    <button
                        key={tab}
                        onClick={() => setActiveTab(tab)}
                        className={`
                            flex-1 py-2 px-4 rounded-lg text-sm font-semibold capitalize transition-all
                            ${activeTab === tab
                                ? 'bg-white dark:bg-gray-700 shadow-sm text-primary-600 dark:text-white'
                                : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200'}
                        `}
                    >
                        {tab}
                    </button>
                ))}
            </div>

            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                {filteredTemplates.map((template) => {
                    const locked = isLocked(template.tier);
                    return (
                        <div
                            key={template.id}
                            onClick={() => handleTemplateClick(template)}
                            className="group relative cursor-pointer"
                        >
                            <div className="relative aspect-square rounded-xl overflow-hidden shadow-sm border border-gray-100 dark:border-gray-800 group-hover:shadow-md transition-all">
                                <img
                                    src={template.image}
                                    alt={template.name}
                                    className={`w-full h-full object-cover transition-transform duration-500 group-hover:scale-110 ${locked ? 'grayscale blur-[1px] opacity-70' : ''}`}
                                    onError={(e) => {
                                        e.currentTarget.src = 'https://images.unsplash.com/photo-1618221195710-dd6b41faaea6?auto=format&fit=crop&w=400&q=80'; // Fallback
                                    }}
                                />

                                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent opacity-60"></div>

                                <span className="absolute bottom-2 left-2 text-white text-xs font-bold">
                                    {template.name}
                                </span>

                                {/* Badge */}
                                <div className="absolute top-2 right-2">
                                    {template.tier === 'premium' && <div className="bg-yellow-500/90 text-white p-1 rounded-full"><Zap size={12} fill="currentColor" /></div>}
                                    {template.tier === 'ultra' && <div className="bg-purple-500/90 text-white p-1 rounded-full"><Crown size={12} fill="currentColor" /></div>}
                                </div>

                                {/* Lock Overlay */}
                                {locked && (
                                    <div className="absolute inset-0 bg-black/40 backdrop-blur-[1px] flex items-center justify-center">
                                        <div className="bg-white/20 p-3 rounded-full backdrop-blur-md">
                                            <Lock className="text-white" size={24} />
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>
                    );
                })}
            </div>

            <PaywallModal
                isOpen={showPaywall}
                onClose={() => setShowPaywall(false)}
                title={modalConfig.title}
                description={modalConfig.description}
                ctaLabel={modalConfig.ctaLabel}
                onCtaClick={modalConfig.onCtaClick}
            />
        </div>
    );
}
