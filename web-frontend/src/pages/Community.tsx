import { useRef, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { DemoBadge } from '../components/shared/DemoBadge';
import { ArrowLeft, Heart, IndianRupee, MessageCircle, Send, Share2, Siren, Sprout } from 'lucide-react';
import { PageHead } from '../components/shared/PageHead';
import { Tabs } from '../components/shared/Tabs';
import { cn } from '../lib/utils';

type TabType = 'feed' | 'chat';

interface Post {
  id: string;
  author: { name: string; location: string };
  timestamp: string;
  content: string;
  likes: number;
  comments: number;
  shares: number;
  imageUrl?: string;
}

const INITIAL_POSTS: Post[] = [
  {
    id: '1',
    author: { name: 'Rajesh Kumar', location: 'Wayanad, Kerala' },
    timestamp: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
    content: "Just completed my first batch of 2000 broilers with the new automated feeding system! The results are incredible - 15% better feed conversion ratio and uniform growth across the flock. The birds reached market weight 3 days earlier than expected. For fellow farmers considering automation, the initial investment pays off within 6 months. The key is maintaining proper calibration and having backup systems. Anyone interested in the technical details, feel free to ask. Also sharing some photos of the setup and the healthy birds ready for market.",
    likes: 47,
    comments: 12,
    shares: 8,
    imageUrl: '/Broiler.jpg'
  },
  {
    id: '2',
    author: { name: 'Priya Menon', location: 'Thrissur, Kerala' },
    timestamp: new Date(Date.now() - 5 * 60 * 60 * 1000).toISOString(),
    content: "Monsoon biosecurity tips that saved my farm this season! 🌧️ After losing 200 birds last year due to monsoon-related diseases, I implemented strict protocols this time. Key changes: 1) Upgraded drainage system with proper slopes, 2) Installed additional ventilation fans for humidity control, 3) Changed bedding material twice weekly instead of monthly, 4) Implemented footbaths with disinfectant at all entry points, 5) Started using probiotics in drinking water. Result: Zero mortality this monsoon season! The investment was worth every rupee. Sharing detailed cost breakdown and supplier contacts with anyone who needs it.",
    likes: 89,
    comments: 23,
    shares: 15,
    imageUrl: '/monsoon.jpg'
  }
];

const TABS = [
  { id: 'feed', label: 'News Feed' },
  { id: 'chat', label: 'Farmer Chat' },
] as const;

const CHAT_GROUPS = [
  {
    name: 'Kerala Poultry Farmers',
    members: 234,
    active: 45,
    description: 'Main discussion group for broiler and layer farmers across Kerala',
    lastMessage: 'Dr. Rajesh: New vaccination schedule shared',
    lastTime: '2 min ago',
  },
  {
    name: 'Wayanad Livestock Group',
    members: 156,
    active: 32,
    description: 'Regional group for Wayanad district farmers',
    lastMessage: 'Maria: Feed prices update for this week',
    lastTime: '15 min ago',
  },
];

const Community = () => {
  const { farmer } = useAuth();
  // The feed has no server yet: new posts and likes last until the page is reloaded
  const [posts, setPosts] = useState(INITIAL_POSTS);
  const [likedIds, setLikedIds] = useState<string[]>([]);
  const [newPhotoUrl, setNewPhotoUrl] = useState('');
  const photoInputRef = useRef<HTMLInputElement>(null);

  const addPost = () => {
    if (!newPostText.trim()) return;
    setPosts([{
      id: String(Date.now()),
      author: { name: farmer?.name || 'You', location: farmer?.pincode || '' },
      timestamp: new Date().toISOString(),
      content: newPostText.trim(),
      likes: 0,
      comments: 0,
      shares: 0,
      imageUrl: newPhotoUrl || undefined,
    }, ...posts]);
    setNewPostText('');
    setNewPhotoUrl('');
  };

  const toggleLike = (id: string) =>
    setLikedIds(likedIds.includes(id) ? likedIds.filter((liked) => liked !== id) : [...likedIds, id]);

  const [activeTab, setActiveTab] = useState<TabType>('feed');
  const [newPostText, setNewPostText] = useState('');
  const [activeChatGroup, setActiveChatGroup] = useState<string | null>(null);
  const [chatInput, setChatInput] = useState('');
  const [dummyMessages, setDummyMessages] = useState<Array<{ id: string; author: 'you' | 'other'; text: string; time: string }>>([
    { id: 'm1', author: 'other', text: 'Welcome to the Kerala Poultry Farmers chat! 👋', time: new Date().toLocaleTimeString() },
    { id: 'm2', author: 'other', text: 'Share your tips, ask questions, and help each other out.', time: new Date().toLocaleTimeString() },
  ]);


  const crowdWisdom = [
    { title: 'Trending Practice in Kerala', stat: '70% of poultry farmers', description: 'Have adopted automated temperature monitoring this month' },
    { title: 'Best Performing Breed', stat: 'Large White Yorkshire', description: 'Pigs showing 20% faster weight gain across region' },
    { title: 'Popular Vaccine Schedule', stat: '85% adoption rate', description: 'Newcastle Disease + Fowl Pox combo vaccination' },
  ];


  const sendChat = (reply: string) => {
    if (!chatInput.trim()) return;
    const time = () => new Date().toLocaleTimeString();
    setDummyMessages((prev) => [...prev, { id: Date.now().toString(), author: 'you', text: chatInput, time: time() }]);
    setChatInput('');
    setTimeout(() => {
      setDummyMessages((prev) => [...prev, { id: (Date.now() + 1).toString(), author: 'other', text: reply, time: time() }]);
    }, 600);
  };

  return (
    <div>
      <PageHead
        title="Community"
        note="Connect, learn, and grow with fellow farmers"
        label={<DemoBadge>Demo: sample posts and chats. What you write stays on this page and is not sent to anyone.</DemoBadge>}
      />
      <Tabs tabs={TABS} active={activeTab} onChange={setActiveTab} />

      {activeTab === 'feed' && (
        <div className="grid lg:grid-cols-[minmax(0,1.9fr)_minmax(0,1fr)]">
          <div className="min-w-0 border-rule lg:border-r lg:pr-8">
            <div className="py-6">
              <textarea
                value={newPostText}
                onChange={(e) => setNewPostText(e.target.value)}
                placeholder="Share your farming experience, success stories, or ask for help..."
                aria-label="Your post"
                rows={3}
                className="field resize-none leading-normal"
              ></textarea>
              <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                <input
                  ref={photoInputRef}
                  type="file"
                  accept="image/*"
                  aria-label="Photo for your post"
                  className="hidden"
                  onChange={(event) => {
                    const file = event.target.files?.[0];
                    if (file) setNewPhotoUrl(URL.createObjectURL(file));
                  }}
                />
                <div className="flex items-center gap-3">
                  <button onClick={() => photoInputRef.current?.click()} className="btn-outline">Add Photo</button>
                  {newPhotoUrl && <img src={newPhotoUrl} alt="Selected" className="h-11" />}
                </div>
                <button onClick={addPost} className="btn-primary">Post</button>
              </div>
            </div>

            {posts.map((post) => (
              <article key={post.id} className="border-t border-rule py-6">
                <p className="text-lg font-semibold leading-snug">{post.author.name}</p>
                <p className="text-stone">
                  {post.author.location}{post.author.location && ', '}{new Date(post.timestamp).toLocaleString()}
                </p>
                <p className="mt-3 max-w-[72ch] whitespace-pre-line break-words leading-relaxed">{post.content}</p>
                {post.imageUrl && <img src={post.imageUrl} alt="Post" className="mt-4 h-72 w-full object-cover" />}
                <div className="-ml-2 mt-3 flex items-center gap-3">
                  <button
                    onClick={() => toggleLike(post.id)}
                    aria-label="Like"
                    aria-pressed={likedIds.includes(post.id)}
                    className={cn('flex min-h-[44px] min-w-[44px] items-center gap-2 px-2 hover:text-brick', likedIds.includes(post.id) && 'font-semibold text-brick')}
                  >
                    <Heart className={cn('h-5 w-5', likedIds.includes(post.id) && 'fill-current')} />
                    {post.likes + (likedIds.includes(post.id) ? 1 : 0)}
                  </button>
                  <button className="flex min-h-[44px] min-w-[44px] items-center gap-2 px-2 hover:text-brick" aria-label={`${post.comments} comments`}>
                    <MessageCircle className="h-5 w-5" /> {post.comments}
                  </button>
                  <button className="flex min-h-[44px] min-w-[44px] items-center gap-2 px-2 hover:text-brick" aria-label={`${post.shares} shares`}>
                    <Share2 className="h-5 w-5" /> {post.shares}
                  </button>
                </div>
              </article>
            ))}
          </div>

          <aside className="min-w-0 space-y-8 py-6 max-lg:border-t-[1.5px] max-lg:border-ink lg:pl-8">
            <section>
              <h3 className="section-title mb-2">Crowd Wisdom</h3>
              <ul className="border-b border-rule">
                {crowdWisdom.map((wisdom) => (
                  <li key={wisdom.title} className="border-t border-rule py-3 leading-snug">
                    <h4 className="text-stone">{wisdom.title}</h4>
                    <p className="my-0.5 font-display text-[22px] font-medium">{wisdom.stat}</p>
                    <p>{wisdom.description}</p>
                  </li>
                ))}
              </ul>
            </section>
            <section>
              <h4 className="section-title mb-2">Market Prices</h4>
              <ul className="border-b border-rule">
                {[['Broiler feed (50kg)', '₹ 1,380'], ['Maize', '₹ 2,050/q'], ['Soybean meal', '₹ 4,250/q']].map(([item, price]) => (
                  <li key={item} className="flex justify-between gap-4 border-t border-rule py-2"><span>{item}</span><span className="font-semibold tabular-nums">{price}</span></li>
                ))}
              </ul>
            </section>
            <section>
              <h4 className="section-title mb-1">Weather Snapshot</h4>
              <p className="font-medium">29°C, Humidity 66%</p>
              <p className="text-stone">Heat stress risk: Low. Keep ventilation on.</p>
            </section>
            <section>
              <div className="mb-1 flex items-center justify-between gap-4">
                <h4 className="section-title">Suggested Groups</h4>
                <button className="text-link min-h-[44px]">View all</button>
              </div>
              <ul className="border-b border-rule">
                {[['Kerala Poultry Farmers', 234], ['Wayanad Livestock Group', 156], ['Pig Farming Support', 98]].map(([name, members]) => (
                  <li key={name} className="flex flex-wrap justify-between gap-x-4 border-t border-rule py-2"><span className="font-medium">{name}</span><span className="text-stone">{members} members</span></li>
                ))}
              </ul>
            </section>
            <section>
              <h4 className="section-title mb-1">Trending Topics</h4>
              <p className="flex flex-wrap gap-x-4 gap-y-1 text-stone">
                {['#biosecurity', '#feedOptimization', '#vaccination', '#brooding', '#marketRates', '#pigletCare'].map((tag) => <span key={tag}>{tag}</span>)}
              </p>
            </section>
          </aside>
        </div>
      )}

      {activeTab === 'chat' && !activeChatGroup && (
        <div className="grid lg:grid-cols-[minmax(0,1.9fr)_minmax(0,1fr)]">
          <div className="min-w-0 border-rule py-6 lg:border-r lg:pr-8">
            <h3 className="font-display text-2xl font-medium">Farmer Chat Groups</h3>
            <p className="mt-1 max-w-[72ch] leading-normal">Connect with farmers in your region, share experiences, and get real-time support from the community</p>
            <ul className="mt-5 grid border-y border-rule sm:grid-cols-3">
              {[
                { icon: Sprout, title: 'Knowledge Sharing', text: 'Learn from experienced farmers' },
                { icon: Siren, title: 'Emergency Support', text: 'Get help during disease outbreaks' },
                { icon: IndianRupee, title: 'Market Updates', text: 'Real-time price information' },
              ].map(({ icon: Icon, title, text }) => (
                <li key={title} className="flex gap-3 border-rule py-3 max-sm:border-t max-sm:first:border-t-0 sm:border-l sm:px-4 sm:first:border-l-0 sm:first:pl-0">
                  <Icon className="mt-0.5 h-5 w-5 flex-none text-stone" strokeWidth={1.7} aria-hidden />
                  <div className="leading-snug"><p className="font-semibold">{title}</p><p className="text-stone">{text}</p></div>
                </li>
              ))}
            </ul>

            {CHAT_GROUPS.map((group) => (
              <article key={group.name} className="border-b border-rule py-6">
                <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
                  <div>
                    <h4 className="font-display text-xl font-medium">{group.name}</h4>
                    <p className="leading-normal">{group.description}</p>
                    <p className="text-stone">{group.members} members, {group.active} active now</p>
                  </div>
                  <button onClick={() => setActiveChatGroup(group.name)} className="btn-primary">Join Conversation</button>
                </div>
                <p className="mt-3 flex flex-wrap justify-between gap-x-6 text-stone"><span className="text-ink">{group.lastMessage}</span><span>{group.lastTime}</span></p>
              </article>
            ))}
          </div>

          <aside className="min-w-0 space-y-8 py-6 lg:pl-8">
            <section>
              <h4 className="section-title mb-2">Trending Discussions</h4>
              <ul className="border-b border-rule">
                {[
                  { topic: 'Monsoon preparedness checklist', replies: 23, time: '2h ago' },
                  { topic: 'Best feed suppliers in Kerala', replies: 18, time: '4h ago' },
                  { topic: 'Vaccination schedule optimization', replies: 31, time: '6h ago' },
                  { topic: 'Cost reduction strategies', replies: 15, time: '8h ago' },
                ].map((item) => (
                  <li key={item.topic} className="border-t border-rule py-2.5 leading-snug">
                    <p className="font-medium">{item.topic}</p>
                    <p className="text-stone">{item.replies} replies, {item.time}</p>
                  </li>
                ))}
              </ul>
            </section>
            <section>
              <h4 className="section-title mb-2">Quick Help</h4>
              <ul className="border-b border-rule">
                {['Emergency vet contact: +91-9876543210', 'Disease outbreak helpline: 1800-xxx-xxxx', 'Market price updates: Daily at 6 PM'].map((item) => (
                  <li key={item} className="border-t border-rule py-2.5 leading-snug">{item}</li>
                ))}
              </ul>
            </section>
          </aside>
        </div>
      )}

      {activeTab === 'chat' && activeChatGroup && (
        <div className="mt-6 flex h-[min(600px,75dvh)] flex-col border border-ink">
          <div className="flex items-center gap-2 border-b border-rule py-2 pl-1 pr-4">
            <button onClick={() => setActiveChatGroup(null)} aria-label="Back to chat groups" className="icon-btn"><ArrowLeft className="h-5 w-5" /></button>
            <div className="min-w-0 flex-1 leading-snug">
              <p className="font-semibold">{activeChatGroup}</p>
              <p className="text-stone">23 online, Dummy chat</p>
            </div>
            <span className="text-stone">{new Date().toLocaleDateString()}</span>
          </div>
          <ol aria-live="polite" className="flex-1 space-y-4 overflow-y-auto p-4">
            {dummyMessages.map((m) => (
              <li key={m.id} className={m.author === 'you' ? 'text-right' : ''}>
                <p className="mb-1 text-sm text-stone">{m.author === 'you' ? 'You' : 'Farmer'}, {m.time}</p>
                <p className={cn('inline-block max-w-[80%] break-words px-3 py-2 text-left leading-snug', m.author === 'you' ? 'bg-ink text-white' : 'border border-rule')}>{m.text}</p>
              </li>
            ))}
          </ol>
          <div className="flex gap-2.5 border-t border-rule p-3">
            <input
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') sendChat('Thanks for sharing! 👍');
              }}
              placeholder="Write a message..."
              aria-label="Message"
              className="field min-w-0 flex-1"
            />
            <button onClick={() => sendChat('Noted!')} aria-label="Send" className="btn-primary px-3.5"><Send className="h-5 w-5" /></button>
          </div>
        </div>
      )}
    </div>
  );
};

export default Community;
