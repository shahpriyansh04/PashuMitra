import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, ExternalLink, Loader2 } from 'lucide-react';
import { RecommendedScheme, Scheme } from '../types/schemes';
import { errorMessage } from '../services/api';
import { Figures } from '../components/shared/Figures';
import { Loading } from '../components/shared/Loading';
import { PageHead } from '../components/shared/PageHead';
import { Notice } from '../components/shared/Notice';
import { schemesApi } from '../services/schemesApi';

const GovernmentSchemes = () => {
  const navigate = useNavigate();
  const [schemes, setSchemes] = useState<Scheme[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [recommended, setRecommended] = useState<RecommendedScheme[] | null>(null);
  const [isRecommending, setIsRecommending] = useState(false);
  const [recommendError, setRecommendError] = useState('');

  const handleRecommend = async () => {
    setIsRecommending(true);
    setRecommendError('');
    try {
      setRecommended(await schemesApi.getRecommendedSchemes());
    } catch (err) {
      setRecommendError(errorMessage(err, 'Recommendations could not be loaded.'));
    } finally {
      setIsRecommending(false);
    }
  };

  useEffect(() => {
    const fetchSchemes = async () => {
      try {
        setLoading(true);
        setError(null);
        const data = await schemesApi.getAllSchemes();
        setSchemes(data);
      } catch (err) {
        setError(errorMessage(err, 'Failed to load schemes. Please try again later.'));
      } finally {
        setLoading(false);
      }
    };

    fetchSchemes();
  }, []);

  if (loading) {
    return (
      <div>
        <PageHead title="Government Schemes" note="Explore and apply for livestock and poultry welfare programs" />
        <Loading className="py-8">Loading government schemes...</Loading>
      </div>
    );
  }

  if (error) {
    return (
      <div>
        <PageHead title="Government Schemes" note="Explore and apply for livestock and poultry welfare programs" />
        <div className="py-10">
          <p className="font-display text-2xl font-medium text-brick">Unable to Load Schemes</p>
          <p className="mb-5 mt-1">{error}</p>
          <button onClick={() => window.location.reload()} className="btn-primary">Try Again</button>
        </div>
      </div>
    );
  }

  return (
    <div>
      <PageHead title="Government Schemes" note="Explore and apply for livestock and poultry welfare programs">
        <button onClick={handleRecommend} disabled={isRecommending} className="btn-primary">
          {isRecommending && <Loader2 className="h-[18px] w-[18px] animate-spin" aria-hidden />}
          Recommend Schemes
        </button>
      </PageHead>
      <Figures
        items={[
          { label: 'Available Schemes', value: schemes.length },
          { label: 'Last Updated', value: new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) },
        ]}
      />

      {recommendError && <div className="pt-5"><Notice>{recommendError}</Notice></div>}
      {recommended && (
        <section aria-labelledby="recommended-heading" className="mt-6 bg-brick-wash px-4 py-6 sm:px-6">
          <h2 id="recommended-heading" className="font-display text-2xl font-medium">Recommended for your farm</h2>
          <p className="mt-1 max-w-[80ch] leading-normal">
            Scored with fixed rules from your profile: animals, state, category, income and farm size. Schemes you cannot apply for are left out.
          </p>
          {recommended.length === 0 && <p className="mt-4 font-medium">No scheme in the list fits your profile.</p>}
          <ol className="mt-4">
            {recommended.map((scheme) => (
              <li key={scheme.slug} className="grid gap-x-6 gap-y-1 border-t border-rule py-3 sm:grid-cols-[6.5rem_minmax(0,1fr)]">
                <span className="text-stone"><span className="font-display text-[22px] font-medium text-ink">{scheme.score}</span> points</span>
                <div>
                  <Link to={`/schemes/${scheme.slug}`} className="text-link">{scheme.schemeName}</Link>
                  <ul className="mt-1 flex flex-wrap gap-x-5 text-stone">
                    {[...scheme.matching_criteria, ...scheme.missing_criteria].map((reason) => <li key={reason}>{reason}</li>)}
                  </ul>
                </div>
              </li>
            ))}
          </ol>
        </section>
      )}

      <div className="grid border-b border-rule lg:grid-cols-2">
        {schemes.map((scheme) => (
          <article
            key={scheme._id}
            onClick={() => navigate(`/schemes/${scheme.slug}`)}
            className="group flex cursor-pointer flex-col border-t border-rule py-6 transition-colors first:border-t-0 lg:odd:pr-8 lg:even:border-l lg:even:pl-8 lg:[&:nth-child(2)]:border-t-0"
          >
            <h3 className="line-clamp-2 font-display text-[21px] font-medium leading-snug group-hover:text-brick">{scheme.schemeName}</h3>
            <p className="mt-1 text-stone">
              {scheme.tags.slice(0, 3).join(', ')}
              {scheme.tags.length > 3 && ` +${scheme.tags.length - 3} more`}
            </p>
            <p className="mt-3 line-clamp-3 max-w-[70ch] leading-relaxed">{scheme.briefDescription}</p>
            {scheme.implementingAgency && (
              <p className="mt-3 leading-snug"><span className="text-stone">Implementing Agency: </span>{scheme.implementingAgency}</p>
            )}
            <div className="mt-auto pt-4">
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  navigate(`/schemes/${scheme.slug}`);
                }}
                className="btn-outline"
              >
                View Details <ArrowRight className="h-[18px] w-[18px]" aria-hidden />
              </button>
            </div>
          </article>
        ))}
      </div>

      <div className="mt-10 grid gap-x-12 gap-y-9 md:grid-cols-2">
        <section>
          <h3 className="section-title">Get Personalized Recommendations</h3>
          <p className="mb-3 mt-1.5 leading-relaxed">
            Click the "Recommend Schemes" button to get AI-powered scheme suggestions based on your farm profile,
            livestock type, and eligibility criteria.
          </p>
          <ul>
            {['Schemes matched to your farm size and type', 'Priority listing based on benefit amount', 'Deadline reminders for applications'].map((item) => (
              <li key={item} className="border-t border-rule py-2">{item}</li>
            ))}
          </ul>
        </section>

        {schemes.length > 0 && (
          <section>
            <h3 className="section-title">Helpful Resources</h3>
            <p className="mb-3 mt-1.5 leading-relaxed">Learn more about government schemes and how to apply</p>
            <ul>
              {[
                ['Department of Animal Husbandry', 'https://dahd.gov.in/'],
                ['National Livestock Mission Portal', 'https://nlm.udyamimitra.in/'],
              ].map(([label, href]) => (
                <li key={href} className="border-t border-rule">
                  <a href={href} target="_blank" rel="noopener noreferrer" className="flex min-h-[44px] items-center justify-between gap-4 font-medium hover:text-brick">
                    {label} <ExternalLink className="h-[18px] w-[18px] flex-none" aria-hidden />
                  </a>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </div>
  );
};

export default GovernmentSchemes;
