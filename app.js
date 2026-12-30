import { BlobReader, ZipReader, TextWriter } from "https://cdn.jsdelivr.net/npm/@zip.js/zip.js@2.7.53/+esm";

const $ = id => document.getElementById(id);
let archives = [];
let records = [];
let history = [];
let verifiedCount = 0;
let toastTimer;

function toast(message) {
  const el = $("toast"); el.textContent = message; el.classList.add("show");
  clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove("show"), 2600);
}
function sizeLabel(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1048576) return `${(bytes/1024).toFixed(1)} KB`;
  return `${(bytes/1048576).toFixed(2)} MB`;
}
function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
}
function updateStats() {
  $("stat-zips").textContent = archives.length;
  $("stat-records").textContent = records.length;
  $("stat-verified").textContent = verifiedCount;
}
function renderArchives() {
  $("zip-list").innerHTML = archives.length ? archives.map((a,i) =>
    `<div class="file-row"><div class="file-info"><strong title="${escapeHTML(a.file.name)}">${escapeHTML(a.file.name)}</strong><small>${sizeLabel(a.file.size)} · ${new Date(a.file.lastModified).toLocaleDateString()}</small></div><span class="file-badge">LOCAL ZIP</span></div>`
  ).join("") : '<div class="empty">No ZIP archives selected yet.</div>';
  $("target-zip").innerHTML = '<option value="">Select a ZIP file</option>' + archives.map((a,i)=>`<option value="${i}">${escapeHTML(a.file.name)}</option>`).join("");
  updateStats();
}
function renderRecords() {
  const query = $("record-search").value.trim().toLowerCase();
  const visible = records.map((r,i)=>({...r,index:i})).filter(r => !query || `${r.label} ${r.password}`.toLowerCase().includes(query));
  $("record-list").innerHTML = visible.length ? visible.slice(0,150).map(r =>
    `<div class="record-row"><div class="record-info"><strong>${escapeHTML(r.label || "Password record")}</strong><small>${escapeHTML(r.password)}</small></div><button class="text-button" data-copy="${r.index}">COPY</button></div>`
  ).join("") : '<div class="empty">No matching records.</div>';
  $("stat-records").textContent = records.length;
}
function addRecord(password,label="Imported record") {
  const clean = String(password ?? "").trim();
  if (!clean || records.some(r=>r.password===clean)) return false;
  records.push({password:clean,label:String(label || "Imported record")}); return true;
}
function parseCSV(text) {
  return text.split(/\r?\n/).filter(Boolean).map(line => {
    const cells = line.split(",").map(x=>x.trim().replace(/^"|"$/g,""));
    return cells.length > 1 ? {label:cells[0],password:cells[1]} : {label:"CSV record",password:cells[0]};
  });
}
function parseRecords(text,ext) {
  if (ext === "json") {
    const data = JSON.parse(text);
    const arr = Array.isArray(data) ? data : (data.records || data.passwords || []);
    return arr.map(item => typeof item === "string" ? {password:item,label:"JSON record"} :
      {password:item.password ?? item.pass ?? "",label:item.label ?? item.name ?? item.archive ?? "JSON record"});
  }
  if (ext === "csv") return parseCSV(text);
  return text.split(/\r?\n/).map((line,i)=>({password:line.trim(),label:`Text line ${i+1}`}));
}
$("records-input").addEventListener("change", async e => {
  const file = e.target.files[0]; if (!file) return;
  try {
    const text = await file.text();
    const ext = file.name.split(".").pop().toLowerCase();
    if (!["txt","csv","json"].includes(ext)) throw new Error("Use TXT, CSV, or JSON files.");
    const parsed = parseRecords(text,ext);
    let added=0; parsed.forEach(r=>{if(addRecord(r.password,r.label))added++;});
    renderRecords(); updateStats(); toast(`${added} password record(s) imported.`);
  } catch(err) { toast(`Could not import: ${err.message}`); }
  e.target.value="";
});
$("record-search").addEventListener("input",renderRecords);
$("record-list").addEventListener("click", async e => {
  const idx=e.target.dataset.copy; if(idx===undefined)return;
  await navigator.clipboard.writeText(records[Number(idx)].password).catch(()=>{});
  toast("Password copied to clipboard.");
});
$("add-sample").addEventListener("click",()=>{
  const sample=["Example-Archive-2026","MyOwnBackup!42","FamilyFiles#2025"];
  let n=0; sample.forEach((p,i)=>{if(addRecord(p,`Sample record ${i+1}`))n++;});
  renderRecords();updateStats();toast(`${n} sample record(s) added. Replace these with your own records.`);
});
$("clear-records").addEventListener("click",()=>{records=[];renderRecords();updateStats();toast("Password records cleared.");});
$("zip-input").addEventListener("change",e=>{addArchives(e.target.files);e.target.value="";});
function addArchives(fileList) {
  const files=[...fileList].filter(f=>f.name.toLowerCase().endsWith(".zip"));
  let added=0;
  files.forEach(file=>{if(!archives.some(a=>a.file.name===file.name&&a.file.size===file.size&&a.file.lastModified===file.lastModified)){archives.push({file});added++;}});
  renderArchives();toast(added?`${added} ZIP archive(s) added.`:"No new ZIP files added.");
}
const drop=$("zip-drop");
["dragenter","dragover"].forEach(ev=>drop.addEventListener(ev,e=>{e.preventDefault();drop.classList.add("dragover");}));
["dragleave","drop"].forEach(ev=>drop.addEventListener(ev,e=>{e.preventDefault();drop.classList.remove("dragover");}));
drop.addEventListener("drop",e=>addArchives(e.dataTransfer.files));
$("toggle-password").addEventListener("click",()=>{
  const input=$("manual-password");input.type=input.type==="password"?"text":"password";
  $("toggle-password").textContent=input.type==="password"?"SHOW":"HIDE";
});
function addHistory(name,result,count) {
  history.unshift({name,time:new Date(),result,count});
  $("history-body").innerHTML=history.map(h=>`<tr><td title="${escapeHTML(h.name)}">${escapeHTML(h.name)}</td><td>${h.time.toLocaleString()}</td><td class="${h.result==="MATCH FOUND"?"tag-success":"tag-fail"}">${h.result}</td><td>${h.count}</td></tr>`).join("");
}
$("clear-history").addEventListener("click",()=>{history=[];$("history-body").innerHTML='<tr><td colspan="4" class="empty">No verification activity yet.</td></tr>';toast("History cleared.");});

