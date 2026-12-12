"use strict";

function recognizeSheetWorker() {
    let engine, api;
    self.onmessage = async ({data}) => {
        try {
            if (typeof data === "string") {
                const compressed = Uint8Array.from(atob(data), c => c.charCodeAt(0));
                const stream = new Blob([compressed]).stream().pipeThrough(new DecompressionStream("gzip"));
                engine = await routeOcrCore()({TesseractProgress() {}});
                engine.FS.writeFile("/rus.traineddata", new Uint8Array(await new Response(stream).arrayBuffer()));
                api = new engine.TessBaseAPI();
                if (api.Init(null, "rus", 1, null)) throw Error("OCR");
                api.SetVariable("tessedit_pageseg_mode", "11");
                self.postMessage({ready:true});
            } else {
                engine.FS.writeFile("/input", new Uint8Array(data));
                if (api.SetImageFile(1, 0)) throw Error("Image");
                self.postMessage({text:api.GetUTF8Text()});
                api.Clear();
            }
        } catch (error) {
            self.postMessage({error:String(error)});
        }
    };
}

async function startSheetReader() {
    if (!window.routeOcrCore) {
        await new Promise((resolve,reject) => {
            const script = document.createElement("script");
            script.src = "./ocr-data.js";
            script.onload = resolve;
            script.onerror = reject;
            document.head.append(script);
        });
    }
    const source = "const routeOcrCore = " + window.routeOcrCore.toString() + ";\n(" + recognizeSheetWorker.toString() + ")();";
    const url = URL.createObjectURL(new Blob([source], {type:"text/javascript"}));
    try { return new Worker(url); }
    finally { URL.revokeObjectURL(url); }
}

function readSheet(reader, input, signal) {
    return new Promise((resolve,reject) => {
        const cancel = () => reject(new Error("Cancelled"));
        if (signal.aborted) return cancel();
        signal.addEventListener("abort",cancel,{once:true});
        reader.onerror = reject;
        reader.onmessage = ({data}) => {
            signal.removeEventListener("abort",cancel);
            if (data.error) reject(new Error(data.error));
            else resolve(data.text);
        };
        reader.postMessage(input, typeof input === "string" ? [] : [input]);
    });
}

async function sheetImage(file) {
    const image = new Image();
    image.src = URL.createObjectURL(file);
    try {
        await image.decode();
        const scale = Math.min(1, 2300 / Math.max(image.naturalWidth,image.naturalHeight));
        const canvas = document.createElement("canvas");
        const w = canvas.width = Math.round(image.naturalWidth * scale);
        const h = canvas.height = Math.round(image.naturalHeight * scale);
        const ctx = canvas.getContext("2d");
        ctx.fillStyle = "white";
        ctx.fillRect(0,0,w,h);
        ctx.drawImage(image,0,0,w,h);
        const frame = ctx.getImageData(0,0,w,h);
        cleanSheet(frame.data,w,h);
        ctx.putImageData(frame,0,0);
        const blob = await new Promise(resolve => canvas.toBlob(resolve));
        return blob.arrayBuffer();
    } finally { URL.revokeObjectURL(image.src); }
}

