import {
  EVENT_DATE,
  START_TIME,
  INTERVAL_MINUTES,
  TOTAL_MISSIONS,
  SUPABASE_URL,
  SUPABASE_ANON_KEY
} from "./config.js";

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
const pad = n => String(n).padStart(2, "0");

const [startHour, startMinute] = START_TIME.split(":").map(Number);
const startMinutes = startHour * 60 + startMinute;

const schedule = missions.map((mission, index) => {
  const minutes = startMinutes + index * INTERVAL_MINUTES;

  return {
    number: index + 1,
    title: mission[0],
    description: mission[1],
    minutes,
    time: `${pad(Math.floor(minutes / 60))}h${pad(minutes % 60)}`
  };
});

$("mission-list").innerHTML = schedule.map(mission => `
  <div class="mission-item" id="mission-${mission.number}">
    <span class="num">${pad(mission.number)}</span>
    <span>
      <b>${mission.title}</b>
      <small>${mission.time}</small>
    </span>
  </div>
`).join("");

let supabase = null;

async function getSupabase() {
  if (supabase) return supabase;

  if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
    throw new Error("Conexão com o Supabase não configurada.");
  }

  const { createClient } = await import(
    "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm"
  );

  supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
  return supabase;
}

// RELÓGIO E MISSÕES

function updateClock() {
  if (!EVENT_DATE) {
    $("event-status").textContent = "Data do evento não configurada";
    $("mission-title").textContent = "Desafio em preparação";
    $("mission-description").textContent = "As 13 missões estão programadas.";
    $("countdown").textContent = "--:--";
    $("timer-label").textContent = "DATA A CONFIGURAR";
    return;
  }

  const start = new Date(`${EVENT_DATE}T${START_TIME}:00-03:00`);
  const now = new Date();
  const elapsed = Math.floor((now - start) / 60000);
  const activeIndex = Math.floor(elapsed / INTERVAL_MINUTES);

  if (elapsed < 0) {
    $("event-status").textContent = `O desafio começa às ${START_TIME.replace(":", "h")}`;
    $("mission-title").textContent = "Aguardando início";
    $("mission-description").textContent = "Prepare sua câmera. A primeira missão será liberada às 20h30.";
    $("mission-time").textContent = schedule[0].time;
    $("timer-label").textContent = "O DESAFIO COMEÇA EM";
    $("progress-bar").style.width = "0%";

    const diff = Math.max(0, Math.floor((start - now) / 1000));
    $("countdown").textContent =
      `${pad(Math.floor(diff / 60))}:${pad(diff % 60)}`;

    document.querySelectorAll(".mission-item").forEach(item =>
      item.classList.remove("active")
    );
    return;
  }

  if (elapsed >= TOTAL_MISSIONS * INTERVAL_MINUTES) {
    $("event-status").textContent = "Desafio encerrado";
    $("mission-title").textContent = "Obrigado por participar!";
    $("mission-description").textContent = "A noite terminou, mas as memórias ficam.";
    $("countdown").textContent = "00:00";
    $("timer-label").textContent = "DESAFIO FINALIZADO";
    $("progress-bar").style.width = "100%";
    $("mission-number").innerHTML = `${pad(TOTAL_MISSIONS)}<small>/ 13</small>`;
    $("mission-time").textContent = schedule[TOTAL_MISSIONS - 1].time;

    document.querySelectorAll(".mission-item").forEach(item =>
      item.classList.remove("active")
    );
    return;
  }

  const mission = schedule[activeIndex];

  $("event-status").textContent =
    activeIndex === TOTAL_MISSIONS - 1
      ? "Missão final • encerramento"
      : "Desafio em andamento";

  $("mission-title").textContent =
    `${pad(mission.number)}. ${mission.title}`;

  $("mission-description").textContent = mission.description;
  $("mission-number").innerHTML =
    `${pad(mission.number)}<small>/ 13</small>`;

  $("mission-time").textContent = mission.time;

  const next = new Date(
    start.getTime() + (activeIndex + 1) * INTERVAL_MINUTES * 60000
  );

  const diff = Math.max(0, Math.floor((next - now) / 1000));

  $("countdown").textContent =
    `${pad(Math.floor(diff / 60))}:${pad(diff % 60)}`;

  $("timer-label").textContent =
    activeIndex === TOTAL_MISSIONS - 1
      ? "ENCERRAMENTO EM"
      : "PRÓXIMA MISSÃO EM";

  const progress =
    ((elapsed % INTERVAL_MINUTES) / INTERVAL_MINUTES) * 100;

  $("progress-bar").style.width = `${progress}%`;

  document.querySelectorAll(".mission-item").forEach(item =>
    item.classList.remove("active")
  );

  $(`mission-${mission.number}`)?.classList.add("active");
}

