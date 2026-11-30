
const ADMIN_ID = "810f7535-446a-43d6-a0e5-e1d62f119c8c";

const app = document.getElementById("app");
const envelope = document.getElementById("envelope");
const loveNote = document.getElementById("love-note");
const noteSection = document.getElementById("note-section");
const appError = document.getElementById("app-error");

let currentUser = null;
let currentNote = null;
let startDate;
let targetDate;

// INITIALIZE APP

async function initializeApp() {

    const { data, error } =
        await supabaseClient.auth.getUser();

    if (error || !data.user) {
        window.location.replace("login.html");
        return;
    }

    currentUser = data.user;
    document.getElementById("archive-section").hidden =
    currentUser.id === ADMIN_ID;
document.getElementById("admin-link").hidden =
    currentUser.id !== ADMIN_ID;
    // Comprobar que hay una sesión válida
    app.hidden = false;

    await loadDates();
    await loadNote();
}

// LOAD COUNTDOWN DATES

async function loadDates() {

    const { data, error } = await supabaseClient
        .from("settings")
        .select("start_date, target_date")
        .order("id")
        .limit(1)
        .maybeSingle();

    if (error || !data) {
        console.error(error);
        appError.textContent = "Could not load our dates.";
        return;
    }

    startDate = new Date(data.start_date).getTime();
    targetDate = new Date(data.target_date).getTime();

    if (!Number.isFinite(startDate) ||
        !Number.isFinite(targetDate) ||
        targetDate <= startDate) {
        appError.textContent = "Please check our dates.";
        return;
    }

    updateCountdown();

    setInterval(updateCountdown, 1000);
}

// COUNTDOWN

function updateCountdown() {

    const now = Date.now();

    const distance = Math.max(0, targetDate - now);

    const days = Math.floor(distance / 86400000);

    const hours = Math.floor(
        (distance / 3600000) % 24
    );

    const minutes = Math.floor(
        (distance / 60000) % 60
    );

    const seconds = Math.floor(
        (distance / 1000) % 60
    );

    document.getElementById("days").textContent =
        String(days).padStart(2, "0");

    document.getElementById("hours").textContent =
        String(hours).padStart(2, "0");

    document.getElementById("minutes").textContent =
        String(minutes).padStart(2, "0");

    document.getElementById("seconds").textContent =
        String(seconds).padStart(2, "0");

    const totalTime = targetDate - startDate;
    const elapsedTime = now - startDate;

    const progress = Math.min(
        100,
        Math.max(0, (elapsedTime / totalTime) * 100)
    );

    document.getElementById("progress").style.width =
        progress + "%";

        document.getElementById("message").textContent =
        distance === 0
            ? "FINALLY TOGETHER AGAIN I'LL KISS YOU SM ♡"
            : "a little closer every day ♡";

    const catsImage =
        document.getElementById("countdown-cats");

    const countdownTitle =
        document.getElementById("countdown-title");

    if (distance === 0) {

        catsImage.src = "assets/images/cats-together.png";
        catsImage.alt = "hugging";

        countdownTitle.textContent =
            "FINALLY TOGETHER AGAIN I'LL KISS YOU SM ♡";

    } else {

        catsImage.src = "assets/images/cats.png";
        catsImage.alt = "Our little cats";

        countdownTitle.textContent =
            "until our next love trip :p";
    }
}
// LOAD LOVE NOTE

async function loadNote() {

    // La administradora no recibe sus propias cartas
    if (currentUser.id === ADMIN_ID) {
        noteSection.hidden = true;
        return;
    }

    const { data, error } = await supabaseClient
        .from("notes")
        .select("id, message")
        .eq("is_read", false)
        .order("created_at", { ascending: true })
        .limit(1)
        .maybeSingle();

    if (error) {
        console.error(error);
        appError.textContent = "Could not load love notes.";
        return;
    }

    if (!data) {
        noteSection.hidden = true;
        return;
    }

    currentNote = data;

    document.getElementById("note-message").textContent =
        currentNote.message;

    noteSection.hidden = false;
}

// OPEN LOVE NOTE

envelope.addEventListener("click", async function () {

    if (!currentNote) {
        return;
    }

    loveNote.hidden = !loveNote.hidden;

    envelope.setAttribute(
        "aria-expanded",
        String(!loveNote.hidden)
    );

    document.querySelector(".note-hint").textContent =
        loveNote.hidden
            ? "click to open ♡"
            : "click to close ♡";

    if (!loveNote.hidden) {

        const { error } = await supabaseClient
            .from("notes")
            .update({
                is_read: true,
                read_at: new Date().toISOString()
            })
            .eq("id", currentNote.id)
            .eq("is_read", false);

        if (error) {
            console.error(error);
            appError.textContent =
                "Could not mark the note as read.";
        }
    }
});

// LOG OUT

document.getElementById("logout-button")
    .addEventListener("click", async function () {

        await supabaseClient.auth.signOut({
            scope: "local"
        });

        window.location.replace("login.html");
    });

// INITIALIZE

initializeApp();
const archiveSection =
    document.getElementById("archive-section");

const archiveButton =
    document.getElementById("archive-button");

const archiveList =
    document.getElementById("archive-list");

async function loadArchive() {

    const { data, error } = await supabaseClient
        .from("notes")
        .select("id, message, created_at")
        .eq("is_read", true)
        .order("created_at", { ascending: false });

    if (error) {
        archiveList.textContent =
            "Could not load our little letters.";
        return;
    }

    archiveList.replaceChildren();

    if (data.length === 0) {
        archiveList.textContent =
            "No little memories yet...";
        return;
    }

    data.forEach(function (note) {

        const letter = document.createElement("details");
        letter.className = "archived-letter";

        const title = document.createElement("summary");

        title.textContent = "♡ " +
            new Date(note.created_at).toLocaleDateString(
                "en-GB",
                {
                    day: "numeric",
                    month: "long",
                    year: "numeric"
                }
            );

        const message = document.createElement("p");
        message.textContent = note.message;

        letter.append(title, message);
        archiveList.appendChild(letter);
    });
}

archiveButton.addEventListener("click", async function () {

    archiveList.hidden = !archiveList.hidden;

    archiveButton.setAttribute(
        "aria-expanded",
        String(!archiveList.hidden)
    );

    if (!archiveList.hidden) {
        await loadArchive();
    }
    
});