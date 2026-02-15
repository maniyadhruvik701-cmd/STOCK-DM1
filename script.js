// DOM Elements
const sign_in_btn = document.querySelector("#sign-in-btn");
const sign_up_btn = document.querySelector("#sign-up-btn");
const container = document.querySelector(".auth-container");
const signInForm = document.querySelector("#sign-in-form");
const signUpForm = document.querySelector("#sign-up-form");
const signinError = document.getElementById("signin-error");

// References for new sections
const dashboardSection = document.getElementById("dashboard-section");
const dataEntrySection = document.getElementById("data-entry-section");
const mainDashboard = document.getElementById("main-dashboard");
const authContainer = document.getElementById("auth-container");

// ================= FIREBASE CONFIG & INIT (COMPAT MODE) =================

// Your web app's Firebase configuration
const firebaseConfig = {
    apiKey: "AIzaSyBniwfHn-OwB0pq1BFVXbeTSHtdBQ1z-s0",
    authDomain: "stock-app-230a4.firebaseapp.com",
    databaseURL: "https://stock-app-230a4-default-rtdb.firebaseio.com",
    projectId: "stock-app-230a4",
    storageBucket: "stock-app-230a4.firebasestorage.app",
    messagingSenderId: "615033120100",
    appId: "1:615033120100:web:ff517d29bcba9c08650671",
    measurementId: "G-CMGQ6HQ7EQ"
};

let dbRef = null;
let isFirebaseConnected = false;

function initFirebase() {
    try {
        if (!firebase.apps.length) {
            firebase.initializeApp(firebaseConfig);
        }

        // Authenticate Anonymously
        firebase.auth().signInAnonymously()
            .then((userCredential) => {
                const user = userCredential.user;
                console.log("Signed in anonymously:", user.uid);

                const database = firebase.database();
                dbRef = database.ref('stock_entries'); // Using Realtime DB path
                isFirebaseConnected = true;

                // Sync Listener
                // setupRealtimeListener(); // WAITING FOR LOGIN
                console.log("Firebase Connected. Waiting for login to sync data...");
            })
            .catch((error) => {
                console.error("Auth Error:", error);
                alert("Firebase Auth Failed. Falling back to offline mode.");
            });

    } catch (error) {
        console.error("Firebase Init Error:", error);
    }
}

// Load Session on Startup
document.addEventListener('DOMContentLoaded', () => {
    initFirebase();
    checkSession();
});

function checkSession() {
    const isLoggedIn = localStorage.getItem("stockk_isLoggedIn");
    const activeTab = localStorage.getItem("stockk_activeTab");

    if (isLoggedIn === "true") {
        container.classList.add("hidden");
        mainDashboard.classList.add("active");
        mainDashboard.style.opacity = "1";
        mainDashboard.style.display = "block";

        // LOGIN CONFIRMED: CONNECT DATA
        if (dbRef) setupRealtimeListener();
        else {
            // Retry if connection is still establishing
            const t = setInterval(() => {
                if (dbRef) { setupRealtimeListener(); clearInterval(t); }
            }, 500);
        }

        if (activeTab === "Data") {
            dashboardSection.style.display = "none";
            dataEntrySection.style.display = "block";
            const dataTab = document.querySelectorAll(".nav-links li")[0];
            if (dataTab) {
                document.querySelectorAll(".nav-links li").forEach(l => l.classList.remove("active"));
                dataTab.classList.add("active");
            }
        } else if (activeTab === "Report") {
            dashboardSection.style.display = "block";
            dataEntrySection.style.display = "none";
            const reportTab = document.querySelectorAll(".nav-links li")[1];
            if (reportTab) {
                document.querySelectorAll(".nav-links li").forEach(l => l.classList.remove("active"));
                reportTab.classList.add("active");
            }
        } else {
            dashboardSection.style.display = "block";
            dataEntrySection.style.display = "none";
        }
    }
}

// Toggle Sign up / Sign in Mode
sign_up_btn.addEventListener("click", () => {
    container.classList.add("sign-up-mode");
});

sign_in_btn.addEventListener("click", () => {
    container.classList.remove("sign-up-mode");
});

