// --- IndexedDB öffnen ---
let dbWeapon, dbLaw;
let requestWeapon = indexedDB.open("VMC_Weapon_DB", 2);
let requestLaw = indexedDB.open("VMC_Law_DB", 2);

requestWeapon.onsuccess = (e) => {
    dbWeapon = e.target.result;
    loadAllEntries();
};

requestLaw.onsuccess = (e) => {
    dbLaw = e.target.result;
    loadAllEntries();
};

// --- Alle Einträge laden ---
function loadAllEntries() {
    if (!dbWeapon || !dbLaw) return;

    const tbody = document.querySelector("#query-entries-list tbody");
    tbody.innerHTML = "";

    // Waffenlizenz anzeigen
    loadFromStore(dbWeapon, "weapons", "Waffenlizenz", tbody);
    // Anwalt-Lizenz anzeigen
    loadFromStore(dbLaw, "law", "Anwalt-Lizenz", tbody);
}

// --- Lizenzdaten abrufen und darstellen ---
function loadFromStore(db, storeName, licenseType, tbody) {
    let tx = db.transaction(storeName, "readonly");
    let store = tx.objectStore(storeName);

    store.openCursor().onsuccess = (e) => {
        let cursor = e.target.result;
        if (cursor) {
            let entry = cursor.value;
            let row = document.createElement("tr");

            // Ablaufdatum prüfen
            let expiryDisplay = "-";
            let expiryClass = "";

            if (entry.expiry && entry.expiry.trim() !== "") {
                const today = new Date();
                const expiryDate = new Date(entry.expiry);

                if (expiryDate < today) {
                    expiryDisplay = `${entry.expiry} (abgelaufen)`;
                    expiryClass = "status-abgelaufen";
                } else {
                    expiryDisplay = `${entry.expiry} (gültig)`;
                    expiryClass = "status-gueltig";
                }
            }

            // Tabellenzeile einfügen
            row.innerHTML = `
                <td>${entry.name}</td>
                <td>${licenseType}</td>
                <td class="${entry.status === 'bestanden' ? 'status-bestanden' : 'status-nicht-bestanden'}">
                    ${entry.status}
                </td>
                <td class="${expiryClass}">${expiryDisplay}</td>
                <td>${entry.birthday}</td>
                <td>${entry.phone}</td>
                <td>
                    <button onclick="deleteEntry('${storeName}', ${entry.id})">Löschen</button>
                </td>
            `;

            tbody.appendChild(row);
            cursor.continue();
        }
    };
}

// --- Lizenz löschen ---
function deleteEntry(storeName, id) {
    let db = storeName === "weapons" ? dbWeapon : dbLaw;
    let tx = db.transaction(storeName, "readwrite");
    let store = tx.objectStore(storeName);
    store.delete(id);

    tx.oncomplete = () => {
        alert("Eintrag gelöscht!");
        loadAllEntries();
    };
}

// --- Suchfunktion ---
function filterQueryEntries() {
    const searchValue = document.getElementById("search-name-query").value.toLowerCase();
    const rows = document.querySelectorAll("#query-entries-list tbody tr");
    rows.forEach(row => {
        const name = row.cells[0].textContent.toLowerCase();
        row.style.display = name.includes(searchValue) ? "" : "none";
    });
}
