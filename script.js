// --- IndexedDB Setup ---
// Waffenlizenz DB
let dbWeapon;
let requestWeapon = indexedDB.open("VMC_Weapon_DB", 2);

requestWeapon.onupgradeneeded = function(e){
    dbWeapon = e.target.result;
    if(!dbWeapon.objectStoreNames.contains("weapons")){
        let store = dbWeapon.createObjectStore("weapons", {keyPath:"id", autoIncrement:true});
        store.createIndex("name","name",{unique:false});
    } else {
        let store = e.target.transaction.objectStore("weapons");
        if(!store.indexNames.contains("name")) store.createIndex("name","name",{unique:false});
    }
};

requestWeapon.onsuccess = function(e){
    dbWeapon = e.target.result;
};

// Anwalt-Lizenz DB
let dbLaw;
let requestLaw = indexedDB.open("VMC_Law_DB", 2);

requestLaw.onupgradeneeded = function(e){
    dbLaw = e.target.result;
    if(!dbLaw.objectStoreNames.contains("law")){
        let store = dbLaw.createObjectStore("law", {keyPath:"id", autoIncrement:true});
        store.createIndex("name","name",{unique:false});
    } else {
        let store = e.target.transaction.objectStore("law");
        if(!store.indexNames.contains("name")) store.createIndex("name","name",{unique:false});
    }
};

requestLaw.onsuccess = function(e){
    dbLaw = e.target.result;
};

// --- Modal Funktionen ---
function openWeaponForm(){ 
    document.getElementById("weapon-form").style.display="flex"; 
}
function closeWeaponForm(){ 
    document.getElementById("weapon-form").style.display="none"; 
}

function openLawForm(){ 
    document.getElementById("law-form").style.display="flex"; 
}
function closeLawForm(){ 
    document.getElementById("law-form").style.display="none"; 
}

// --- Waffenlizenz speichern ---
function addWeaponEntry(){
    const name = document.getElementById("weapon-name").value.trim();
    const birthday = document.getElementById("weapon-birthday").value;
    const phone = document.getElementById("weapon-phone").value.trim();
    const status = document.getElementById("weapon-status").value;
    const expiry = document.getElementById("weapon-expiry").value;

    if(!name || !birthday || !phone || !expiry){
        alert("Bitte alle Felder ausfüllen!");
        return;
    }

    let tx = dbWeapon.transaction("weapons","readwrite");
    let store = tx.objectStore("weapons");
    store.add({name,birthday,phone,status,expiry});

    tx.oncomplete = function(){
        closeWeaponForm();
        document.getElementById("weapon-name").value="";
        document.getElementById("weapon-birthday").value="";
        document.getElementById("weapon-phone").value="";
        document.getElementById("weapon-status").value="bestanden";
        document.getElementById("weapon-expiry").value="";
        console.log("Waffenschein gespeichert!");
    }
}

// --- Anwalt-Lizenz speichern ---
function addLawEntry(){
    const name = document.getElementById("law-name").value.trim();
    const birthday = document.getElementById("law-birthday").value;
    const phone = document.getElementById("law-phone").value.trim();
    const status = document.getElementById("law-status").value;
    const expiry = document.getElementById("law-expiry").value;

    if(!name || !birthday || !phone || !expiry){
        alert("Bitte alle Felder ausfüllen!");
        return;
    }

    let tx = dbLaw.transaction("law","readwrite");
    let store = tx.objectStore("law");
    store.add({name,birthday,phone,status,expiry});

    tx.oncomplete = function(){
        closeLawForm();
        document.getElementById("law-name").value="";
        document.getElementById("law-birthday").value="";
        document.getElementById("law-phone").value="";
        document.getElementById("law-status").value="bestanden";
        document.getElementById("law-expiry").value="";
        console.log("Anwalt-Lizenz gespeichert!");
    }
}

// --- Optional: Daten laden für abfragen.html ---
function loadEntries(storeName, callback){
    let db = storeName === "weapons" ? dbWeapon : dbLaw;
    let tx = db.transaction(storeName,"readonly");
    let store = tx.objectStore(storeName);
    let results = [];

    store.openCursor().onsuccess = function(e){
        let cursor = e.target.result;
        if(cursor){
            results.push(cursor.value);
            cursor.continue();
        } else {
            callback(results);
        }
    }
}