updateClock();
setInterval(updateClock, 1000);

// SELEÇÃO DA FOTO

$("photo-file").addEventListener("change", event => {
  const file = event.target.files[0];

  $("file-name").textContent =
    file?.name || "JPG, PNG ou WEBP • até 10 MB";
});

// GALERIA AUTOMÁTICA

async function loadGallery() {
  const gallery = $("gallery");
  const counter = $("photo-count");

  try {
    const client = await getSupabase();

    const { data, error } = await client
      .from("photos")
      .select("id, storage_path, challenge_number, created_at")
      .eq("status", "approved")
      .order("created_at", { ascending: false })
      .limit(100);

    if (error) throw error;

    gallery.replaceChildren();

    counter.textContent =
      `${data.length} ${data.length === 1 ? "foto" : "fotos"}`;

    if (!data.length) {
      const empty = document.createElement("div");
      empty.className = "empty-state";
      empty.textContent = "As fotos da nossa noite aparecerão aqui. ✨";
      gallery.appendChild(empty);
      return;
    }

    data.forEach(photo => {
      const card = document.createElement("article");
      card.className = "photo-card";

      const image = document.createElement("img");
      const { data: publicData } = client.storage
        .from("approved-photos")
        .getPublicUrl(photo.storage_path);

      image.src = publicData.publicUrl;
      image.alt = `Foto da missão ${photo.challenge_number || ""}`;
      image.loading = "lazy";

      const caption = document.createElement("p");
      caption.textContent =
        `Missão ${photo.challenge_number || "—"}`;

      card.appendChild(image);
      card.appendChild(caption);
      gallery.appendChild(card);
    });

  } catch (error) {
    console.error("Erro ao carregar galeria:", error);
    gallery.textContent = "Não foi possível carregar a galeria agora.";
  }
}

// ENVIO DA FOTO

$("upload-form").addEventListener("submit", async event => {
  event.preventDefault();

  const file = $("photo-file").files[0];
  const feedback = $("upload-feedback");
  const button = $("send-button");

  if (!file) {
    feedback.textContent = "Escolha uma foto antes de enviar.";
    return;
  }

  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
    feedback.textContent = "Envie uma imagem JPG, PNG ou WEBP.";
    return;
  }

  if (file.size > 10 * 1024 * 1024) {
    feedback.textContent = "A foto ultrapassa o limite de 10 MB.";
    return;
  }

  button.disabled = true;
  feedback.textContent = "Enviando sua foto...";

  let path = null;

  try {
    const client = await getSupabase();

    const extension = file.type === "image/jpeg"
      ? "jpg"
      : file.type === "image/png"
        ? "png"
        : "webp";

    path = `${crypto.randomUUID()}.${extension}`;

    const { error: uploadError } = await client.storage
      .from("approved-photos")
      .upload(path, file, {
        contentType: file.type,
        upsert: false
      });

    if (uploadError) throw uploadError;

    const start = new Date(`${EVENT_DATE}T${START_TIME}:00-03:00`);
    const elapsed = Math.floor((Date.now() - start.getTime()) / 60000);

    const challengeNumber = Math.max(
      1,
      Math.min(
        TOTAL_MISSIONS,
        Math.floor(elapsed / INTERVAL_MINUTES) + 1
      )
    );

    const { error: databaseError } = await client
      .from("photos")
      .insert({
        storage_path: path,
        challenge_number: challengeNumber,
        status: "approved"
      });

    if (databaseError) {
      await client.storage.from("approved-photos").remove([path]);
      throw databaseError;
    }

    feedback.textContent =
      "Foto enviada! Ela já está na Galeria Carretta 💙";

    $("upload-form").reset();
    $("file-name").textContent = "JPG, PNG ou WEBP • até 10 MB";

    await loadGallery();

  } catch (error) {
    console.error("Erro no envio:", error);
    feedback.textContent =
      `Não foi possível enviar: ${error.message || "verifique a conexão"}`;
  } finally {
    button.disabled = false;
  }
});

// CARREGAMENTO INICIAL E ATUALIZAÇÃO AUTOMÁTICA

loadGallery();
setInterval(loadGallery, 10000);
