// --- IndexedDB Setup für Chat ---
let chatDB;
const requestChat = indexedDB.open("VMC_CityHall_Chat_DB", 1);

requestChat.onupgradeneeded = function(e) {
    chatDB = e.target.result;
    if (!chatDB.objectStoreNames.contains("messages")) {
        const store = chatDB.createObjectStore("messages", { keyPath: "id", autoIncrement: true });
        store.createIndex("time", "time", { unique: false });
    }
};

requestChat.onsuccess = function(e) {
    chatDB = e.target.result;
    loadChatMessages();
};

// --- Nachricht senden ---
function sendMessage() {
    const input = document.getElementById("chat-input");
    const important = document.getElementById("chat-important").checked;
    const message = input.value.trim();
    if (!message) return;

    const sender = window.location.href.includes("vmc") ? "VMC" : "CityHall";

    const msgObj = {
        text: message,
        important: important,
        time: new Date().toISOString(),
        sender: sender
    };

    const tx = chatDB.transaction("messages", "readwrite");
    const store = tx.objectStore("messages");
    store.add(msgObj);

    tx.oncomplete = function() {
        input.value = "";
        document.getElementById("chat-important").checked = false;
        loadChatMessages();
    };
}

// --- Nachrichten laden ---
function loadChatMessages() {
    const tx = chatDB.transaction("messages", "readonly");
    const store = tx.objectStore("messages");
    const messagesDiv = document.getElementById("chat-messages");
    messagesDiv.innerHTML = "";

    store.openCursor().onsuccess = function(e) {
        const cursor = e.target.result;
        if (cursor) {
            const msg = cursor.value;
            const msgDiv = document.createElement("div");
            msgDiv.textContent = `[${msg.sender}] ${msg.text} (${new Date(msg.time).toLocaleTimeString()})`;
            msgDiv.style.padding = "4px";
            msgDiv.style.marginBottom = "4px";
            msgDiv.style.borderRadius = "4px";

            // Styling nach Wichtigkeit
            if (msg.important) {
                msgDiv.style.backgroundColor = "#f39c12"; // orange
                msgDiv.style.color = "#fff";
                msgDiv.style.fontWeight = "bold";
            } else {
                msgDiv.style.backgroundColor = msg.sender === "VMC" ? "#d0f0fd" : "#e0ffd8";
            }

            // Löschbutton hinzufügen
            const delBtn = document.createElement("button");
            delBtn.textContent = "X";
            delBtn.style.marginLeft = "10px";
            delBtn.style.padding = "0 6px";
            delBtn.style.cursor = "pointer";
            delBtn.onclick = () => deleteMessage(msg.id);
            msgDiv.appendChild(delBtn);

            messagesDiv.appendChild(msgDiv);
            cursor.continue();
        }
        messagesDiv.scrollTop = messagesDiv.scrollHeight;
    };
}

// --- Nachricht löschen ---
function deleteMessage(id) {
    const tx = chatDB.transaction("messages", "readwrite");
    const store = tx.objectStore("messages");
    store.delete(id);
    tx.oncomplete = function() {
        loadChatMessages();
    };
}

// --- Automatisches Aktualisieren alle 3 Sekunden ---
setInterval(loadChatMessages, 3000);
