import { FormEvent, useEffect, useState } from 'react';
import toast, { Toaster } from 'react-hot-toast';
import { getUserKey, Provider, PROVIDERS, setUserKey } from '../lib/providerKeys';
import api, { aiApi } from '../services/api';

type Source = 'yours' | 'server' | 'demo';

const STATUS_TEXT: Record<Source, string> = {
  yours: 'Using your key',
  server: "Using the server's key",
  demo: 'Demo mode',
};
const STATUS_STYLE: Record<Source, string> = {
  yours: 'bg-emerald-50 text-emerald-800 border-emerald-300',
  server: 'bg-sky-50 text-sky-800 border-sky-300',
  demo: 'bg-amber-50 text-amber-800 border-amber-300',
};

const StatusLabel = ({ source }: { source: Source }) => (
  <span className={`rounded-md border px-2 py-0.5 text-xs font-medium ${STATUS_STYLE[source]}`}>{STATUS_TEXT[source]}</span>
);

const KeyField = ({ provider, onServer }: { provider: Provider; onServer: boolean }) => {
  const [saved, setSaved] = useState(() => getUserKey(provider.id));
  const [value, setValue] = useState('');
  const inputId = `key-${provider.id}`;
  const source: Source = saved ? 'yours' : onServer || provider.buildKey ? 'server' : 'demo';

  const save = (event: FormEvent) => {
    event.preventDefault();
    if (!value.trim()) return;
    setUserKey(provider.id, value);
    setSaved(value.trim());
    setValue('');
    toast.success(`${provider.name} key saved in this browser`);
  };

  const clear = () => {
    setUserKey(provider.id, '');
    setSaved('');
    setValue('');
    toast.success(`${provider.name} key removed`);
  };

  return (
    <form onSubmit={save} className="space-y-2 rounded-xl border border-slate-200 bg-white p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label htmlFor={inputId} className="font-semibold text-slate-800">{provider.name}</label>
        <StatusLabel source={source} />
      </div>
      <p className="text-sm text-slate-600">
        {provider.usedFor}.{' '}
        <a href={provider.keyPage} target="_blank" rel="noopener noreferrer" className="text-emerald-700 underline">Get a key</a>
      </p>
      <div className="flex flex-wrap gap-2">
        <input
          id={inputId}
          type="password"
          autoComplete="off"
          value={value}
          onChange={(event) => setValue(event.target.value)}
          placeholder={saved ? `Saved key ending in ${saved.slice(-4)}` : 'Paste your key'}
          className="min-w-0 flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm"
        />
        <button type="submit" disabled={!value.trim()} className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white disabled:opacity-50">
          Save
        </button>
        <button type="button" onClick={clear} disabled={!saved} className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 disabled:opacity-50">
          Clear
        </button>
      </div>
    </form>
  );
};

const Settings = () => {
  const [server, setServer] = useState<Record<string, boolean>>({});

  useEffect(() => {
    Promise.allSettled([api.get('/config/status'), aiApi.get('/health')]).then(([node, agents]) => {
      setServer({
        ...(node.status === 'fulfilled' ? node.value.data.data : {}),
        ...(agents.status === 'fulfilled' ? agents.value.data.keys : {}),
      });
    });
  }, []);

  return (
    <div className="mx-auto max-w-3xl space-y-6 pt-5 pb-8">
      <Toaster position="top-right" />
      <div>
        <h1 className="text-3xl font-bold text-slate-800">Settings</h1>
        <p className="mt-1 text-slate-600">
          The app works without keys in demo mode. Add your own keys to use the real services.
        </p>
      </div>

      <section aria-labelledby="keys-heading" className="space-y-3">
        <h2 id="keys-heading" className="text-lg font-semibold text-slate-800">Your API keys</h2>
        <p className="text-sm text-slate-600">
          Keys are kept only in this browser. They are sent with each request that needs them, and the server does not store them.
          Your provider may charge you for use.
        </p>
        {PROVIDERS.map((provider) => (
          <KeyField key={provider.id} provider={provider} onServer={Boolean(server[provider.id])} />
        ))}
      </section>

      <section aria-labelledby="server-heading" className="space-y-3">
        <h2 id="server-heading" className="text-lg font-semibold text-slate-800">Set up on the server</h2>
        <ul className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white">
          {[
            ['Phone calls by the voice agent (Vapi and Twilio)', server.phone_agent],
            ['Text messages with the sign-up code (Twilio)', server.sms],
          ].map(([label, ready]) => (
            <li key={String(label)} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-sm text-slate-700">
              {label}
              <StatusLabel source={ready ? 'server' : 'demo'} />
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
};

export default Settings;
