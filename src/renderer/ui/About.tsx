// About: app info, privacy statement, share-alike explanation, credits (from CREDITS.json) and license texts.
import { useEffect, useRef, useState } from 'react';
import type { Bootstrap, CreditEntry, LegalBundle } from '../../shared/types';
import { t, type Lang } from '../i18n';
import { useDialog } from './useDialog';
import { Icon, Skeleton } from './States';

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

export default function About({ lang, boot, onClose }: { lang: Lang; boot: Bootstrap; onClose: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const [tab, setTab] = useState<Tab>('about');
  const [legal, setLegal] = useState<LegalBundle | null>(null);
  const [licenseName, setLicenseName] = useState<string>('');
  useDialog(ref, onClose);
  useEffect(() => { void window.osteo.getLegal().then((l) => { setLegal(l); setLicenseName(l.licenses[0]?.name ?? ''); }); }, []);
  const tabs: [Tab, string][] = [['about', t(lang, 'aboutTab')], ['credits', t(lang, 'creditsTab')], ['licenses', t(lang, 'licensesTab')]];
  const entries = legal?.credits?.entries ?? [];

  return (
    <div className="modal-backdrop" onMouseDown={onClose}>
      <div ref={ref} className="modal glass wide about" role="dialog" aria-modal="true" aria-labelledby="about-title" onMouseDown={(e) => e.stopPropagation()}>
        <header className="modal-head"><h3 id="about-title">{boot.config.fullName}</h3><button className="icon-btn" onClick={onClose} aria-label={t(lang, 'close')}><Icon name="close" /></button></header>
        <div className="tabs" role="tablist">
          {tabs.map(([id, label]) => <button key={id} role="tab" aria-selected={tab === id} className={tab === id ? 'selected' : ''} onClick={() => setTab(id)}>{label}</button>)}
        </div>

        {tab === 'about' && (
          <div className="about-body">
            <p>{t(lang, 'aboutText')}</p>
            <p className="muted">{t(lang, 'version')} {boot.config.version} · {t(lang, 'builtBy')} {boot.config.modelName}</p>
            <h4>{t(lang, 'privacyTitle')}</h4><p>{t(lang, 'privacyText')}</p>
            <h4>{t(lang, 'shareAlikeTitle')}</h4><p>{t(lang, 'shareAlikeText')}</p>
            <h4>{t(lang, 'layers')}</h4>
            <ul className="plain-list">{boot.layers.map((l) => <li key={l.id}>{l.latin}: {l.status === 'ready' ? t(lang, 'ready') : l.status === 'not-available' ? t(lang, 'notAvailable') : t(lang, 'modelsMissing')}</li>)}</ul>
            <p className="muted small">{t(lang, 'disclaimer')}</p>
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
            {!legal && <Skeleton lines={5} label={t(lang, 'loading')} />}
            {legal && (
              <>
                <h4>{t(lang, 'thirdPartyTitle')}</h4>
                <pre className="license-text" tabIndex={0}>{legal.thirdParty || t(lang, 'noLicenseFile')}</pre>
                <h4>{t(lang, 'licenseTexts')}</h4>
                {legal.licenses.length === 0 ? <p className="muted">{t(lang, 'noLicenseFile')}</p> : (
                  <>
                    <select aria-label={t(lang, 'licenseTexts')} value={licenseName} onChange={(e) => setLicenseName(e.target.value)}>
                      {legal.licenses.map((l) => <option key={l.name} value={l.name}>{l.name}</option>)}
                    </select>
                    <pre className="license-text" tabIndex={0}>{legal.licenses.find((l) => l.name === licenseName)?.text ?? ''}</pre>
                  </>
                )}
              </>
            )}
          </div>
        )}
        <div className="modal-foot"><button className="primary" onClick={onClose}>{t(lang, 'close')}</button></div>
      </div>
    </div>
  );
}
