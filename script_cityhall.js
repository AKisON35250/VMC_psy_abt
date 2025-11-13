// --- IndexedDB Setup für Chat zwischen VMC und CityHall ---
let chatDB;
let requestChat = indexedDB.open("VMC_CityHall_Chat_DB", 1);

requestChat.onupgradeneeded = function(e) {
    chatDB = e.target.result;
    if(!chatDB.objectStoreNames.contains("messages")) {
        let store = chatDB.createObjectStore("messages", { keyPath: "id", autoIncrement: true });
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
    if(!message) return;

    // Sender explizit für CityHall
    const msgObj = {
        text: message,
        important: important,
        time: new Date().toISOString(),
        sender: "CityHall"
    };

    let tx = chatDB.transaction("messages", "readwrite");
    let store = tx.objectStore("messages");
    store.add(msgObj);

    tx.oncomplete = function() {
        input.value = "";
        document.getElementById("chat-important").checked = false;
        loadChatMessages();
    }
}

// --- Nachricht löschen ---
function deleteMessage(id) {
    let tx = chatDB.transaction("messages", "readwrite");
    let store = tx.objectStore("messages");
    store.delete(id);

    tx.oncomplete = function() {
        loadChatMessages();
    }
}

// --- Chat laden ---
function loadChatMessages() {
    let tx = chatDB.transaction("messages", "readonly");
    let store = tx.objectStore("messages");
    let messagesDiv = document.getElementById("chat-messages");
    messagesDiv.innerHTML = "";

    store.openCursor().onsuccess = function(e) {
        let cursor = e.target.result;
        if(cursor) {
            const msg = cursor.value;
            const msgDiv = document.createElement("div");
            msgDiv.style.padding = "4px";
            msgDiv.style.marginBottom = "4px";
            msgDiv.style.borderRadius = "4px";
            msgDiv.style.position = "relative";

            // Farben nach Sender und Wichtigkeit
            if(msg.important) {
                msgDiv.style.backgroundColor = "#f39c12"; // orange
                msgDiv.style.color = "#fff";
                msgDiv.style.fontWeight = "bold";
            } else {
                msgDiv.style.backgroundColor = msg.sender === "CityHall" ? "#d0f0fd" : "#e0ffd8";
            }

            msgDiv.textContent = `[${msg.sender}] ${msg.text} (${new Date(msg.time).toLocaleTimeString()})`;

            // Löschen-Button für CityHall-Nachrichten
            if(msg.sender === "CityHall") {
                const delBtn = document.createElement("button");
                delBtn.textContent = "X";
                delBtn.style.position = "absolute";
                delBtn.style.right = "4px";
                delBtn.style.top = "4px";
                delBtn.style.background = "#c0392b";
                delBtn.style.color = "#fff";
                delBtn.style.border = "none";
                delBtn.style.borderRadius = "4px";
                delBtn.style.cursor = "pointer";
                delBtn.style.padding = "2px 6px";
                delBtn.onclick = function() { deleteMessage(msg.id); };
                msgDiv.appendChild(delBtn);
            }

            messagesDiv.appendChild(msgDiv);
            cursor.continue();
        }
        messagesDiv.scrollTop = messagesDiv.scrollHeight;
    };
}

// --- Chat alle 5 Sekunden aktualisieren ---
setInterval(loadChatMessages, 5000);
