import { useTranslation } from 'react-i18next';
import { activeLinks, facts } from '../../content/facts';

export default function Contacts({ titleId, brief }) {
  const { t } = useTranslation();
  return (
    <>
      <h2 id={titleId}>{t('stages.contatti.title')}</h2>
      <p>{t('stages.contatti.text')}</p>
      <p className="actions">
        {activeLinks(facts.links).map(([kind, href], i) => (
          <a key={kind} className={`button${i ? '' : ' primary'}`} href={href} {...(kind === 'email' ? {} : { target: '_blank', rel: 'noopener noreferrer' })}>{t(`contact.${kind}`)}</a>
        ))}
      </p>
      <h3 className="certs-title">{t('certs.title')}</h3>
      <ul className="certs">
        {facts.certs.map((c) => (
          <li key={c.id}>
            <img src={import.meta.env.BASE_URL + c.badge} alt="" loading="lazy" width="72" height="72" />
            <div><h4>{c.name}</h4><p>{c.issuer}</p><a href={c.url} target="_blank" rel="noopener noreferrer">{t('certs.verify')}<span className="sr">: {c.name}, {t('projects.newTab')}</span></a></div>
          </li>
        ))}
      </ul>
      {!brief && <p><a className="again" href="#alba">{t('contact.again')}</a></p>}
    </>
  );
}
