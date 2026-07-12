let cases = JSON.parse(localStorage.getItem("cases") || "[]");
let reviews = JSON.parse(localStorage.getItem("reviews") || "[]");
let userMap, marker;

// --- START: New Button Group Logic & Refactored Category Function ---

function updateCategoryDropdown(type) {
  const cat = document.getElementById('category');
  cat.innerHTML = '<option value="">Select Category</option>'; 
  if(type === 'road'){
    cat.innerHTML += '<option>Potholes</option><option>Broken or Missing Streetlights</option><option>Poor Road Signage</option><option>Lack of Public Infrastructure</option><option>Other</option>';
  } 
  else if (type === 'water'){
    cat.innerHTML += '<option>Irregular water supply</option><option>Uncovered manholes/Sewer overflow</option><option>Water contamination</option><option>Sewer leakage/Open drains</option><option>Other</option>';
  }
  else if (type === 'waste'){
    cat.innerHTML += '<option>Irregular garbage collection</option><option>Burning of garbage</option><option>Illegal dumpimg grounds</option><option>Non-segregation Of waste </option><option>Other</option>';
  }
  else if (type === 'Electricity'){
    cat.innerHTML += '<option>Faulty electric poles/dangling wires</option><option>Unauthorized electricity connections</option><option>Poor supply</option><option>Faulty meters</option><option>Other</option>';
  }
  else if (type === 'Environment'){
    cat.innerHTML += '<option>Illegal tree cutting</option><option>Poor maintainance of green spaces</option><option>Poor animal waste management</option><option>Open defecation areas</option><option>Other</option>';
  }
  else if (type === 'safety'){
    cat.innerHTML += '<option>Poor police response time</option><option>Harassment</option><option>Lack of CCTV</option><option>Theft and burglary in residentional areas</option><option>Other</option>';
  }
  else if (type === 'transport'){
    cat.innerHTML += '<option>Irregular public transport schedule</option><option>Poor connectivity</option><option>Poor condition</option><option>Lack of shelters</option><option>Owercrowding</option><option>Other</option>';
  }
  else if (type === 'health'){
    cat.innerHTML += '<option>Lack of nearby clinics</option><option>Ambulance shortage</option><option>lack of Vaccination</option><option>Other</option>';
  }
}

const departmentGroup = document.getElementById('departmentSelection');
const departmentInput = document.getElementById('Department'); 
const depButtons = document.querySelectorAll('.dep-btn');

departmentGroup.addEventListener('click', function(e) {
    const clickedButton = e.target.closest('.dep-btn');
    if (!clickedButton) return; 

    depButtons.forEach(btn => btn.classList.remove('active'));
    clickedButton.classList.add('active');

    const type = clickedButton.getAttribute('data-dep-value');
    departmentInput.value = type; 

    updateCategoryDropdown(type); 
});
// --- END: New Button Group Logic & Refactored Category Function ---

function initMap() {
    userMap = L.map('map').setView([20.5937, 78.9629], 5);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© OpenStreetMap'
    }).addTo(userMap);
    
    if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(pos => {
            const lat = pos.coords.latitude;
            const lng = pos.coords.longitude;
            document.getElementById('location').value = `${lat.toFixed(6)}, ${lng.toFixed(6)}`;
            
            userMap.setView([lat, lng], 14);
            marker = L.marker([lat, lng]).addTo(userMap)
                .bindPopup("Your Location")
                .openPopup();
        });
    }
}

function submitCase() {
    const type = document.getElementById('Department').value; 
    const cat = document.getElementById('category').value;
    const severity = document.getElementById('severity').value;
    const details = document.getElementById('details').value;
    const loc = document.getElementById('location').value;

    if (!cat || !details || !loc || !type) {
        document.getElementById('msg').innerHTML = '❌ Please fill all required fields (Category, Details, Location)';
        return;
    }

    const proofs = document.getElementById('proof').files;
    
    saveCase(proofs);

    document.getElementById('msg').innerHTML = '✅ Report submitted successfully!';
    
    document.getElementById('category').value = '';
    document.getElementById('severity').value = 'Low';
    document.getElementById('details').value = '';
    document.getElementById('proof').value = '';
    document.getElementById('manualUrgent').checked = false;

    renderReports();
}

function saveCase(proofs){
    const base64Proofs = [];
    let processedCount = 0;
    const totalFiles = proofs.length;
    const isUrgent = document.getElementById('manualUrgent').checked;
    const loc = document.getElementById('location').value.split(',').map(s => s.trim());
    
    const newCase = {
        id: Date.now(),
        type: 'civic',
        dep: document.getElementById('Department').value, 
        cat: document.getElementById('category').value,
        severity: document.getElementById('severity').value,
        det: document.getElementById('details').value,
        loc: loc,
        status: isUrgent ? 'urgent' : 'open',
        date: new Date().toLocaleDateString(),
        proofs: []
    };

    if (totalFiles === 0) {
        cases.push(newCase);
        localStorage.setItem("cases", JSON.stringify(cases));
        return;
    }

    Array.from(proofs).forEach(file => {
        const reader = new FileReader();
        reader.onload = function(e) {
            base64Proofs.push(e.target.result);
            processedCount++;
            if (processedCount === totalFiles) {
                newCase.proofs = base64Proofs;
                cases.push(newCase);
                localStorage.setItem("cases", JSON.stringify(cases));
            }
        };
        reader.readAsDataURL(file);
    });
}

// --- UPDATED RENDER REPORTS FUNCTION ---
// --- JAVASCRIPT FUNCTIONS TO ADD/UPDATE IN index.js ---

