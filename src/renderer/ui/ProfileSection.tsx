// Settings, Profile: a daily goal, your own overview and the statistics switch with a connection test. Everything here stays on this device, except the anonymous counters the switch controls.
import { useState } from 'react';
import { getGoal, getStatus, readOverview, setGoal, setStatsEnabled, statsEnabled, testNow, type StatsStatus } from '../profile';

function statusText(nl: boolean, s: StatsStatus): string {
  if (s.code === -1) return nl ? 'Nog geen bericht verstuurd.' : 'No message sent yet.';
  const time = new Date(s.at).toLocaleTimeString(nl ? 'nl-NL' : 'en-GB', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  if (s.ok) return (nl ? 'Verbonden (HTTP ' : 'Connected (HTTP ') + s.code + ') ' + time;
  if (s.code === 0) return (nl ? 'Geen verbinding of geblokkeerd (netwerk, adblocker of niet toegestaan adres) ' : 'No connection or blocked (network, ad blocker or address not allowed) ') + time;
  return (nl ? 'Geweigerd (HTTP ' : 'Refused (HTTP ') + s.code + ') ' + time;
}

export function ProfileSection({ lang }: { lang: string }) {
  const nl = lang === 'nl';
  const [stats, setStats] = useState(statsEnabled());
  const [goal, setGoalState] = useState(getGoal());
  const [ov] = useState(readOverview);
  const [st, setSt] = useState<StatsStatus>(getStatus());
  const [busy, setBusy] = useState(false);
  const pct = Math.min(100, Math.round((ov.today / Math.max(1, goal)) * 100));

  return (
    <section aria-labelledby="profile-title">
      <h4 id="profile-title">{nl ? 'Voortgang en privacy' : 'Progress and privacy'}</h4>
      <label className="form-row"><span>{nl ? 'Doel per dag (te leren onderdelen)' : 'Daily goal (structures to learn)'}</span>
        <input type="number" min={1} max={200} value={goal} style={{ width: 80 }}
          onChange={(e) => { const n = Number(e.target.value); setGoalState(n); if (n >= 1) setGoal(n); }} />
      </label>
      <div className="form-row" style={{ display: 'block' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
          <span>{nl ? 'Vandaag geleerd' : 'Learned today'}: {ov.today} / {Math.max(1, goal)}</span>
          <span>{pct}%</span>
        </div>
        <div role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} style={{ height: 8, borderRadius: 6, background: 'rgba(127,127,127,.25)', overflow: 'hidden' }}>
          <div style={{ width: pct + '%', height: '100%', background: 'var(--accent, #59d2e0)', transition: 'width .3s' }} />
        </div>
      </div>
      <div className="form-row"><span>{nl ? 'Je overzicht' : 'Your overview'}</span>
        <span className="muted small">
          {nl ? 'Geleerd' : 'Learned'}: {ov.learned} · {nl ? 'Reeks' : 'Streak'}: {ov.streak} {nl ? 'dagen' : 'days'} · {nl ? 'Beste reeks' : 'Best streak'}: {ov.best} · {nl ? 'Favorieten' : 'Favourites'}: {ov.favourites}
        </span>
      </div>
      <p className="muted small">{nl ? 'Doel en overzicht blijven op dit toestel en worden nergens naartoe gestuurd.' : 'Your goal and overview stay on this device and are never sent anywhere.'}</p>
      <label className="form-row"><span>{nl ? 'Anonieme gebruiksstatistieken delen' : 'Share anonymous usage statistics'}</span>
        <input type="checkbox" checked={stats} onChange={(e) => { setStats(e.target.checked); setStatsEnabled(e.target.checked); setSt(getStatus()); }} />
      </label>
      <p className="muted small">{nl ? 'Alleen tellers: aantal gebruikers nu en in totaal, platform, soort scherm, thema, taal, versie, land en provincie. Geen naam, geen adres, geen apparaatnummer.' : 'Counters only: number of users now and in total, platform, kind of screen, theme, language, version, country and province. No name, no address, no device number.'}</p>
      {stats && (
        <div className="form-row"><span className="muted small">{statusText(nl, st)}</span>
          <button disabled={busy} onClick={() => { setBusy(true); void testNow().then((s) => { setSt({ ...s }); setBusy(false); }); }}>{nl ? 'Verbinding testen' : 'Test connection'}</button>
        </div>
      )}
    </section>
  );
}
