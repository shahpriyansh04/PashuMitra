import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, ExternalLink } from 'lucide-react';
import { Loading } from '../components/shared/Loading';
import { Scheme } from '../types/schemes';
import { schemesApi } from '../services/schemesApi';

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
      .replace(/&amp;/g, '&')
      .replace(/&quot;/g, '"')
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
          <h4 key={index} className="pt-3 font-semibold">
            {content}
          </h4>
        );
      }
      
      // Check if it's a markdown italic (wrapped in ***)
      if (trimmedLine.match(/^\*\*\*(.+)\*\*\*$/)) {
        const content = trimmedLine.replace(/^\*\*\*|\*\*\*$/g, '');
        return (
          <h4 key={index} className="pt-3 font-semibold">
            {content}
          </h4>
        );
      }

      // Check if it's a step (Step 1:, Step 2:, etc.)
      if (trimmedLine.match(/^(Step\s+\d+:|Mode:|Note\s*\d*:|\d+\.\s)/i)) {
        return (
          <p key={index} className="border-t border-rule pt-2 leading-relaxed">{trimmedLine}</p>
        );
      }

      // Check if it's a bullet point
      if (trimmedLine.startsWith('-') || trimmedLine.startsWith('•')) {
        return (
          <div key={index} className="flex items-start gap-3">
            <span aria-hidden className="mt-[11px] h-px w-3 flex-none bg-ink" />
            <p className="leading-relaxed">{trimmedLine.substring(1).trim()}</p>
          </div>
        );
      }

      // Regular paragraph
      return (
        <p key={index} className="leading-relaxed">
          {trimmedLine}
        </p>
      );
    });
  };

  if (loading) return <Loading className="py-12">Loading scheme details...</Loading>;

  if (error || !scheme) {
    return (
      <div className="py-12">
        <p className="mb-5 font-display text-2xl font-medium text-brick">{error || 'Scheme not found'}</p>
        <button onClick={() => navigate('/schemes')} className="btn-primary">Back to Schemes</button>
      </div>
    );
  }

  const hasLinks = scheme.references && scheme.references.length > 0;
  const chapters = [
    { title: 'Detailed Description', text: scheme.detailedDescription },
    { title: 'Benefits', text: scheme.benefitsDetailed || scheme.benefits },
    { title: 'Eligibility Criteria', text: scheme.eligibilityDescription },
    { title: 'Application Process', text: scheme.applicationProcess },
    { title: 'Documents Required', text: scheme.documentsRequiredDetailed || scheme.documentsRequired },
  ];

  return (
    <div>
      <button onClick={() => navigate('/schemes')} className="mt-2 flex min-h-[44px] items-center gap-2 text-stone transition-colors hover:text-brick">
        <ArrowLeft className="h-[18px] w-[18px]" aria-hidden /> Back to Schemes
      </button>

      <div className="border-b-[1.5px] border-ink pb-6 pt-2">
        <h1 className="max-w-[28ch] font-display text-[30px] font-medium leading-[1.15] tracking-[-0.01em] sm:text-[38px]">{scheme.schemeName}</h1>
        <p className="mt-2 text-stone">{scheme.tags.join(', ')}</p>
      </div>

      <div className="grid gap-x-12 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="min-w-0">
          <section className="grid gap-x-8 gap-y-2 py-7 md:grid-cols-[12rem_minmax(0,1fr)]">
            <h3 className="section-title">Overview</h3>
            <p className="max-w-[70ch] text-lg leading-relaxed">{scheme.briefDescription}</p>
          </section>
          {chapters.map(({ title, text }) => (
            <section key={title} className="grid gap-x-8 gap-y-2 border-t border-rule py-7 md:grid-cols-[12rem_minmax(0,1fr)]">
              <h3 className="section-title">{title}</h3>
              <div className="min-w-0 max-w-[70ch] space-y-2.5 break-words">{formatText(text)}</div>
            </section>
          ))}
        </div>

        <aside className="border-rule py-7 max-lg:order-first max-lg:border-b lg:border-l lg:pl-8">
          {scheme.implementingAgency && (
            <section className="mb-7">
              <h3 className="section-title">Implementing Agency</h3>
              <p className="mt-1 leading-normal">{scheme.implementingAgency}</p>
            </section>
          )}
          {hasLinks && (
            <section>
              <h3 className="section-title mb-2">References & Links</h3>
              <ul className="border-b border-rule">
                {scheme.references.map((ref) => (
                  <li key={ref.url + ref.title} className="border-t border-rule">
                    <a href={ref.url} target="_blank" rel="noopener noreferrer" className="flex min-h-[44px] items-center justify-between gap-3 py-2 leading-snug hover:text-brick">
                      <span className="min-w-0 break-words">{ref.title}</span>
                      <ExternalLink className="h-[18px] w-[18px] flex-none" aria-hidden />
                    </a>
                  </li>
                ))}
              </ul>
              <a href={scheme.references[0].url} target="_blank" rel="noopener noreferrer" className="btn-primary mt-5 w-full">
                Apply Now <ExternalLink className="h-[18px] w-[18px]" aria-hidden />
              </a>
            </section>
          )}
        </aside>
      </div>
    </div>
  );
};

export default SchemeDetail;
