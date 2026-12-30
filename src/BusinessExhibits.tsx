import { useState } from 'react';
import type { MouseEvent, ReactNode } from 'react';
import type { SectionId } from './content';
import { brandCollaborations } from './brandRecords';
import BrandCollaborations from './BrandCollaborations';
import './businessExhibits.css';

type Navigate = (id: SectionId | 'library') => void;
type BrandCase = {
  id: string; number: string; name: string; source: string; image: string;
  width: number; height: number; alt: string; observation: string;
};
const brandCases: BrandCase[] = [
  {
    id: 'business-sly', number: '01', name: 'On The Sly',
    source: 'https://www.instagram.com/p/DZGeb-jNb_s/', image: '/instagram/curated/DZGeb-jNb_s.webp',
    width: 1080, height: 1440, alt: 'Two On The Sly products arranged in a blue, snowy-styled still life.',
    observation: 'A cool-toned still life with a contrasting warm label. The two products stay readable while the set establishes atmosphere.'
  },
  {
    id: 'business-flova', number: '02', name: 'Flova',
    source: 'https://www.instagram.com/p/DaX1fHWjro4/', image: '/instagram/curated/DaX1fHWjro4.webp',
    width: 1080, height: 1440, alt: 'A blue Flova product photographed among natural stones.',
    observation: 'A natural, textured set surrounds a clean central product. The composition separates the blue packaging from the warm, earthy background.'
  },
  {
    id: 'business-eboost', number: '03', name: 'EBOOST',
    source: 'https://www.instagram.com/p/DalBI6toBeB/', image: '/instagram/curated/DalBI6toBeB.webp',
    width: 1080, height: 720, alt: 'An EBOOST product in a purple and blue illuminated desktop scene.',
    observation: 'A desktop lifestyle setting uses colored illumination, depth and a contrasting product silhouette.'
  },
];

export const businessExhibitNames: Record<string, string> = {
  'business-media': 'McGowen Media / campaign desk',
  'business-campaigns': 'Selected campaign files',
  'business-sly': 'On The Sly',
  'business-flova': 'Flova',
  'business-eboost': 'EBOOST',
  'business-printing': 'CPRINTABL3S / operations',
  'business-campus': 'Campus marketing & media',
  'business-mercury': 'The Mercury / editorial photography',
  'business-aiaa': 'Comet Rocketry & AIAA / marketing',
};
function RouteLink({ to, navigate, children }: { to: SectionId; navigate: Navigate; children: ReactNode }) {
  const open = (event: MouseEvent<HTMLAnchorElement>) => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    navigate(to);
  };
  return <a href={'/' + to} onClick={open} className="business-route-link">{children} <span aria-hidden="true">↗</span></a>;
}
function SourceLink({ url, children }: { url: string; children: ReactNode }) {
  return <a className="business-source-link" href={url} target="_blank" rel="noreferrer">{children} <span aria-hidden="true">↗</span></a>;
}
function JumpButton({ id, children }: { id: string; children: ReactNode }) {
  return <button type="button" className="business-jump" onClick={() => {
    const element = document.getElementById(id);
    element?.focus({ preventScroll: true });
    element?.scrollIntoView?.({ block: 'start', behavior: 'auto' });
  }}>{children}<span aria-hidden="true">↓</span></button>;
}

const operations = [
  { label: 'Orders', title: 'Customer orders', detail: 'Custom parts for customers, frequently for school science-fair projects.' },
  { label: 'Make', title: 'Printing and operations', detail: 'Maintained and tuned the printers, worked with CAD and produced the requested parts.' },
  { label: 'Fulfill', title: 'Fulfillment', detail: 'Handled more than 30 orders during the 2023–2025 service. More than $1,000 in total revenue is recorded in my project portfolio.' },
  { label: 'Learn', title: 'The business lesson', detail: 'The printers could keep running overnight, but the orders depended on me continuing to promote the business and follow through.' },
];
function OperationsLedger() {
  const [stage, setStage] = useState(0);
  return <div className="business-operations">
    <p className="business-kicker">OPERATIONS LEDGER</p>
    <div className="business-operation-steps" role="group" aria-label="Inspect the 3D-printing business stages">
      {operations.map((item, index) => <button key={item.label} type="button" aria-pressed={stage === index} aria-controls="business-operation-detail" onClick={() => setStage(index)}><span>{String(index + 1).padStart(2, '0')}</span>{item.label}</button>)}
    </div>
    <div id="business-operation-detail" className="business-operation-detail" aria-live="polite">
      <h3>{operations[stage].title}</h3><p>{operations[stage].detail}</p>
    </div>
  </div>;
}