function checkTodayExpiries() {
    const today = new Date().toISOString().split('T')[0]; // aktuelles Datum YYYY-MM-DD
    const alertsList = document.getElementById("alerts-list");
    alertsList.innerHTML = "";

    // Waffenlizenz prüfen
    let txWeapon = dbWeapon.transaction("weapons", "readonly");
    let storeWeapon = txWeapon.objectStore("weapons");
    storeWeapon.openCursor().onsuccess = function(e){
        let cursor = e.target.result;
        if(cursor){
            const entry = cursor.value;
            const li = document.createElement("li");

            if(entry.expiry < today){
                li.textContent = `Waffenlizenz ${entry.name} abgelaufen am ${entry.expiry}`;
                li.style.color = "red";
            } else if(entry.expiry === today){
                li.textContent = `Waffenlizenz ${entry.name} läuft heute ab!`;
                li.style.color = "orange";
            } else {
                li.textContent = `Waffenlizenz ${entry.name} gültig bis ${entry.expiry}`;
                li.style.color = "green";
            }

            alertsList.appendChild(li);
            cursor.continue();
        }
    };

    // Anwalt-Lizenz prüfen
    let txLaw = dbLaw.transaction("law", "readonly");
    let storeLaw = txLaw.objectStore("law");
    storeLaw.openCursor().onsuccess = function(e){
        let cursor = e.target.result;
        if(cursor){
            const entry = cursor.value;
            const li = document.createElement("li");

            if(entry.expiry < today){
                li.textContent = `Anwalt-Lizenz ${entry.name} abgelaufen am ${entry.expiry}`;
                li.style.color = "red";
            } else if(entry.expiry === today){
                li.textContent = `Anwalt-Lizenz ${entry.name} läuft heute ab!`;
                li.style.color = "orange";
            } else {
                li.textContent = `Anwalt-Lizenz ${entry.name} gültig bis ${entry.expiry}`;
                li.style.color = "green";
            }

            alertsList.appendChild(li);
            cursor.continue();
        }
    };
}

// Prüfen sobald DB geladen ist
requestWeapon.onsuccess = function(e){
    dbWeapon = e.target.result;
    checkTodayExpiries();
};
requestLaw.onsuccess = function(e){
    dbLaw = e.target.result;
    checkTodayExpiries();
};

// --- Termine für heute auf Dashboard anzeigen ---
function showTodayAppointments() {
    let dbRequest = indexedDB.open("VMC_Appointments_DB", 1);
    dbRequest.onsuccess = function(e) {
        let db = e.target.result;
        let tx = db.transaction("appointments", "readonly");
        let store = tx.objectStore("appointments");
        let index = store.index("date");

        const today = new Date().toISOString().split("T")[0];
        const range = IDBKeyRange.only(today);

        let appointmentsToday = [];

        index.openCursor(range).onsuccess = function(e){
            let cursor = e.target.result;
            if(cursor){
                appointmentsToday.push(cursor.value);
                cursor.continue();
            } else {
                displayTodayAppointments(appointmentsToday);
            }
        };
    }
}

// --- Anzeigen im Dashboard ---
function displayTodayAppointments(list){
    let container = document.getElementById("today-appointments");
    if(!container){
        container = document.createElement("div");
        container.id = "today-appointments";
        container.style.maxWidth = "600px";
        container.style.margin = "20px auto";
        container.style.padding = "15px";
        container.style.backgroundColor = "#fff";
        container.style.borderRadius = "12px";
        container.style.boxShadow = "0 4px 8px rgba(0,0,0,0.1)";
        document.querySelector("main").prepend(container);
    }
    container.innerHTML = "<h3>Heutige Termine</h3>";

    if(list.length === 0){
        container.innerHTML += "<p>Keine Termine für heute.</p>";
        return;
    }

    list.forEach(app => {
        const div = document.createElement("div");
        div.textContent = `${app.time} - ${app.name} (${app.type})`;
        div.style.padding = "4px 0";
        container.appendChild(div);
    });
}

// --- Dashboard laden ---
window.addEventListener("load", function(){
    showTodayAppointments();
});

// --- Anzeigen im Dashboard mit Löschen-Button ---
function displayTodayAppointments(list){
    let container = document.getElementById("today-appointments");
    if(!container){
        container = document.createElement("div");
        container.id = "today-appointments";
        container.style.maxWidth = "600px";
        container.style.margin = "20px auto";
        container.style.padding = "15px";
        container.style.backgroundColor = "#fff";
        container.style.borderRadius = "12px";
        container.style.boxShadow = "0 4px 8px rgba(0,0,0,0.1)";
        document.querySelector("main").prepend(container);
    }
    container.innerHTML = "<h3>Heutige Termine</h3>";

    if(list.length === 0){
        container.innerHTML += "<p>Keine Termine für heute.</p>";
        return;
    }

    list.forEach(app => {
        const div = document.createElement("div");
        div.style.display = "flex";
        div.style.justifyContent = "space-between";
        div.style.alignItems = "center";
        div.style.padding = "4px 0";

        const text = document.createElement("span");
        text.textContent = `${app.time} - ${app.name} (${app.type})`;

        const delBtn = document.createElement("button");
        delBtn.textContent = "Löschen";
        delBtn.style.padding = "2px 6px";
        delBtn.style.fontSize = "12px";
        delBtn.style.borderRadius = "4px";
        delBtn.style.backgroundColor = "#c0392b";
        delBtn.style.color = "#fff";
        delBtn.style.border = "none";
        delBtn.style.cursor = "pointer";

        delBtn.onclick = function() {
            deleteAppointment(app.id);
        };

        div.appendChild(text);
        div.appendChild(delBtn);
        container.appendChild(div);
    });
}

