// About: what the app is, who made it, privacy statement, share-alike explanation, credits (from CREDITS.json) and licences.
import { useEffect, useRef, useState } from 'react';
import type { Bootstrap, CreditEntry, LegalBundle } from '../../shared/types';
import { t, type Lang } from '../i18n';
import { useDialog } from './useDialog';
import { Icon, Skeleton } from './States';
import '../about.css';

type Tab = 'about' | 'credits' | 'licenses';

function CreditCard({ lang, e }: { lang: Lang; e: CreditEntry }) {
  return (
    <li className="credit">
      <div className="credit-head"><strong>{e.name}</strong> <span className="tag">{e.license}</span></div>
      <p className="credit-attr">{e.attribution}</p>
      <dl className="credit-meta">
        <dt>{t(lang, 'authorWord')}</dt><dd>{e.author}</dd>
        <dt>{t(lang, 'linkWord')}</dt><dd><code>{e.sourceUrl}</code></dd>
        <dt>{t(lang, 'licenseWord')}</dt><dd><code>{e.licenseUrl}</code></dd>
        <dt>{t(lang, 'statusWord')}</dt><dd>{e.status}</dd>
      </dl>
    </li>
  );
}

const LICENCES: { name: string; use: [string, string]; url: string }[] = [
  { name: 'CC BY-SA 4.0', use: ['3D-modellen (Z-Anatomy, BodyParts3D)', '3D models (Z-Anatomy, BodyParts3D)'], url: 'https://creativecommons.org/licenses/by-sa/4.0/' },
  { name: 'CC BY-SA 3.0', use: ['Beschrijvingen uit Wikipedia', 'Descriptions from Wikipedia'], url: 'https://creativecommons.org/licenses/by-sa/3.0/' },
  { name: 'CC BY-NC 4.0', use: ['Anatomy Standard (alleen voor niet-commercieel studiegebruik)', 'Anatomy Standard (non-commercial study use only)'], url: 'https://creativecommons.org/licenses/by-nc/4.0/' },
  { name: 'MIT', use: ['De programmacode van deze app', 'The program code of this app'], url: 'https://opensource.org/license/mit' },
];

const EMPTY_LEGAL: LegalBundle = { credits: null, thirdParty: '', licenses: [] };

