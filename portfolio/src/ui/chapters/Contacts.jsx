import { useTranslation } from 'react-i18next';
import { activeLinks, facts } from '../../content/facts';
import CopyAddress from '../CopyAddress';
import Credits from '../Credits';
import { useNear } from '../useNear';

// Nel viaggio le certificazioni sono i timbri del passaporto, alla luce della lanterna; in "In breve" sono i badge.
export default function Contacts({ titleId, brief }) {
  const { t } = useTranslation(), [near, look] = useNear();
  return (
    <>
      <h2 id={titleId}>{t('stages.contatti.title')}</h2>
      <div className="farewell">
        <p>{t('stages.contatti.text')}</p>
        <p className="actions">
          {activeLinks(facts.links).map(([kind, href], i) => (
            <a key={kind} className={`button${i ? '' : ' primary'}`} href={href} {...(kind === 'email' ? {} : { target: '_blank', rel: 'noopener noreferrer' })}>{t(`contact.${kind}`)}</a>
          ))}
        </p>
        {facts.links.email && <CopyAddress email={facts.links.email} />}
        <h3 className="certs-title">{t('certs.title')}</h3>
        <ul className="certs">
          {facts.certs.map((c) => (
            <li key={c.id} data-near={near === c.id || undefined}>
              <img src={import.meta.env.BASE_URL + c.badge} alt="" loading="lazy" width="72" height="72" />
              <div>
                <h4>{c.name}</h4>
                <p>{c.issuer}</p>
                <div className="links">
                  <a href={c.url} target="_blank" rel="noopener noreferrer">{t('certs.verify')}<span className="sr">: {c.name}, {t('projects.newTab')}</span></a>
                  {!brief && <button type="button" className="closer" aria-pressed={near === c.id} onClick={() => look(c.id)}>{t('certs.stamp')}<span className="sr">: {c.name}</span></button>}
                </div>
              </div>
            </li>
          ))}
        </ul>
        <div className="last">{!brief && <a className="again" href="#alba">{t('contact.again')}</a>}<Credits /></div>
      </div>
    </>
  );
}