// --- Termin löschen ---
function deleteAppointment(id){
    let dbRequest = indexedDB.open("VMC_Appointments_DB", 1);
    dbRequest.onsuccess = function(e){
        let db = e.target.result;
        let tx = db.transaction("appointments","readwrite");
        let store = tx.objectStore("appointments");
        store.delete(id);

        tx.oncomplete = function(){
            console.log("Termin gelöscht: " + id);
            showTodayAppointments(); // Anzeige aktualisieren
        };
    }
}

// --- Chat Setup ---
let chatDB;
let requestChat = indexedDB.open("VMC_CityHall_Chat_DB", 1);

requestChat.onupgradeneeded = function(e){
    chatDB = e.target.result;
    if(!chatDB.objectStoreNames.contains("messages")){
        let store = chatDB.createObjectStore("messages", {keyPath:"id", autoIncrement:true});
        store.createIndex("time","time",{unique:false});
    }
};

requestChat.onsuccess = function(e){
    chatDB = e.target.result;
    loadChatMessages();
};

// --- Nachricht senden ---
function sendMessage(){
    const input = document.getElementById("chat-input");
    const important = document.getElementById("chat-important").checked;
    const message = input.value.trim();
    if(!message) return;

    const msgObj = {
        text: message,
        important: important,
        time: new Date().toISOString(),
        sender: window.location.href.includes("vmc") ? "VMC" : "CityHall"
    };

    let tx = chatDB.transaction("messages","readwrite");
    let store = tx.objectStore("messages");
    store.add(msgObj);

    tx.oncomplete = function(){
        input.value = "";
        document.getElementById("chat-important").checked = false;
        loadChatMessages();
    }
}

// --- Chat laden ---
function loadChatMessages(){
    let tx = chatDB.transaction("messages","readonly");
    let store = tx.objectStore("messages");
    let messagesDiv = document.getElementById("chat-messages");
    messagesDiv.innerHTML = "";

    store.openCursor().onsuccess = function(e){
        let cursor = e.target.result;
        if(cursor){
            const msg = cursor.value;
            const msgDiv = document.createElement("div");
            msgDiv.textContent = `[${msg.sender}] ${msg.text} (${new Date(msg.time).toLocaleTimeString()})`;
            msgDiv.style.padding = "4px";
            msgDiv.style.marginBottom = "4px";
            if(msg.important){
                msgDiv.style.backgroundColor = "#f39c12"; // orange für wichtige Nachricht
                msgDiv.style.color = "#fff";
                msgDiv.style.fontWeight = "bold";
            } else {
                msgDiv.style.backgroundColor = msg.sender==="VMC" ? "#d0f0fd" : "#e0ffd8";
            }
            msgDiv.style.borderRadius = "4px";
            messagesDiv.appendChild(msgDiv);
            cursor.continue();
        }
        messagesDiv.scrollTop = messagesDiv.scrollHeight;
    };
}

// --- Chat alle 5 Sekunden automatisch aktualisieren ---
setInterval(loadChatMessages, 5000);

function downloadPatientPDF() {
    const element = document.getElementById("patientenakte");
    if (!element) {
        alert("Fehler: Patientenakte nicht gefunden!");
        return;
    }

    const { jsPDF } = window.jspdf;
    const pdf = new jsPDF({
        orientation: "p",  // Portrait
        unit: "mm",
        format: "a4"
    });

    // Textinhalt erfassen
    const text = element.innerText || element.textContent;
    const pageWidth = pdf.internal.pageSize.getWidth();
    const margin = 10;

    // Text automatisch umbrechen und an Seitengröße anpassen
    const wrappedText = pdf.splitTextToSize(text, pageWidth - margin * 2);

    // Schriftgröße dynamisch anpassen, wenn Text zu lang ist
    let fontSize = 12;
    pdf.setFont("Helvetica", "normal");
    pdf.setFontSize(fontSize);

    const lineHeight = fontSize * 0.6;
    const maxLines = Math.floor((297 - margin * 2) / lineHeight);

    if (wrappedText.length > maxLines) {
        fontSize = Math.max(8, Math.floor((maxLines / wrappedText.length) * 12));
        pdf.setFontSize(fontSize);
    }

    // Text auf eine Seite schreiben
    pdf.text(wrappedText, margin, margin + 10);

    pdf.save("Patientenakte.pdf");
}