// Strict Login Logic (App Login)
signInForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const email = document.getElementById("signin-email").value;
    const password = document.getElementById("signin-password").value;

    if (email === "maniyadhruvik@gmail.com" && password === "maniya@#07") {
        localStorage.setItem("stockk_isLoggedIn", "true");
        localStorage.setItem("stockk_activeTab", "Data");

        container.classList.add("hidden");
        mainDashboard.classList.add("active");
        signInForm.reset();
        signinError.innerText = "";

        // LOGIN SUCCESS: CONNECT DATA
        if (dbRef) setupRealtimeListener();
        else setTimeout(() => { if (dbRef) setupRealtimeListener(); }, 1000);

        checkSession();
    } else {
        signinError.innerText = "Invalid Email or Password!";
        container.classList.add("shake");
        setTimeout(() => container.classList.remove("shake"), 500);
    }
});

signUpForm.addEventListener("submit", (e) => {
    e.preventDefault();
    alert("Sign up is currently restricted by admin.");
});

// Sidebar
let sidebar = document.querySelector(".sidebar");
let sidebarBtn = document.querySelector(".sidebarBtn");
sidebarBtn.onclick = function () {
    sidebar.classList.toggle("active");
}

// Navigation Logic
const navLinks = document.querySelectorAll(".nav-links li");
navLinks.forEach((link) => {
    link.addEventListener("click", () => {
        navLinks.forEach(l => l.classList.remove("active"));
        link.classList.add("active");
        const linkName = link.querySelector(".links_name").innerText;
        localStorage.setItem("stockk_activeTab", linkName);

        if (linkName === "Data") {
            dashboardSection.style.display = "none";
            dataEntrySection.style.display = "block";
        } else if (linkName === "Report") {
            dashboardSection.style.display = "block";
            dataEntrySection.style.display = "none";
        } else {
            dashboardSection.style.display = "block";
        }
    });
});

document.getElementById("logout-btn").addEventListener("click", (e) => {
    e.preventDefault();
    localStorage.removeItem("stockk_isLoggedIn");
    localStorage.removeItem("stockk_activeTab");
    mainDashboard.classList.remove("active");
    mainDashboard.style.display = "none";
    authContainer.classList.remove("hidden");
    document.querySelector(".sign-in-form").reset();
});

// ================= DATA LOGIC (REALTIME DB) =================

const addRowBtn = document.getElementById("add-row-btn");
const add50Btn = document.getElementById("add-50-btn");
const excelBody = document.getElementById("excel-body");

// Pagination Elements
const prevBtn = document.getElementById("prev-btn");
const nextBtn = document.getElementById("next-btn");
const pageNumbersContainer = document.getElementById("page-numbers");
const startIndexEl = document.getElementById("start-index");
const endIndexEl = document.getElementById("end-index");
const totalRowsEl = document.getElementById("total-rows");
const jumpInput = document.getElementById("jump-page-input");
const jumpBtn = document.getElementById("jump-btn");

let allRowsData = [];
let currentPage = 1;
const itemsPerPage = 15;
let debounceTimeout = null;

function setupRealtimeListener() {
    if (!dbRef) return;

    dbRef.on('value', (snapshot) => {
        const data = snapshot.val();

        if (data) {
            // Convert Object to Array
            allRowsData = Object.keys(data).map(key => ({
                id: key,
                ...data[key]
            }));

            // Sort
            allRowsData.sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));

            // Sync filtered data and render
            filterTable();
        } else {
            // Database is empty
            allRowsData = [];

            // Migration from LocalStorage (One time)
            const localData = localStorage.getItem("stockk_tableData");
            if (localData) {
                const rows = JSON.parse(localData);
                if (rows.length > 0) {
                    // Do not migrate if you want to start fresh to avoid confusion, 
                    // or migrate safely. Here we migrate.
                    rows.forEach(row => {
                        dbRef.push({
                            date: row.date || '',
                            designNo: row.designNo || '',
                            vendor: row.vendor || '',
                            stockIn: row.stockIn || '',
                            stockOut: row.stockOut || '',
                            platform: row.platform || '',
                            outDate: row.outDate || '',
                            createdAt: Date.now()
                        });
                    });
                    localStorage.removeItem("stockk_tableData");
                    return;
                }
            }
            // If empty, init with 1 row
            if (allRowsData.length === 0) addNewRow();
        }
    });
}