function sheetMatches(pages) {
    const active = state.clients.filter(c => !c.archivedFrom && !c.inactive);
    const matches = new Map();
    const counts = new Map();
    for (const text of pages) {
        const numbers = text.split("\n").map(line => line.replace(/\D/g,"")).filter(n => n.length >= 7);
        const words = text.toLowerCase().replace(/ё/g,"е").split(/[^a-zа-я0-9]+/).filter(Boolean);
        const tokens = new Set(words);
        const compact = words.join("");
        const found = [];
        for (const c of active) {
            const phone = phoneTarget(c.phone).replace(/\D/g,"").slice(-10);
            const byPhone = phone.length >= 7 && numbers.some(n => n.endsWith(phone) && n.length <= 12);
            const parts = c.name.toLowerCase().replace(/ё/g,"е").split(/[^a-zа-я0-9]+/).filter(Boolean);
            const first = parts[0] || "";
            const byName = (first.length >= 4 && tokens.has(first)) ||
                (norm(c.name).length >= 6 && compact.includes(norm(c.name)));
            if (!byPhone && !byName) continue;
            const full = parts.length > 1 && first.length >= 4 && parts[1].length>=3 &&
                compact.includes(first+parts[1].slice(0,4));
            const address = c.addresses.find(a => norm(a.address).length >= 6 && compact.includes(norm(a.address)));
            if (!byPhone && !full && !address && first.length < 6) continue;
            const score = (byPhone ? 5 : 0) + (byName ? 3 : 0) + (full ? 2 : 0) + (address ? 1 : 0);
            found.push({c,phone,score,address,byPhone,byName,first});
        }
        for (const m of found) {
            if (m.byPhone && !m.byName && found.some(x => x.phone===m.phone && x.byName)) continue;
            if (!m.byPhone && !m.address && found.some(x=>x.first===m.first && x.byPhone && x.byName)) continue;
            if (m.byPhone && m.byName) counts.set(m.c.district,(counts.get(m.c.district)||0)+1);
            const key = routeKey({id:m.c.id,addressId:m.address?.id || m.c.defaultAddressId});
            if ((matches.get(key)?.score || 0)<m.score) matches.set(key,m);
        }
    }
    const ranked = [...counts].sort((a,b)=>b[1]-a[1]);
    const area = ranked.length && ranked[0][1] > (ranked[1]?.[1]||0) ? ranked[0][0] : state.activeDistrict;
    const results = [...matches.values()];
    return results.filter(m => !results.some(other => other!==m && other.c.id!==m.c.id &&
        other.phone && other.phone===m.phone && other.c.name===m.c.name &&
        other.c.district===area && m.c.district!==area && other.score>=m.score))
        .map(m => {
            const ambiguous = results.some(x => x!==m && x.c.id!==m.c.id &&
                x.c.district===m.c.district && x.score===m.score &&
                (x.c.name===m.c.name || (x.phone && x.phone===m.phone)));
            return {c:m.c, addressId:m.address?.id || m.c.defaultAddressId,
                selected: !ambiguous && (m.byPhone || m.score>=5) && (m.c.addresses.length===1 || !!m.address),
                review: ambiguous || !m.byPhone || !m.byName || m.c.addresses.length>1};
        });
}

// Approximate local distances. Keep completed stops, manual order and the active stop intact.
function orderSheetStops(items, start) {
    const known = [], missing = [];
    for (const item of items) {
        const pair = coords(client(item.id),item.addressId);
        if (pair) known.push({item,point:pair.split(",").map(Number)});
        else missing.push(item);
    }
    if (!known.length) return missing;
    const distance = (a,b) => Math.hypot(a[0]-b[0],(a[1]-b[1])*Math.cos((a[0]+b[0])*Math.PI/360));
    let current = start ? start.split(",").map(Number) : known[0].point;
    const ordered = [];
    while (known.length) {
        let best=0;
        for (let i=1;i<known.length;i++) {
            if(distance(current,known[i].point)<distance(current,known[best].point)) best=i;
        }
        const next=known.splice(best,1)[0];
        current=next.point;
        ordered.push(next.item);
    }
    return ordered.concat(missing);
}