export default function About({ lang, boot, onClose }: { lang: Lang; boot: Bootstrap; onClose: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const [tab, setTab] = useState<Tab>('about');
  const [legal, setLegal] = useState<LegalBundle | null>(null);
  const [licenseName, setLicenseName] = useState<string>('');
  useDialog(ref, onClose);
  useEffect(() => {
    let alive = true;
    void window.osteo.getLegal()
      .then((l) => {
        if (!alive) return;
        const safe: LegalBundle = { credits: l?.credits ?? null, thirdParty: typeof l?.thirdParty === 'string' ? l.thirdParty : '', licenses: Array.isArray(l?.licenses) ? l.licenses : [] };
        setLegal(safe);
        setLicenseName(safe.licenses[0]?.name ?? '');
      })
      .catch(() => { if (alive) setLegal(EMPTY_LEGAL); });
    return () => { alive = false; };
  }, []);
  const nl = lang === 'nl';
  const tabs: [Tab, string][] = [['about', t(lang, 'aboutTab')], ['credits', nl ? 'Bronnen' : 'Sources'], ['licenses', t(lang, 'licensesTab')]];
  const entries = legal?.credits?.entries ?? [];
  const link = (href: string, text: string) => <a href={href} target="_blank" rel="noopener noreferrer">{text}</a>;

  return (
    <div className="modal-backdrop" onMouseDown={onClose}>
      <div ref={ref} className="modal glass wide about" role="dialog" aria-modal="true" aria-labelledby="about-title" onMouseDown={(e) => e.stopPropagation()}>
        <header className="modal-head"><h3 id="about-title">{boot.config.fullName}</h3><button className="icon-btn" onClick={onClose} aria-label={t(lang, 'close')}><Icon name="close" /></button></header>
        <div className="tabs" role="tablist">
          {tabs.map(([id, label]) => <button key={id} role="tab" aria-selected={tab === id} className={tab === id ? 'selected' : ''} onClick={() => setTab(id)}>{label}</button>)}
        </div>

        {tab === 'about' && (
          <div className="about-body">
            <p>{nl
              ? 'OsteoAtlas is een gratis 3D-atlas van de menselijke anatomie om mee te studeren. Draai en zoom door skelet, gewrichten, spieren, zenuwen, vaten en organen, zoek in het Latijn of Nederlands en test jezelf met quizzen en flashcards.'
              : 'OsteoAtlas is a free 3D atlas of human anatomy for studying. Turn and zoom through the skeleton, joints, muscles, nerves, vessels and organs, search in Latin or Dutch, and test yourself with quizzes and flashcards.'}</p>
            <p className="muted">{t(lang, 'version')} {boot.config.version}</p>
            <p>{nl ? 'Gemaakt door ' : 'Made by '}{link('https://github.com/PwndAtomic/osteoatlas', 'PwndAtomic')} {'\u00b7'} {nl ? 'Met \u2665 in Poonch' : 'With \u2665 in Poonch'}</p>
            <p>{nl ? 'Met behulp van AI.' : 'With the help of AI.'}</p>

            <h4>{nl ? 'Alleen voor onderwijs' : 'For education only'}</h4>
            <p>{nl ? 'OsteoAtlas is bedoeld om te leren en niet om een diagnose te stellen of een behandeling te kiezen.' : 'OsteoAtlas is meant for learning, not for making a diagnosis or choosing a treatment.'}</p>

            <h4>{t(lang, 'privacyTitle')}</h4>
            <p>{nl
              ? 'De atlas werkt zonder account en zonder reclame. De modellen en gegevens zitten in de app of op de site zelf. Er zijn twee kleine uitzonderingen. Ten eerste telt OsteoAtlas anoniem hoeveel mensen het gebruiken: alleen tellers voor het aantal gebruikers nu en in totaal, platform, soort scherm, thema, taal, versie, land en provincie, zonder naam, adres of apparaatnummer. Land en provincie worden door het netwerk geschat en nergens per persoon bewaard. Dat kun je uitzetten bij Instellingen, Voortgang en privacy. Ten tweede wordt elke 90 seconden een klein bestand opgehaald om te zien of er een nieuwe versie is. De Anatomy Standard-afbeeldingen komen, als ze worden getoond, van cdn.jsdelivr.net. Je voortgang, favorieten en instellingen blijven op je eigen toestel.'
              : 'The atlas works without an account and without ads. The models and data are in the app or on the site itself. There are two small exceptions. First, OsteoAtlas counts anonymously how many people use it: only counters for the number of users now and in total, platform, kind of screen, theme, language, version, country and province, with no name, address or device number. Country and province are estimated by the network and never stored per person. You can turn this off in Settings, Progress and privacy. Second, a small file is fetched every 90 seconds to see whether there is a new version. The Anatomy Standard pictures, when shown, come from cdn.jsdelivr.net. Your progress, favourites and settings stay on your own device.'}</p>

            <h4>{t(lang, 'shareAlikeTitle')}</h4><p>{t(lang, 'shareAlikeText')}</p>
            <h4>{t(lang, 'layers')}</h4>
            <ul className="plain-list">{boot.layers.map((l) => <li key={l.id}>{l.latin}: {l.status === 'ready' ? t(lang, 'ready') : l.status === 'not-available' ? t(lang, 'notAvailable') : t(lang, 'modelsMissing')}</li>)}</ul>
          </div>
        )}

        {tab === 'credits' && (
          <div className="about-body">
            {!legal && <Skeleton lines={5} label={t(lang, 'loading')} />}
            {legal && !legal.credits && <p>{t(lang, 'noCredits')}</p>}
            {legal?.credits && (
              <>
                <p className="muted small">{legal.credits.shareAlikeNote}</p>
                <h4>{t(lang, 'creditsBundled')}</h4>
                <ul className="credit-list">{entries.filter((e) => e.bundled).map((e) => <CreditCard key={e.id} lang={lang} e={e} />)}</ul>
                <h4>{t(lang, 'creditsNotBundled')}</h4>
                <ul className="credit-list">{entries.filter((e) => !e.bundled).map((e) => <CreditCard key={e.id} lang={lang} e={e} />)}</ul>
              </>
            )}
          </div>
        )}

        {tab === 'licenses' && (
          <div className="about-body">
            <h4>{nl ? 'Licenties in deze app' : 'Licences in this app'}</h4>
            <ul className="plain-list">
              {LICENCES.map((l) => <li key={l.name}><strong>{l.name}</strong>: {nl ? l.use[0] : l.use[1]} {'\u00b7'} {link(l.url, nl ? 'volledige tekst' : 'full text')}</li>)}
            </ul>
            {!legal && <Skeleton lines={4} label={t(lang, 'loading')} />}
            {legal && legal.thirdParty && (
              <>
                <h4>{t(lang, 'thirdPartyTitle')}</h4>
                <pre className="license-text" tabIndex={0}>{legal.thirdParty}</pre>
              </>
            )}
            {legal && legal.licenses.length > 0 && (
              <>
                <h4>{t(lang, 'licenseTexts')}</h4>
                <select aria-label={t(lang, 'licenseTexts')} value={licenseName} onChange={(e) => setLicenseName(e.target.value)}>
                  {legal.licenses.map((l) => <option key={l.name} value={l.name}>{l.name}</option>)}
                </select>
                <pre className="license-text" tabIndex={0}>{legal.licenses.find((l) => l.name === licenseName)?.text ?? ''}</pre>
              </>
            )}
            {legal && !legal.thirdParty && legal.licenses.length === 0 && <p className="muted small">{nl ? 'De volledige licentieteksten staan achter de links hierboven.' : 'The full licence texts are behind the links above.'}</p>}
          </div>
        )}
        <div className="modal-foot"><button className="primary" onClick={onClose}>{t(lang, 'close')}</button></div>
      </div>
    </div>
  );
}
