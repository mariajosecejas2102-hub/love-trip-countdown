const ADMIN_ID = "810f7535-446a-43d6-a0e5-e1d62f119c8c";

const adminApp = document.getElementById("admin-app");
const statusMessage = document.getElementById("admin-status");

let settingsId = null;

// INITIALIZE ADMIN

async function initializeAdmin() {

    const { data, error } =
        await supabaseClient.auth.getUser();

    if (error || !data.user) {
        window.location.replace("login.html");
        return;
    }

    if (data.user.id !== ADMIN_ID) {
        window.location.replace("index.html");
        return;
    }

    adminApp.hidden = false;

    await loadSettings();
    await loadSentNotes();
}

// STATUS MESSAGES

function showStatus(message, isError = false) {

    statusMessage.textContent = message;

    statusMessage.style.color =
        isError ? "#B76B73" : "#75896C";
}

// SEND LOVE NOTE

document.getElementById("note-form")
    .addEventListener("submit", async function (event) {

        event.preventDefault();

        const input = document.getElementById("new-note");
        const message = input.value.trim();

        if (!message) {
            return;
        }

        const button = event.currentTarget
            .querySelector("button");

        button.disabled = true;

        try {

            const { error } = await supabaseClient
                .from("notes")
                .insert({
                    message: message
                });

            if (error) {
                throw error;
            }

            input.value = "";

            showStatus("Little note sent with love! ♡");

            await loadSentNotes();

        } catch (error) {

            console.error(error);
            showStatus("Could not send the note.", true);

        } finally {

            button.disabled = false;
        }
    });

// CONVERT DATE TO LOCAL FORMAT

function toLocalDateTime(value) {

    const date = new Date(value);

    const localDate = new Date(
        date.getTime() -
        date.getTimezoneOffset() * 60000
    );

    return localDate.toISOString().slice(0, 16);
}

// LOAD COUNTDOWN SETTINGS

async function loadSettings() {

    const { data, error } = await supabaseClient
        .from("settings")
        .select("id, start_date, target_date")
        .order("id")
        .limit(1)
        .maybeSingle();

    if (error || !data) {

        console.error(error);
        showStatus("Could not load our dates.", true);
        return;
    }

    settingsId = data.id;

    document.getElementById("start-date").value =
        toLocalDateTime(data.start_date);

    document.getElementById("target-date").value =
        toLocalDateTime(data.target_date);
}

// UPDATE COUNTDOWN SETTINGS

document.getElementById("dates-form")
    .addEventListener("submit", async function (event) {

        event.preventDefault();

        if (settingsId === null) {
            showStatus("Our dates are unavailable.", true);
            return;
        }

        const startDate = new Date(
            document.getElementById("start-date").value
        );

        const targetDate = new Date(
            document.getElementById("target-date").value
        );

        if (!Number.isFinite(startDate.getTime()) ||
            !Number.isFinite(targetDate.getTime()) ||
            targetDate <= startDate) {

            showStatus("Please check the dates!", true);
            return;
        }

        const { data, error } = await supabaseClient
            .from("settings")
            .update({
                start_date: startDate.toISOString(),
                target_date: targetDate.toISOString()
            })
            .eq("id", settingsId)
            .select("id")
            .single();

        if (error || !data) {

            console.error(error);
            showStatus("Could not save the dates.", true);
            return;
        }

        showStatus("Our next adventure is set! ♡");
    });

// LOAD SENT NOTES

async function loadSentNotes() {

    const { data, error } = await supabaseClient
        .from("notes")
        .select("id, message, created_at, is_read, read_at")
        .order("created_at", { ascending: false });

    if (error) {

        console.error(error);
        showStatus("Could not load the notes.", true);
        return;
    }

    const list = document.getElementById("notes-list");

    list.replaceChildren();

    if (data.length === 0) {

        list.textContent = "No little notes yet...";
        return;
    }

    data.forEach(function (note) {

        const item = document.createElement("article");
        item.className = "sent-note";

        const message = document.createElement("p");
        message.className = "sent-message";
        message.textContent = note.message;

        const date = document.createElement("p");
        date.className = "sent-date";

        date.textContent = new Date(
            note.created_at
        ).toLocaleString();

        const readStatus = document.createElement("p");

        readStatus.className = note.is_read
            ? "note-read"
            : "note-unread";

        readStatus.textContent = note.is_read
            ? "opened ♡"
            : "not opened yet";

        if (note.is_read && note.read_at) {

            readStatus.title = new Date(
                note.read_at
            ).toLocaleString();
        }

        const deleteButton = document.createElement("button");

        deleteButton.className = "delete-note";
        deleteButton.textContent = "delete";

        deleteButton.addEventListener("click", function () {

            deleteNote(note.id);

        });

        item.append(
            message,
            date,
            readStatus,
            deleteButton
        );

        list.appendChild(item);
    });
}

// DELETE NOTE

async function deleteNote(id) {

    const confirmed = window.confirm(
        "Delete this little note?"
    );

    if (!confirmed) {
        return;
    }

    const { data, error } = await supabaseClient
        .from("notes")
        .delete()
        .eq("id", id)
        .select("id")
        .single();

    if (error || !data) {

        console.error(error);
        showStatus("Could not delete the note.", true);
        return;
    }

    showStatus("Note deleted.");

    await loadSentNotes();
}

// INITIALIZE

initializeAdmin();

