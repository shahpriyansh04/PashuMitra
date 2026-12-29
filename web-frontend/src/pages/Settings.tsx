import { FormEvent, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { PageHead } from '../components/shared/PageHead';
import { Toasts } from '../components/shared/Toasts';
import { getUserKey, Provider, PROVIDERS, setUserKey } from '../lib/providerKeys';
import api, { aiApi } from '../services/api';

type Source = 'yours' | 'server' | 'demo';

const STATUS_TEXT: Record<Source, string> = {
  yours: 'Using your key',
  server: "Using the server's key",
  demo: 'Demo mode',
};
const STATUS_STYLE: Record<Source, string> = {
  yours: 'border-leaf text-leaf',
  server: 'border-stone text-ink',
  demo: 'border-ochre bg-[#FBF7EC] text-ochre',
};

const StatusLabel = ({ source }: { source: Source }) => (
  <span className={`border px-2 py-0.5 text-sm font-medium ${STATUS_STYLE[source]}`}>{STATUS_TEXT[source]}</span>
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
    <form onSubmit={save} className="grid gap-x-10 gap-y-3 border-t border-rule py-5 md:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
      <div>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <label htmlFor={inputId} className="font-semibold">{provider.name}</label>
          <StatusLabel source={source} />
        </div>
        <p className="mt-1 leading-normal text-stone">
          {provider.usedFor}.{' '}
          <a href={provider.keyPage} target="_blank" rel="noopener noreferrer" className="text-link text-ink">Get a key</a>
        </p>
      </div>
      <div className="flex flex-wrap content-start gap-2.5">
        <input
          id={inputId}
          type="password"
          autoComplete="off"
          value={value}
          onChange={(event) => setValue(event.target.value)}
          placeholder={saved ? `Saved key ending in ${saved.slice(-4)}` : 'Paste your key'}
          className="field w-auto min-w-[9.5rem] flex-1"
        />
        <button type="submit" disabled={!value.trim()} className="btn-primary">Save</button>
        <button type="button" onClick={clear} disabled={!saved} className="btn-outline">Clear</button>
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
    <div>
      <Toasts />
      <PageHead title="Settings" note="The app works without keys in demo mode. Add your own keys to use the real services." />

      <section aria-labelledby="keys-heading" className="pt-7">
        <h2 id="keys-heading" className="section-title">Your API keys</h2>
        <p className="mb-5 mt-1 max-w-[75ch] leading-normal text-stone">
          Keys are kept only in this browser. They are sent with each request that needs them, and the server does not store them.
          Your provider may charge you for use.
        </p>
        <div className="border-b border-rule">
          {PROVIDERS.map((provider) => (
            <KeyField key={provider.id} provider={provider} onServer={Boolean(server[provider.id])} />
          ))}
        </div>
      </section>

      <section aria-labelledby="server-heading" className="pt-10">
        <h2 id="server-heading" className="section-title">Set up on the server</h2>
        <ul className="mt-3 border-b border-rule">
          {[
            ['Phone calls by the voice agent (Vapi and Twilio)', server.phone_agent],
            ['Text messages with the sign-up code (Twilio)', server.sms],
          ].map(([label, ready]) => (
            <li key={String(label)} className="flex flex-wrap items-center justify-between gap-2 border-t border-rule py-3">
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
