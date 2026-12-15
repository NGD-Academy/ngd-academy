(function(){
  const menu=document.getElementById('exportMenu');
  const toggle=document.getElementById('exportToggle');
  if(toggle&&menu){
    toggle.addEventListener('click',()=>{menu.classList.toggle('open');toggle.setAttribute('aria-expanded',menu.classList.contains('open'));});
    document.addEventListener('click',e=>{if(!e.target.closest('.export-wrap'))menu.classList.remove('open');});
  }
  function download(name,content,type){
    const blob=new Blob([content],{type:type+';charset=utf-8'});
    const url=URL.createObjectURL(blob);const a=document.createElement('a');
    a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();
    setTimeout(()=>URL.revokeObjectURL(url),1000);
  }
  function sections(){
    return Array.from(document.querySelectorAll('.profile-section')).map(sec=>({
      id:sec.id,
      title:(sec.querySelector('h2')?.innerText||'').trim(),
      text:sec.innerText.replace(/\n{3,}/g,'\n\n').trim()
    }));
  }
  function markdown(){
    return '# الملف التعريفي للأكاديمية — NGD Academy\n\n'+sections().map(s=>'## '+s.title+'\n\n'+s.text.replace(s.title,'').trim()).join('\n\n');
  }
  function plain(){return 'الملف التعريفي للأكاديمية — NGD Academy\n\n'+sections().map(s=>s.text).join('\n\n------------------------------\n\n');}
  const actions={
    pdf:()=>window.print(),
    html:()=>download('NGD-Academy-Profile.html','<!doctype html>\n'+document.documentElement.outerHTML,'text/html'),
    word:()=>{
      const body=sections().map(s=>'<h2>'+s.title+'</h2>'+s.text.replace(s.title,'').trim().split(/\n+/).map(p=>'<p>'+p+'</p>').join('')).join('');
      download('NGD-Academy-Profile.doc','<html dir="rtl" lang="ar"><head><meta charset="utf-8"><title>NGD Academy Profile</title></head><body><h1>الملف التعريفي للأكاديمية — NGD Academy</h1>'+body+'</body></html>','application/msword');
    },
    markdown:()=>download('NGD-Academy-Profile.md',markdown(),'text/markdown'),
    text:()=>download('NGD-Academy-Profile.txt',plain(),'text/plain'),
    json:()=>download('NGD-Academy-Profile.json',JSON.stringify({name:'NGD Academy',title:'الملف التعريفي للأكاديمية',sections:sections()},null,2),'application/json')
  };
  document.querySelectorAll('[data-export]').forEach(btn=>btn.addEventListener('click',()=>{
    const action=actions[btn.dataset.export]; if(action)action(); if(menu)menu.classList.remove('open');
  }));
})();
