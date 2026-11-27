import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity, ArrowDownToLine, ArrowLeftRight, ArrowUpRight, BarChart3, Bell,
  BookOpen, Check, ChevronDown, ChevronRight, CircleHelp, Clipboard, Copy,
  ExternalLink, FileText, Gift, Globe2, LayoutDashboard, Link2, ListChecks,
  Menu, MessageCircle, Package, Plus, Search, Settings, ShieldCheck, ShoppingBag,
  Sparkles, Target, TrendingUp, WandSparkles, X, Youtube, Instagram, Facebook,
  Zap, Clock3, Lightbulb, Send, Hash, CheckCircle2, AlertCircle, Download,
  Trash2, LockKeyhole, PanelLeftClose
} from 'lucide-react';

type ToolKey = 'overview' | 'converter' | 'content' | 'analyzer' | 'campaigns' | 'history' | 'settings';
type SavedItem = { id: string; type: string; title: string; body: string; createdAt: string };
type ConversionResult = { originalUrl: string; success: boolean; affiliateUrl: string | null; error: string | null };

const navItems: { id: ToolKey; label: string; icon: React.ElementType; group: string }[] = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard, group: 'Workspace' },
  { id: 'converter', label: 'Link converter', icon: ArrowLeftRight, group: 'Workspace' },
  { id: 'content', label: 'Content studio', icon: WandSparkles, group: 'Create' },
  { id: 'analyzer', label: 'Product analyzer', icon: Package, group: 'Create' },
  { id: 'campaigns', label: 'Campaign planner', icon: Target, group: 'Manage' },
  { id: 'history', label: 'Saved work', icon: Clock3, group: 'Manage' },
  { id: 'settings', label: 'Settings', icon: Settings, group: 'Manage' },
];

const initialCampaigns = [
  { name: 'Winter utility finds', channel: 'WhatsApp', status: 'Planning', date: 'Dec 02, 2026' },
  { name: 'Everyday home upgrades', channel: 'Instagram', status: 'Draft', date: 'Dec 05, 2026' },
  { name: 'Budget tech picks', channel: 'YouTube Shorts', status: 'Planning', date: 'Dec 08, 2026' },
];

const platformOptions = ['WhatsApp', 'Facebook', 'Instagram', 'YouTube Shorts'];
const partnerOptions = ['EarnKaro', 'Amazon', 'Flipkart', 'Other'];

function readSaved(): SavedItem[] {
  try { return JSON.parse(localStorage.getItem('affliyat_saved_v1') || '[]'); } catch { return []; }
}
function saveSaved(items: SavedItem[]) {
  try { localStorage.setItem('affliyat_saved_v1', JSON.stringify(items)); } catch {}
}
function validHttpUrl(value: string) {
  try { const u = new URL(value.trim()); return u.protocol === 'https:' || u.protocol === 'http:'; } catch { return false; }
}
function makeKeywords(name: string) {
  const n = name.trim() || 'product';
  return [n + ' online', 'best ' + n, n + ' price in India', 'budget ' + n, n + ' review', 'useful ' + n, 'daily use products', 'value for money products', 'online shopping India', 'affiliate product finds'];
}
function makeCopy(platform: string, name: string, price: string, benefit: string, link: string) {
  const product = name.trim() || 'this useful find';
  const amount = price.trim() ? '\n💰 Price: ' + price.trim() : '';
  const why = benefit.trim() || 'A practical option to check out for everyday use.';
  const url = link.trim() || '[Add your affiliate link]';
  if (platform === 'WhatsApp') return '🔥 ' + product + '\n\n✅ ' + why + amount + '\n\n🛒 Check it here: ' + url + '\n\nAffiliate link: I may earn a commission at no extra cost to you.';
  if (platform === 'Facebook') return product + ' ✨\n\n' + why + amount + '\n\nTake a look here: ' + url + '\n\nAffiliate disclosure: I may earn a commission if you buy through this link, at no extra cost to you.';
  if (platform === 'Instagram') return 'Found this ' + product + ' 👀\n\n' + why + amount + '\n\n🔗 Link in bio / DM for link\n\nI may earn a commission from qualifying purchases.\n\n#ShoppingFinds #BudgetFinds #UsefulProducts #IndiaShopping #AffiliateFinds';
  return product + ' — worth a look? 👀\n\n' + why + amount + '\n\nProduct link: ' + url + '\n\nI may earn a commission from qualifying purchases.';
}

