// Solo fatti confermati da Marco. I testi stanno in src/locales.
export const facts = {
  jobs: [{ id: 'cloudhero', name: 'Cloudhero', from: 2023, to: null }],
  courses: [
    { id: 'microsoft', name: 'Microsoft Cloud Developer Academy', from: 2022, to: 2023 },
    { id: 'talentgarden', name: 'Talent Garden, Cybersecurity Bootcamp', from: 2021, to: 2022 },
  ],
  projects: [
    { id: 'lollo', name: 'Lollo Aperipizza', url: 'https://lolloaperipizza.it', image: 'assets/lollo.webp', tech: ['React', 'HTML', 'CSS', 'JavaScript'] },
    { id: 'casadelpane', name: 'Casa del Pane', url: null, image: 'assets/casadelpane.webp', tech: ['HTML', 'CSS', 'JavaScript'] },
  ],
  certs: [
    { id: 'cyberops', name: 'CyberOps Associate', issuer: 'Cisco', badge: 'assets/CyberOpsAssoc.png', url: 'https://www.credly.com/badges/3c57aa86-476c-42bb-b843-a681c9d9dbf5/linked_in_profile' },
    { id: 'deep', name: 'Deep Cybersecurity Bootcamp', issuer: 'Talent Garden', badge: 'assets/badgeTag.png', url: 'https://certificates.talentgarden.com/b30242d3-49db-47e3-b939-628649db6ba1' },
    { id: 'ccna', name: 'CCNA: Introduction to Networks', issuer: 'Cisco', badge: 'assets/badgeCCNA.png', url: 'https://www.credly.com/badges/88030291-c08c-4c25-8de7-591646059dd9/linked_in_profile' },
  ],
  // used: chiavi di "usedIn" nei testi
  tech: [
    { name: 'C# / .NET', used: ['cloudhero', 'microsoft'] },
    { name: 'SQL', used: ['cloudhero', 'microsoft'] },
    { name: 'NoSQL', used: ['cloudhero', 'microsoft'] },
    { name: 'React', used: ['lollo'] },
    { name: 'TypeScript', used: ['interfaces'] },
    { name: 'JavaScript', used: ['cloudhero', 'lollo', 'casadelpane'] },
    { name: 'HTML / CSS', used: ['cloudhero', 'lollo', 'casadelpane'] },
    { name: 'Azure', used: ['microsoft'] },
    { name: 'Docker', used: ['cloudhero'] },
    { name: 'Kubernetes', used: ['cloudhero'] },
  ],
  trips: [],
  sports: [],
  links: { email: 'marco.maier@outlook.it', linkedin: 'https://www.linkedin.com/in/marco-maier-987254249', github: 'https://github.com/Maio39' },
};

export const activeLinks = (links) =>
  ['email', 'linkedin', 'github'].filter((k) => links[k]).map((k) => [k, k === 'email' ? `mailto:${links[k]}` : links[k]]);
