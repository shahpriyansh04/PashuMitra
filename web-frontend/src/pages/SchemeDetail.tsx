import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Building2,
  FileText,
  CheckCircle,
  ClipboardList,
  ExternalLink,
  Loader2,
  AlertCircle,
  Sparkles
} from 'lucide-react';
import { Scheme } from '../types/schemes';
import { schemesApi } from '../services/schemesApi';
import { GlowCard } from '../components/ui/glow-card';
import { GradientText } from '../components/ui/sparkles-text';

const SchemeDetail = () => {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const [scheme, setScheme] = useState<Scheme | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchScheme = async () => {
      if (!slug) return;
      
      try {
        setLoading(true);
        const data = await schemesApi.getSchemeBySlug(slug);
        if (data) {
          setScheme(data);
        } else {
          setError('Scheme not found');
        }
      } catch (err) {
        setError('Failed to load scheme details');
        console.error(err);
      } finally {
        setLoading(false);
      }
    };

    fetchScheme();
  }, [slug]);

  const formatText = (text: string) => {
    if (!text) return null;
    
    // Replace HTML entities
    const decoded = text
      .replace(/&quot;/g, '"')
      .replace(/&amp;/g, '&')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/<br>/g, '\n')
      .replace(/<br\/>/g, '\n');

    // Split by newlines and process
    const lines = decoded.split('\n').filter(line => line.trim());
    
    return lines.map((line, index) => {
      const trimmedLine = line.trim();
      
      // Check if it's a markdown bold (wrapped in **)
      if (trimmedLine.match(/^\*\*(.+)\*\*$/)) {
        const content = trimmedLine.replace(/^\*\*|\*\*$/g, '');
        return (
          <h4 key={index} className="font-bold text-slate-800 mt-4 mb-2 text-base">
            {content}
          </h4>
        );
      }
      
      // Check if it's a markdown italic (wrapped in ***)
      if (trimmedLine.match(/^\*\*\*(.+)\*\*\*$/)) {
        const content = trimmedLine.replace(/^\*\*\*|\*\*\*$/g, '');
        return (
          <h4 key={index} className="font-bold text-slate-800 mt-4 mb-2 text-base">
            {content}
          </h4>
        );
      }

      // Check if it's a step (Step 1:, Step 2:, etc.)
      if (trimmedLine.match(/^(Step\s+\d+:|Mode:|Note\s*\d*:|\d+\.\s)/i)) {
        return (
          <div key={index} className="flex items-start gap-3 mt-3">
            <div className="w-2 h-2 rounded-full bg-emerald-500 mt-2 flex-shrink-0" />
            <p className="text-slate-700 leading-relaxed">{trimmedLine}</p>
          </div>
        );
      }

      // Check if it's a bullet point
      if (trimmedLine.startsWith('-') || trimmedLine.startsWith('•')) {
        return (
          <div key={index} className="flex items-start gap-3 mt-2">
            <CheckCircle className="w-4 h-4 text-emerald-500 mt-1 flex-shrink-0" />
            <p className="text-slate-700 leading-relaxed">{trimmedLine.substring(1).trim()}</p>
          </div>
        );
      }

      // Regular paragraph
      return (
        <p key={index} className="text-slate-700 leading-relaxed mt-2">
          {trimmedLine}
        </p>
      );
    });
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-12 h-12 text-emerald-500 animate-spin mx-auto mb-4" />
          <p className="text-slate-600 font-medium">Loading scheme details...</p>
        </div>
      </div>
    );
  }

  if (error || !scheme) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <AlertCircle className="w-12 h-12 text-rose-500 mx-auto mb-4" />
          <p className="text-slate-600 font-medium mb-4">{error || 'Scheme not found'}</p>
          <button
            onClick={() => navigate('/government-schemes')}
            className="px-6 py-2.5 bg-gradient-to-r from-emerald-500 to-teal-500 text-white rounded-xl font-medium hover:shadow-lg hover:shadow-emerald-500/30 transition-all"
          >
            Back to Schemes
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen pt-5 pb-8">
      <div className="max-w-5xl mx-auto space-y-6">
        {/* Back Button */}
        <button
          onClick={() => navigate('/government-schemes')}
          className="flex items-center gap-2 text-slate-600 hover:text-slate-800 transition-colors"
        >
          <ArrowLeft className="w-5 h-5" />
          <span className="font-medium">Back to Schemes</span>
        </button>

        {/* Header */}
        <GlowCard glowColor="green">
          <div className="flex items-start gap-4">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-500 flex items-center justify-center shadow-lg shadow-emerald-500/30 flex-shrink-0">
              <Sparkles className="w-7 h-7 text-white" />
            </div>
            <div className="flex-1">
              <h1 className="text-2xl font-bold text-slate-800 mb-3">
                <GradientText>{scheme.schemeName}</GradientText>
              </h1>
              <div className="flex flex-wrap gap-2">
                {scheme.tags.map((tag, index) => (
                  <span
                    key={index}
                    className="px-3 py-1 bg-emerald-100 text-emerald-700 text-xs font-semibold rounded-full border border-emerald-200"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </GlowCard>

        {/* Brief Description */}
        <GlowCard glowColor="green">
          <h3 className="text-lg font-bold text-slate-800 mb-3">Overview</h3>
          <p className="text-slate-700 leading-relaxed">{scheme.briefDescription}</p>
        </GlowCard>

        {/* Implementing Agency */}
        {scheme.implementingAgency && (
          <GlowCard glowColor="green">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-sky-500 to-blue-500 flex items-center justify-center shadow-lg shadow-sky-500/20 flex-shrink-0">
                <Building2 className="w-5 h-5 text-white" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-slate-800 mb-1">Implementing Agency</h3>
                <p className="text-slate-700">{scheme.implementingAgency}</p>
              </div>
            </div>
          </GlowCard>
        )}

        {/* References */}
        {scheme.references && scheme.references.length > 0 && (
          <GlowCard glowColor="green">
            <div className="flex items-start gap-3 mb-4">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-purple-500 to-violet-500 flex items-center justify-center shadow-lg shadow-purple-500/20 flex-shrink-0">
                <ExternalLink className="w-5 h-5 text-white" />
              </div>
              <h3 className="text-lg font-bold text-slate-800">References & Links</h3>
            </div>
            <div className="space-y-2">
              {scheme.references.map((ref, index) => (
                <a
                  key={index}
                  href={ref.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border-2 border-slate-200 hover:border-purple-200 hover:bg-purple-50 transition-all group"
                >
                  <span className="text-slate-700 font-medium group-hover:text-purple-700">
                    {ref.title}
                  </span>
                  <ExternalLink className="w-4 h-4 text-slate-400 group-hover:text-purple-500" />
                </a>
              ))}
            </div>
          </GlowCard>
        )}

        {/* Detailed Description */}
        <GlowCard glowColor="green">
          <div className="flex items-start gap-3 mb-4">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-500 to-orange-500 flex items-center justify-center shadow-lg shadow-amber-500/20 flex-shrink-0">
              <FileText className="w-5 h-5 text-white" />
            </div>
            <h3 className="text-lg font-bold text-slate-800">Detailed Description</h3>
          </div>
          <div className="space-y-2">{formatText(scheme.detailedDescription)}</div>
        </GlowCard>

        {/* Benefits */}
        <GlowCard glowColor="green">
          <div className="flex items-start gap-3 mb-4">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-500 flex items-center justify-center shadow-lg shadow-emerald-500/20 flex-shrink-0">
              <CheckCircle className="w-5 h-5 text-white" />
            </div>
            <h3 className="text-lg font-bold text-slate-800">Benefits</h3>
          </div>
          <div className="space-y-2">{formatText(scheme.benefitsDetailed || scheme.benefits)}</div>
        </GlowCard>

        {/* Eligibility */}
        <GlowCard glowColor="green">
          <div className="flex items-start gap-3 mb-4">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-rose-500 to-pink-500 flex items-center justify-center shadow-lg shadow-rose-500/20 flex-shrink-0">
              <ClipboardList className="w-5 h-5 text-white" />
            </div>
            <h3 className="text-lg font-bold text-slate-800">Eligibility Criteria</h3>
          </div>
          <div className="space-y-2">{formatText(scheme.eligibilityDescription)}</div>
        </GlowCard>

        {/* Application Process */}
        <GlowCard glowColor="green">
          <div className="flex items-start gap-3 mb-4">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-sky-500 to-cyan-500 flex items-center justify-center shadow-lg shadow-sky-500/20 flex-shrink-0">
              <ClipboardList className="w-5 h-5 text-white" />
            </div>
            <h3 className="text-lg font-bold text-slate-800">Application Process</h3>
          </div>
          <div className="space-y-2">{formatText(scheme.applicationProcess)}</div>
        </GlowCard>

        {/* Documents Required */}
        <GlowCard glowColor="green">
          <div className="flex items-start gap-3 mb-4">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-500 flex items-center justify-center shadow-lg shadow-indigo-500/20 flex-shrink-0">
              <FileText className="w-5 h-5 text-white" />
            </div>
            <h3 className="text-lg font-bold text-slate-800">Documents Required</h3>
          </div>
          <div className="space-y-2">
            {formatText(scheme.documentsRequiredDetailed || scheme.documentsRequired)}
          </div>
        </GlowCard>

        {/* Action Button */}
        {scheme.references && scheme.references.length > 0 && (
          <div className="flex justify-center pt-4">
            <a
              href={scheme.references[0].url}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-2 px-8 py-3 bg-gradient-to-r from-emerald-500 to-teal-500 text-white rounded-xl font-semibold shadow-lg shadow-emerald-500/30 hover:shadow-xl hover:shadow-emerald-500/40 transition-all"
            >
              <span>Apply Now</span>
              <ExternalLink className="w-5 h-5" />
            </a>
          </div>
        )}
      </div>
    </div>
  );
};

export default SchemeDetail;