// 1. Function to open the Review form (placeholder)
function openReviewModal(id) {
    // This is a placeholder. In a full application, this would open a modal/popup
    // for the user to submit their review details.
    document.getElementById('msg').innerHTML = `📝 Opening community review form for Report ID ${id}...`;
    // Example: document.getElementById('reviewModal').style.display = 'block';
}


// 2. Function to Delete a case
function deleteCase(id) {
    if (confirm("Are you sure you want to delete this report? This action cannot be undone.")) {
        
        // 1. Filter out the case with the matching ID
        cases = cases.filter(c => c.id !== id);
        
        // 2. Remove related community reviews (if any exist)
        reviews = reviews.filter(r => r.reportId !== id); 
        
        // 3. Save the updated arrays back to localStorage
        localStorage.setItem("cases", JSON.stringify(cases));
        localStorage.setItem("reviews", JSON.stringify(reviews)); 
        
        // 4. Display confirmation message
        const msgElement = document.getElementById('msg');
        if (msgElement) {
            msgElement.innerHTML = `✅ Report ID ${id} has been deleted.`;
        }
        
        // 5. Re-render the report list
        renderReports();
        
        // Optional: If you have map markers, reload them here
        // if (typeof loadMapMarkers === 'function') { loadMapMarkers(); }
    }
}


// 3. The main function to render the reports (REPLACE your existing version)
function renderReports() {
    const myReportsElement = document.getElementById('myReports');
    if (!myReportsElement) return;

    myReportsElement.innerHTML = '';
    // Sort by ID to show newest first
    const userCases = cases.filter(c => c.type === 'civic').sort((a, b) => b.id - a.id); 

    userCases.forEach(c => {
        // Logic for Community Reviews count
        let reviewCount = reviews.filter(r => r.reportId === c.id).length;
        let reviewHtml = reviewCount > 0 
            ? `<span class="review-status">${reviewCount} Reviews</span>`
            : ''; 

        // --- PROOF IMAGE RENDERING LOGIC (re-included for completeness) ---
        // --- PROOF IMAGE RENDERING LOGIC (Fixed for correct field name) ---
let proofsHtml = '';
if (c.proofs && Array.isArray(c.proofs) && c.proofs.length) {
    proofsHtml += '<div class="proofs-container">';
    c.proofs.forEach(proof => {
        proofsHtml += `
            <a href="${proof}" target="_blank" title="Click to view full image">
                <img src="${proof}" class="proof-thumbnail" alt="Proof">
            </a>
        `;
    });
    proofsHtml += '</div>';
}

        // --- END PROOF IMAGE LOGIC ---
        
        // Construct the final HTML for the case card
        myReportsElement.innerHTML += `
            <div class="case ${c.status}">
                <div class="report-header">
                    <p class="report-title">${c.dep.toUpperCase()}: ${c.cat}</p>
                    <span class="status ${c.status}">${c.status}</span>
                </div>
                <p class="report-subtitle">ID: ${c.id} | Severity: ${c.severity}</p>
                <p>Details: ${c.det}</p>
                <p>Location: ${c.loc}</p>
                
                ${proofsHtml} 
                
                <div class="case-actions">
                    ${reviewHtml}
                    <button class="btn btn-review" onclick="openReviewModal(${c.id})">Review Case</button>
                    <button class="btn btn-delete" onclick="deleteCase(${c.id})">Delete</button>
                </div>
            </div>
        `;
    });
    // This assumes you have a function to render the separate list of community reviews
    // if (typeof renderCommunityReviews === 'function') { renderCommunityReviews(); }
}

function reviewCase(id, action) {
    reviews = reviews.filter(r => r.id != id);
    localStorage.setItem("reviews", JSON.stringify(reviews));
    document.getElementById('msg').innerHTML = `Review ${action}d.`;
    renderReports();
}

function callEmergency(service, number) {
    document.getElementById('msg').innerHTML = `Calling ${service} at ${number}... (Simulated)`;
}

function startVoice() {
    if (window.webkitSpeechRecognition || window.SpeechRecognition) {
        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
        const recognition = new SpeechRecognition();
        
        recognition.onresult = (event) => {
            const transcript = event.results[0][0].transcript;
            document.getElementById('details').value += transcript + " ";
        };

        recognition.onerror = (event) => {
            document.getElementById('msg').innerHTML = 'Voice recognition error. Check microphone permissions.';
        };

        recognition.start();
        document.getElementById('msg').innerHTML = 'Listening...';

    } else {
        document.getElementById('msg').innerHTML = 'Voice recognition not supported in this browser.';
    }
}


window.onload = function() {
    initMap();
    renderReports();
    updateCategoryDropdown(document.getElementById('Department').value); 
};
function deleteCase(id) {
    if (confirm("Are you sure you want to delete this report? This action cannot be undone.")) {
        
        // Filter out the case with the matching ID
        cases = cases.filter(c => c.id !== id);
        
        // Remove related reviews as well
        reviews = reviews.filter(r => r.reportId !== id); 
        
        // Save the updated arrays back to localStorage
        localStorage.setItem("cases", JSON.stringify(cases));
        localStorage.setItem("reviews", JSON.stringify(reviews)); 
        
        // Display confirmation message
        const msgElement = document.getElementById('msg');
        if (msgElement) {
            msgElement.innerHTML = `✅ Report ID ${id} has been deleted.`;
        }
        
        // Re-render the report list to show the change
        renderReports();
        
        // Optional: Reload the map to remove the marker (if function exists)
        if (typeof loadMapMarkers === 'function') {
             loadMapMarkers();
        }
    }
}