/* global L, omnivore, Papa, jspdf */
(function(){
  var map = L.map('map', { scrollWheelZoom: false }).setView([26.8, 30.8], 5);
  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    attribution: '&copy; OpenStreetMap contributors'
  }).addTo(map);
  try {
    omnivore.kml('egypt_gold_key_mines.kml').on('ready', function(){
      this.addTo(map);
      try { map.fitBounds(this.getBounds(), { padding: [20,20] }); } catch(e){}
    });
  } catch(e){ console.warn('KML load error', e); }

  var tbody = document.querySelector('#companiesTable tbody');
  var rowsData = [];
  var renderRows = function(filter){
    tbody.innerHTML = '';
    rowsData
      .filter(function(r){
        if(!filter) return true;
        const f = (filter||'').toLowerCase();
        return (r['الشركة']||'').toLowerCase().includes(f) ||
               (r['الفئة']||'').toLowerCase().includes(f) ||
               (r['الموقع']||'').toLowerCase().includes(f) ||
               (r['البريد']||'').toLowerCase().includes(f);
      })
      .forEach(function(r){
        var tr = document.createElement('tr');
        ['الشركة','الفئة','الموقع','البريد'].forEach(function(k){
          var td = document.createElement('td');
          td.className = 'p-2';
          td.textContent = r[k] || '';
          tr.appendChild(td);
        });
        tbody.appendChild(tr);
      });
  };

  Papa.parse('egypt_gold_companies_contacts.csv', {
    download: true,
    header: true,
    complete: function(res){
      rowsData = res.data.filter(Boolean);
      renderRows('');
    }
  });

  document.getElementById('search').addEventListener('input', function(e){
    renderRows(e.target.value);
  });

  document.getElementById('downloadCSV').addEventListener('click', function(){
    window.location.href = 'egypt_gold_companies_contacts.csv';
  });
  document.getElementById('downloadKML').addEventListener('click', function(){
    window.location.href = 'egypt_gold_key_mines.kml';
  });

  function num(id){ return parseFloat(document.getElementById(id).value || 0); }
  function fmt(n){ return new Intl.NumberFormat('en-US', {maximumFractionDigits:0}).format(n); }
  document.getElementById('calc').addEventListener('click', function(){
    var price = num('goldPrice'), oz = num('oz'), r = num('royalty')/100, opex = num('opex'), tax = num('tax')/100;
    var revenue = price * oz;
    var royalty = revenue * r;
    var gross = revenue - royalty - opex;
    var taxable = Math.max(gross, 0);
    var taxV = taxable * tax;
    var fcf = revenue - royalty - opex - taxV;
    document.getElementById('financeOut').innerHTML =
      `<div class="space-y-1">
        <div>الإيراد: $${fmt(revenue)}</div>
        <div>الإتاوة: $${fmt(royalty)}</div>
        <div>الربح قبل الضريبة: $${fmt(gross)}</div>
        <div>الضريبة: $${fmt(taxV)}</div>
        <div class="font-semibold">التدفق النقدي الحر (تجريبي): $${fmt(fcf)}</div>
      </div>`;
  });

  document.getElementById('exportPDF').addEventListener('click', function(){
    if (!window.jspdf) { window.print(); return; }
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF();
    const t = new Date().toLocaleString('en-GB');
    const price = num('goldPrice'), oz = num('oz'), r = num('royalty'), opex = num('opex'), tax = num('tax');
    doc.text('Gold Demo – Financial Snapshot', 14, 16);
    doc.text(`Time: ${t}`, 14, 24);
    doc.text(`Inputs: Price=$${price}, Oz=${oz}, Royalty=${r}%, Opex=$${opex}, Tax=${tax}%`, 14, 34);
    const out = document.getElementById('financeOut').innerText || 'Run calculation first.';
    doc.text(out, 14, 46);
    doc.save('financial_snapshot.pdf');
  });

  document.getElementById('hsePDF').addEventListener('click', function(){
    const { jsPDF } = window.jspdf || {};
    if(!jsPDF){ alert('سيتم استخدام الطباعة إلى PDF من المتصفح.'); window.print(); return; }
    var form = document.getElementById('hseForm');
    var data = Object.fromEntries(new FormData(form).entries());
    var doc = new jsPDF();
    doc.text('نموذج PTW/JSA – ديمو', 14, 16);
    doc.text(`الموقع: ${data.site||''}`, 14, 26);
    doc.text(`نوع العمل: ${data.work||''}`, 14, 34);
    doc.text(`المسؤول: ${data.owner||''}`, 14, 42);
    doc.text(`التاريخ: ${data.date||''}`, 14, 50);
    doc.text('ملخص المخاطر:', 14, 60);
    var hazards = (data.hazards||'').split('\n');
    var y = 68;
    hazards.forEach(function(line){
      doc.text(line, 14, y);
      y += 8;
    });
    doc.save('HSE_Form_Demo.pdf');
  });
})();