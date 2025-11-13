// --- IndexedDB Setup für Termine ---
let dbAppointments;
let requestApp = indexedDB.open("VMC_Appointments_DB", 1);

requestApp.onupgradeneeded = function(e){
    dbAppointments = e.target.result;
    if(!dbAppointments.objectStoreNames.contains("appointments")){
        let store = dbAppointments.createObjectStore("appointments", {keyPath:"id", autoIncrement:true});
        store.createIndex("date","date",{unique:false});
    }
};

requestApp.onsuccess = function(e){
    dbAppointments = e.target.result;
    renderCalendar();
};

// --- Termin eintragen ---
function addAppointment(){
    const name = document.getElementById("appointment-name").value.trim();
    const date = document.getElementById("appointment-date").value;
    const time = document.getElementById("appointment-time").value;
    const type = document.getElementById("appointment-type").value;

    if(!name || !date || !time){
        alert("Bitte alle Felder ausfüllen!");
        return;
    }

    let tx = dbAppointments.transaction("appointments","readwrite");
    let store = tx.objectStore("appointments");
    store.add({name,date,time,type});

    tx.oncomplete = function(){
        document.getElementById("appointment-form").reset();
        renderCalendar();
        console.log("Termin gespeichert!");
    };
}

// --- Kalender rendern ---
function renderCalendar(){
    const calendar = document.getElementById("calendar");
    calendar.innerHTML = "";

    const today = new Date();
    const firstDay = new Date(today.getFullYear(), today.getMonth(), 1);
    const lastDay = new Date(today.getFullYear(), today.getMonth()+1, 0);

    for(let d=1; d<=lastDay.getDate(); d++){
        const day = new Date(today.getFullYear(), today.getMonth(), d);
        const dayDiv = document.createElement("div");
        dayDiv.className = "calendar-day";
        if(d === today.getDate()) dayDiv.classList.add("today");
        dayDiv.innerHTML = `<strong>${d}.${today.getMonth()+1}</strong>`;

        // Termine für diesen Tag anzeigen
        let tx = dbAppointments.transaction("appointments","readonly");
        let store = tx.objectStore("appointments");
        let index = store.index("date");
        let range = IDBKeyRange.only(day.toISOString().split("T")[0]);

        index.openCursor(range).onsuccess = function(e){
            let cursor = e.target.result;
            if(cursor){
                const ev = document.createElement("div");
                ev.className = "event";
                ev.textContent = `${cursor.value.time} - ${cursor.value.name} (${cursor.value.type})`;
                dayDiv.appendChild(ev);
                cursor.continue();
            }
        };

        calendar.appendChild(dayDiv);
    }
}
