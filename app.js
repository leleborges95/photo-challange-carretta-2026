import { EVENT_DATE, START_TIME, INTERVAL_MINUTES, TOTAL_MISSIONS, SUPABASE_URL, SUPABASE_ANON_KEY } from "./config.js";

const missions = [
  ["Abertura oficial", "Registre a energia do começo da nossa noite."],
  ["Sorrisos por todo lado", "Encontre e fotografe um sorriso espontâneo."],
  ["Amigos que viraram família", "Registre um abraço ou encontro especial."],
  ["Detalhes da formatura", "Fotografe um detalhe bonito da decoração."],
  ["O look da noite", "Mostre um detalhe criativo de um visual da festa."],
  ["Nossa turma", "Reúna algumas pessoas da turma em uma foto."],
  ["Alegria em movimento", "Capture alguém dançando ou comemorando."],
  ["Uma pose inesquecível", "Crie uma pose divertida com seus amigos."],
  ["Bastidores", "Registre um momento espontâneo dos bastidores."],
  ["Gesto de carinho", "Fotografe um cumprimento, abraço ou homenagem."],
  ["Brinde à conquista", "Registre um brinde ou comemoração (sem focar em bebidas)."],
  ["Foto que conta uma história", "Faça uma foto que represente sua trajetória."],
  ["Grande final", "Registre a lembrança final desta noite histórica!"]
];
const $ = id => document.getElementById(id);
const pad = n => String(n).padStart(2,"0");
const schedule = missions.map((m,i)=>({number:i+1,title:m[0],description:m[1],minutes: (20*60+30)+i*INTERVAL_MINUTES, time:`${pad(Math.floor(((20*60+30)+i*INTERVAL_MINUTES)/60))}h${pad(((20*60+30)+i*INTERVAL_MINUTES)%60)}`}));
$("mission-list").innerHTML = schedule.map(m=>`<div class="mission-item" id="mission-${m.number}"><span class="num">${pad(m.number)}</span><span><b>${m.title}</b><small>${m.time}</small></span></div>`).join("");

function updateClock(){
  if(!EVENT_DATE){
    $("event-status").textContent="Data do evento ainda não configurada";
    $("mission-title").textContent="Desafio em preparação";
    $("mission-description").textContent="As 13 missões estão programadas. A organização precisa informar a data da formatura para ativar a contagem regressiva.";
    $("countdown").textContent="--:--";
    $("timer-label").textContent="DATA A CONFIGURAR";
    return;
  }
  const start = new Date(`${EVENT_DATE}T${START_TIME}:00-03:00`);
  const now = new Date();
  const elapsed = Math.floor((now-start)/60000);
  const activeIndex = Math.floor(elapsed/INTERVAL_MINUTES);
  let nextIndex = Math.max(0, activeIndex+1);
  if(elapsed<0){ $("event-status").textContent="O desafio começa às 20h30"; $("mission-title").textContent="Aguardando início"; $("mission-description").textContent="Prepare sua câmera. A primeira missão será liberada às 20h30."; nextIndex=0; }
  else if(elapsed >= TOTAL_MISSIONS*INTERVAL_MINUTES){ $("event-status").textContent="Desafio encerrado"; $("mission-title").textContent="Obrigado por participar!"; $("mission-description").textContent="A noite terminou, mas as memórias ficam."; $("countdown").textContent="00:00"; $("timer-label").textContent="DESAFIO FINALIZADO"; $("progress-bar").style.width="100%"; }
  else {
    const m=schedule[activeIndex]; $("event-status").textContent=activeIndex===TOTAL_MISSIONS-1 ? "Missão final • encerramento" : "Desafio em andamento"; $("mission-title").textContent=`${pad(m.number)}. ${m.title}`; $("mission-description").textContent=m.description;
    $("mission-number").innerHTML=`${pad(m.number)}<small>/ 13</small>`; $("mission-time").textContent=m.time;
    const next=new Date(start.getTime()+(activeIndex+1)*INTERVAL_MINUTES*60000);
    const diff=Math.max(0,Math.floor((next-now)/1000)); $("countdown").textContent=`${pad(Math.floor(diff/60))}:${pad(diff%60)}`;
    $("timer-label").textContent=activeIndex===TOTAL_MISSIONS-1 ? "ENCERRAMENTO EM" : "PRÓXIMA MISSÃO EM";
    $("progress-bar").style.width=`${Math.min(100,((elapsed%INTERVAL_MINUTES)/INTERVAL_MINUTES)*100)}%`;
    document.querySelectorAll(".mission-item").forEach(x=>x.classList.remove("active")); $(`mission-${m.number}`)?.classList.add("active");
  }
  if(elapsed<0){const diff=Math.max(0,Math.floor((start-now)/1000));$("countdown").textContent=`${pad(Math.floor(diff/60))}:${pad(diff%60)}`;$("mission-time").textContent="20h30";}
}
updateClock(); setInterval(updateClock,1000);

$("photo-file").addEventListener("change",e=>{$("file-name").textContent=e.target.files[0]?.name||"JPG, PNG ou WEBP • até 10 MB";});
$("upload-form").addEventListener("submit",async e=>{
  e.preventDefault(); const file=$("photo-file").files[0]; const feedback=$("upload-feedback");
  if(!file)return;
  if(file.size>10*1024*1024){feedback.textContent="A foto ultrapassa o limite de 10 MB.";return;}
  if(!SUPABASE_URL||!SUPABASE_ANON_KEY){feedback.textContent="O envio será ativado quando a organização conectar o banco de fotos. A interface já está pronta.";return;}
  feedback.textContent="Preparando envio…";
  try{
    const {createClient}=await import("https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm");
    const supabase=createClient(SUPABASE_URL,SUPABASE_ANON_KEY);
    const ext=file.name.split(".").pop().toLowerCase(); const path=`${crypto.randomUUID()}.${ext}`;
    const {error:upErr}=await supabase.storage.from("pending-photos").upload(path,file,{contentType:file.type,upsert:false});
    if(upErr)throw upErr;
    const {error:dbErr}=await supabase.from("photos").insert({storage_path:path,challenge_number:Math.max(1,Math.min(13,Math.floor((Date.now()-new Date(`${EVENT_DATE}T20:30:00-03:00`).getTime())/(INTERVAL_MINUTES*60000))+1)),status:"pending"});
    if(dbErr){await supabase.storage.from("pending-photos").remove([path]);throw dbErr;}
    feedback.textContent="Foto enviada! Ela aparecerá na galeria depois da aprovação. Obrigado!";
    $("upload-form").reset();$("file-name").textContent="JPG, PNG ou WEBP • até 10 MB";
  }catch(err){feedback.textContent=`Não foi possível enviar: ${err.message||"verifique a conexão"}`;}
});
