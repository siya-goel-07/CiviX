let map, markers=[], departmentChart, statusChart, dailyChart, notified=[];

function login(){
  const user = document.getElementById('user');
  const pass = document.getElementById('pass');
  const loginBox = document.getElementById('loginBox');
  const dashboard = document.getElementById('dashboard');
  const msg = document.getElementById('msg');
  
  if(user.value==='admin' && pass.value==='1234'){
    loginBox.style.display='none';
    dashboard.style.display='grid'; // Changed to grid for the new layout
    initMap(); loadCases();
  } else msg.innerHTML='❌ Invalid login';
}

function logout(){location.href='index.html';}

function initMap(){
  map=L.map('map').setView([20.5937,78.9629],5);
  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',{attribution:'© OpenStreetMap'}).addTo(map);
  loadDangerZones();
}

function loadCases(){
  // Clear previous markers
  markers.forEach(m => map.removeLayer(m));
  markers = [];

  let data=JSON.parse(localStorage.getItem("cases")||"[]").filter(c=>c.type==='civic');
  const dep=document.getElementById('filterDepartment').value; // NEW filter
  const cat=document.getElementById('filterCategory').value;
  const stat=document.getElementById('filterStatus').value;
  const sev=document.getElementById('filterSeverity').value;
  const search=document.getElementById('searchText').value.toLowerCase();
  const sortDate=document.getElementById('sortDate').value;

  data=data.filter(c=>(!dep||c.dep===dep)&&(!cat||c.cat===cat)&&(!stat||c.status===stat)&&(!sev||c.severity===sev)&&(!search||c.det.toLowerCase().includes(search)));
  data.sort((a,b)=>sortDate==='desc'?b.id-a.id:a.id-b.id);
  
  displayCases(data);
  updateMap(data);
  updateResolvedCount(data);
  
  if(data.length > 0) renderCharts(data); else {
      document.getElementById('resolvedCount').innerHTML = `Total Cases: 0 | Resolved: 0`;
      // Destroy charts if no data
      if (departmentChart) departmentChart.destroy();
      if (statusChart) statusChart.destroy();
      if (dailyChart) dailyChart.destroy();
  }
}

function displayCases(data){
  const list=document.getElementById('caseList'); list.innerHTML='';
  if(!data.length){list.innerHTML='<p>No reports found matching criteria.</p>'; return;}
  
  data.forEach(c=>{
    let proofsHtml='';
    if(c.proofs && c.proofs.length) c.proofs.forEach(p=>proofsHtml+=`<img src="${p}" onclick="window.open('${p}','_blank')">`);
    
    list.innerHTML+=`
      <div class="case">
        <b>ID: ${c.id} - ${c.cat}</b> 
        <div class="case-details">
            <p>Department: ${c.dep}</p>
            <p>${c.det}</p>
            <p>Location: ${c.loc.join(', ')}</p>
            <p>Severity: ${c.severity} | Date: ${c.date}</p>
        </div>
        <span class="status ${c.status}">${c.status}</span>
        <div style="margin-top: 10px;">
            ${proofsHtml}
        </div>
        <button class="btn" onclick="resolve(${c.id})" style="margin-top: 10px;">Resolve</button>
      </div>`;
  });
}

function resolve(id){
  let data=JSON.parse(localStorage.getItem("cases")||"[]"); 
  let c=data.find(x=>x.id===id); 
  if(c){c.status='resolved';} 
  localStorage.setItem("cases",JSON.stringify(data)); 
  loadCases();
}

function updateResolvedCount(data){
    const resolved = data.filter(c => c.status === 'resolved').length;
    document.getElementById('resolvedCount').innerHTML=`Total Cases: ${data.length} | Resolved: ${resolved}`;
}

function updateMap(data){
  markers.forEach(m=>map.removeLayer(m)); markers=[];
  data.forEach(c=>{
    if(!c.loc) return;
    // Map function needs to be safe for cases where loc is not a string
    const [lat, lng] = Array.isArray(c.loc) ? c.loc.map(Number) : c.loc.split(',').map(Number);
    const color=c.status==='urgent'?'red':c.status==='resolved'?'green':'blue';
    const m=L.circleMarker([lat,lng],{color:color,radius:8}).addTo(map).bindPopup(`${c.cat} [${c.severity}]`);
    markers.push(m);
  });
  // Ensure map views all markers if possible
  if (markers.length > 0) {
      const group = new L.featureGroup(markers);
      map.fitBounds(group.getBounds());
  }
}

