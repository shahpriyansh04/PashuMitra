import { useRef, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { DemoBadge } from '../components/shared/DemoBadge';
import { Heart, MessageCircle, Share2, Send, MapPin, TrendingUp, Award, Users, Star, ArrowLeft } from 'lucide-react';

type TabType = 'feed' | 'chat' | 'vet';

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


  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-slate-800">Community</h1>
        <p className="text-slate-600 mt-1">Connect, learn, and grow with fellow farmers</p>
        <div className="mt-2"><DemoBadge>Demo: sample posts and chats. What you write stays on this page and is not sent to anyone.</DemoBadge></div>
      </div>

      <div className="bg-white rounded-lg shadow-md border border-slate-200">
        <div className="border-b border-slate-200">
          <div className="flex space-x-1 p-2">
            {[
              { id: 'feed', label: 'News Feed' },
              { id: 'chat', label: 'Farmer Chat' },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as TabType)}
                className={`px-4 py-3 rounded-lg font-medium transition-colors ${activeTab === tab.id
                  ? 'bg-green-100 text-green-700'
                  : 'text-slate-600 hover:bg-slate-100'
                  }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="p-6">
          {activeTab === 'feed' && (
            <div className="space-y-6">
              <div className="bg-slate-50 rounded-lg p-4 border border-slate-200">
                <textarea
                  value={newPostText}
                  onChange={(e) => setNewPostText(e.target.value)}
                  placeholder="Share your farming experience, success stories, or ask for help..."
                  rows={3}
                  className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent resize-none"
                ></textarea>
                <div className="flex items-center justify-between mt-3">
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
                  <button onClick={() => photoInputRef.current?.click()} className="px-4 py-2 text-sm text-slate-600 hover:bg-slate-200 rounded-lg">
                    Add Photo
                  </button>
                  {newPhotoUrl && <img src={newPhotoUrl} alt="Selected" className="h-12 rounded" />}
                  <button onClick={addPost} className="px-6 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 font-medium">
                    Post
                  </button>
                </div>
              </div>

              {/* Two-column layout: posts + right sidebar widgets */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="lg:col-span-2 space-y-4">
                  {posts.map((post) => (
                    <div key={post.id} className="bg-white border border-slate-200 rounded-lg p-6">
                      <div className="flex items-center space-x-3 mb-4">
                        <div className="w-12 h-12 bg-gradient-to-br from-green-400 to-emerald-500 rounded-full flex items-center justify-center text-white font-bold">
                          {post.author.name.charAt(0)}
                        </div>
                        <div>
                          <p className="font-semibold text-slate-800">{post.author.name}</p>
                          <div className="flex items-center space-x-2 text-sm text-slate-500">
                            <MapPin className="w-3 h-3" />
                            <span>{post.author.location}</span>
                            <span>•</span>
                            <span>{new Date(post.timestamp).toLocaleString()}</span>
                          </div>
                        </div>
                      </div>

                      <p className="text-slate-700 mb-4 leading-relaxed">{post.content}</p>

                      {post.imageUrl && (
                        <img
                          src={post.imageUrl}
                          alt="Post"
                          className="w-full h-64 object-cover rounded-lg mb-4"
                        />
                      )}

                      <div className="flex items-center space-x-6 pt-3 border-t border-slate-200">
                        <button onClick={() => toggleLike(post.id)} aria-label="Like" aria-pressed={likedIds.includes(post.id)} className="flex items-center space-x-2 text-slate-600 hover:text-red-600">
                          <Heart className="w-5 h-5" />
                          <span className="text-sm">{post.likes + (likedIds.includes(post.id) ? 1 : 0)}</span>
                        </button>
                        <button className="flex items-center space-x-2 text-slate-600 hover:text-blue-600">
                          <MessageCircle className="w-5 h-5" />
                          <span className="text-sm">{post.comments}</span>
                        </button>
                        <button className="flex items-center space-x-2 text-slate-600 hover:text-green-600">
                          <Share2 className="w-5 h-5" />
                          <span className="text-sm">{post.shares}</span>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="space-y-4">
                  <div>
                    <h3 className="font-semibold text-slate-800 mb-3 flex items-center"><TrendingUp className="w-5 h-5 mr-2 text-green-600" />Crowd Wisdom</h3>
                    <div className="grid grid-cols-1 gap-3">
                      {crowdWisdom.map((wisdom, idx) => (
                        <div key={idx} className="bg-gradient-to-br from-green-50 to-emerald-50 rounded-lg p-4 border border-green-200">
                          <div className="flex items-center space-x-2 mb-2">
                            <Award className="w-5 h-5 text-green-600" />
                            <h4 className="font-semibold text-green-800 text-sm">{wisdom.title}</h4>
                          </div>
                          <p className="text-xl font-bold text-green-700 mb-1">{wisdom.stat}</p>
                          <p className="text-xs text-green-600">{wisdom.description}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                  <div className="bg-white rounded-lg border border-slate-200 p-4">
                    <h4 className="font-semibold text-slate-800 mb-2">Market Prices</h4>
                    <ul className="text-sm text-slate-700 space-y-1">
                      <li className="flex justify-between"><span>Broiler feed (50kg)</span><span className="font-medium">₹ 1,380</span></li>
                      <li className="flex justify-between"><span>Maize</span><span className="font-medium">₹ 2,050/q</span></li>
                      <li className="flex justify-between"><span>Soybean meal</span><span className="font-medium">₹ 4,250/q</span></li>
                    </ul>
                  </div>
                  <div className="bg-gradient-to-br from-sky-50 to-blue-50 rounded-lg border border-blue-200 p-4">
                    <h4 className="font-semibold text-blue-800 mb-1">Weather Snapshot</h4>
                    <p className="text-sm text-blue-700">29°C • Humidity 66%</p>
                    <p className="text-xs text-blue-600 mt-1">Heat stress risk: Low. Keep ventilation on.</p>
                  </div>
                  <div className="bg-white border border-slate-200 rounded-lg p-4">
                    <div className="flex items-center justify-between mb-3">
                      <h4 className="font-semibold text-slate-800 flex items-center"><Users className="w-4 h-4 mr-2 text-slate-500" />Suggested Groups</h4>
                      <button className="text-xs text-green-700 hover:underline">View all</button>
                    </div>
                    <div className="space-y-2">
                      {[
                        { name: 'Kerala Poultry Farmers', members: 234 },
                        { name: 'Wayanad Livestock Group', members: 156 },
                        { name: 'Pig Farming Support', members: 98 },
                      ].map((g, i) => (
                        <div key={i} className="p-3 border border-slate-200 rounded-lg hover:border-green-300 transition-colors">
                          <p className="text-sm font-medium text-slate-800">{g.name}</p>
                          <p className="text-xs text-slate-500">{g.members} members</p>
                        </div>
                      ))}
                    </div>
                  </div>
                  <div className="bg-white border border-slate-200 rounded-lg p-4">
                    <h4 className="font-semibold text-slate-800 mb-2">Trending Topics</h4>
                    <div className="flex flex-wrap gap-2">
                      {["#biosecurity", "#feedOptimization", "#vaccination", "#brooding", "#marketRates", "#pigletCare"].map((tag) => (
                        <span key={tag} className="px-3 py-1 text-xs bg-slate-100 hover:bg-green-50 border border-slate-200 hover:border-green-300 rounded-full text-slate-700 cursor-default">
                          {tag}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'chat' && (
            <div className="space-y-6">
              {!activeChatGroup ? (
                <>
                  <div className="bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200 rounded-lg p-6">
                    <h3 className="font-semibold text-blue-800 mb-2 text-lg">Farmer Chat Groups</h3>
                    <p className="text-blue-700 mb-4">Connect with farmers in your region, share experiences, and get real-time support from the community</p>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                      <div className="bg-white bg-opacity-70 rounded-lg p-3">
                        <div className="text-blue-800 font-medium">🌱 Knowledge Sharing</div>
                        <div className="text-blue-600 text-xs">Learn from experienced farmers</div>
                      </div>
                      <div className="bg-white bg-opacity-70 rounded-lg p-3">
                        <div className="text-blue-800 font-medium">🚨 Emergency Support</div>
                        <div className="text-blue-600 text-xs">Get help during disease outbreaks</div>
                      </div>
                      <div className="bg-white bg-opacity-70 rounded-lg p-3">
                        <div className="text-blue-800 font-medium">💰 Market Updates</div>
                        <div className="text-blue-600 text-xs">Real-time price information</div>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    <div className="space-y-4">
                      {[
                        {
                          name: 'Kerala Poultry Farmers',
                          members: 234,
                          active: 45,
                          description: 'Main discussion group for broiler and layer farmers across Kerala',
                          lastMessage: 'Dr. Rajesh: New vaccination schedule shared',
                          lastTime: '2 min ago'
                        },
                        {
                          name: 'Wayanad Livestock Group',
                          members: 156,
                          active: 32,
                          description: 'Regional group for Wayanad district farmers',
                          lastMessage: 'Maria: Feed prices update for this week',
                          lastTime: '15 min ago'
                        }
                      ].map((group, idx) => (
                        <div key={idx} className="bg-white border border-slate-200 rounded-xl p-5 hover:border-green-300 hover:shadow-md transition-all">
                          <div className="flex items-start justify-between mb-3">
                            <div className="flex-1">
                              <h4 className="font-semibold text-slate-800 text-lg mb-1">{group.name}</h4>
                              <p className="text-sm text-slate-600 mb-2">{group.description}</p>
                              <div className="flex items-center justify-between text-sm text-slate-500 mb-3">
                                <span className="flex items-center">
                                  <Users className="w-4 h-4 mr-1" />
                                  {group.members} members
                                </span>
                                <span className="flex items-center">
                                  <div className="w-2 h-2 bg-green-500 rounded-full mr-1"></div>
                                  {group.active} active now
                                </span>
                              </div>
                              <div className="bg-slate-50 rounded-lg p-2 mb-3">
                                <p className="text-xs text-slate-600">{group.lastMessage}</p>
                                <p className="text-xs text-slate-400">{group.lastTime}</p>
                              </div>
                            </div>
                          </div>
                          <button
                            onClick={() => setActiveChatGroup(group.name)}
                            className="w-full px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 text-sm font-medium transition-colors flex items-center justify-center space-x-2"
                          >
                            <MessageCircle className="w-4 h-4" />
                            <span>Join Conversation</span>
                          </button>
                        </div>
                      ))}
                    </div>

                    <div className="space-y-4">
                      <div className="bg-white border border-slate-200 rounded-xl p-5">
                        <h4 className="font-semibold text-slate-800 mb-3 flex items-center">
                          <TrendingUp className="w-5 h-5 mr-2 text-green-600" />
                          Trending Discussions
                        </h4>
                        <div className="space-y-3">
                          {[
                            { topic: 'Monsoon preparedness checklist', replies: 23, time: '2h ago' },
                            { topic: 'Best feed suppliers in Kerala', replies: 18, time: '4h ago' },
                            { topic: 'Vaccination schedule optimization', replies: 31, time: '6h ago' },
                            { topic: 'Cost reduction strategies', replies: 15, time: '8h ago' },
                          ].map((item, i) => (
                            <div key={i} className="flex items-center justify-between p-3 bg-slate-50 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer">
                              <div>
                                <p className="text-sm font-medium text-slate-800">{item.topic}</p>
                                <p className="text-xs text-slate-500">{item.replies} replies • {item.time}</p>
                              </div>
                              <div className="w-2 h-2 bg-orange-400 rounded-full"></div>
                            </div>
                          ))}
                        </div>
                      </div>

                      <div className="bg-gradient-to-br from-green-50 to-emerald-50 border border-green-200 rounded-xl p-5">
                        <h4 className="font-semibold text-green-800 mb-3">Quick Help</h4>
                        <div className="space-y-2 text-sm">
                          <div className="flex items-center text-green-700">
                            <span className="w-2 h-2 bg-green-500 rounded-full mr-2"></span>
                            Emergency vet contact: +91-9876543210
                          </div>
                          <div className="flex items-center text-green-700">
                            <span className="w-2 h-2 bg-green-500 rounded-full mr-2"></span>
                            Disease outbreak helpline: 1800-xxx-xxxx
                          </div>
                          <div className="flex items-center text-green-700">
                            <span className="w-2 h-2 bg-green-500 rounded-full mr-2"></span>
                            Market price updates: Daily at 6 PM
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </>
              ) : (
                <div className="bg-white rounded-lg border border-slate-200 h-[520px] flex flex-col">
                  <div className="p-3 border-b border-slate-200 flex items-center justify-between">
                    <div className="flex items-center space-x-2">
                      <button onClick={() => setActiveChatGroup(null)} className="p-2 rounded-lg hover:bg-slate-100">
                        <ArrowLeft className="w-4 h-4 text-slate-600" />
                      </button>
                      <div className="w-8 h-8 rounded-full bg-gradient-to-br from-green-400 to-emerald-500 text-white font-bold flex items-center justify-center">{activeChatGroup?.charAt(0)}</div>
                      <div>
                        <p className="font-semibold text-slate-800 text-sm">{activeChatGroup}</p>
                        <p className="text-xs text-slate-500">23 online • Dummy chat</p>
                      </div>
                    </div>
                    <span className="text-xs text-slate-500">{new Date().toLocaleDateString()}</span>
                  </div>
                  <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-slate-50">
                    {dummyMessages.map((m) => (
                      <div key={m.id} className={`flex ${m.author === 'you' ? 'justify-end' : 'justify-start'}`}>
                        <div className={`flex items-end space-x-2 ${m.author === 'you' ? 'flex-row-reverse space-x-reverse' : ''}`}>
                          <div className={`w-7 h-7 rounded-full ${m.author === 'you' ? 'bg-emerald-200' : 'bg-slate-300'} text-[10px] text-slate-700 flex items-center justify-center`}>{m.author === 'you' ? 'You' : 'F'}</div>
                          <div className={`max-w-[75%] px-3 py-2 rounded-2xl text-sm shadow-sm ${m.author === 'you' ? 'bg-green-600 text-white rounded-br-sm' : 'bg-white border border-slate-200 text-slate-800 rounded-bl-sm'}`}>
                            <p>{m.text}</p>
                            <p className={`text-[10px] mt-1 ${m.author === 'you' ? 'text-green-100' : 'text-slate-400'}`}>{m.time}</p>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                  <div className="p-3 border-t border-slate-200 flex items-center space-x-2">
                    <input
                      value={chatInput}
                      onChange={(e) => setChatInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && chatInput.trim()) {
                          const newMsg = { id: Date.now().toString(), author: 'you' as const, text: chatInput, time: new Date().toLocaleTimeString() };
                          setDummyMessages((prev) => [...prev, newMsg]);
                          setChatInput('');
                          setTimeout(() => {
                            setDummyMessages((prev) => [...prev, { id: (Date.now() + 1).toString(), author: 'other', text: 'Thanks for sharing! 👍', time: new Date().toLocaleTimeString() }]);
                          }, 600);
                        }
                      }}
                      placeholder="Write a message..."
                      className="flex-1 px-4 py-2 border border-slate-300 rounded-full focus:ring-2 focus:ring-green-500 focus:border-transparent"
                    />
                    <button
                      onClick={() => {
                        if (!chatInput.trim()) return;
                        const newMsg = { id: Date.now().toString(), author: 'you' as const, text: chatInput, time: new Date().toLocaleTimeString() };
                        setDummyMessages((prev) => [...prev, newMsg]);
                        setChatInput('');
                        setTimeout(() => {
                          setDummyMessages((prev) => [...prev, { id: (Date.now() + 1).toString(), author: 'other', text: 'Noted!', time: new Date().toLocaleTimeString() }]);
                        }, 600);
                      }}
                      className="p-3 bg-green-600 text-white rounded-full hover:bg-green-700"
                    >
                      <Send className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}



        </div>
      </div>
    </div>
  );
};

export default Community;