export default function AffiliateWorkspace() {
  const [active, setActive] = useState<ToolKey>('overview');
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [saved, setSaved] = useState<SavedItem[]>(readSaved);
  const [notice, setNotice] = useState('');
  const [converterStatus, setConverterStatus] = useState<'checking' | 'connected' | 'missing'>('checking');
  const [convertResults, setConvertResults] = useState<ConversionResult[]>([]);
  const [isConverting, setIsConverting] = useState(false);
  const [convertError, setConvertError] = useState('');
  const [singleUrl, setSingleUrl] = useState('');
  const [bulkUrls, setBulkUrls] = useState('');
  const [network, setNetwork] = useState('EarnKaro');
  const [platform, setPlatform] = useState('WhatsApp');
  const [productName, setProductName] = useState('');
  const [price, setPrice] = useState('');
  const [benefit, setBenefit] = useState('');
  const [productLink, setProductLink] = useState('');
  const [generated, setGenerated] = useState('');
  const [analysisName, setAnalysisName] = useState('');
  const [analysisPrice, setAnalysisPrice] = useState('');
  const [analysisFeatures, setAnalysisFeatures] = useState('');
  const [analysisAudience, setAnalysisAudience] = useState('Budget-conscious shoppers');
  const [analysis, setAnalysis] = useState(false);
  const [campaigns, setCampaigns] = useState(initialCampaigns);
  const [campaignName, setCampaignName] = useState('');
  const [campaignChannel, setCampaignChannel] = useState('WhatsApp');
  const [campaignDate, setCampaignDate] = useState('2026-12-02');
  const [search, setSearch] = useState('');

  const urls = useMemo(() => [...new Set(bulkUrls.split(/[\n,;]+/).map(x => x.trim()).filter(Boolean))], [bulkUrls]);
  useEffect(() => {
    let active = true;
    fetch('/api/health').then(r => r.json()).then(data => { if (active) setConverterStatus(data.earnkaroConfigured ? 'connected' : 'missing'); }).catch(() => { if (active) setConverterStatus('missing'); });
    return () => { active = false; };
  }, []);
  const addSaved = (type: string, title: string, body: string) => {
    const next = [{ id: crypto.randomUUID(), type, title, body, createdAt: new Date().toISOString() }, ...saved];
    setSaved(next); saveSaved(next); setNotice('Saved to your workspace');
    window.setTimeout(() => setNotice(''), 2600);
  };
  const copy = async (text: string) => {
    try { await navigator.clipboard.writeText(text); setNotice('Copied to clipboard'); window.setTimeout(() => setNotice(''), 2200); }
    catch { setNotice('Copy is not available in this browser'); }
  };
  const convertLinks = async (input: string[]) => {
    setConvertError(''); setConvertResults([]);
    if (network !== 'EarnKaro') { setConvertError('Live conversion is currently configured for EarnKaro only.'); return; }
    const batch = [...new Set(input.map(x => x.trim()).filter(Boolean))];
    if (!batch.length) { setConvertError('Paste at least one product URL.'); return; }
    if (batch.length > 10) { setConvertError('You can convert up to 10 URLs per batch.'); return; }
    setIsConverting(true);
    try {
      const response = await fetch('/api/convert', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ urls: batch }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Conversion request failed.');
      setConvertResults(Array.isArray(data.results) ? data.results : []);
      setNotice((data.converted || 0) + ' link(s) converted · ' + (data.failed || 0) + ' failed');
      window.setTimeout(() => setNotice(''), 3200);
    } catch (error) { setConvertError(error instanceof Error ? error.message : 'Could not connect to EarnKaro.'); }
    finally { setIsConverting(false); }
  };
  const go = (id: ToolKey) => { setActive(id); setSidebarOpen(false); window.scrollTo({ top: 0, behavior: 'smooth' }); };
  const title = navItems.find(n => n.id === active)?.label || 'Overview';

  const Header = () => <header className="topbar">
    <div className="topbar-left"><button className="icon-btn mobile-menu" onClick={() => setSidebarOpen(!sidebarOpen)} aria-label="Toggle menu"><Menu size={19}/></button><div className="crumb">Workspace <ChevronRight size={14}/> <b>{title}</b></div></div>
    <div className="topbar-right"><span className="secure-pill"><span/> Workspace ready</span><button className="icon-btn" aria-label="Help" onClick={() => go('settings')}><CircleHelp size={18}/></button><div className="avatar">AH</div></div>
  </header>;

  const Stat = ({label, value, sub, icon: Icon}: {label:string;value:string;sub:string;icon:React.ElementType}) => <div className="stat-card"><div className="stat-top"><span>{label}</span><span className="stat-icon"><Icon size={18}/></span></div><strong>{value}</strong><small>{sub}</small></div>;

  return <div className="app-shell">
    <aside className={'sidebar ' + (sidebarOpen ? 'is-open' : 'is-closed')}>
      <div className="brand"><div className="brand-mark"><Sparkles size={20}/></div><div><b>Affliyat<span>Hub</span></b><small>AI affiliate workspace</small></div><button className="collapse-btn" onClick={() => setSidebarOpen(false)}><PanelLeftClose size={17}/></button></div>
      <div className="workspace-chip"><div className="workspace-dot">A</div><div><b>Creator workspace</b><small>Personal workspace</small></div><ChevronDown size={15}/></div>
      {['Workspace','Create','Manage'].map(group => <div className="nav-group" key={group}><p>{group}</p>{navItems.filter(n => n.group === group).map(item => { const Icon = item.icon; return <button key={item.id} className={'nav-item ' + (active === item.id ? 'active' : '')} onClick={() => go(item.id)}><Icon size={18}/><span>{item.label}</span>{item.id === 'converter' && <em>New</em>}</button>; })}</div>)}
      <div className="sidebar-bottom"><div className="upgrade-card"><div className="upgrade-icon"><Zap size={17}/></div><b>Make every link count.</b><p>Build a repeatable workflow for your affiliate content.</p><button onClick={() => go('campaigns')}>Plan a campaign <ArrowUpRight size={14}/></button></div><div className="sidebar-foot"><ShieldCheck size={14}/> Your drafts stay in this browser</div></div>
    </aside>
    <main className="main-area"><Header/>
      <div className="page-wrap">
        {active === 'overview' && <>
          <div className="welcome-row"><div><div className="eyebrow"><span className="eyebrow-dot"/> YOUR AFFILIATE COMMAND CENTER</div><h1>Turn product finds into <span>better campaigns.</span></h1><p className="lead">Research products, prepare affiliate links and create content — all from one simple workspace.</p></div><button className="primary-btn" onClick={() => go('content')}><Sparkles size={16}/> Create content</button></div>
          <div className="stat-grid"><Stat label="Saved work" value={String(saved.length).padStart(2,'0')} sub="Your saved drafts & ideas" icon={BookOpen}/><Stat label="Tools ready" value="05" sub="Available in this workspace" icon={Zap}/><Stat label="Networks" value="04" sub="EarnKaro · Amazon · Flipkart" icon={Globe2}/><Stat label="Campaigns" value={String(campaigns.length).padStart(2,'0')} sub="Planned in this workspace" icon={Target}/></div>
          <div className="section-heading"><div><h2>Quick actions</h2><p>Pick up where you want to work today.</p></div><span className="muted-label">START HERE</span></div>
          <div className="quick-grid">
            <button className="quick-card featured" onClick={() => go('converter')}><div className="quick-icon purple"><ArrowLeftRight size={21}/></div><span className="quick-tag">LINK TOOLS</span><h3>Convert affiliate links</h3><p>Prepare single or bulk links and track each result.</p><div className="quick-link">Open converter <ArrowUpRight size={15}/></div></button>
            <button className="quick-card" onClick={() => go('content')}><div className="quick-icon orange"><WandSparkles size={21}/></div><span className="quick-tag">CONTENT</span><h3>Create promo content</h3><p>Make WhatsApp posts, captions and short-form copy.</p><div className="quick-link">Open content studio <ArrowUpRight size={15}/></div></button>
            <button className="quick-card" onClick={() => go('analyzer')}><div className="quick-icon green"><Package size={21}/></div><span className="quick-tag">RESEARCH</span><h3>Analyze a product</h3><p>Review audience fit, content angles and buyer intent.</p><div className="quick-link">Analyze product <ArrowUpRight size={15}/></div></button>
            <button className="quick-card" onClick={() => go('campaigns')}><div className="quick-icon blue"><Target size={21}/></div><span className="quick-tag">PLANNING</span><h3>Plan a campaign</h3><p>Organize content ideas by channel and publish date.</p><div className="quick-link">Open planner <ArrowUpRight size={15}/></div></button>
          </div>
          <div className="bottom-grid"><section className="panel"><div className="panel-head"><div><h3>Recent saved work</h3><p>Your latest content and research</p></div><button className="text-btn" onClick={() => go('history')}>View all <ArrowUpRight size={14}/></button></div>{saved.length ? saved.slice(0,4).map(s => <div className="saved-row" key={s.id}><div className="saved-file"><FileText size={17}/></div><div className="saved-info"><b>{s.title}</b><small>{s.type} · {new Date(s.createdAt).toLocaleDateString()}</small></div><button className="icon-btn" onClick={() => copy(s.body)}><Copy size={16}/></button></div>) : <div className="empty-state"><div className="empty-icon"><BookOpen size={22}/></div><b>No saved work yet</b><p>Generate content or save a product analysis to see it here.</p><button className="text-btn" onClick={() => go('content')}>Create your first draft <ArrowUpRight size={14}/></button></div>}</section>
          <section className="panel insight-panel"><div className="panel-head"><div><h3>Integration status</h3><p>Connect your network to activate live tools</p></div><span className="status-pill pending">Setup needed</span></div><div className="integration-row"><div className="network-logo ek">EK</div><div><b>EarnKaro</b><small>URL converter credentials needed</small></div><span className="status-dot pending-dot"/></div><div className="integration-row"><div className="network-logo am">a</div><div><b>Amazon Associates</b><small>Product data connection not configured</small></div><span className="status-dot pending-dot"/></div><div className="integration-row"><div className="network-logo fk">f</div><div><b>Flipkart Affiliate</b><small>Live feed not configured</small></div><span className="status-dot pending-dot"/></div><button className="outline-btn full" onClick={() => go('settings')}>Configure integrations <ChevronRight size={15}/></button></section></div>
          <div className="disclosure-note"><ShieldCheck size={17}/><span><b>Creator-first, transparent by design.</b> Verify product details, prices and network terms before publishing. Always disclose affiliate relationships.</span></div>
        </>}

        {active === 'converter' && <><div className="page-title"><div className="eyebrow">LINK MANAGEMENT</div><h1>Affiliate link <span>converter</span></h1><p>Prepare product URLs for conversion. Live EarnKaro conversion activates after its verified API connection is configured.</p></div>
          <div className="converter-layout"><section className="panel form-panel"><div className="panel-head"><div><h3>Single link</h3><p>Convert one product URL at a time</p></div><span className="soft-badge">01 · SINGLE</span></div><label>Affiliate network</label><select value={network} onChange={e => setNetwork(e.target.value)}>{partnerOptions.map(p => <option key={p}>{p}</option>)}</select><label>Product URL</label><input value={singleUrl} onChange={e => setSingleUrl(e.target.value)} placeholder="https://www.flipkart.com/product/..." /><div className="helper-row"><span>Paste a full HTTP or HTTPS product link.</span><span>{singleUrl.length}/2000</span></div><button className="primary-btn full" disabled={!singleUrl.trim() || isConverting || converterStatus !== 'connected'} onClick={() => convertLinks([singleUrl])}><ArrowLeftRight size={16}/> {isConverting ? 'Converting…' : 'Convert link'}</button><div className="inline-warning"><AlertCircle size={16}/><span>{converterStatus === 'connected' ? 'EarnKaro connection detected. Only confirmed Profit Links are shown as converted.' : 'Add EARNKARO_API_TOKEN in Vercel Environment Variables and redeploy to activate live conversion.'}</span></div></section>
          <section className="panel form-panel"><div className="panel-head"><div><h3>Bulk link converter</h3><p>Paste multiple URLs, one per line</p></div><span className="soft-badge">02 · BULK</span></div><label>Product URLs</label><textarea rows={8} value={bulkUrls} onChange={e => setBulkUrls(e.target.value)} placeholder={'https://www.flipkart.com/product-one\nhttps://www.amazon.in/product-two\nhttps://...'} /><div className="helper-row"><span>Each URL will be handled separately.</span><b>{urls.length} links detected</b></div><div className="bulk-actions"><button className="outline-btn" onClick={() => setBulkUrls('')}><Trash2 size={15}/> Clear</button><button className="primary-btn" disabled={!urls.length || urls.length > 10 || isConverting || converterStatus !== 'connected'} onClick={() => convertLinks(urls)}><ListChecks size={16}/> {isConverting ? 'Converting…' : 'Convert ' + urls.length + ' links'}</button></div></section></div>
          <section className="panel result-panel"><div className="panel-head"><div><h3>Conversion results</h3><p>Each URL keeps its own success or failure status.</p></div><span className={'status-pill ' + (converterStatus === 'connected' ? '' : 'pending')}>{converterStatus === 'checking' ? 'Checking' : converterStatus === 'connected' ? 'Connected' : 'Setup needed'}</span></div>{convertError && <div className="inline-warning"><AlertCircle size={16}/><span>{convertError}</span></div>}{convertResults.length ? <div className="campaign-list">{convertResults.map((r,i) => <div className="saved-row" key={i}><div className="saved-file">{r.success ? <CheckCircle2 size={17}/> : <AlertCircle size={17}/>}</div><div className="saved-info"><b>{r.success ? 'Converted successfully' : 'Conversion failed'}</b><small>{r.originalUrl}</small>{r.success && r.affiliateUrl ? <a href={r.affiliateUrl} target="_blank" rel="noreferrer" className="text-btn">{r.affiliateUrl} <ExternalLink size={12}/></a> : <small>{r.error}</small>}</div>{r.success && r.affiliateUrl && <button className="icon-btn" onClick={() => copy(r.affiliateUrl!)}><Copy size={16}/></button>}</div>)}</div> : <div className="result-empty"><div className="empty-icon"><Link2 size={23}/></div><b>No conversion results yet</b><p>Submit a single link or a batch of up to 10 URLs to see the conversion results here.</p></div>}</section>
        </>}

        {active === 'content' && <><div className="page-title"><div className="eyebrow">CREATOR TOOLS</div><h1>Content <span>studio</span></h1><p>Write natural, platform-ready affiliate promotions without inventing product claims.</p></div><div className="content-layout"><section className="panel form-panel"><div className="panel-head"><div><h3>Build your promotion</h3><p>Add the product details you have verified.</p></div><span className="soft-badge">CONTENT BUILDER</span></div><label>Publish on</label><div className="platform-grid">{platformOptions.map((p,i) => <button key={p} className={'platform-option ' + (platform === p ? 'selected' : '')} onClick={() => setPlatform(p)}>{p === 'WhatsApp' ? <MessageCircle size={17}/> : p === 'Facebook' ? <Facebook size={17}/> : p === 'Instagram' ? <Instagram size={17}/> : <Youtube size={17}/>} {p}</button>)}</div><label>Product name</label><input value={productName} onChange={e => setProductName(e.target.value)} placeholder="e.g. Portable electric lint remover"/><div className="two-fields"><div><label>Verified price (optional)</label><input value={price} onChange={e => setPrice(e.target.value)} placeholder="e.g. ₹499"/></div><div><label>Affiliate link (optional)</label><input value={productLink} onChange={e => setProductLink(e.target.value)} placeholder="Paste your converted link"/></div></div><label>Main benefit / use case</label><textarea rows={3} value={benefit} onChange={e => setBenefit(e.target.value)} placeholder="What does it help the buyer do? Only include verified features."/><button className="primary-btn full" onClick={() => { const result = makeCopy(platform,productName,price,benefit,productLink); setGenerated(result); }}><Sparkles size={16}/> Generate promotion</button><p className="fine-print">This builder uses the details you provide. It does not fetch live product specifications or verify prices.</p></section>
          <section className="panel output-panel"><div className="panel-head"><div><h3>Your content preview</h3><p>Copy, refine and save your final version.</p></div><span className="soft-badge">LIVE PREVIEW</span></div>{generated ? <><div className="generated-content">{generated}</div><div className="output-actions"><button className="outline-btn" onClick={() => copy(generated)}><Copy size={15}/> Copy content</button><button className="primary-btn" onClick={() => addSaved('Content draft', productName || platform + ' promotion', generated)}><Plus size={15}/> Save draft</button></div><div className="disclosure-note compact"><ShieldCheck size={16}/><span>Affiliate disclosure included. Review all claims before publishing.</span></div></> : <div className="result-empty tall"><div className="preview-art"><WandSparkles size={28}/></div><b>Your next post starts here</b><p>Fill in the product details and generate a draft. Your preview will appear in this panel.</p></div>}</section></div>
          <div className="section-heading"><div><h2>Useful content formats</h2><p>Choose a format to build next.</p></div></div><div className="format-grid"><button onClick={() => setPlatform('WhatsApp')}><MessageCircle size={19}/><b>WhatsApp deal post</b><small>Short, scannable product post</small></button><button onClick={() => setPlatform('Instagram')}><Instagram size={19}/><b>Instagram caption</b><small>Hook, benefit and CTA</small></button><button onClick={() => setPlatform('YouTube Shorts')}><Youtube size={19}/><b>Shorts description</b><small>Search-friendly description</small></button><button onClick={() => setPlatform('Facebook')}><Facebook size={19}/><b>Facebook post</b><small>Clear product recommendation</small></button></div>
        </>}

        {active === 'analyzer' && <><div className="page-title"><div className="eyebrow">PRODUCT RESEARCH</div><h1>Product <span>analyzer</span></h1><p>Evaluate the information you provide and find a clear content angle before promoting.</p></div><div className="content-layout"><section className="panel form-panel"><div className="panel-head"><div><h3>Product details</h3><p>Use verified listing information or your own notes.</p></div><span className="soft-badge">RESEARCH</span></div><label>Product name</label><input value={analysisName} onChange={e => setAnalysisName(e.target.value)} placeholder="e.g. Rechargeable table lamp"/><label>Current price (optional)</label><input value={analysisPrice} onChange={e => setAnalysisPrice(e.target.value)} placeholder="e.g. ₹699"/><label>Target audience</label><select value={analysisAudience} onChange={e => setAnalysisAudience(e.target.value)}><option>Budget-conscious shoppers</option><option>College students</option><option>Home and kitchen buyers</option><option>Working professionals</option><option>Parents and families</option><option>Tech enthusiasts</option></select><label>Verified features / listing notes</label><textarea rows={5} value={analysisFeatures} onChange={e => setAnalysisFeatures(e.target.value)} placeholder="Paste product features, specifications, rating or return information you have checked."/><button className="primary-btn full" disabled={!analysisName.trim()} onClick={() => setAnalysis(true)}><BarChart3 size={16}/> Analyze product</button><p className="fine-print">No marketplace lookup is active. This is a structured review of your supplied information, not a live rating or price check.</p></section>
          <section className="panel output-panel"><div className="panel-head"><div><h3>Research summary</h3><p>Decision support based on your inputs.</p></div><span className="soft-badge">ANALYSIS</span></div>{analysis ? <div className="analysis-results"><div className="analysis-banner"><div className="analysis-icon"><Lightbulb size={22}/></div><div><b>{analysisName}</b><small>Audience: {analysisAudience}</small></div></div><div className="analysis-block"><b>Potential content angle</b><p>{analysisFeatures.trim() ? 'Lead with the most specific use case in your notes. Demonstrate the product solving a relatable everyday problem, then show its verified features.' : 'Add verified product features to make the recommendation more specific and credible.'}</p></div><div className="analysis-block"><b>Buyer questions to answer</b><ul><li>What problem does it solve?</li><li>Are the dimensions, compatibility and materials suitable?</li><li>What are the return, warranty and seller details?</li><li>Is the current price competitive? Compare current listings before claiming a deal.</li></ul></div><div className="analysis-block"><b>SEO keyword ideas</b><div className="keyword-list">{makeKeywords(analysisName).map(k => <span key={k}>{k}</span>)}</div></div><div className="output-actions"><button className="outline-btn" onClick={() => copy([analysisName,analysisPrice,analysisFeatures,'Audience: '+analysisAudience,'Keywords: '+makeKeywords(analysisName).join(', ')].join('\n'))}><Copy size={15}/> Copy summary</button><button className="primary-btn" onClick={() => addSaved('Product analysis',analysisName,[analysisName,analysisPrice,analysisFeatures,'Audience: '+analysisAudience,'Keywords: '+makeKeywords(analysisName).join(', ')].join('\n'))}><Plus size={15}/> Save analysis</button></div></div> : <div className="result-empty tall"><div className="preview-art green-art"><Package size={28}/></div><b>Make a smarter product pick</b><p>Add a product name and the details you have verified to get a structured research checklist and content direction.</p></div>}</section></div>
        </>}

        {active === 'campaigns' && <><div className="page-title"><div className="eyebrow">PUBLISHING WORKFLOW</div><h1>Campaign <span>planner</span></h1><p>Keep your next promotions organized by channel, date and objective.</p></div><div className="campaign-layout"><section className="panel form-panel"><div className="panel-head"><div><h3>New campaign</h3><p>Add a promotion to your plan.</p></div><span className="soft-badge">NEW PLAN</span></div><label>Campaign name</label><input value={campaignName} onChange={e => setCampaignName(e.target.value)} placeholder="e.g. Monsoon home essentials"/><label>Channel</label><select value={campaignChannel} onChange={e => setCampaignChannel(e.target.value)}>{platformOptions.map(p => <option key={p}>{p}</option>)}</select><label>Planned date</label><input type="date" value={campaignDate} onChange={e => setCampaignDate(e.target.value)}/><button className="primary-btn full" disabled={!campaignName.trim()} onClick={() => { setCampaigns([{name:campaignName,channel:campaignChannel,status:'Planning',date:new Date(campaignDate+'T00:00:00').toLocaleDateString('en-IN',{day:'2-digit',month:'short',year:'numeric'})},...campaigns]); setCampaignName(''); setNotice('Campaign added'); window.setTimeout(() => setNotice(''),2200); }}><Plus size={16}/> Add to planner</button></section><section className="panel"><div className="panel-head"><div><h3>Upcoming campaigns</h3><p>Your planned content calendar</p></div><span className="soft-badge">{campaigns.length} PLANNED</span></div><div className="campaign-list">{campaigns.map((c,i) => <div className="campaign-row" key={c.name+i}><div className="campaign-date"><b>{c.date.split(' ')[1]?.replace(',','') || '—'}</b><small>{c.date.split(' ')[0]}</small></div><div className="campaign-info"><b>{c.name}</b><small>{c.channel} · {c.date}</small></div><span className="status-pill">{c.status}</span><button className="icon-btn" onClick={() => setCampaigns(campaigns.filter((_,j)=>j!==i))}><X size={16}/></button></div>)}</div></section></div><div className="disclosure-note"><Lightbulb size={17}/><span><b>Planning tip.</b> Use a consistent tracking label for each campaign and record clicks, orders and commission from your affiliate dashboard.</span></div>
        </>}

        {active === 'history' && <><div className="page-title"><div className="eyebrow">YOUR WORKSPACE</div><h1>Saved <span>work</span></h1><p>Find your generated content and product research drafts.</p></div><section className="panel"><div className="panel-head"><div><h3>Saved items</h3><p>{saved.length} items saved in this browser</p></div><div className="search-box"><Search size={15}/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search saved work"/></div></div>{saved.filter(s => (s.title+' '+s.type).toLowerCase().includes(search.toLowerCase())).length ? saved.filter(s => (s.title+' '+s.type).toLowerCase().includes(search.toLowerCase())).map(s => <div className="saved-row" key={s.id}><div className="saved-file"><FileText size={17}/></div><div className="saved-info"><b>{s.title}</b><small>{s.type} · {new Date(s.createdAt).toLocaleString()}</small></div><button className="icon-btn" title="Copy" onClick={() => copy(s.body)}><Copy size={16}/></button><button className="icon-btn danger-icon" title="Delete" onClick={() => { const next=saved.filter(x=>x.id!==s.id);setSaved(next);saveSaved(next); }}><Trash2 size={16}/></button></div>) : <div className="empty-state"><div className="empty-icon"><BookOpen size={22}/></div><b>No matching saved work</b><p>Save a content draft or product analysis to keep it here.</p></div>}</section><p className="fine-print">Saved items are stored in this browser only. Clearing browser data may remove them.</p></>}

        {active === 'settings' && <><div className="page-title"><div className="eyebrow">WORKSPACE CONFIGURATION</div><h1>Settings & <span>integrations</span></h1><p>Connect affiliate networks securely to enable live conversions and product data.</p></div><section className="panel settings-panel"><div className="panel-head"><div><h3>Affiliate network connections</h3><p>Never place private API credentials in frontend code or public GitHub files.</p></div><span className={'status-pill ' + (converterStatus === 'connected' ? '' : 'pending')}>{converterStatus === 'checking' ? 'Checking' : converterStatus === 'connected' ? 'Connected' : 'Not connected'}</span></div><div className="setting-row"><div className="network-logo ek">EK</div><div className="setting-info"><b>EarnKaro URL converter</b><small>Known endpoint: ekaro-api.affiliaters.in/api/converter/public</small><p>{converterStatus === 'connected' ? 'The server-side token is configured. Run a test conversion with a public product URL.' : 'Add the EarnKaro token as a server-only Vercel environment variable to activate conversion.'}</p></div><span className="status-pill pending">Setup needed</span></div><div className="setting-row"><div className="network-logo am">a</div><div className="setting-info"><b>Amazon Associates</b><small>Product Advertising API / approved affiliate workflow</small><p>Live product lookup requires eligible account access and API credentials.</p></div><span className="status-pill pending">Not connected</span></div><div className="setting-row"><div className="network-logo fk">f</div><div className="setting-info"><b>Flipkart Affiliate</b><small>Affiliate link and catalogue access</small><p>Requires a supported current affiliate integration. Do not assume catalogue API access.</p></div><span className="status-pill pending">Not connected</span></div><div className="setting-row"><div className="network-logo ot"><Globe2 size={17}/></div><div className="setting-info"><b>Other networks</b><small>Custom affiliate network workflow</small><p>Network-specific rules and approved tracking formats must be configured separately.</p></div><span className="status-pill pending">Not connected</span></div></section><section className="panel security-panel"><div className="security-icon"><LockKeyhole size={20}/></div><div><h3>Secure credential setup</h3><p>For live EarnKaro conversion, add the API token as a server-only Vercel environment variable named <code>EARNKARO_API_TOKEN</code>. Enable it for Production and Preview, then redeploy. Never paste the secret into this page or commit it to GitHub.</p><button className="outline-btn" onClick={() => copy('EARNKARO_API_KEY')}><Copy size={14}/> Copy variable name</button></div></section><section className="panel"><div className="panel-head"><div><h3>Workspace preferences</h3><p>Defaults used by your content workflow.</p></div></div><div className="setting-row"><div className="setting-info"><b>Default content language</b><small>English / Hinglish can be selected while writing your post.</small></div><span className="status-pill">English + Hinglish</span></div><div className="setting-row"><div className="setting-info"><b>Draft storage</b><small>Saved work stays in this browser's local storage.</small></div><span className="status-pill">Local only</span></div></section></>}
      </div>
      <footer className="app-footer"><div><b>AffliyatHub</b> <span>· Affiliate creator workspace</span></div><div>Built for transparent affiliate marketing <span>·</span> <button onClick={() => go('settings')}>Integrations</button></div></footer>
    </main>
    {notice && <div className="toast"><CheckCircle2 size={17}/>{notice}<button onClick={() => setNotice('')}><X size={14}/></button></div>}
  </div>;
}
