import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity, ArrowRight, BarChart3, Check, ChevronRight, Clipboard, Copy,
  ExternalLink, FileText, Globe2, Layers3, Link2, ListChecks, Megaphone,
  Menu, MousePointerClick, Package, Plus, Search, Settings2, ShieldCheck,
  Sparkles, Target, WandSparkles, X, Zap
} from 'lucide-react';

type Tab = 'overview' | 'converter' | 'content' | 'campaigns' | 'seo' | 'settings';
type ConvertResult = { originalUrl: string; success: boolean; affiliateUrl: string | null; error: string | null };
type ProductForm = { name: string; price: string; offer: string; features: string; url: string; network: string };

const initialProduct: ProductForm = { name: '', price: '', offer: '', features: '', url: '', network: 'EarnKaro' };
const navItems: { id: Tab; label: string; icon: React.ElementType; hint: string }[] = [
  { id: 'overview', label: 'Overview', icon: BarChart3, hint: 'Your affiliate workspace' },
  { id: 'converter', label: 'Link Converter', icon: Link2, hint: 'Convert one or many URLs' },
  { id: 'content', label: 'Content Studio', icon: WandSparkles, hint: 'Create ready-to-post copy' },
  { id: 'campaigns', label: 'Campaign Planner', icon: Target, hint: 'Plan promotions' },
  { id: 'seo', label: 'SEO Toolkit', icon: Search, hint: 'Titles, keywords & hashtags' },
  { id: 'settings', label: 'Settings', icon: Settings2, hint: 'Connections & preferences' },
];

