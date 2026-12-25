// Settings, Progress and privacy: a daily goal, your own overview and the statistics switch with a connection test. Everything here stays on this device, except the anonymous counters the switch controls.
import { useState } from 'react';
import { getGoal, getStatus, readOverview, setGoal, setStatsEnabled, statsEnabled, testNow, type StatsStatus } from '../profile';
import '../profile.css';

function statusText(nl: boolean, s: StatsStatus): string {
  if (s.code === -1) return nl ? 'Nog geen bericht verstuurd.' : 'No message sent yet.';
  const time = new Date(s.at).toLocaleTimeString(nl ? 'nl-NL' : 'en-GB', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  if (s.ok) return (nl ? 'Verbonden (HTTP ' : 'Connected (HTTP ') + s.code + ') ' + time;
  if (s.code === 0) return (nl ? 'Geen verbinding of geblokkeerd ' : 'No connection or blocked ') + time;
  return (nl ? 'Geweigerd (HTTP ' : 'Refused (HTTP ') + s.code + ') ' + time;
}

export function ProfileSection({ lang }: { lang: string }) {
  const nl = lang === 'nl';
  const [stats, setStats] = useState(statsEnabled());
  const [goal, setGoalState] = useState(getGoal());
  const [ov] = useState(readOverview);
  const [st, setSt] = useState<StatsStatus>(getStatus());
  const [busy, setBusy] = useState(false);
  const shownGoal = Math.max(1, goal || 1);
  const pct = Math.min(100, Math.round((ov.today / shownGoal) * 100));

  return (
    <section className="prof" aria-labelledby="profile-title">
      <h4 id="profile-title">{nl ? 'Voortgang en privacy' : 'Progress and privacy'}</h4>
      <div className="prof-card">
        <div className="prof-head"><span>{nl ? 'Vandaag geleerd' : 'Learned today'}</span><strong>{ov.today} / {shownGoal}</strong></div>
        <div className="prof-track" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct}><div className="prof-fill" style={{ width: pct + '%' }} /></div>
        <div className="prof-tiles">
          <div className="prof-tile"><b>{ov.learned}</b><span>{nl ? 'Geleerd' : 'Learned'}</span></div>
          <div className="prof-tile"><b>{ov.streak}</b><span>{nl ? 'Dagen reeks' : 'Day streak'}</span></div>
          <div className="prof-tile"><b>{ov.best}</b><span>{nl ? 'Beste reeks' : 'Best streak'}</span></div>
          <div className="prof-tile"><b>{ov.favourites}</b><span>{nl ? 'Favorieten' : 'Favourites'}</span></div>
        </div>
      </div>
      <div className="form-row"><span>{nl ? 'Doel per dag' : 'Daily goal'}</span>
        <input className="prof-num" type="number" min={1} max={200} value={goal} aria-label={nl ? 'Doel per dag' : 'Daily goal'}
          onChange={(e) => { const n = Number(e.target.value); setGoalState(n); if (n >= 1) setGoal(n); }} />
      </div>
      <label className="form-row"><span>{nl ? 'Anonieme statistieken delen' : 'Share anonymous statistics'}</span>
        <input type="checkbox" checked={stats} onChange={(e) => { setStats(e.target.checked); setStatsEnabled(e.target.checked); setSt(getStatus()); }} />
      </label>
      <p className="muted small">{nl ? 'Alleen tellers en grove klassen: aantal gebruikers, platform, schermsoort, thema, taal, versie, browser, land en provincie. Geen naam, geen adres, geen apparaatnummer. Doel en voortgang blijven op dit toestel.' : 'Only counters and coarse classes: number of users, platform, kind of screen, theme, language, version, browser, country and province. No name, no address, no device number. Your goal and progress stay on this device.'}</p>
      {stats && (
        <div className="form-row"><span className="prof-status">{statusText(nl, st)}</span>
          <button className="chip" disabled={busy} onClick={() => { setBusy(true); void testNow().then((s) => { setSt({ ...s }); setBusy(false); }); }}>{nl ? 'Verbinding testen' : 'Test connection'}</button>
        </div>
      )}
    </section>
  );
}