// Search Logic
const searchInput = document.querySelector(".search-box input");
let currentRowsData = [];

searchInput.addEventListener("input", () => {
    currentPage = 1; // Reset to page 1 on new search
    filterTable();
});

function filterTable() {
    const query = searchInput.value.toLowerCase().trim();

    if (!query) {
        currentRowsData = [...allRowsData];
    } else {
        currentRowsData = allRowsData.filter(row => {
            // Search across meaningful fields
            return (
                (row.designNo && row.designNo.toLowerCase().includes(query)) ||
                (row.vendor && row.vendor.toLowerCase().includes(query)) ||
                (row.platform && row.platform.toLowerCase().includes(query)) ||
                (row.date && row.date.includes(query))
            );
        });
    }
    renderTable();
}


function addNewRow() {
    if (!isFirebaseConnected) {
        // Fallback Local
        const newRow = { date: '', designNo: '', vendor: '', stockIn: '', stockOut: '', platform: '', outDate: '', createdAt: Date.now() };
        allRowsData.push(newRow); // Note: won't persist without LS logic, but keeps UI working
        return;
    }

    const newRow = {
        date: '', designNo: '', vendor: '', stockIn: '', stockOut: '', platform: '', outDate: '', createdAt: Date.now()
    };
    dbRef.push(newRow).then(() => {
        currentPage = Math.ceil((allRowsData.length + 1) / itemsPerPage) || 1;
    });
}

function addBulkRows(count) {
    if (!isFirebaseConnected) return alert("Connect to internet for bulk add");

    if (confirm(`Add ${count} rows?`)) {
        const updates = {};
        for (let i = 0; i < count; i++) {
            const newKey = dbRef.push().key;
            updates[newKey] = {
                date: '', designNo: '', vendor: '', stockIn: '', stockOut: '', platform: '', outDate: '', createdAt: Date.now() + i
            };
        }
        dbRef.update(updates);
    }
}

// Cell Update Logic with Debounce
function handleCellUpdate(id, field, value) {
    // Optimistic Update
    const row = allRowsData.find(r => r.id === id);
    if (row) row[field] = value;

    if (isFirebaseConnected) {
        clearTimeout(debounceTimeout);
        debounceTimeout = setTimeout(() => {
            dbRef.child(id).update({ [field]: value });
        }, 1000);
    }
}

function deleteRow(id) {
    if (confirm("Delete this row?")) {
        if (isFirebaseConnected) {
            dbRef.child(id).remove();
        }
    }
}


function renderTable() {
    excelBody.innerHTML = "";
    const totalPages = Math.ceil(currentRowsData.length / itemsPerPage) || 1;
    if (currentPage < 1) currentPage = 1;
    if (currentPage > totalPages) currentPage = totalPages;

    const start = (currentPage - 1) * itemsPerPage;
    const end = Math.min(start + itemsPerPage, currentRowsData.length);

    startIndexEl.innerText = currentRowsData.length === 0 ? 0 : start + 1;
    endIndexEl.innerText = end;
    totalRowsEl.innerText = currentRowsData.length;

    for (let i = start; i < end; i++) {
        // Since currentRowsData is a subset/reordered, we need to pass the correct SR NO.
        // If sorting matters, SR No should probably be (start + i - start + 1) which is (i + 1) relative to page?
        // Let's just use the index in current list + 1 logic as before, or maybe (start + loop_index + 1)
        // Correct logic relative to the displayed list:
        createRowElement(currentRowsData[i], i + 1);
    }
    renderPaginationControls(totalPages);
}



