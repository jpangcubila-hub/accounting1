const area=document.getElementById('previewArea');
const recordId=new URLSearchParams(location.search).get('id');
let r=recordId?{}:JSON.parse(sessionStorage.getItem('preview')||'{}');
let appSettings=getAppSettings();
async function renderPreview(){
   if(recordId){
     const records=getRecords();
     r=records.find(record=>String(record.id)===recordId)||{};
   }
   appSettings=getAppSettings();
   if(!r.type) throw new Error(recordId?'This document was not found in this browser.':'No document was selected for preview.');
   let documentStyle=document.getElementById('officialDocumentStyles');
   if(!documentStyle){
     documentStyle=document.createElement('style');
     documentStyle.id='officialDocumentStyles';
     document.head.appendChild(documentStyle);
   }
   documentStyle.textContent=window.OfficialDocuments.styles(appSettings);
   const recordType=String(r.type||'').toUpperCase();
    const editPath={DR:'dr-form',PR:'pr-form',PO:'po-form'}[recordType];
    if(recordId&&editPath){
      const editLink=document.getElementById('editPreviewForm');
      editLink.href=`${editPath}?id=${encodeURIComponent(recordId)}`;
      editLink.hidden=false;
    }
    if(recordId) document.getElementById('previewBack').href=`records?type=${encodeURIComponent(recordType)}`;
    area.innerHTML=window.OfficialDocuments.render(r,appSettings);
}
renderPreview().catch(error=>{
  notify(error.message||'Unable to prepare the document preview.','error');
  console.error('Unable to prepare preview',error);
});

function printPreview(){
  const paperSize=appSettings.pdf.paperSize.toUpperCase();
  const orientation=appSettings.pdf.orientation;
  let printStyle=document.getElementById('settingsPrintPage');
  if(!printStyle){
    printStyle=document.createElement('style');
    printStyle.id='settingsPrintPage';
    document.head.appendChild(printStyle);
  }
  printStyle.textContent=`@page{size:${paperSize} ${orientation};}`;
  window.print();
}

async function downloadPDF(){
  try{
    await window.appSettingsReady;
    appSettings=getAppSettings();
    if(!window.jspdf||!window.html2canvas) throw new Error('PDF tools did not load. Check your internet connection and reload.');
    const {jsPDF}=window.jspdf;
    const canvas=await html2canvas(area,{scale:2,useCORS:true});
    const img=canvas.toDataURL('image/png');
    const pdf=new jsPDF(appSettings.pdf.orientation,'mm',appSettings.pdf.paperSize);
    const w=pdf.internal.pageSize.getWidth();
    const pageHeight=pdf.internal.pageSize.getHeight();
    const margin=6;
    const scale=Math.min((w-margin*2)/canvas.width,(pageHeight-margin*2)/canvas.height);
    const imageWidth=canvas.width*scale;
    const imageHeight=canvas.height*scale;
    pdf.addImage(img,'PNG',(w-imageWidth)/2,Math.max(margin,(pageHeight-imageHeight)/2),imageWidth,imageHeight);
    pdf.save((r.ref||'form')+'.pdf');
  }catch(error){
    notify(error.message||'Unable to create the PDF.','error');
    console.error('Unable to create PDF',error);
  }
}
window.downloadPDF=downloadPDF;
window.printPreview=printPreview;
document.getElementById('printPreviewButton').addEventListener('click',printPreview);
document.getElementById('downloadPreviewPdf').addEventListener('click',downloadPDF);
