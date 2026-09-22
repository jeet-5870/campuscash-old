import React from 'react';
import { X, ShieldCheck, Lock, FileText, Activity, Users, HelpCircle, Mail, Cookie, EyeOff } from 'lucide-react';

export type ComplianceTab =
  | 'terms'
  | 'privacy'
  | 'security'
  | 'status'
  | 'community'
  | 'docs'
  | 'contact'
  | 'cookies'
  | 'do_not_share';

interface ComplianceModalProps {
  isOpen: boolean;
  activeTab: ComplianceTab | null;
  onClose: () => void;
}

export const ComplianceModal: React.FC<ComplianceModalProps> = ({ isOpen, activeTab, onClose }) => {
  if (!isOpen || !activeTab) return null;

  const contentMap: Record<
    ComplianceTab,
    { title: string; icon: any; category: string; description: string; content: string[] }
  > = {
    terms: {
      title: 'Terms of Service',
      icon: FileText,
      category: 'Legal & Platform Policy',
      description: 'Terms governing student benefit claims, course discovery, and creator campaign participation.',
      content: [
        '1. Eligibility: CampusCash services are available to verified Class 12, Diploma, and Undergraduate students in India.',
        '2. Benefit Claims: Course fee waivers and admission cashbacks are disbursed upon formal institutional confirmation of enrollment.',
        '3. Creator Campaigns: Creator payouts are released afterASC compliance checks and brand manager approval.',
        '4. Account Integrity: Single-user account verification prevents duplicate benefit claims or fraudulent enrollment submissions.',
      ],
    },
    privacy: {
      title: 'Privacy Policy',
      icon: Lock,
      category: 'Data Protection & Confidentiality',
      description: 'How CampusCash handles student personal information, academic documents, and KYC data.',
      content: [
        '1. Data Collection: We collect Name, Email Address, Phone Number, City, and Academic Verification Documents.',
        '2. Data Usage: Information is exclusively used for verifying course eligibility, processing payouts, and facilitating student admission perks.',
        '3. Third-Party Sharing: We never sell student data to unauthorized third parties or marketing brokers.',
        '4. Encryption: All stored documents and credentials are encrypted using industry-standard AES-256 protocols.',
      ],
    },
    security: {
      title: 'Security Architecture',
      icon: ShieldCheck,
      category: 'Financial & Infrastructure Security',
      description: 'Institutional double-entry ledger security, session validation, and data protection standard.',
      content: [
        '1. Double-Entry Ledger: Immutable transaction records ensure exact tracking of spendable balances, hold balances, and disbursements.',
        '2. Session Integrity: Protected route guards enforce strict role-based access controls on every API call and URL transition.',
        '3. Payment Protection: Bank details, UPI IDs, and financial card numbers are masked and stored securely.',
        '4. Vulnerability Audit: Continuous security monitoring prevents privilege escalation and direct URL parameter tampering.',
      ],
    },
    status: {
      title: 'Platform Operational Status',
      icon: Activity,
      category: 'System Health & Availability',
      description: 'Real-time operational status across CampusCash services, databases, and payment pipelines.',
      content: [
        '1. Web Application & Dashboard: 100% Operational (99.99% Uptime)',
        '2. Course Discovery & Application API: 100% Operational',
        '3. UGC Creator Deliverables Pipeline: 100% Operational',
        '4. Double-Entry Wallet & Bank Payout Engine: 100% Operational',
      ],
    },
    community: {
      title: 'Community Guidelines',
      icon: Users,
      category: 'Student Creator Ecosystem Rules',
      description: 'Standards for UGC creator campaigns, brand partner engagement, and community interactions.',
      content: [
        '1. Authentic Engagement: Creator deliverables must showcase genuine student experiences and clear brand disclosures (#Ad / #Sponsored).',
        '2. Respectful Communication: Zero tolerance for harassment, fraudulent submissions, or deceptive content.',
        '3. Intellectual Property: Creators retain original copyright while granting campaign publication licenses to brand partners.',
      ],
    },
    docs: {
      title: 'Platform Documentation',
      icon: HelpCircle,
      category: 'Guides & Institutional APIs',
      description: 'Comprehensive documentation for students, partner institutions, and UGC brand managers.',
      content: [
        '1. Student Guide: How to discover courses, apply for fee waiver passes, and link bank/UPI accounts for payouts.',
        '2. Institute Admin Guide: Course catalog management, applicant verification, and admission benefit claim audits.',
        '3. Brand Manager Guide: Brief creation, creator applicant selection, content moderation guidelines, and payout approvals.',
      ],
    },
    contact: {
      title: 'Contact Support',
      icon: Mail,
      category: 'Direct Platform Helpdesk',
      description: 'Reach out to the CampusCash support team for assistance with applications, accounts, or payouts.',
      content: [
        '• Student Support Email: support@campuscash.edu.in',
        '• Institutional Partnerships: partners@campuscash.edu.in',
        '• Brand Manager Support: brands@campuscash.edu.in',
        '• Toll-Free Helpline: 1800-123-CAMPUS (Mon-Sat, 9:00 AM - 6:00 PM IST)',
      ],
    },
    cookies: {
      title: 'Manage Cookie Preferences',
      icon: Cookie,
      category: 'Privacy Settings & Local Storage',
      description: 'Control how session tokens and preference cookies are stored on your device.',
      content: [
        '• Essential Authentication Cookies: Required for session persistence and protected route navigation (Active).',
        '• Functional Preferences: Remembers your active sub-tabs and filter selections (Active).',
        '• Third-Party Tracking Cookies: Completely disabled on CampusCash.',
      ],
    },
    do_not_share: {
      title: 'Do Not Share My Personal Information',
      icon: EyeOff,
      category: 'Data Privacy Opt-Out',
      description: 'Confirm your preference to restrict personal data sharing under state and national data privacy laws.',
      content: [
        'CampusCash strictly protects student privacy. We DO NOT sell, rent, or trade your personal data, phone numbers, or academic documents to third parties.',
        'Your profile data is strictly limited to verified institutional admission processors and approved brand manager campaign workflows.',
        'Your explicit data protection opt-out status is currently ACTIVE across all CampusCash services.',
      ],
    },
  };

  const item = contentMap[activeTab];
  const Icon = item.icon;

  return (
    <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-in fade-in duration-200">
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 max-w-lg w-full space-y-4 shadow-2xl relative">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800 transition-all"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-3 border-b border-slate-800 pb-4">
          <div className="w-10 h-10 rounded-lg bg-emerald-950 border border-emerald-800 flex items-center justify-center text-emerald-400">
            <Icon className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[10px] font-mono text-emerald-400 uppercase tracking-wider font-semibold">
              {item.category}
            </span>
            <h2 className="text-lg font-bold text-white tracking-tight">{item.title}</h2>
          </div>
        </div>

        <p className="text-xs text-slate-300">{item.description}</p>

        <div className="bg-slate-950 border border-slate-800/80 rounded-lg p-4 space-y-2 text-xs text-slate-300 max-h-60 overflow-y-auto">
          {item.content.map((paragraph, idx) => (
            <p key={idx} className="leading-relaxed">{paragraph}</p>
          ))}
        </div>

        <div className="flex items-center justify-end pt-2">
          <button
            onClick={onClose}
            className="bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs px-5 py-2 rounded-lg transition-all shadow-md shadow-emerald-500/20"
          >
            Close & Acknowledge
          </button>
        </div>
      </div>
    </div>
  );
};