function createRowElement(data, srNo) {
    const tr = document.createElement("tr");
    const val = (key) => data[key] || '';

    tr.innerHTML = `
        <td>${srNo}</td>
        <td><input type="date" class="cell-input" data-field="date" value="${val('date')}"></td>
        <td><input type="text" class="cell-input" data-field="designNo" placeholder="Design No" value="${val('designNo')}"></td>
        
        <!-- Updated Image Upload Column -->
        <td>
            <div class="image-upload-container">
                 ${val('image') ? `<img src="${val('image')}" class="img-preview" onclick="viewImage('${val('image')}')" title="Click to View">` : ''}
                <input type="file" class="cell-input image-input" data-field="image" accept="image/*" title="Max 4MB">
            </div>
        </td>

        <td><input type="text" class="cell-input" data-field="vendor" placeholder="Vendor" value="${val('vendor')}"></td>
        <td><input type="number" class="cell-input" data-field="stockIn" placeholder="0" value="${val('stockIn')}"></td>
        <td><input type="number" class="cell-input" data-field="stockOut" placeholder="0" value="${val('stockOut')}"></td>
        
        <!-- Current Stock (Auto Calculated) -->
        <td>
            <input type="number" class="cell-input" data-field="currentStock" placeholder="0" readonly 
            value="${(parseInt(val('stockIn')) || 0) - (parseInt(val('stockOut')) || 0)}"
            style="color: #e73c7e; font-weight: bold; background: rgba(231, 60, 126, 0.1);">
        </td>
        
         <!-- Updated Platform Column (Text Input) -->
        <td>
            <input type="text" class="cell-input" data-field="platform" placeholder="Platform" value="${val('platform')}">
        </td>

        <td><input type="date" class="cell-input" data-field="outDate" value="${val('outDate')}"></td>
        <td>
            <button class="action-btn save-btn"><i class="fas fa-save"></i></button>
            <button class="action-btn delete-btn"><i class="fas fa-trash"></i></button>
        </td>
    `;

    // Listeners for standard inputs
    const inputs = tr.querySelectorAll(".cell-input:not([type='file'])");
    inputs.forEach(input => {
        input.addEventListener("input", (e) => {
            // Helper to update current stock
            if (e.target.dataset.field === 'stockIn' || e.target.dataset.field === 'stockOut') {
                const rowTR = e.target.closest('tr');
                const inInput = rowTR.querySelector('[data-field="stockIn"]');
                const outInput = rowTR.querySelector('[data-field="stockOut"]');
                const currentInput = rowTR.querySelector('[data-field="currentStock"]');

                const inQty = parseInt(inInput.value) || 0;
                const outQty = parseInt(outInput.value) || 0;
                currentInput.value = inQty - outQty;
            }
            // Original Update
            handleCellUpdate(data.id, e.target.dataset.field, e.target.value);
        });
    });

    // Listener for File Input (Image)
    const fileInput = tr.querySelector(".image-input");
    fileInput.addEventListener("change", (e) => {
        const file = e.target.files[0];
        if (!file) return;

        // Size check: 4MB = 4 * 1024 * 1024 bytes
        if (file.size > 4 * 1024 * 1024) {
            alert("File is too big! Max size is 4MB.");
            e.target.value = ""; // Clear input
            return;
        }

        // Convert to Base64
        const reader = new FileReader();
        reader.onload = function (event) {
            const base64String = event.target.result;
            // Update Data with Base64 String
            handleCellUpdate(data.id, 'image', base64String);
            // Re-render row or just update preview visually (re-render is safer for state)
            // But re-render might lose focus. Let's force re-render table to simplify.
            // Or better: update local DOM preview immediately
            /* 
            const container = fileInput.parentElement;
            let img = container.querySelector(".img-preview");
            if(!img) {
                img = document.createElement("img");
                img.className = "img-preview";
                img.onclick = () => viewImage(base64String);
                container.insertBefore(img, fileInput);
            }
            img.src = base64String;
            */
            // For simplicity, just refetch/render comes from realtime listener normally, 
            // but optimistic handleCellUpdate sets local state. 
            // Let's rely on realtime listener eventually updating it, but for immediate feedback:
            alert("Image uploading... please wait for sync.");
        };
        reader.readAsDataURL(file);
    });

    tr.querySelector(".delete-btn").addEventListener("click", () => {
        deleteRow(data.id);
    });

    // Save Visual
    tr.querySelector(".save-btn").addEventListener("click", function () {
        const icon = this.querySelector("i");
        if (icon.classList.contains("fa-save")) {
            icon.classList.remove("fa-save");
            icon.classList.add("fa-check");
            setTimeout(() => {
                icon.classList.remove("fa-check");
                icon.classList.add("fa-save");
            }, 1000);
        }
    });

    excelBody.appendChild(tr);
}