async function verifyPassword(file,password) {
  // Opening the archive with a supplied password is the verification step.
  // No password generation, brute force, or automatic wordlist creation occurs.
  const reader = new ZipReader(new BlobReader(file));
  try {
    const entries = await reader.getEntries({password});
    // An encrypted archive may contain unencrypted entries too. Check that at least
    // one encrypted entry was successfully opened, rather than treating any ZIP as a match.
    const encrypted = entries.filter(entry => entry.encrypted);
    if (!encrypted.length) return {ok:false,reason:"This archive has no encrypted entries."};
    const first = encrypted[0];
    const writer = new TextWriter();
    await first.getData(writer,{password});
    return {ok:true};
  } finally {
    await reader.close();
  }
}
function showResult(kind,title,message) {
  const box=$("result-box");box.className=`result-box ${kind}`;
  box.innerHTML=`<span class="result-symbol">${kind==="success"?"✓":kind==="error"?"!":"◎"}</span><div><strong>${escapeHTML(title)}</strong><p>${escapeHTML(message)}</p></div>`;
}
$("verify-btn").addEventListener("click",async()=>{
  const index=$("target-zip").value;
  if(index===""){toast("Select a ZIP archive first.");return;}
  const file=archives[Number(index)].file;
  const manual=$("manual-password").value;
  const candidates=[];
  if(manual)candidates.push({password:manual,label:"Manually entered password"});
  if($("use-records").checked)records.forEach(r=>{if(!candidates.some(c=>c.password===r.password))candidates.push(r);});
  if(!candidates.length){toast("Enter a known password or import your records.");return;}
  const btn=$("verify-btn"),wrap=$("progress-wrap"),bar=$("progress-bar");
  btn.disabled=true;wrap.classList.remove("hidden");bar.style.width="0%";
  $("progress-label").textContent="Verifying supplied passwords";$("progress-count").textContent=`0 / ${candidates.length}`;
  showResult("","Verification in progress","Checking only the password(s) you supplied. This may take a moment.");
  let match=null,checked=0;
  try {
    for(const candidate of candidates) {
      checked++;
      $("progress-count").textContent=`${checked} / ${candidates.length}`;
      $("progress-label").textContent=`Checking candidate ${checked}`;
      bar.style.width=`${checked/candidates.length*100}%`;
      try {
        const result=await verifyPassword(file,candidate.password);
        if(result.ok){match=candidate;break;}
      } catch(err) {
        // Incorrect passwords and unsupported encryption methods both fail verification.
      }
      await new Promise(resolve=>setTimeout(resolve,0));
    }
    if(match) {
      verifiedCount++;updateStats();
      showResult("success","Password verified",`A supplied password matched the encrypted archive: ${match.password}`);
      addHistory(file.name,"MATCH FOUND",checked);
    } else {
      showResult("error","No supplied password matched",`Checked ${checked} supplied password(s). This does not prove the password is absent from your own records.`);
      addHistory(file.name,"NO MATCH",checked);
    }
  } catch(err) {
    showResult("error","Could not read this archive",`The ZIP may be damaged or use an unsupported encryption method. ${err.message}`);
    addHistory(file.name,"READ ERROR",checked);
  } finally {
    btn.disabled=false;
    $("progress-label").textContent="Verification complete";
  }
});

function tick(){ $("clock").textContent=new Date().toLocaleTimeString(); }
tick();setInterval(tick,1000);renderArchives();renderRecords();
