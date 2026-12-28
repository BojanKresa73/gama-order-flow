import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "./index.css";

// Register PWA service worker but don't auto-reload on updates
// This prevents losing user input when new versions are deployed
import { registerSW } from "virtual:pwa-register";
import { toast } from "sonner";

let updateToastShown = false;

const isInIframe = (() => {
  try {
    return window.self !== window.top;
  } catch {
    return true;
  }
})();

const isPreviewHost =
  window.location.hostname.includes("id-preview--") ||
  window.location.hostname.includes("lovableproject.com");

const shouldDisableServiceWorkers = isInIframe || isPreviewHost;

async function setupServiceWorkers() {
  if (!("serviceWorker" in navigator)) return;

  if (shouldDisableServiceWorkers) {
    const registrations = await navigator.serviceWorker.getRegistrations();
    await Promise.all(registrations.map((registration) => registration.unregister()));
    return;
  }

  const registrations = await navigator.serviceWorker.getRegistrations();

  await Promise.all(
    registrations
      .filter((registration) => {
        const workerUrls = [registration.active, registration.waiting, registration.installing]
          .filter(Boolean)
          .map((worker) => worker.scriptURL);

        return (
          workerUrls.some((url) => url.endsWith("/push-sw.js")) &&
          new URL(registration.scope).pathname === "/"
        );
      })
      .map((registration) => registration.unregister())
  );

  const updateSW = registerSW({
    immediate: true,
    onNeedRefresh() {
      if (!updateToastShown) {
        updateToastShown = true;
        toast("Dostupna je nova verzija aplikacije.", {
          id: "app-update",
          duration: Infinity,
          action: {
            label: "Osveži",
            onClick: () => {
              updateSW(true).then(() => {
                window.location.reload();
              }).catch(() => {
                window.location.reload();
              });
            },
          },
        });
      }
      console.log("New app version available. Refresh to update.");
    },
    onOfflineReady() {
      console.log("App ready for offline use.");
    },
    onRegisteredSW(swUrl, registration) {
      if (registration) {
        setInterval(() => {
          registration.update();
        }, 30 * 60 * 1000);
      }
    },
  });

  const portalPushRegistration = await navigator.serviceWorker.getRegistration("/portal/");

  if (!portalPushRegistration) {
    try {
      await navigator.serviceWorker.register("/push-sw.js", { scope: "/portal/" });
    } catch (err) {
      console.log("Push SW registration failed:", err);
    }
  }
}

setupServiceWorkers().catch((error) => {
  console.log("Service worker setup failed:", error);
});

// Posle nove verzije stari delovi aplikacije više ne postoje na serveru —
// umesto praznog ekrana, jednom automatski osveži (zaštita od petlje).
const RELOAD_KEY = "chunk-reload-at";
function recoverFromStaleChunk() {
  const last = Number(sessionStorage.getItem(RELOAD_KEY) || 0);
  if (Date.now() - last < 30000) return;
  sessionStorage.setItem(RELOAD_KEY, String(Date.now()));
  navigator.serviceWorker?.getRegistrations?.()
    .then((regs) => Promise.all(regs.filter((r) => new URL(r.scope).pathname === "/").map((r) => r.update().catch(() => {}))))
    .finally(() => window.location.reload());
}
window.addEventListener("vite:preloadError", (e) => {
  e.preventDefault();
  recoverFromStaleChunk();
});
window.addEventListener("unhandledrejection", (e) => {
  const msg = String((e.reason && (e.reason.message || e.reason)) || "");
  if (/dynamically imported module|Importing a module script failed|Loading chunk|ChunkLoadError/i.test(msg)) {
    recoverFromStaleChunk();
  }
});

createRoot(document.getElementById("root")!).render(<App />);


