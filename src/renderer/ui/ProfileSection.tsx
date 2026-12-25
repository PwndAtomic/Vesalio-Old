// Settings, Profile: your name, the statistics switch, a daily goal and your own overview. Everything here stays on this device.
import { useState } from 'react';
import { getGoal, getName, readOverview, setGoal, setName, setStatsEnabled, statsEnabled } from '../profile';

export function ProfileSection({ lang }: { lang: string }) {
  const nl = lang === 'nl';
  const [name, setNameState] = useState(getName());
  const [stats, setStats] = useState(statsEnabled());
  const [goal, setGoalState] = useState(getGoal());
  const [ov] = useState(readOverview);
  const pct = Math.min(100, Math.round((ov.today / Math.max(1, goal)) * 100));
  const hello = name ? (nl ? 'Hallo, ' : 'Hello, ') + name : nl ? 'Hallo' : 'Hello';

  return (
    <section aria-labelledby="profile-title">
      <h4 id="profile-title">{nl ? 'Profiel' : 'Profile'}</h4>
      <p className="muted small">{hello}. {nl ? 'Je naam, je doel en je overzicht blijven op dit toestel en worden nergens naartoe gestuurd.' : 'Your name, goal and overview stay on this device and are never sent anywhere.'}</p>
      <label className="form-row"><span>{nl ? 'Je naam' : 'Your name'}</span>
        <input type="text" maxLength={40} autoComplete="off" value={name} placeholder={nl ? 'Optioneel' : 'Optional'}
          onChange={(e) => { setNameState(e.target.value); setName(e.target.value); }} style={{ maxWidth: 220 }} />
      </label>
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
      <label className="form-row"><span>{nl ? 'Anonieme gebruiksstatistieken delen' : 'Share anonymous usage statistics'}</span>
        <input type="checkbox" checked={stats} onChange={(e) => { setStats(e.target.checked); setStatsEnabled(e.target.checked); }} />
      </label>
      <p className="muted small">{nl ? 'Alleen tellers: aantal gebruikers nu en in totaal, platform, taal, versie en land. Geen naam, geen adres, geen apparaatnummer.' : 'Counters only: number of users now and in total, platform, language, version and country. No name, no address, no device number.'}</p>
    </section>
  );
}
