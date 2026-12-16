(() => {
  const $ = (id) => document.getElementById(id);
  const els = {
    statusDot: $("statusDot"), connectionText: $("connectionText"), lastUpdated: $("lastUpdated"),
    temperature: $("temperature"), windSpeed: $("windSpeed"), windDirection: $("windDirection"),
    windDegrees: $("windDegrees"), windNeedle: $("windNeedle"), rainfall: $("rainfall"),
    humidity: $("humidity"), measurementAge: $("measurementAge"), temperatureNote: $("temperatureNote"),
    historyRows: $("historyRows"), chart: $("historyChart"), emptyChart: $("emptyChart"),
    dialog: $("settingsDialog"), form: $("settingsForm"), apiUrl: $("apiUrl"), demoMode: $("demoMode")
  };
  const state = { history: [], timer: null, demo: false, apiUrl: "" };
  const directions = ["K","K-KD","KD","D-KD","D","D-GD","GD","G-GD","G","G-GB","GB","B-GB","B","B-KB","KB","K-KB"];
  const number = (v, digits = 1) => Number.isFinite(Number(v)) ? Number(v).toFixed(digits) : "--";
  const pick = (obj, keys) => { for (const key of keys) if (obj[key] !== undefined && obj[key] !== null) return obj[key]; return null; };
  function setConnection(ok, text) {
    document.querySelector(".connection").classList.toggle("online", ok);
    els.connectionText.textContent = text;
  }
  function normalize(raw) {
    const data = Array.isArray(raw) ? raw[0] : (raw.data || raw.measurement || raw);
    const deg = pick(data, ["windDirectionDeg","wind_direction_deg","directionDegrees","windDeg","direction"]);
    const dir = pick(data, ["windDirection","wind_direction","directionText"]);
    const directionDeg = deg === null ? null : Number(deg);
    return {
      temperature: Number(pick(data, ["temperature","temp","temperatureC"])),
      windSpeed: Number(pick(data, ["windSpeed","wind_speed","wind","windKmh"])),
      windDirectionDeg: Number.isFinite(directionDeg) ? directionDeg : null,
      windDirection: dir || (Number.isFinite(directionDeg) ? directions[Math.round(((directionDeg % 360 + 360) % 360) / 22.5) % 16] : "--"),
      rainfall: Number(pick(data, ["rainfall","rainfallMm","rain_mm","rain","precipitation"])),
      humidity: Number(pick(data, ["humidity","relativeHumidity","rh"])),
      updatedAt: pick(data, ["updatedAt","timestamp","time","lastUpdated"]) || new Date().toISOString()
    };
  }
  function display(data, isDemo = false) {
    els.temperature.textContent = number(data.temperature);
    els.windSpeed.textContent = number(data.windSpeed);
    els.windDirection.textContent = data.windDirection || "--";
    els.windDegrees.textContent = data.windDirectionDeg === null ? "Yön açısı alınmadı" : Math.round(data.windDirectionDeg) + "°";
    els.windNeedle.style.transform = "rotate(" + (data.windDirectionDeg || 0) + "deg)";
    els.rainfall.textContent = number(data.rainfall, 2);
    els.humidity.textContent = number(data.humidity, 0);
    els.lastUpdated.textContent = "Son güncelleme: " + new Date(data.updatedAt).toLocaleTimeString("tr-TR");
    els.measurementAge.textContent = "Şimdi";
    els.temperatureNote.textContent = isDemo ? "Demo verisi — gerçek ölçüm değil" : "Sensörden alınan son değer";
    state.history.push(data);
    if (state.history.length > 20) state.history.shift();
    renderHistory();
  }
  function renderHistory() {
    els.historyRows.innerHTML = "";
    [...state.history].reverse().slice(0, 8).forEach(d => {
      const tr = document.createElement("tr");
      [new Date(d.updatedAt).toLocaleTimeString("tr-TR",{hour:"2-digit",minute:"2-digit",second:"2-digit"}), number(d.temperature)+" °C", number(d.windSpeed)+" km/sa", d.windDirection, number(d.rainfall,2)+" mm", number(d.humidity,0)+"%"].forEach(value => {
        const td = document.createElement("td"); td.textContent = value; tr.appendChild(td);
      });
      els.historyRows.appendChild(tr);
    });
    if (!state.history.length) els.historyRows.innerHTML = '<tr><td colspan="6" class="empty-row">Henüz kayıt bulunmuyor.</td></tr>';
    drawChart();
  }
  function drawChart() {
    const canvas = els.chart, rect = canvas.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
    if (!rect.width) return;
    canvas.width = rect.width * dpr; canvas.height = rect.height * dpr;
    const ctx = canvas.getContext("2d"); ctx.scale(dpr,dpr);
    const w=rect.width,h=rect.height,p=20,items=state.history;
    els.emptyChart.style.display = items.length ? "none" : "grid";
    if (items.length < 2) return;
    const series=[{key:"temperature",color:"#57d5e8"},{key:"windSpeed",color:"#ffbd72"}];
    series.forEach(s=>{
      const vals=items.map(x=>Number(x[s.key])).filter(Number.isFinite);
      if (!vals.length) return;
      let min=Math.min(...vals),max=Math.max(...vals); if(min===max){min-=1;max+=1;}
      ctx.beginPath();ctx.strokeStyle=s.color;ctx.lineWidth=2;
      items.forEach((item,i)=>{const x=p+(w-p*2)*i/(items.length-1),y=h-p-(Number(item[s.key])-min)/(max-min)*(h-p*2);i?ctx.lineTo(x,y):ctx.moveTo(x,y);});
      ctx.stroke();
    });
    ctx.strokeStyle="#294158";ctx.lineWidth=1;
    for(let i=0;i<4;i++){const y=p+(h-p*2)*i/3;ctx.beginPath();ctx.moveTo(p,y);ctx.lineTo(w-p,y);ctx.stroke();}
  }
  async function fetchData() {
    if (state.demo) { const t=Date.now()/1000; display({temperature:19+Math.sin(t/9)*2,windSpeed:12+Math.cos(t/7)*4,windDirectionDeg:(t*8)%360,windDirection:directions[Math.round(((t*8)%360)/22.5)%16],rainfall:0.4,humidity:62+Math.round(Math.sin(t/12)*5),updatedAt:new Date().toISOString()},true); setConnection(true,"Demo modu"); return; }
    if (!state.apiUrl) { setConnection(false,"Adres ayarlanmadı"); return; }
    try {
      const response=await fetch(state.apiUrl,{cache:"no-store",headers:{Accept:"application/json"}});
      if(!response.ok) throw new Error("HTTP "+response.status);
      const raw=await response.json(), data=normalize(raw);
      if(!Number.isFinite(data.temperature) || !Number.isFinite(data.windSpeed)) throw new Error("JSON alanları tanınmadı");
      display(data); setConnection(true,"İstasyon bağlı");
    } catch(error) { setConnection(false,"Bağlantı kurulamadı"); console.warn("İstasyon verisi alınamadı:",error); }
  }
  function start() { clearInterval(state.timer); fetchData(); state.timer=setInterval(fetchData,5000); }
  $("settingsButton").addEventListener("click",()=>{els.apiUrl.value=state.apiUrl;els.demoMode.checked=state.demo;els.dialog.showModal();});
  els.form.addEventListener("submit",event=>{
    if(event.submitter && event.submitter.id==="saveSettings"){
      event.preventDefault();state.apiUrl=els.apiUrl.value.trim();state.demo=els.demoMode.checked;
      localStorage.setItem("weatherApiUrl",state.apiUrl);localStorage.setItem("weatherDemo",String(state.demo));els.dialog.close();state.history=[];renderHistory();start();
    }
  });
  state.apiUrl=localStorage.getItem("weatherApiUrl")||"";
  state.demo=localStorage.getItem("weatherDemo")==="true";
  els.apiUrl.value=state.apiUrl;els.demoMode.checked=state.demo;
  window.addEventListener("resize",drawChart);
  start();
})();