// Private GAS review. Only an authenticated operator may start a read.
if (location.search === "?gas-review=1" && window.opener && window.top === window) {
  const gasOrigin = "https://gama-ai-seles.briny-okapi-7752.chatgpt.site";
  const parentWindow = window.opener;
  const normalize = (s:string) => s.toLowerCase().replace(/đ/g,"dj").normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/\bd\.?o\.?o\.?\b/g,"").replace(/[^a-z0-9]/g,"");
  const onGas = async (ev:MessageEvent) => {
    if (ev.origin !== gasOrigin || ev.source !== parentWindow || ev.data?.kind !== "gas-review-v1" || !ev.ports[0]) return;
    const port = ev.ports[0];
    const queries = ev.data.queries;
    if (!Array.isArray(queries) || queries.length>500) return;
    try {
      const {supabase} = await import("./integrations/supabase/client");
      const {data:{user}}=await supabase.auth.getUser();
      if (!user) {port.postMessage({login:true});return;}
      const approved = await new Promise<boolean>(resolve=>{
        const dialog=document.createElement("dialog");
        dialog.style.cssText="margin:auto;padding:24px;max-width:min(440px,90vw);border:1px solid #ddd;border-radius:14px;background:white;color:#24202d";
        const title=document.createElement("strong");title.textContent="Gama AI Sales";
        const desc=document.createElement("p");desc.textContent="Proveri vidljive naloge za poslednjih 90 dana? GAS dobija samo broj, status i datum mogućih poklapanja. Bez cena i promena naloga.";desc.style.margin="16px 0";
        dialog.append(title,desc);
        for(const ok of [true,false]){
          const button=document.createElement("button");
          button.textContent=ok?"Proveri naloge":"Odustani";
          button.style.cssText="padding:10px 14px;margin-right:8px;border-radius:8px;background:"+(ok?"#613594;color:white":"#eee;color:#222");
          button.onclick=()=>dialog.close(ok?"yes":"no");
          dialog.append(button);
        }
        dialog.onclose=()=>{dialog.remove();resolve(dialog.returnValue==="yes")};
        document.body.append(dialog);dialog.showModal();
      });
      if (!approved) {port.postMessage({cancel:true});return;}
      const since=new Date(Date.now()-90*86400000).toISOString();
      const matches:{index:number;ref:string;status:string;date:string;exact:boolean}[]=[];
      let count=0;
      for(let start=0;start<10000;start+=250){
        const {data,error}=await supabase.from("work_orders")
          .select("order_number,job_name,status,created_at,invoiced_at,closed_at,clients!work_orders_client_id_fkey(name,email)")
          .is("deleted_at",null).is("invalidated_at",null).gte("created_at",since)
          .order("created_at",{ascending:false}).order("id").range(start,start+249);
        if (error || !data) throw Error();
        count+=data.length;
        for(const order of data){
          const client=Array.isArray(order.clients)?order.clients[0]:order.clients;
          const name=normalize(client?.name||""),email=(client?.email||"").trim().toLowerCase();
          const job=normalize(order.job_name||""),ref=order.order_number;
          if(!ref || /cancel|invalid|void/i.test(order.status)) continue;
          queries.forEach((q,index)=>{
            const at=Date.parse(order.created_at);
            if(!q || !Number.isFinite(q.ts) || at<q.ts-3*86400000 || at>q.ts+60*86400000)return;
            const same=email && email===q.email;
            if(!same && !(name.length>=5 && q.names.includes(name)))return;
            const exact=q.refs.includes(ref.toUpperCase());
            const overlap=q.words.filter((t:string)=>t.length>=4&&job.includes(t)).length;
            if(exact||overlap||same)matches.push({index,ref,status:order.invoiced_at?"Fakturisan":order.closed_at||order.status==="closed"?"Zatvoren":"U radu",date:order.created_at.slice(0,10),exact});
          });
        }
        if(data.length<250){port.postMessage({count,matches});return;}
      }
      throw Error();
    }catch{port.postMessage({error:true});}
  };
  window.addEventListener("message",onGas);
  parentWindow.postMessage({kind:"gas-ready-v1"},gasOrigin);
}

// GAS: return only unique contacts already present in the caller's mailbox.
if (location.search === "?gas-clients=1" && window.opener && window.top === window) {
 const originG="https://gama-ai-seles.briny-okapi-7752.chatgpt.site"
 const caller=window.opener
 async function syncClients(e:MessageEvent){
  if(e.source!==caller||e.origin!==originG||e.data?.kind!=="clients-v1"||!e.ports[0])return
  window.removeEventListener("message",syncClients)
  const port=e.ports[0]
  try{
   const emails=e.data.emails
   if(!Array.isArray(emails)||emails.length>2000||emails.some(s=>typeof s!=="string"||s.length>254))throw Error()
   const {supabase}=await import("./integrations/supabase/client")
   if(!(await supabase.auth.getUser()).data.user)return port.postMessage({error:"Prijavi se u aplikaciju za naloge."})
   if(!confirm("Uporedi "+emails.length+" adresa iz GAS-a sa dostupnim kupcima? Za jedinstvena poklapanja GAS čuva naziv, PIB, MB i oznaku provere u Minimaxu. Bez iznosa ili promena u nalozima."))return port.postMessage({error:"Provera otkazana."})
   const wanted=new Set(emails),hits=new Map<string,any[]>()
   const norm=(v:string)=>v.trim().toLowerCase().replace(/\s+/g," ")
   for(let start=0;;start+=250){
    if(start>=50000)throw Error()
    const {data,error}=await supabase.from("clients").select("id,name,email,notification_email,notification_email_2,pib,maticni_broj").order("id").range(start,start+249)
    if(error||!data)throw Error()
    for(const c of data)for(const email of new Set([c.email,c.notification_email,c.notification_email_2].map(v=>norm(v||"")))){
     if(wanted.has(email))hits.set(email,[...(hits.get(email)||[]),c])
    }
    if(data.length<250)break
   }
   const mm=new Set<string>()
   let available=true
   for(let start=0;;start+=250){
    if(start>=50000){available=false;break}
    const {data,error}=await supabase.from("mm_partners").select("tax_number,minimax_id").order("minimax_id").range(start,start+249)
    if(error||!data){available=false;break}
    for(const row of data){if(row.tax_number)mm.add(row.tax_number.trim())}
    if(data.length<250)break
   }
   const records=[]
   for(const [email,cs] of hits){
    if(cs.length!==1||!cs[0].name?.trim())continue
    const c=cs[0],pib=/^\d{9}$/.test(c.pib)?c.pib:"",mb=/^\d{8}$/.test(c.maticni_broj)?c.maticni_broj:""
    records.push({email,name:c.name.trim(),pib,mb,mm:available&&!!pib&&mm.has(pib)})
   }
   port.postMessage({records,available:available&&mm.size>0,ambiguous:[...hits.values()].filter(v=>v.length>1).length})
  }catch{port.postMessage({error:"Čitanje nije uspelo. Prethodni podaci su sačuvani."})}
 }
 window.addEventListener("message",syncClients)
 caller.postMessage({kind:"clients-ready"},originG)
}