const sheetDialog = $("sheetDialog");
let sheetBatch, sheetChoices = [];
function showSheetChoices() {
    const box = $("sheetChoices");
    box.replaceChildren();
    for (const row of sheetChoices) {
        const c = row.c;
        const line = document.createElement("div");
        line.className = "sheet-choice";
        const label = document.createElement("label");
        const check = document.createElement("input");
        check.type="checkbox";
        check.checked=row.selected;
        check.onchange=()=>{row.selected=check.checked;};
        label.append(check,document.createTextNode(c.name+" · "+state.districts[c.district]));
        const select = document.createElement("select");
        select.setAttribute("aria-label",c.name);
        for (const a of c.addresses) select.append(new Option(a.address || a.label,a.id));
        select.value=row.addressId;
        select.onchange=()=>{row.addressId=select.value;check.checked=row.selected=true;};
        line.append(label,select);
        if(row.review) {
            const hint=document.createElement("small");
            hint.textContent="Проверьте совпадение";
            line.append(hint);
        }
        box.append(line);
    }
    $("sheetReview").hidden=false;
    $("sheetCount").textContent=String(sheetChoices.length);
}
$("sheetAdd").onclick=()=>{
    const [id,addressId]=routeParts($("sheetClient").value);
    const c=client(id);
    if (!c) return;
    const existing=sheetChoices.find(x=>x.c===c && x.addressId===addressId);
    if(existing) existing.selected=true;
    else sheetChoices.push({c,addressId,selected:true});
    showSheetChoices();
};
$("sheetScan").onclick=()=>$("sheetFiles").click();
sheetDialog.onclose=()=>{
    sheetBatch?.abort();
    sheetChoices=[];
    $("sheetChoices").replaceChildren();
    $("sheetClient").replaceChildren();
};
$("sheetFiles").onchange=async event=>{
    const files=[...event.target.files];
    event.target.value="";
    if(!files.length)return;
    const batch = sheetBatch = new AbortController();
    const pages=[];
    $("sheetReview").hidden=true;
    $("sheetProgress").textContent="…";
    sheetDialog.showModal();
    let reader;
    try {
        reader=await startSheetReader();
        await readSheet(reader,window.routeOcrModel,batch.signal);
        for (const [i,file] of files.entries()) {
            $("sheetProgress").textContent=(i+1)+" / "+files.length;
            try {
                const image=await sheetImage(file);
                pages.push(await readSheet(reader,image,batch.signal));
            } catch (error) {
                if(batch.signal.aborted)return;
            }
        }
        if (batch.signal.aborted)return;
        if(!pages.length)throw Error("OCR");
        sheetChoices=sheetMatches(pages);
        $("sheetProgress").textContent=pages.length+" / "+files.length;
        $("sheetWarning").hidden=pages.length===files.length;
        const options=$("sheetClient");
        for (const c of state.clients.filter(c=>!c.inactive&&!c.archivedFrom).sort((a,b)=>a.name.localeCompare(b.name))) {
            for(const a of c.addresses)options.append(new Option(c.name+" · "+a.address+" · "+state.districts[c.district],routeKey({id:c.id,addressId:a.id})));
        }
        showSheetChoices();
    } catch (error) {
        if(!batch.signal.aborted)$("sheetProgress").textContent="Не удалось распознать фото. Проверьте формат и повторите попытку.";
    } finally {reader?.terminate();}
};
$("sheetApply").onclick=()=>{
    const groups=new Map();
    for(const row of sheetChoices.filter(r=>r.selected)){
        const c=client(row.c.id);
        if(!c || !c.addresses.some(a=>a.id===row.addressId))continue;
        if(!groups.has(c.district))groups.set(c.district,new Map());
        const stop={id:c.id,addressId:row.addressId,done:false,skipped:false};
        groups.get(c.district).set(routeKey(stop),stop);
    }
    if(!groups.size){$("sheetProgress").textContent="Выберите точки";return;}
    let added=0;
    for(const [district,stops] of groups){
        const queue=state.plans[pkey($("dateInput").value,district)] ||= [];
        for(const stop of queue)stops.delete(routeKey(stop));
        const last=queue.filter(x=>client(x.id)&&!resolvedStop(x)).at(-1);
        const origin=last && coords(client(last.id),last.addressId);
        const items=[...stops.values()];
        queue.push(...($("sheetSort").checked ? orderSheetStops(items,origin||basePoint()) : items));
        added+=items.length;
    }
    state.activeDistrict=groups.keys().next().value;
    $("search").value="";
    saturdayOnly=false;
    $("saturdayBtn").setAttribute("aria-pressed","false");
    render();
    sheetDialog.close();
    toast(tr("Добавлено точек")+" "+added+" · "+tr("Районы")+" "+groups.size);
};

// Improve contrast on shaded paper and erase long table rules before OCR.
function cleanSheet(pixels, width, height) {
    const n = width * height, ink = new Uint8Array(n), rules = new Uint8Array(n);
    const stride = width + 1;
    const integral = new Uint32Array(stride * (height + 1));
    for (let y = 0; y < height; y++) {
        let sum = 0;
        for (let x = 0; x < width; x++) {
            const i = y * width + x;
            sum += pixels[4*i+1];
            integral[(y+1)*stride+x+1] = integral[y*stride+x+1] + sum;
        }
    }
    for (let y = 0; y < height; y++) {
        const top = Math.max(0,y-18), bottom = Math.min(height,y+19);
        for (let x = 0; x < width; x++) {
            const left = Math.max(0,x-18), right = Math.min(width,x+19);
            const sum = integral[bottom*stride+right] - integral[top*stride+right]
                - integral[bottom*stride+left] + integral[top*stride+left];
            const i = y*width+x;
            ink[i] = pixels[4*i+1] < sum/((right-left)*(bottom-top)) - 38 ? 1 : 0;
        }
    }
    // Follow lines tilted up to ~8 degrees in either direction.
    function findRules(step, cross, length, lines) {
        for (let l = 3; l < lines-3; l++) {
            let streak = 0;
            for (let j = 0, i=l*cross; j<length; j++, i+=step) {
                if (ink[i] || ink[i-cross] || ink[i+cross] || ink[i-2*cross] || ink[i+2*cross]) {
                    streak++;
                } else streak=0;
                if (streak < 46) continue;
                const start = streak===46 ? 45 : 0;
                for(let k=start; k>=0; k--) {
                    const p = i-k*step;
                    rules[p] = rules[p-cross] = rules[p+cross] = 1;
                }
            }
        }
    }
    findRules(1,width,width,height);
    findRules(width,1,height,width);
    for(let i=0;i<n;i++) {
        const v=ink[i] && !rules[i] ? 0 : 255;
        pixels[i*4]=pixels[i*4+1]=pixels[i*4+2]=v;
    }
}