export default function BusinessExhibits({ navigate }: { navigate: Navigate }) {
  return <div className="business-exhibits">
    <section className="business-intro">
      <p className="business-kicker">STUDIO INDEX / OWEN MCGOWAN</p>
      <h2>Building businesses around the things I make.</h2>
      <p>Independent photography, customer relationships and hands-on operations. Explore real examples from my work, not hypothetical campaigns.</p>
      <div className="business-result-strip">
        <div><strong>20+</strong><span>Brands photographed</span><small>Commercial portfolio</small></div>
        <div><strong>30+</strong><span>Orders fulfilled</span><small>CPRINTABL3S · 2023–2025</small></div>
        <div><strong>$1k+</strong><span>Printing revenue</span><small>Historical project result</small></div>
      </div>
      <nav className="business-index" aria-label="Business exhibit index">
        <JumpButton id="business-media">Campaign files</JumpButton>
        <JumpButton id="business-printing">Operations ledger</JumpButton>
        <JumpButton id="business-campus">Campus media</JumpButton>
      </nav>
    </section>

    <section id="business-media" tabIndex={-1} className="business-exhibit-section">
      <p className="business-kicker">EXHIBIT 01 / CREATIVE SERVICES</p>
      <h2>McGowen Media</h2>
      <p>I manage commercial projects from lighting and shooting through editing and delivery, and photograph live events and product work.</p>
      <div id="business-campaigns" tabIndex={-1} className="business-campaign-list">
        <div className="business-divider"><h3>Selected campaign files</h3><span>Original posted work</span></div>
        {brandCases.map(item => <article id={item.id} tabIndex={-1} className="business-case" key={item.id} aria-labelledby={item.id + '-heading'}>
          <a className="business-case-photo" href={item.source} target="_blank" rel="noreferrer" aria-label={'Open original ' + item.name + ' post'}>
            <img src={item.image} width={item.width} height={item.height} alt={item.alt} loading="lazy" decoding="async"/>
          </a>
          <div className="business-case-copy">
            <p className="business-kicker">FILE {item.number} / PRODUCT PHOTOGRAPHY</p>
            <h3 id={item.id + '-heading'}>{item.name}</h3>
            <p>{item.observation}</p>
            <SourceLink url={item.source}>View original post</SourceLink>
          </div>
        </article>)}
      </div>
      <p className="business-evidence-note">These images are examples of published photography, not claims about campaign sales or conversion rates.</p>
      <div className="business-brand-index"><BrandCollaborations/></div>
      <RouteLink to="photography" navigate={navigate}>Explore the photography gallery</RouteLink>
    </section>

    <section id="business-printing" tabIndex={-1} className="business-exhibit-section">
      <p className="business-kicker">EXHIBIT 02 / ENTREPRENEURSHIP</p>
      <div className="business-identity">
        <img src="/projects/cprintabl3-profile.jpg" width="100" height="100" alt="CPRINTABL3S project profile image" loading="lazy"/>
        <div><h2>CPRINTABL3S</h2><p className="business-identity-role">Founder &amp; Operations Lead · 2023–2025</p></div>
      </div>
      <p>My custom 3D-printing service produced customer parts, often for school science-fair projects. I handled printer maintenance and order fulfillment.</p>
      <OperationsLedger/>
      <SourceLink url="https://www.instagram.com/cprintabl3/">View the documented project account</SourceLink>
      <RouteLink to="engineering" navigate={navigate}>Explore my engineering work</RouteLink>
    </section>

    <section id="business-campus" tabIndex={-1} className="business-exhibit-section">
      <p className="business-kicker">EXHIBIT 03 / CAMPUS MARKETING &amp; MEDIA</p>
      <h2>Communicating what happens at UTD</h2>
      <p>Editorial photographs and student-organization media are different ways of making campus work visible.</p>
      <article id="business-mercury" tabIndex={-1} className="business-campus-file">
        <p className="business-kicker">EDITORIAL / THE UTD MERCURY</p>
        <h3>HackUTD sparks ideas, builds futures</h3>
        <figure>
          <a href="https://utdmercury.com/36105/life-arts/hackutd-sparks-ideas-builds-futures/" target="_blank" rel="noreferrer" aria-label="Read the original HackUTD article">
            <img src="/publications/mercury-hackutd.webp" width="1616" height="1080" alt="Hackathon team works together inside ECSW." loading="lazy"/>
          </a>
          <figcaption>Photography · Owen McGowan · November 26, 2026</figcaption>
        </figure>
        <p>I photograph campus life for The Mercury, including student organizations, events and concerts. This image is from my credited HackUTD coverage.</p>
        <SourceLink url="https://utdmercury.com/36105/life-arts/hackutd-sparks-ideas-builds-futures/">Read the original article</SourceLink>
        <RouteLink to="published" navigate={navigate}>View my published work</RouteLink>
      </article>
      <article id="business-aiaa" tabIndex={-1} className="business-campus-file">
        <div className="business-identity business-identity-small">
          <img src="/projects/cometrocketry_utd-profile.jpg" width="100" height="100" alt="Comet Rocketry's official profile image" loading="lazy"/>
          <div><p className="business-kicker">STUDENT ORGANIZATION / MARKETING</p><h3>Comet Rocketry &amp; AIAA UTD</h3><p className="business-identity-role">Media liaison → selected for Marketing Lead Shadow</p></div>
        </div>
        <ul className="business-deliverables" aria-label="My marketing contributions">
          <li><span>01</span> Built a Discord server to organize team media.</li>
          <li><span>02</span> Created social content and photographed team events.</li>
          <li><span>03</span> Selected for AIAA's Marketing Lead Shadow role.</li>
        </ul>
        <SourceLink url="https://www.instagram.com/cometrocketry_utd/">View the organization's public media</SourceLink>
      </article>
    </section>

    <section className="business-contact">
      <p className="business-kicker">LET'S WORK TOGETHER</p><h2>Have a project in mind?</h2>
      <RouteLink to="contact" navigate={navigate}>Get in touch</RouteLink>
    </section>
  </div>;
}

// Preserve existing case list source alignment during tests and future maintenance.
export const businessCaseSources = brandCases.map(({ id, name, image, source }) => ({
  id, name, image, source, verifiedRecord: brandCollaborations.some(record => record.name === name && record.url === source)
}));