// View Image Helper
window.viewImage = function (base64) {
    const w = window.open("");
    w.document.write(`<img src="${base64}" style="max-width: 100%;">`);
};


function renderPaginationControls(totalPages) {
    pageNumbersContainer.innerHTML = "";
    prevBtn.disabled = currentPage === 1;
    nextBtn.disabled = currentPage === totalPages || totalPages === 0;

    addPageBtn(1);
    if (currentPage > 3 && totalPages > 2) {
        const span = document.createElement("span"); span.innerText = "..."; pageNumbersContainer.appendChild(span);
    }
    for (let i = Math.max(2, currentPage - 1); i <= Math.min(totalPages - 1, currentPage + 1); i++) {
        addPageBtn(i);
    }
    if (currentPage < totalPages - 2 && totalPages > 2) {
        const span = document.createElement("span"); span.innerText = "..."; pageNumbersContainer.appendChild(span);
    }
    if (totalPages > 1) addPageBtn(totalPages);
}

function addPageBtn(i) {
    const btn = document.createElement("button");
    btn.className = `page-btn ${i === currentPage ? 'active' : ''}`;
    btn.innerText = i;
    btn.addEventListener("click", () => { currentPage = i; renderTable(); });
    pageNumbersContainer.appendChild(btn);
}

prevBtn.addEventListener("click", () => { if (currentPage > 1) { currentPage--; renderTable(); } });
nextBtn.addEventListener("click", () => { const total = Math.ceil(currentRowsData.length / itemsPerPage); if (currentPage < total) { currentPage++; renderTable(); } });

jumpBtn.addEventListener("click", () => {
    const page = parseInt(jumpInput.value);
    const total = Math.ceil(currentRowsData.length / itemsPerPage);
    if (page >= 1 && page <= total) { currentPage = page; renderTable(); }
});

addRowBtn.addEventListener("click", addNewRow);
add50Btn.addEventListener("click", () => addBulkRows(50));


// Report Logic
const generateReportBtn = document.getElementById("generate-report-btn");
const reportBody = document.getElementById("report-body");
const reportStartDate = document.getElementById("report-start-date");
const reportEndDate = document.getElementById("report-end-date");

generateReportBtn.addEventListener("click", () => {
    const startStr = reportStartDate.value;
    const endStr = reportEndDate.value;

    if (!startStr || !endStr) { alert("Please select dates"); return; }

    const startDate = new Date(startStr);
    const endDate = new Date(endStr);
    startDate.setHours(0, 0, 0, 0);
    endDate.setHours(23, 59, 59, 999);

    const reportData = {};

    allRowsData.forEach(row => {
        if (!row.date) return;
        const entryDate = new Date(row.date);

        if (entryDate >= startDate && entryDate <= endDate) {
            const design = row.designNo || "Unknown";
            const inQty = parseInt(row.stockIn) || 0;
            const outQty = parseInt(row.stockOut) || 0;

            if (!reportData[design]) reportData[design] = { in: 0, out: 0 };
            reportData[design].in += inQty;
            reportData[design].out += outQty;
        }
    });

    reportBody.innerHTML = "";
    const designs = Object.keys(reportData);
    let grandTotalStock = 0;

    if (designs.length === 0) {
        reportBody.innerHTML = `<tr><td colspan="4" style="text-align:center;">No data found.</td></tr>`;
    } else {
        designs.forEach(design => {
            const d = reportData[design];
            const net = d.in - d.out;
            grandTotalStock += net;
            const tr = document.createElement("tr");
            tr.innerHTML = `<td>${design}</td><td style="color:green">${d.in}</td><td style="color:red">${d.out}</td><td style="font-weight:bold">${net}</td>`;
            reportBody.appendChild(tr);
        });

        const totalTr = document.createElement("tr");
        totalTr.style.background = "#eef";
        totalTr.innerHTML = `<td colspan="3" style="text-align:right; font-weight:bold; padding-right:10px;">GRAND TOTAL STOCK:</td><td style="font-weight:bold; color:#e73c7e; font-size:18px;">${grandTotalStock}</td>`;
        reportBody.appendChild(totalTr);
    }
});