function extractUrls(value: string) {
  return [...new Set((value.match(/https?:\/\/[^\s<>"']+/gi) || []).map((u) => u.replace(/[),.;]+$/, '')))];
}
function safeCopy(value: string) {
  if (navigator.clipboard?.writeText) return navigator.clipboard.writeText(value);
  const el = document.createElement('textarea'); el.value = value; document.body.appendChild(el);
  el.select(); document.execCommand('copy'); el.remove(); return Promise.resolve();
}
function cleanWords(value: string) {
  return value.trim().split(/\s+/).filter(Boolean).slice(0, 8).join(' ');
}
function makeContent(product: ProductForm, platform: string, language: string) {
  const name = product.name.trim() || 'This product';
  const price = product.price.trim();
  const offer = product.offer.trim();
  const link = product.url.trim();
  const features = product.features.trim();
  const priceLine = price ? `Price: ${price}\n` : '';
  const offerLine = offer ? `Offer: ${offer}\n` : '';
  const featureLine = features ? `\nWhy check it out: ${features}` : '';
  const linkLine = link ? `\n\n🛒 Buy here: ${link}` : '';
  if (platform === 'WhatsApp') {
    return `🔥 DEAL ALERT 🔥\n\n✨ ${name}\n${priceLine}${offerLine}${featureLine}\n\n⏳ Check the latest price before ordering.${linkLine}\n\n#AffiliateDisclosure: I may earn a commission from qualifying purchases.`;
  }
  if (platform === 'Instagram') {
    return `${name} ✨\n\n${language === 'Hinglish' ? 'Useful find — details aur latest price link par check karo.' : 'A useful find worth checking out. See the latest details at the link.'}${priceLine ? `\n${priceLine.trim()}` : ''}${offerLine ? `\n${offerLine.trim()}` : ''}${featureLine}${linkLine}\n\n#ShoppingFinds #ProductFinds #OnlineDeals #IndiaShopping #AffiliateFinds\n\nAffiliate disclosure: I may earn from qualifying purchases.`;
  }
  if (platform === 'Facebook') {
    return `✨ ${name}\n\n${language === 'Hinglish' ? 'Aaj ka useful product find! Order karne se pehle latest price, details aur availability check kar lena.' : 'Today’s product find. Check the latest price, product details and availability before ordering.'}\n${priceLine}${offerLine}${features ? `\nFeatures: ${features}\n` : ''}${linkLine}\n\nAffiliate disclosure: This post may contain affiliate links. I may earn a commission at no extra cost to you.`;
  }
  return `Short video idea: ${name}\n\nHook: “${name} — is it worth checking out?”\nVisual 1: Show the product clearly.\nVisual 2: Highlight only these verified details: ${features || 'Show the details visible on the product page.'}\nVisual 3: Show the current listed price: ${price || 'Do not add an unverified price.'}\nCTA: “Check the latest price and details from the link.”${linkLine}\n\nDisclosure: Affiliate link may earn a commission.`;
}

export default function AffiliateHub() {
  const [activeTab, setActiveTab] = useState<Tab>('overview');
  const [mobileOpen, setMobileOpen] = useState(false);
  const [urlsText, setUrlsText] = useState('');
  const [results, setResults] = useState<ConvertResult[]>([]);
  const [converting, setConverting] = useState(false);
  const [convertError, setConvertError] = useState('');
  const [configured, setConfigured] = useState<boolean | null>(null);
  const [product, setProduct] = useState<ProductForm>(initialProduct);
  const [platform, setPlatform] = useState('WhatsApp');
  const [language, setLanguage] = useState('Hinglish');
  const [content, setContent] = useState('');
  const [copied, setCopied] = useState('');
  const [campaignName, setCampaignName] = useState('');
  const [campaignGoal, setCampaignGoal] = useState('Clicks');
  const [campaignDays, setCampaignDays] = useState('7');
  const [campaignPlan, setCampaignPlan] = useState('');
  const [savedCount, setSavedCount] = useState(0);

  const urlList = useMemo(() => extractUrls(urlsText), [urlsText]);
  const successful = results.filter((r) => r.success).length;

  useEffect(() => {
    fetch('/api/health').then((r) => r.json()).then((d) => setConfigured(Boolean(d.earnkaroConfigured))).catch(() => setConfigured(false));
    try { setSavedCount(Number(localStorage.getItem('affliyat_saved_count') || 0)); } catch {}
  }, []);

  const changeTab = (tab: Tab) => { setActiveTab(tab); setMobileOpen(false); window.scrollTo({ top: 0, behavior: 'smooth' }); };
  const copy = async (value: string, key: string) => { await safeCopy(value); setCopied(key); window.setTimeout(() => setCopied(''), 1600); };

  const handleConvert = async () => {
    setConvertError(''); setResults([]);
    if (!urlList.length) { setConvertError('Paste at least one complete http:// or https:// product link.'); return; }
    if (urlList.length > 10) { setConvertError('The current batch limit is 10 links. Split larger lists into smaller batches.'); return; }
    setConverting(true);
    try {
      const response = await fetch('/api/convert', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ urls: urlList }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Conversion request failed.');
      setResults(Array.isArray(data.results) ? data.results : []);
      if (Array.isArray(data.results)) {
        const count = data.results.filter((r: ConvertResult) => r.success).length;
        setSavedCount((old) => { const next = old + count; try { localStorage.setItem('affliyat_saved_count', String(next)); } catch {} return next; });
      }
    } catch (e) { setConvertError(e instanceof Error ? e.message : 'Could not connect to the converter.'); }
    finally { setConverting(false); }
  };

  const createContent = () => {
    if (!product.name.trim()) { setContent('Please enter a product name first.'); return; }
    setContent(makeContent(product, platform, language));
  };
  const createPlan = () => {
    const label = campaignName.trim() || 'New product campaign';
    const days = Math.max(1, Math.min(30, Number(campaignDays) || 7));
    const plan = `CAMPAIGN: ${label}\nGOAL: ${campaignGoal}\nDURATION: ${days} days\n\nDAY 1 — Product introduction: show the product and one verified benefit.\nDAY 2 — Detail spotlight: demonstrate a feature using a close-up or screen recording.\nDAY 3 — Price & value: share the current listed price and any verified offer.\nDAY 4 — FAQ: answer common questions using the product listing.\nDAY 5 — Comparison: compare only verified specifications and prices.\nDAY 6 — Reminder: share availability and a clear call to action.\nDAY 7 — Performance review: record reach, clicks, saves and conversions.\n\nRepeat or adapt this 7-day cycle to fit the ${days}-day campaign. Do not promise discounts, stock or results unless verified.`;
    setCampaignPlan(plan);
  };
  const keywords = useMemo(() => {
    const base = cleanWords(product.name).toLowerCase();
    if (!base) return [];
    return [...new Set([base, `${base} price in india`, `${base} online`, `${base} review`, `${base} best deal`, `${base} features`, `${base} offer`, `buy ${base}`, `${base} shopping`, `${base} product details`])];
  }, [product.name]);

  const current = navItems.find((item) => item.id === activeTab) || navItems[0];
  const Icon = current.icon;

  return (
    <div className="min-h-screen bg-[#f8f8fc] text-slate-900">
      <div className="flex min-h-screen">
        <aside className={`fixed inset-y-0 left-0 z-40 w-[270px] bg-white border-r border-slate-200 px-5 py-6 transition-transform lg:static lg:translate-x-0 ${mobileOpen ? 'translate-x-0' : '-translate-x-full'}`}>
          <div className="flex items-center gap-3 px-2 mb-9">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-fuchsia-600 to-violet-600 flex items-center justify-center text-white shadow-lg shadow-fuchsia-200"><Sparkles size={20}/></div>
            <div><div className="font-black text-lg tracking-tight">AFFLIYAT<span className="text-fuchsia-600"> HUB</span></div><div className="text-[10px] uppercase tracking-[.2em] text-slate-400 font-bold">Creator workspace</div></div>
            <button className="ml-auto lg:hidden p-2" onClick={() => setMobileOpen(false)} aria-label="Close menu"><X size={18}/></button>
          </div>
          <div className="text-[10px] uppercase tracking-[.18em] font-bold text-slate-400 px-3 mb-3">Workspace</div>
          <nav className="space-y-1">
            {navItems.map((item) => { const ItemIcon = item.icon; return <button key={item.id} onClick={() => changeTab(item.id)} className={`w-full flex items-center gap-3 px-3 py-3 rounded-xl text-sm font-semibold transition ${activeTab === item.id ? 'bg-fuchsia-50 text-fuchsia-700 shadow-sm' : 'text-slate-600 hover:bg-slate-50'}`}><ItemIcon size={18}/><span>{item.label}</span>{activeTab === item.id && <ChevronRight className="ml-auto" size={16}/>}</button>; })}
          </nav>
          <div className="mt-9 rounded-2xl bg-slate-950 text-white p-4">
            <div className="flex items-center gap-2 text-fuchsia-300 text-xs font-bold"><Zap size={14}/> QUICK TIP</div>
            <p className="text-xs text-slate-300 leading-relaxed mt-2">Use verified product details. Never invent prices, discounts, ratings or product claims.</p>
          </div>
          <div className="absolute bottom-6 left-5 right-5 text-[11px] text-slate-400 hidden lg:block">© 2026 Affliyat Hub · Built for creators</div>
        </aside>

        {mobileOpen && <button aria-label="Close navigation overlay" onClick={() => setMobileOpen(false)} className="fixed inset-0 z-30 bg-slate-950/30 lg:hidden"/>}
        <main className="min-w-0 flex-1">
          <header className="sticky top-0 z-20 bg-white/90 backdrop-blur-xl border-b border-slate-200 px-4 sm:px-7 py-4 flex items-center gap-3">
            <button className="lg:hidden p-2 rounded-lg hover:bg-slate-100" onClick={() => setMobileOpen(true)} aria-label="Open menu"><Menu size={20}/></button>
            <div className="min-w-0"><div className="text-xs text-slate-400 font-medium">AFFLIYAT HUB / {current.label.toUpperCase()}</div><div className="font-bold text-base sm:text-lg flex items-center gap-2"><Icon size={18} className="text-fuchsia-600"/>{current.label}</div></div>
            <div className="ml-auto flex items-center gap-2"><span className="hidden sm:inline-flex items-center gap-1.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-100 px-3 py-1.5 text-xs font-bold"><span className="w-1.5 h-1.5 bg-emerald-500 rounded-full"/> Workspace ready</span><button onClick={() => changeTab('settings')} className="w-9 h-9 rounded-xl border border-slate-200 flex items-center justify-center hover:bg-slate-50" aria-label="Settings"><Settings2 size={17}/></button></div>
          </header>

          <div className="max-w-[1400px] mx-auto p-4 sm:p-7 lg:p-9">
            {activeTab === 'overview' && <div className="space-y-7">
              <section className="rounded-[28px] bg-gradient-to-br from-[#22123d] via-[#3b1764] to-[#6d28d9] p-6 sm:p-9 text-white relative overflow-hidden">
                <div className="absolute -right-16 -top-20 w-72 h-72 rounded-full bg-fuchsia-400/20 blur-3xl"/><div className="absolute right-24 bottom-[-100px] w-64 h-64 rounded-full bg-violet-300/20 blur-3xl"/>
                <div className="relative max-w-2xl"><div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-fuchsia-200 mb-4"><Sparkles size={14}/> Affiliate growth toolkit</div><h1 className="text-3xl sm:text-4xl lg:text-5xl font-black leading-[1.08] tracking-tight">Turn product links into <span className="text-fuchsia-300">better campaigns.</span></h1><p className="text-sm sm:text-base text-violet-100 mt-4 max-w-xl">Convert affiliate URLs, create social content, plan promotions and organise your creator workflow in one place.</p><div className="flex flex-wrap gap-3 mt-7"><button onClick={() => changeTab('converter')} className="bg-white text-violet-900 font-bold rounded-xl px-5 py-3 text-sm flex items-center gap-2 hover:bg-fuchsia-50">Convert links <ArrowRight size={16}/></button><button onClick={() => changeTab('content')} className="bg-white/10 border border-white/20 text-white font-bold rounded-xl px-5 py-3 text-sm hover:bg-white/15">Create content</button></div></div>
              </section>
              <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                {[{label:'Links converted',value:savedCount,icon:Link2,sub:'This browser session history'},{label:'Batch limit',value:'10',icon:Layers3,sub:'URLs per conversion request'},{label:'Affiliate network',value:'EarnKaro',icon:Globe2,sub:configured ? 'Server connection configured' : 'Needs server-side API token'},{label:'Creator tools',value:'4',icon:WandSparkles,sub:'Content, campaigns, SEO & links'}].map((item) => {const StatIcon=item.icon;return <div key={item.label} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm"><div className="flex items-center justify-between"><span className="text-xs font-bold text-slate-500">{item.label}</span><div className="w-9 h-9 rounded-xl bg-fuchsia-50 text-fuchsia-700 flex items-center justify-center"><StatIcon size={18}/></div></div><div className="text-2xl font-black mt-3">{item.value}</div><div className="text-xs text-slate-400 mt-1">{item.sub}</div></div>;})}
              </section>
              <section><div className="flex items-end justify-between mb-4"><div><h2 className="text-xl font-black">Your tools</h2><p className="text-sm text-slate-500 mt-1">Choose what you want to work on next.</p></div></div><div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">{navItems.slice(1,5).map((item) => {const CardIcon=item.icon;return <button key={item.id} onClick={() => changeTab(item.id)} className="text-left bg-white rounded-2xl border border-slate-200 p-5 hover:border-fuchsia-300 hover:shadow-md transition group"><div className="w-11 h-11 rounded-xl bg-fuchsia-50 text-fuchsia-700 flex items-center justify-center mb-4"><CardIcon size={21}/></div><div className="font-bold">{item.label}</div><div className="text-sm text-slate-500 mt-1">{item.hint}</div><div className="mt-4 flex items-center gap-1 text-xs font-bold text-fuchsia-700">Open tool <ArrowRight size={14} className="group-hover:translate-x-1 transition"/></div></button>;})}</div></section>
              <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 flex gap-3"><ShieldCheck className="text-amber-700 shrink-0" size={19}/><div><div className="text-sm font-bold text-amber-900">Affiliate transparency</div><p className="text-xs text-amber-800 mt-1">Always disclose affiliate links clearly. Commissions, clicks and sales depend on the merchant and network; they are not guaranteed by this toolkit.</p></div></div>
            </div>}

            {activeTab === 'converter' && <div className="max-w-4xl space-y-6">
              <div><h1 className="text-2xl sm:text-3xl font-black">Affiliate Link Converter</h1><p className="text-sm text-slate-500 mt-2">Paste product URLs or a block of text. We’ll extract unique links and submit up to 10 per batch to EarnKaro.</p></div>
              <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 shadow-sm">
                <div className="flex justify-between items-center mb-3"><label className="text-sm font-bold">Product links / text</label><span className="text-xs text-slate-400">{urlList.length} unique URLs</span></div>
                <textarea value={urlsText} onChange={(e) => setUrlsText(e.target.value)} rows={7} placeholder={'Paste one or more product links here…\nhttps://www.flipkart.com/...\nhttps://www.amazon.in/...'} className="w-full resize-y rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm outline-none focus:border-fuchsia-400 focus:ring-4 focus:ring-fuchsia-50"/>
                <div className="flex flex-wrap items-center justify-between gap-3 mt-3"><span className="text-xs text-slate-400">Supported retailer URLs depend on EarnKaro’s current coverage.</span><div className="flex gap-2"><button onClick={() => {setUrlsText('');setResults([]);setConvertError('');}} className="px-4 py-2 rounded-lg border border-slate-200 text-xs font-bold">Clear</button><button disabled={converting || !urlList.length || urlList.length>10} onClick={handleConvert} className="px-5 py-2.5 rounded-lg bg-fuchsia-600 hover:bg-fuchsia-700 disabled:opacity-40 text-white text-xs font-bold flex items-center gap-2">{converting ? 'Converting…' : 'Convert links'} <ArrowRight size={14}/></button></div></div>
                {urlList.length>10 && <p className="text-xs text-rose-600 mt-3">You pasted {urlList.length} links. Split them into batches of 10.</p>}
                {convertError && <div className="mt-4 rounded-xl bg-rose-50 border border-rose-200 p-3 text-sm text-rose-700">{convertError}</div>}
              </div>
              {results.length>0 && <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm"><div className="flex flex-wrap justify-between gap-2 mb-4"><div><h2 className="font-black">Conversion results</h2><p className="text-xs text-slate-500 mt-1">{successful} converted · {results.length-successful} failed</p></div><button onClick={() => copy(results.filter(r=>r.success).map(r=>r.affiliateUrl).join('\n'),'alllinks')} className="text-xs font-bold text-fuchsia-700 flex items-center gap-1">{copied==='alllinks' ? <Check size={14}/> : <Copy size={14}/>} Copy successful links</button></div><div className="space-y-3">{results.map((r,i)=><div key={i} className="rounded-xl border border-slate-100 p-3"><div className="flex items-center gap-2 text-xs font-bold mb-2">{r.success ? <Check size={14} className="text-emerald-600"/> : <X size={14} className="text-rose-600"}/><span>{r.success ? 'Converted' : 'Not converted'}</span></div><div className="text-xs text-slate-500 break-all">{r.originalUrl}</div>{r.success && r.affiliateUrl ? <div className="flex items-start gap-2 mt-2"><a className="text-xs text-fuchsia-700 underline break-all flex-1" href={r.affiliateUrl} target="_blank" rel="noreferrer">{r.affiliateUrl}</a><button onClick={()=>copy(r.affiliateUrl!,String(i))} className="text-slate-500">{copied===String(i)?<Check size={15}/>:<Copy size={15}/>}</button></div> : <p className="text-xs text-rose-600 mt-2">{r.error}</p>}</div>)}</div></div>}
              <div className="rounded-xl bg-slate-100 p-4 text-xs text-slate-600">Never share your EarnKaro API token in this page or in a public URL. The converter calls the server-side API; the secret must be configured in Vercel Environment Variables.</div>
            </div>}

            {activeTab === 'content' && <div className="max-w-5xl space-y-6">
              <div><h1 className="text-2xl sm:text-3xl font-black">Content Studio</h1><p className="text-sm text-slate-500 mt-2">Create platform-ready affiliate copy using only the product details you provide.</p></div>
              <div className="grid lg:grid-cols-[1fr_1fr] gap-5">
                <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
                  <div><label className="text-xs font-bold text-slate-600">Product name *</label><input value={product.name} onChange={e=>setProduct({...product,name:e.target.value})} placeholder="e.g. Portable electric geyser" className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm outline-none focus:border-fuchsia-400"/></div>
                  <div className="grid grid-cols-2 gap-3"><div><label className="text-xs font-bold text-slate-600">Price (optional)</label><input value={product.price} onChange={e=>setProduct({...product,price:e.target.value})} placeholder="₹999" className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm"/></div><div><label className="text-xs font-bold text-slate-600">Offer (optional)</label><input value={product.offer} onChange={e=>setProduct({...product,offer:e.target.value})} placeholder="Verified offer only" className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm"/></div></div>
                  <div><label className="text-xs font-bold text-slate-600">Product features / details</label><textarea value={product.features} onChange={e=>setProduct({...product,features:e.target.value})} rows={3} placeholder="Add verified features from the product page" className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm"/></div>
                  <div><label className="text-xs font-bold text-slate-600">Product / affiliate URL</label><input value={product.url} onChange={e=>setProduct({...product,url:e.target.value})} placeholder="https://…" className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm"/></div>
                  <div className="grid grid-cols-2 gap-3"><div><label className="text-xs font-bold text-slate-600">Platform</label><select value={platform} onChange={e=>setPlatform(e.target.value)} className="mt-1 w-full rounded-xl border border-slate-200 bg-white p-3 text-sm"><option>WhatsApp</option><option>Instagram</option><option>Facebook</option><option>YouTube Shorts</option></select></div><div><label className="text-xs font-bold text-slate-600">Language</label><select value={language} onChange={e=>setLanguage(e.target.value)} className="mt-1 w-full rounded-xl border border-slate-200 bg-white p-3 text-sm"><option>Hinglish</option><option>English</option><option>Hindi</option></select></div></div>
                  <button onClick={createContent} className="w-full rounded-xl bg-fuchsia-600 hover:bg-fuchsia-700 text-white font-bold text-sm py-3 flex items-center justify-center gap-2"><WandSparkles size={17}/> Generate post draft</button>
                </div>
                <div className="bg-white border border-slate-200 rounded-2xl p-5"><div className="flex justify-between items-center mb-3"><div className="font-bold">Your draft</div>{content && <button onClick={()=>copy(content,'content')} className="text-xs text-fuchsia-700 font-bold flex items-center gap-1">{copied==='content'?<Check size={14}/>:<Copy size={14}/>} Copy</button>}</div><div className="min-h-[350px] rounded-xl bg-slate-50 border border-slate-100 p-4 text-sm whitespace-pre-wrap leading-relaxed">{content || <span className="text-slate-400">Your generated post will appear here. Add product details and choose a platform.</span>}</div><p className="text-[11px] text-slate-400 mt-3">Drafts are template-based in this version. Verify product claims, price and offers before publishing.</p></div>
              </div>
            </div>}

            {activeTab === 'campaigns' && <div className="max-w-4xl space-y-6"><div><h1 className="text-2xl sm:text-3xl font-black">Campaign Planner</h1><p className="text-sm text-slate-500 mt-2">Create a simple publishing plan around one product or offer.</p></div><div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4"><div><label className="text-xs font-bold text-slate-600">Campaign / product name</label><input value={campaignName} onChange={e=>setCampaignName(e.target.value)} placeholder="e.g. Winter home essentials" className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm"/></div><div className="grid sm:grid-cols-2 gap-4"><div><label className="text-xs font-bold text-slate-600">Main goal</label><select value={campaignGoal} onChange={e=>setCampaignGoal(e.target.value)} className="mt-1 w-full rounded-xl border border-slate-200 bg-white p-3 text-sm"><option>Clicks</option><option>Sales</option><option>Reach</option><option>Engagement</option></select></div><div><label className="text-xs font-bold text-slate-600">Duration (days)</label><select value={campaignDays} onChange={e=>setCampaignDays(e.target.value)} className="mt-1 w-full rounded-xl border border-slate-200 bg-white p-3 text-sm">{['7','14','21','30'].map(v=><option key={v}>{v}</option>)}</select></div></div><button onClick={createPlan} className="rounded-xl bg-fuchsia-600 text-white font-bold text-sm px-5 py-3 flex items-center gap-2"><ListChecks size={17}/> Build campaign plan</button></div>{campaignPlan && <div className="bg-white border border-slate-200 rounded-2xl p-5"><div className="flex justify-between mb-3"><h2 className="font-black">Your campaign plan</h2><button onClick={()=>copy(campaignPlan,'plan')} className="text-xs font-bold text-fuchsia-700 flex items-center gap-1">{copied==='plan'?<Check size={14}/>:<Copy size={14}/>} Copy plan</button></div><pre className="whitespace-pre-wrap text-sm text-slate-700 font-sans leading-relaxed">{campaignPlan}</pre></div>}</div>}

            {activeTab === 'seo' && <div className="max-w-4xl space-y-6"><div><h1 className="text-2xl sm:text-3xl font-black">SEO Toolkit</h1><p className="text-sm text-slate-500 mt-2">Build a starter keyword list and searchable title from your product name.</p></div><div className="bg-white border border-slate-200 rounded-2xl p-5"><label className="text-xs font-bold text-slate-600">Product name / topic</label><input value={product.name} onChange={e=>setProduct({...product,name:e.target.value})} placeholder="Enter a product name in Content Studio or here" className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm"/><div className="mt-5"><div className="font-bold text-sm mb-2">Suggested title</div><div className="rounded-xl bg-slate-50 border border-slate-100 p-3 text-sm">{product.name ? `${product.name} – Price, Features & Best Deals in India` : 'Your SEO title will appear here.'}</div><button disabled={!product.name} onClick={()=>copy(`${product.name} – Price, Features & Best Deals in India`,'title')} className="mt-2 text-xs font-bold text-fuchsia-700">{copied==='title'?'Copied':'Copy title'}</button></div><div className="mt-6"><div className="font-bold text-sm mb-2">Keyword ideas</div>{keywords.length ? <div className="flex flex-wrap gap-2">{keywords.map(k=><button key={k} onClick={()=>copy(k,k)} className="rounded-full bg-fuchsia-50 border border-fuchsia-100 px-3 py-2 text-xs text-fuchsia-800">{k} {copied===k?'✓':'+'}</button>)}</div> : <p className="text-sm text-slate-400">Enter a product name to generate keyword ideas.</p>}</div></div></div>}

            {activeTab === 'settings' && <div className="max-w-3xl space-y-6"><div><h1 className="text-2xl sm:text-3xl font-black">Settings & Connections</h1><p className="text-sm text-slate-500 mt-2">Manage the server-side integration status for this workspace.</p></div><div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6"><div className="flex items-center justify-between gap-3"><div className="flex items-center gap-3"><div className="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center"><Globe2 size={20}/></div><div><div className="font-bold">EarnKaro URL Converter</div><div className="text-xs text-slate-500">Public converter API · server-side secret</div></div></div><span className={`text-xs font-bold rounded-full px-3 py-1.5 ${configured ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'}`}>{configured===null?'Checking…':configured?'Connected':'Setup required'}</span></div><div className="mt-5 rounded-xl bg-slate-50 border border-slate-100 p-4 text-sm text-slate-600"><div className="font-bold text-slate-800 mb-2">Setup instructions</div><ol className="list-decimal pl-5 space-y-1 text-xs leading-relaxed"><li>Open your Vercel project → Settings → Environment Variables.</li><li>Add <code className="bg-white px-1.5 py-0.5 rounded">EARNKARO_API_TOKEN</code>.</li><li>Paste your EarnKaro API token as an encrypted secret (never in frontend code).</li><li>Enable it for Production and Preview, then redeploy.</li></ol></div><button onClick={()=>fetch('/api/health').then(r=>r.json()).then(d=>setConfigured(Boolean(d.earnkaroConfigured))).catch(()=>setConfigured(false))} className="mt-4 text-xs font-bold text-fuchsia-700">Refresh connection status</button></div><div className="bg-white border border-slate-200 rounded-2xl p-5"><div className="flex items-center gap-2 font-bold"><ShieldCheck size={18} className="text-emerald-600"/> Privacy & disclosures</div><p className="text-xs text-slate-500 mt-2 leading-relaxed">Your drafts and counters are stored in this browser. Affiliate conversion requests are sent to the server and EarnKaro. Do not paste passwords, private account data or API keys into product fields. Disclose affiliate relationships wherever required by the platform and applicable rules.</p></div></div>}
          </div>
          <footer className="border-t border-slate-200 px-4 sm:px-7 py-5 text-center text-[11px] text-slate-400">AFFLIYAT HUB · Affiliate creator tools · Affiliate links may earn a commission on qualifying purchases.</footer>
        </main>
      </div>
    </div>
  );
}