function loadDangerZones(){
    // Existing danger zone logic
}

// --- UPDATED RENDER CHARTS FUNCTION ---
function renderCharts(data){
  const departmentCounts={}, categorycounts={},statusCounts={'open':0,'urgent':0,'resolved':0}, daily={};
  const totalCases = data.length;

  data.forEach(c=>{
    // Department Data
    departmentCounts[c.dep] = (departmentCounts[c.dep] || 0) + 1;
    categorycounts[c.cat] = (categorycounts[c.cat] || 0) + 1;
    // Status Data
    statusCounts[c.status] = (statusCounts[c.status] || 0) + 1;
    // Daily Data
    daily[c.date] = (daily[c.date] || 0) + 1;
  });

  const chartColors = ['#0b66ff', '#22c55e', '#f0c330', '#ff5733', '#9933ff', '#14b8a6', '#f97316', '#3b82f6'];
  const statusColors = ['#0b66ff', 'red', '#22c55e']; // Open (Blue), Urgent (Red), Resolved (Green)

  // 1. Department Chart (Donut) - Request: percentage of cases of each department
  const ctx1=document.getElementById('departmentChart');
  if(departmentChart) departmentChart.destroy();
  departmentChart=new Chart(ctx1,{
    type:'doughnut',
    data:{
      labels:Object.keys(categorycounts),
      datasets:[{
        data:Object.values(categorycounts),
        backgroundColor: chartColors
      }]
    },
    options:{
      responsive: true,
      maintainAspectRatio: true,
      plugins:{
        title: { display: true, text: 'Cases by Department' },
        datalabels:{
            formatter: (value) => { // FORMATTER FOR PERCENTAGE
                const percent = ((value / totalCases) * 100).toFixed(1);
                return totalCases > 0 ? percent + '%' : '';
            }
        },
        legend: { position: 'right' }
      }
    },
    plugins:[ChartDataLabels]
  });

  // 2. Status Chart (Bar) - Request: solved open and urgent cases
  const ctx2=document.getElementById('statusChart');
  if(statusChart) statusChart.destroy();
  statusChart=new Chart(ctx2,{
    type:'bar',
    data:{
      labels:['Open','Urgent','Resolved'],
      datasets:[{
        label:'Cases by Status',
        data:[statusCounts.open, statusCounts.urgent, statusCounts.resolved],
        backgroundColor: statusColors
      }]
    },
    options:{
      responsive: true,
      maintainAspectRatio: false,
      plugins:{
        title: { display: true, text: 'Open, Urgent, Resolved Status' },
        datalabels:{anchor:'end',align:'top'},
        legend: { display: false }
      },
      scales: { y: { beginAtZero: true } }
    },
    plugins:[ChartDataLabels]
  });


  // 3. Daily Submissions Chart (Line) - (Retained from previous structure)
  const ctx3=document.getElementById('dailyChart');
  if(dailyChart) dailyChart.destroy();
  dailyChart=new Chart(ctx3,{
    type:'line',
    data:{
      labels:Object.keys(daily),
      datasets:[{
        label:'Daily Submissions',
        data:Object.values(daily),
        borderColor:'#22c55e',
        tension: 0.4, 
        fill:false
      }]
    },
    options:{
      responsive: true,
      maintainAspectRatio: false,
      plugins:{
        title: { display: true, text: 'Submission Trend Over Time' },
        datalabels:{display:false},
        legend: { display: false }
      },
      scales: { y: { beginAtZero: true } }
    }
  });
}
// --- END RENDER CHARTS FUNCTION ---


function notifyUrgent(data){
  data.forEach(c=>{
    if(c.status==='urgent' && !notified.includes(c.id)){alert(`🔴 New Urgent Civic Case: ${c.cat}`); notified.push(c.id);}
  });
}

function exportCSV(){
  let data=JSON.parse(localStorage.getItem("cases")||"[]").filter(c=>c.type==='civic');
  let csv='ID,Department,Category,Severity,Status,Details,Location,Date\n';
  data.forEach(c=>{csv+=`${c.id},${c.dep},${c.cat},${c.severity},${c.status},"${c.det.replace(/"/g, '""')}",${c.loc.join(';')},${c.date}\n`;});
  const blob=new Blob([csv],{type:'text/csv;charset=utf-8;'});
  const url=URL.createObjectURL(blob);
  const link=document.createElement('a');
  link.setAttribute('href',url);
  link.setAttribute('download','civic_reports.csv');
  link.style.visibility='hidden';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}